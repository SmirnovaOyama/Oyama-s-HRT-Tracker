#!/usr/bin/env python3
"""Independent Python validation of the TS PK/PD model against PubMed targets.

Reads:
  - docs/validation/pkpd-targets.json  (curated targets and verified citations)
  - docs/validation/predictions.json   (TS runner output)

Does:
  1. schema/provenance/citation checks (PubMed PMID/URL/verification flags),
  2. independent unit-conversion checks on reported source values,
  3. an independent Python reimplementation of the model's route/analytic PK
     formulas and the free-T/Hct/SHBG PD components, cross-checked against the
     TS predictions with deterministic tolerances,
  4. fold-error, pass/fail and aggregate baseline accuracy statistics,
  5. writes docs/validation/results.json and docs/validation/pkpd-validation-report.md.

Exit status is non-zero on any harness/validation error (schema, missing PMID
provenance, missing/non-finite predictions, conversion mismatch, or Python-vs-TS
cross-language mismatch). Accuracy failures against papers are reported but do
not cause exit 1 unless --fail-on-accuracy is passed.
"""
from __future__ import annotations

import argparse
import datetime
import json
import math
import re
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any, Callable

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DATASET = ROOT / "docs" / "validation" / "pkpd-targets.json"
DEFAULT_PREDICTIONS = ROOT / "docs" / "validation" / "predictions.json"
DEFAULT_RESULTS = ROOT / "docs" / "validation" / "results.json"
DEFAULT_REPORT = ROOT / "docs" / "validation" / "pkpd-validation-report.md"

# Model constants frozen at commit c0a9669 (src/domain/constants.ts, shared/params.ts,
# transfem/*.ts, transmasc/*.ts, features/*.ts, shbg.ts). Reimplemented here on
# purpose rather than importing TS or reading predictions, so cross-language
# comparisons catch drift or arithmetic mistakes.
MW = {
    "E2": 272.38,
    "EB": 376.5,
    "EV": 356.5,
    "EC": 396.58,
    "EN": 384.56,
    "EU": 440.66,
    "CPA": 416.94,
    "T": 288.42,
    "TC": 412.6,
    "TE": 400.59,
    "TU": 456.7,
}
T_ESTERS = {"T", "TC", "TE", "TU"}
E2_ESTERS = {"E2", "EB", "EV", "EC", "EN", "EU"}
VD_PER_KG = {"E2": 2.0, "CPA": 14.0, "T": 1.0}
CONC_FACTOR = {"E2": 1e9, "CPA": 1e6, "T": 1e8}  # amount mg -> pg/mL, ng/mL, ng/dL
E2_K_CLEAR = 0.41
E2_K_CLEAR_INJ = 0.041
T_K_CLEAR = 0.5
T_K_CLEAR_INJ = 0.035
T_NMOL_TO_NGDL = 28.84
E2_PMOL_TO_PGML = 0.27238
T_PG_TO_NGDL = 0.1  # 1 pg/mL = 0.1 ng/dL (1 ng/dL = 10 pg/mL)
T_AUC_NMOL_TO_NGDL = T_NMOL_TO_NGDL

ORAL_K_ABS_E2 = 0.32
ORAL_K_ABS_EV = 0.05
ORAL_K_E1_POOL = math.log(2) / 14.36
ORAL_BIO = 0.03
ORAL_K_ABS_SL = 1.8
ORAL_K_ELIM_SL = 1.2
SL_STANDARD_THETA = 0.11

E2_TWO_PART = {
    "Frac_fast": {"EB": 0.9, "EV": 0.4, "EC": 0.229164549, "EN": 0.05, "EU": 0.08, "E2": 1.0},
    "k1_fast": {"EB": 0.144, "EV": 0.0216, "EC": 0.005035046, "EN": 0.001, "EU": 0.006, "E2": 0.5},
    "k1_slow": {"EB": 0.114, "EV": 0.0138, "EC": 0.004510574, "EN": 0.005, "EU": 0.0022, "E2": 0.0},
}
E2_FORMATION = {"EB": 0.1092, "EV": 0.0623, "EC": 0.1173, "EN": 0.12, "EU": 0.04, "E2": 1.0}
E2_ESTER_K2 = {"EB": 0.09, "EV": 0.07, "EC": 0.045, "EN": 0.015, "EU": 0.012, "E2": 0.0}

T_TWO_PART = {
    "Frac_fast": {"TC": 0.35, "TE": 0.4, "TU": 0.0},
    "k1_fast": {"TC": 0.025, "TE": 0.035, "TU": math.log(2) / (50 * 24)},
    "k1_slow": {"TC": 0.005, "TE": 0.008, "TU": math.log(2) / (50 * 24)},
}
T_ESTER_K2 = {"TC": 0.2, "TE": 0.2, "TU": 0.036}
T_FORMATION = {"TC": 0.043, "TE": 0.043, "TU": 0.043}

# CPA_ORAL (src/domain/transfem/cpa-oral.ts)
CPA_ALPHA = 0.25
CPA_BETA = math.log(2) / 43.9
CPA_F = 0.88
CPA_KA = 0.5
CPA_W_FAST = 5.2786
CPA_EXPOSURE_H = 14.0 / (0.0035 * 60)
CPA_W_SLOW = (CPA_EXPOSURE_H - CPA_W_FAST / CPA_ALPHA) * CPA_BETA

# PD defaults
HCT0 = 0.42
HCT_KOUT = 0.002
HCT_EMAX = 0.25
HCT_EC50 = 400.0
SHBG_BASELINE = 40.0
SHBG_EMAX_ORAL = 3.0
SHBG_EC50_ORAL = 75.0
SHBG_HALF_LIFE_H = 7 * 24
PELLET_FRACTION_PER_DAY = 0.0065


def to_factor(ester: str) -> float:
    if ester == "E2":
        return 1.0
    if ester in ("CPA", "BICA"):
        return 1.0
    if ester in T_ESTERS:
        return MW["T"] / MW[ester]
    return MW["E2"] / MW[ester]


def weight_k3_factor(bw: float) -> float:
    return (bw / 70.0) ** (-0.25)


def e2_clearance(route: str, bw: float) -> float:
    rate = E2_K_CLEAR_INJ if route == "injection" else E2_K_CLEAR
    return rate * weight_k3_factor(bw)


def t_clearance(route: str, bw: float) -> float:
    # Matches fixed model: Route.sc is a depot injection and shares injection clearance.
    rate = T_K_CLEAR_INJ if route in ("injection", "sc") else T_K_CLEAR
    return rate * weight_k3_factor(bw)


def expdivdiff1(x: float, y: float, tau: float) -> float:
    z = abs(y - x) * tau / 2.0
    if z > 1:
        return (math.exp(-x * tau) - math.exp(-y * tau)) / (x - y)
    sinhc = 1.0 if z == 0 else math.sinh(z) / z
    return -tau * math.exp(-(x + y) / 2.0 * tau) * sinhc


def expdivdiff2(a: float, b: float, c: float, tau: float) -> float:
    if a > b:
        a, b = b, a
    if b > c:
        b, c = c, b
    if a > b:
        a, b = b, a
    if (c - a) * tau >= 0.5:
        return (expdivdiff1(b, c, tau) - expdivdiff1(a, b, tau)) / (c - a)
    mean = (a + b + c) / 3.0
    ua = (mean - a) * tau
    ub = (mean - b) * tau
    uc = (mean - c) * tau
    h1 = h2 = h3 = 1.0
    fact = 2.0
    s = 0.5
    for j in range(1, 20):
        h1 *= ua
        h2 = h1 + ub * h2
        h3 = h2 + uc * h3
        fact *= j + 2
        s += h3 / fact
    return tau * tau * math.exp(-mean * tau) * s


def analytic2c(tau: float, dose_mg: float, f: float, ka: float, ke: float) -> float:
    if ka <= 0 or dose_mg <= 0 or tau < 0:
        return 0.0
    if tau == 0:
        return 0.0
    return -dose_mg * f * ka * expdivdiff1(ka, ke, tau)


def analytic3c(tau: float, dose_mg: float, f: float, k1: float, k2: float, k3: float) -> float:
    if k1 <= 0 or dose_mg <= 0 or tau <= 0:
        return 0.0
    return dose_mg * f * k1 * k2 * expdivdiff2(k1, k2, k3, tau)


class EventAmount:
    def __init__(self, time_h: float, amount_fn: Callable[[float], float], swallowed_fn: Callable[[float], float] | None = None):
        self.time_h = time_h
        self.amount_fn = amount_fn
        self.swallowed_fn = swallowed_fn or (lambda tau: 0.0)

    def amount(self, t: float) -> float:
        tau = t - self.time_h
        if tau < 0:
            return 0.0
        return self.amount_fn(tau)

    def swallowed(self, t: float) -> float:
        tau = t - self.time_h
        if tau < 0:
            return 0.0
        return self.swallowed_fn(tau)


def build_event(regimen: dict[str, Any], event_time: float, bw: float) -> EventAmount:
    route = regimen["route"]
    ester = regimen["ester"]
    dose = float(regimen["doseMG"])
    extras = regimen.get("extras") or {}
    drug = "T" if ester in T_ESTERS else ("CPA" if ester == "CPA" else "E2")

    if route == "oral" and ester in E2_ESTERS:
        k3 = e2_clearance("oral", bw)
        f = ORAL_BIO * to_factor(ester)
        k1 = ORAL_K_ABS_EV if ester == "EV" else ORAL_K_ABS_E2
        k2 = 0.0 if ester == "EV" else ORAL_K_E1_POOL

        def amount(tau: float) -> float:
            if k2 > 0:
                return analytic3c(tau, dose, f, k1, k2, k3)
            return analytic2c(tau, dose, f, k1, k3)

        return EventAmount(event_time, amount, amount)

    if route == "sublingual" and ester in E2_ESTERS:
        theta = SL_STANDARD_THETA
        if "sublingualTheta" in extras:
            theta = min(1.0, max(0.0, float(extras["sublingualTheta"])))
        elif "sublingualTier" in extras:
            tiers = [0.01, 0.04, 0.11, 0.18]
            idx = min(len(tiers) - 1, max(0, int(round(float(extras["sublingualTier"])))))
            theta = tiers[idx]
        to_e2 = to_factor(ester)
        k3 = e2_clearance("sublingual", bw)
        k1_fast = ORAL_K_ABS_SL
        k1_slow = ORAL_K_ABS_EV if ester == "EV" else ORAL_K_ABS_E2
        k2 = E2_ESTER_K2.get(ester, 0.0)
        k2_slow = 0.0 if ester == "EV" else ORAL_K_E1_POOL
        f_fast = to_e2
        f_slow = ORAL_BIO * to_e2
        k3_fast = k3 * (ORAL_K_ELIM_SL / E2_K_CLEAR) if k2 == 0 else k3
        dose_f = dose * theta
        dose_s = dose * (1.0 - theta)

        def fast(tau: float) -> float:
            if k2 > 0:
                return analytic3c(tau, dose_f, f_fast, k1_fast, k2, k3_fast)
            return analytic2c(tau, dose_f, f_fast, k1_fast, k3_fast)

        def slow(tau: float) -> float:
            if k2_slow > 0:
                return analytic3c(tau, dose_s, f_slow, k1_slow, k2_slow, k3)
            return analytic2c(tau, dose_s, f_slow, k1_slow, k3)

        def amount(tau: float) -> float:
            return fast(tau) + slow(tau)

        return EventAmount(event_time, amount, slow)

    if route == "gel":
        site = int(round(float(extras.get("gelSite", 0))))
        if drug == "T":
            f = 0.1 * to_factor(ester)
            k1 = 0.05
            k3 = t_clearance("gel", bw)
        else:
            f = 0.05 * to_factor(ester)
            k1 = 0.0193
            k3 = e2_clearance("gel", bw)

        def amount(tau: float) -> float:
            return analytic2c(tau, dose, f, k1, k3)

        return EventAmount(event_time, amount)

    if route == "patchApply":
        if drug == "T":
            f = 1.0 * to_factor(ester)
            k3 = t_clearance("patchApply", bw)
        else:
            f = to_factor(ester)
            k3 = e2_clearance("patchApply", bw)
        rate_ug_day = float(extras.get("releaseRateUGPerDay", 0.0))
        wear_h = float(extras.get("patchWearH", 24.0))
        if rate_ug_day > 0:
            rate_mgh = rate_ug_day / 24.0 / 1000.0 * f

            def amount(tau: float) -> float:
                if tau <= 0:
                    return 0.0
                if tau <= wear_h:
                    return (rate_mgh / k3) * (1.0 - math.exp(-k3 * tau))
                amt_wear = (rate_mgh / k3) * (1.0 - math.exp(-k3 * wear_h))
                return amt_wear * math.exp(-k3 * (tau - wear_h))

            return EventAmount(event_time, amount)

        k1 = 0.03 if drug == "T" else 0.0075

        def amount_first(tau: float) -> float:
            if tau <= wear_h:
                return analytic2c(tau, dose, f, k1, k3)
            at_wear = analytic2c(wear_h, dose, f, k1, k3)
            return at_wear * math.exp(-k3 * (tau - wear_h))

        return EventAmount(event_time, amount_first)

    if route in ("injection", "sc") and drug in ("E2", "T"):
        if drug == "E2":
            table = E2_TWO_PART
            k2_table = E2_ESTER_K2
            formation = E2_FORMATION.get(ester, 0.08)
            f = formation * to_factor(ester)
            k3 = e2_clearance(route, bw)
        else:
            table = T_TWO_PART
            k2_table = T_ESTER_K2
            formation = T_FORMATION.get(ester, T_FORMATION["TE"])
            f = formation * to_factor(ester)
            k3 = t_clearance(route, bw)
        frac_fast = table["Frac_fast"].get(ester, 0.35)
        k1_fast = table["k1_fast"].get(ester, 0.025)
        k1_slow = table["k1_slow"].get(ester, 0.005)
        if route == "sc":
            k1_fast *= 0.5
            k1_slow *= 0.5
        k2 = k2_table.get(ester, 0.2)
        dose_fast = dose * frac_fast
        dose_slow = dose * (1.0 - frac_fast)

        def amount(tau: float) -> float:
            if tau <= 0:
                return 0.0
            if k2 > 0:
                return (
                    analytic3c(tau, dose_fast, f, k1_fast, k2, k3)
                    + analytic3c(tau, dose_slow, f, k1_slow, k2, k3)
                )
            return analytic2c(tau, dose_fast, f, k1_fast, k3) + analytic2c(tau, dose_slow, f, k1_slow, k3)

        return EventAmount(event_time, amount)

    if route == "nasal" and ester == "T":
        f = 0.08 * to_factor(ester)
        k1 = 2.0
        k3 = t_clearance("nasal", bw)

        def amount(tau: float) -> float:
            return analytic2c(tau, dose, f, k1, k3)

        return EventAmount(event_time, amount)

    if route == "oral" and ester == "TU":
        f = 0.05 * to_factor(ester)
        k1 = 0.4
        k3 = t_clearance("oral", bw)

        def amount(tau: float) -> float:
            return analytic2c(tau, dose, f, k1, k3)

        return EventAmount(event_time, amount)

    if route == "oral" and ester == "CPA":
        def amount(tau: float) -> float:
            if tau <= 0:
                return 0.0
            return analytic2c(tau, dose, CPA_F * CPA_W_FAST, CPA_KA, CPA_ALPHA) + analytic2c(
                tau, dose, CPA_F * CPA_W_SLOW, CPA_KA, CPA_BETA
            )

        return EventAmount(event_time, amount)

    raise NotImplementedError(f"independent evaluator does not implement route={route} ester={ester}")


def build_regimen(regimen: dict[str, Any], now_h: float, bw: float) -> tuple[list[EventAmount], list[float]]:
    count = max(1, int(round(regimen.get("count", 1))))
    every = float(regimen.get("everyH", 0.0))
    last = now_h + float(regimen.get("lastDoseOffsetH", 0.0))
    times = [last - (count - 1 - i) * every for i in range(count)]
    events = [build_event(regimen, t, bw) for t in times]
    return events, times


def concentration_reader(regimen: dict[str, Any], drug: str, now_h: float, bw: float) -> Callable[[float], float]:
    events, _ = build_regimen(regimen, now_h, bw)
    vd_ml = VD_PER_KG[drug] * bw * 1000.0
    factor = CONC_FACTOR[drug] / vd_ml

    def read(t: float) -> float:
        return sum(e.amount(t) for e in events) * factor

    return read


def sample_window(read: Callable[[float], float], from_h: float, to_h: float, step_h: float) -> dict[str, float]:
    steps = max(1, math.ceil((to_h - from_h) / step_h))
    times = [to_h if i == steps else from_h + i * step_h for i in range(steps + 1)]
    vals = [read(t) for t in times]
    cmax = -math.inf
    cmin = math.inf
    tmax = from_h
    auc = 0.0
    for i, (t, c) in enumerate(zip(times, vals)):
        if c > cmax:
            cmax = c
            tmax = t
        if c < cmin:
            cmin = c
        if i > 0:
            auc += 0.5 * (c + vals[i - 1]) * (t - times[i - 1])
    span = to_h - from_h
    cavg = auc / span if span > 0 else vals[0]
    return {"cmax": cmax, "cmin": cmin, "tmax": tmax, "auc": auc, "cavg": cavg}


def eval_rule_py(rule: dict[str, Any], now_h: float, bw: float) -> float:
    regimen = rule["regimen"]
    drug = rule["drug"]
    metric = rule["metric"]
    spec = rule.get("metricSpec") or {}
    read = concentration_reader(regimen, drug, now_h, bw)
    _, times = build_regimen(regimen, now_h, bw)
    anchor = spec.get("anchor", "lastDose")
    if anchor == "now":
        a_t = now_h
    elif anchor == "firstDose":
        a_t = times[0]
    else:
        a_t = times[-1]
    from_h = float(spec.get("fromH", 0.0))
    to_h = float(spec.get("toH", 0.0))
    if metric in ("cmax", "cmin", "cavg", "auc"):
        sampled = sample_window(read, a_t + from_h, a_t + to_h, float(spec.get("stepH", 0.25)))
        return sampled[metric]
    if metric == "tmax":
        sampled = sample_window(read, a_t + from_h, a_t + to_h, float(spec.get("stepH", 0.05)))
        return sampled["tmax"] - a_t
    if metric == "conc_at_h":
        return read(a_t + float(spec["atH"]))
    if metric == "half_life":
        fit_from = float(spec.get("fitFromH", 0.0))
        fit_to = float(spec["fitToH"])
        step = float(spec.get("stepH", 1.0))
        steps = max(2, math.ceil((fit_to - fit_from) / step))
        ts = [fit_to if i == steps else fit_from + i * step for i in range(steps + 1)]
        ys = []
        for rel in ts:
            c = read(a_t + rel)
            if not (c > 0):
                raise ValueError(f"non-positive concentration in half-life fit at +{rel}h")
            ys.append(math.log(c))
        mean_t = sum(ts) / len(ts)
        mean_y = sum(ys) / len(ys)
        sxx = sum((t - mean_t) ** 2 for t in ts)
        if sxx == 0:
            raise ValueError("cannot fit half-life slope with zero time variance")
        slope = sum((t - mean_t) * (y - mean_y) for t, y in zip(ts, ys)) / sxx
        if not (slope < 0):
            raise ValueError(f"half-life slope not negative: {slope}")
        return -math.log(2) / float(slope)
    raise NotImplementedError(f"unsupported metric {metric}")


def free_testosterone_ng_dl(total_t_ng_dl: float, shbg_nmol_l: float, albumin_g_dl: float) -> float:
    t = total_t_ng_dl / T_NMOL_TO_NGDL
    s = shbg_nmol_l
    alb_sites = (albumin_g_dl * 10.0 * 1e9) / 66500.0
    alb_factor = 3.6e-5 * alb_sites
    k_shbg = 1.0
    a = k_shbg * (1.0 + alb_factor)
    b = 1.0 + k_shbg * s + alb_factor - k_shbg * t
    disc = b * b + 4.0 * a * t
    ft = (-b + math.sqrt(disc)) / (2.0 * a)
    return ft * T_NMOL_TO_NGDL


def shbg_fold_independent(regimen: dict[str, Any], now_h: float, bw: float) -> tuple[float, float, float]:
    # Oral E2 target only in current dataset; swallowed share is the full curve.
    read = concentration_reader(regimen, "E2", now_h, bw)
    _, times = build_regimen(regimen, now_h, bw)
    start = times[0] - 24.0
    end = now_h
    dt = 0.5
    n = max(1, int(math.ceil((end - start) / dt)))
    span = end - start
    ts = [start + span * i / n for i in range(n)] + [end]
    k = math.log(2) / SHBG_HALF_LIFE_H
    s = SHBG_BASELINE

    def target_at(t: float) -> float:
        c = max(0.0, read(t))
        drive = c / SHBG_EC50_ORAL
        rise = SHBG_EMAX_ORAL * drive / (1.0 + drive) if drive > 0 else 0.0
        return SHBG_BASELINE * (1.0 + rise)

    prev_t = ts[0]
    prev_target = target_at(prev_t)
    for t in ts[1:]:
        tgt = target_at(float(t))
        kdt = k * (float(t) - prev_t)
        if kdt > 0:
            decay = math.exp(-kdt)
            lag = -math.expm1(-kdt) / kdt
            s = tgt + (s - prev_target) * decay - (tgt - prev_target) * lag
        prev_t = float(t)
        prev_target = tgt
    return s / SHBG_BASELINE, SHBG_BASELINE, s


def hct_delta_independent(regimen: dict[str, Any], now_h: float, bw: float) -> tuple[float, float, float]:
    read = concentration_reader(regimen, "T", now_h, bw)
    _, times = build_regimen(regimen, now_h, bw)
    start = times[0] - 24.0
    end = now_h
    dt = 0.25
    n = max(1, int(math.ceil((end - start) / dt)))
    span = end - start
    ts = [start + span * i / n for i in range(n)] + [end]
    h = HCT0
    k_in = HCT_KOUT * HCT0
    prev_t = float(ts[0])
    for t in ts[1:]:
        t = float(t)
        mid = 0.5 * (prev_t + t)
        total_t = max(0.0, read(mid))
        ft = free_testosterone_ng_dl(total_t, 30.0, 4.3)
        stim = 1.0 + HCT_EMAX * ft / (HCT_EC50 + ft)
        target = k_in * stim / HCT_KOUT
        kdt = HCT_KOUT * (t - prev_t)
        decay = math.exp(-kdt)
        h = target + (h - target) * decay
        prev_t = t
    return h - HCT0, HCT0, h


def eval_target_py(target: dict[str, Any], now_h: float, bw: float) -> tuple[float, dict[str, Any]]:
    metric = target["metric"]
    if metric == "ratio":
        n = eval_rule_py(target["numerator"], now_h, bw)
        d = eval_rule_py(target["denominator"], now_h, bw)
        return n / d, {"numerator": n, "denominator": d}
    if metric == "dose_slope":
        p1, p2 = target["points"]
        inner = target["innerMetric"]
        r1 = {
            "regimen": {**p1["regimen"], "doseMG": p1["doseMG"]},
            "drug": target["drug"],
            "metric": inner["metric"],
            "metricSpec": inner.get("metricSpec"),
        }
        r2 = {
            "regimen": {**p2["regimen"], "doseMG": p2["doseMG"]},
            "drug": target["drug"],
            "metric": inner["metric"],
            "metricSpec": inner.get("metricSpec"),
        }
        v1 = eval_rule_py(r1, now_h, bw)
        v2 = eval_rule_py(r2, now_h, bw)
        return (v2 - v1) / (p2["doseMG"] - p1["doseMG"]), {"first": v1, "second": v2}
    if metric == "pd_free_t":
        inp = target["inputs"]
        return free_testosterone_ng_dl(inp["totalTNgDl"], inp["shbgNmolL"], inp["albuminGDl"]), {}
    if metric == "pellet_release_rate":
        return float(target["doseMG"]) * 1000.0 * PELLET_FRACTION_PER_DAY, {}
    if metric == "pd_shbg_fold":
        val, baseline, final = shbg_fold_independent(target["regimen"], now_h, bw)
        return val, {"shbgBaseline": baseline, "shbgFinal": final}
    if metric == "pd_hct_delta":
        val, baseline, final = hct_delta_independent(target["regimen"], now_h, bw)
        return val, {"hctBaseline": baseline, "hctFinal": final}
    rule = {
        "regimen": target["regimen"],
        "drug": target["drug"],
        "metric": metric,
        "metricSpec": target.get("metricSpec"),
    }
    return eval_rule_py(rule, now_h, bw), {}


def line_acceptance_tolerance(target: dict[str, Any]) -> float:
    metric = target["metric"]
    if metric in ("pd_free_t", "pellet_release_rate"):
        return 1e-7
    if metric == "pd_shbg_fold":
        return 0.03
    if metric == "pd_hct_delta":
        return 0.15
    if metric in ("tmax",):
        return 0.12
    if metric in ("half_life",):
        return 0.06
    if metric in ("auc", "cavg"):
        return 0.05
    if metric in ("cmax", "conc_at_h", "ratio", "dose_slope"):
        return 0.10
    return 0.10


def convert_reported(target: dict[str, Any]) -> float | None:
    obs = target["observed"]
    rep = obs.get("reported")
    if not isinstance(rep, dict):
        return None
    tid = target["id"]
    unit = obs.get("unit")
    if tid == "rosano1993_sublingual_e2_1mg_40min":
        return (float(rep["value"]) - float(rep["baselineValue"])) * E2_PMOL_TO_PGML
    if tid == "aedo1985_ev_5mg_ss_cmax":
        return float(rep["value"]) * E2_PMOL_TO_PGML
    if tid in ("wiemeyer1986_en_10mg_half_life", "behre1999_tu_1000mg_half_life"):
        return float(rep["value"]) * 24.0
    if tid == "rahimy1999_ec_5mg_terminal_half_life":
        return float(rep["value"]) * 24.0
    if tid in ("yin2012_oral_tu_200mg_t_eq_bid_cavg", "moisey2008_tu_1000mg_w0_w6_week18_conc"):
        return float(rep["value"]) * T_NMOL_TO_NGDL
    if tid in ("wang2000_t_gel_100mg_one_site_cavg", "wang2000_t_gel_100mg_four_site_cavg"):
        return float(rep["auc"]) * T_AUC_NMOL_TO_NGDL / float(rep["divisorH"])
    if tid in ("mcfarland2017_free_t_at_total_627", "singh2001_free_t_at_total_506"):
        return float(rep["value"]) * T_PG_TO_NGDL
    if tid in ("turner2019_im_tu_1000mg_tmax", "turner2019_sc_tu_1000mg_tmax"):
        return float(rep["value"]) * 24.0
    if tid in ("turner2019_im_tu_1000mg_cmax", "turner2019_sc_tu_1000mg_cmax"):
        return float(rep["value"]) * 100.0  # ng/mL -> ng/dL
    if tid == "rivero2023_im_tc_200mg_q2w_hct_delta":
        return (float(rep["finalPercent"]) - float(rep["baselinePercent"])) / 100.0
    if tid == "kaminski2021_oral_e2_1mg_shbg_fold":
        return float(rep["final"]) / float(rep["baseline"])
    if tid == "handelsman1990_200mg_pellet_release_rate":
        return float(rep["value"]) * 1000.0  # mg/day -> ug/day
    if tid == "swerdloff2020_oral_tu_mean_dose_cavg":
        return float(rep["plasmaValue"]) * float(rep["conversionFactor"])
    if tid == "rogol2018_nasal_t_33mg_cavg":
        return float(rep["auc24"]) / float(rep["divisorH"])
    if unit == obs.get("unit") and "value" in rep and rep.get("unit") == obs.get("unit"):
        return float(rep["value"])
    return None


def validate_dataset_and_predictions(dataset: dict[str, Any], pred_doc: dict[str, Any]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    errors: list[str] = []
    conversion_checks: list[dict[str, Any]] = []
    if dataset.get("schemaVersion") != 1:
        errors.append("dataset schemaVersion must be 1")
    sources = dataset.get("sources")
    if not isinstance(sources, dict) or not sources:
        errors.append("dataset sources missing")
        sources = {}
    for sid, src in sources.items():
        pmid = str(src.get("pmid", ""))
        if not re.fullmatch(r"\d{7,8}", pmid):
            errors.append(f"source {sid}: invalid PMID {pmid!r}")
        if src.get("verifiedVia") != "pubmed":
            errors.append(f"source {sid}: verifiedVia must be 'pubmed'")
        if src.get("url") != f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/":
            errors.append(f"source {sid}: URL does not match PubMed PMID")
        if not src.get("verifiedOn"):
            errors.append(f"source {sid}: missing verifiedOn")
    targets = dataset.get("targets")
    if not isinstance(targets, list) or not targets:
        errors.append("dataset targets missing/empty")
        targets = []
    seen_ids: set[str] = set()
    target_by_id: dict[str, dict[str, Any]] = {}
    known_gap_ids = {g["id"] for g in dataset.get("knownGaps", [])}
    for expected_gap in ("F11-01", "F11-02", "F11-03", "F11-04"):
        if expected_gap not in known_gap_ids:
            errors.append(f"knownGaps missing {expected_gap}")
    for target in targets:
        tid = target.get("id")
        if not tid or not isinstance(tid, str):
            errors.append(f"target missing id: {target!r}")
            continue
        if tid in seen_ids:
            errors.append(f"duplicate target id {tid}")
        seen_ids.add(tid)
        target_by_id[tid] = target
        if target.get("sourceId") not in sources:
            errors.append(f"{tid}: sourceId {target.get('sourceId')!r} not in sources")
        obs = target.get("observed") or {}
        val = obs.get("value")
        if not isinstance(val, (int, float)) or not math.isfinite(val) or val <= 0:
            errors.append(f"{tid}: observed.value must be finite and >0, got {val!r}")
        if not target.get("unit") or obs.get("unit") != target.get("unit"):
            errors.append(f"{tid}: target/observed unit mismatch")
        if not isinstance(target.get("acceptanceFactor"), (int, float)) or target["acceptanceFactor"] < 1:
            errors.append(f"{tid}: invalid acceptanceFactor")
        if not isinstance(target.get("bodyWeightKg"), (int, float)) or target["bodyWeightKg"] <= 0:
            errors.append(f"{tid}: invalid bodyWeightKg")
        if target.get("knownGap") and target["knownGap"] not in known_gap_ids:
            errors.append(f"{tid}: unknown knownGap {target['knownGap']!r}")
        converted = convert_reported(target)
        if converted is not None:
            rel = abs(converted - val) / val
            # Source values are rounded to the reported significant figures
            # (e.g. 489 serum-equivalent vs 403 x 1.214 = 489.24), so allow 0.5%.
            ok = rel <= 0.005
            conversion_checks.append(
                {
                    "id": tid,
                    "reported": obs.get("reported"),
                    "unit": target["unit"],
                    "converted": converted,
                    "datasetValue": val,
                    "relativeDiff": rel,
                    "passed": ok,
                }
            )
            if not ok:
                errors.append(f"{tid}: reported-value conversion mismatch (converted={converted}, dataset={val})")
        else:
            if isinstance(obs.get("reported"), dict):
                errors.append(f"{tid}: has reported provenance but no conversion check implemented")

    preds = pred_doc.get("predictions")
    if not isinstance(preds, list):
        errors.append("predictions missing")
        preds = []
    pred_ids = [p.get("id") for p in preds]
    if len(pred_ids) != len(set(pred_ids)):
        errors.append("duplicate prediction ids")
    if set(pred_ids) != seen_ids:
        missing = sorted(seen_ids - set(pred_ids))
        extra = sorted(set(pred_ids) - seen_ids)
        errors.append(f"prediction target mismatch: missing={missing} extra={extra}")
    for p in preds:
        tid = p.get("id")
        target = target_by_id.get(tid)
        if not target:
            continue
        for key in ("value", "valueAt70Kg", "bodyWeightKgUsed"):
            v = p.get(key)
            if not isinstance(v, (int, float)) or not math.isfinite(v):
                errors.append(f"{tid}: prediction.{key} not finite: {v!r}")
        if abs(float(p.get("observed", -1)) - float(target["observed"]["value"])) > 1e-12:
            errors.append(f"{tid}: prediction observed value differs from dataset")
        if p.get("unit") != target.get("unit"):
            errors.append(f"{tid}: prediction unit differs from dataset")
        if p.get("pmid") != sources.get(target.get("sourceId"), {}).get("pmid"):
            errors.append(f"{tid}: prediction PMID differs from verified source")
        if not math.isclose(float(p.get("bodyWeightKgUsed", 0)), float(target["bodyWeightKg"]), rel_tol=1e-9):
            errors.append(f"{tid}: prediction weight differs from target weight")
        if (p.get("knownGap") or None) != (target.get("knownGap") or None):
            errors.append(f"{tid}: prediction knownGap differs from target")

    if errors:
        raise ValueError("Schema/provenance validation failed:\n- " + "\n- ".join(errors))
    return preds, conversion_checks


def pct_within(folds: list[float], band: float) -> float:
    if not folds:
        return 0.0
    return 100.0 * sum(1 for f in folds if f <= band + 1e-12) / len(folds)


def aggregate(rows: list[dict[str, Any]]) -> dict[str, Any]:
    folds = [r["foldError"] for r in rows if r["foldError"] is not None and math.isfinite(r["foldError"])]
    if not folds:
        return {"n": len(rows), "medianFoldError": None, "within1_5xPct": None, "within2xPct": None, "passCount": 0, "passPct": None}
    sorted_folds = sorted(folds)
    mid = len(sorted_folds) // 2
    median = sorted_folds[mid] if len(sorted_folds) % 2 else 0.5 * (sorted_folds[mid - 1] + sorted_folds[mid])
    passed = sum(1 for r in rows if r["passed"])
    return {
        "n": len(rows),
        "medianFoldError": round(median, 4),
        "within1_5xPct": round(pct_within(folds, 1.5), 1),
        "within2xPct": round(pct_within(folds, 2.0), 1),
        "passCount": passed,
        "passPct": round(100.0 * passed / len(rows), 1) if rows else None,
    }


def fmt_num(x: float | None) -> str:
    if x is None:
        return "—"
    ax = abs(x)
    if ax == 0:
        return "0"
    if ax >= 1000:
        return f"{x:.0f}"
    if ax >= 10:
        return f"{x:.1f}"
    if ax >= 1:
        return f"{x:.2f}"
    if ax >= 0.001:
        return f"{x:.4f}" if ax < 0.1 else f"{x:.3f}"
    return f"{x:.2e}"


def write_report(
    dataset: dict[str, Any],
    pred_doc: dict[str, Any],
    rows: list[dict[str, Any]],
    aggregates: dict[str, Any],
    cross_checks: list[dict[str, Any]],
    conversion_checks: list[dict[str, Any]],
    report_path: Path,
) -> None:
    sources = dataset["sources"]
    known_gaps = dataset["knownGaps"]
    lines: list[str] = []
    lines.append("# PK/PD literature validation report")
    lines.append("")
    lines.append(
        f"**Frozen model commit:** `{dataset['frozenModelCommit']}`  \n"
        f"**Frozen validation date:** {dataset['frozenDate']}  \n"
        f"**Evaluation clock:** `{dataset['evaluationNowIso']}` (`{dataset['evaluationNowH']}` h since 1970)  \n"
        f"**Parameters:** {dataset['parametersPolicy']}  \n"
        f"**Weights:** {dataset['weightPolicy']}"
    )
    lines.append("")
    lines.append("## Methodology")
    lines.append("")
    lines.append(
        "- **Targets and provenance.** Every paper used as a target source was retrieved and checked through the PubMed search MCP "
        "(`fetch_article_details`, plus `get_fulltext`/PMC article pages for open-access full text) on the frozen date. "
        f"The curated dataset contains **{len(dataset['targets'])} targets** from **{len(sources)} PubMed-verified sources**. "
        "No citation is included without a verified PubMed record. Regulatory labels and secondary tabulations are excluded from the numeric table."
    )
    lines.append(
        "- **Frozen evaluation.** The TS runner uses `DEFAULT_PK_PARAMS` with no user overrides or calibration and freezes `Date.now()` "
        "to the evaluation clock so the adaptive simulation grid is deterministic. It evaluates each target at the study mean weight when "
        "the PubMed record reports one, otherwise at the 70 kg reference weight; every prediction is also computed at 70 kg for sensitivity."
    )
    lines.append(
        "- **Metric extraction.** `Cmax`/`Cmin`/`Cavg`/`AUC`/`Tmax`/`C(t)` are read from the model's relevant concentration curve "
        "(`E2` pg/mL, `T` ng/dL, `CPA` ng/mL) over the stated post-dose window. `AUC` uses the trapezoidal rule; `Cavg` is AUC divided by "
        "the window length. Terminal half-life is a log-linear fit over the predeclared window in the dataset. Composite ratios compare two "
        "simulations; the Leinung dose slope is `(mean8mg - mean2mg)/6 mg`."
    )
    lines.append(
        "- **Accuracy definitions.** Fold error = `max(predicted/observed, observed/predicted)`. A target passes when fold error is at or "
        "below its predeclared `acceptanceFactor` (1.5 for concentrations/exposures/PD, 2.0 for Tmax/time endpoints and for tracked gap "
        "F11-01 as in the existing test). Aggregate reporting shows both the 1.5x and 2x band percentages regardless of the primary band."
    )
    lines.append(
        "- **Independent Python cross-check.** `scripts/pkpd_validation.py` independently reimplements the route formulas (2C/3C kernels, "
        "oral/sublingual/gel/patch/injection/SC/nasal/TU/CPA branches), free-T, SHBG and Hct PD components, unit conversions, fold errors "
        "and aggregates. TS predictions must agree with the independent Python values within the deterministic tolerances recorded in "
        "`docs/validation/results.json`; a mismatch exits non-zero as a harness error."
    )
    lines.append(
        "- **Implementation defects found during validation.** Two non-parameter wiring defects were corrected and covered by this harness: "
        "(1) `runSimulation` now accumulates the swallowed E2 share when `dynamicShbg` is requested alone (previously it returned zero oral "
        "drive unless `swallowedE2` was also passed, making dynamic SHBG look parenteral); (2) `tClearance` now treats `Route.sc` as a depot "
        "injection, matching `t-sc.ts`'s depot model, instead of applying the fast native clearance (~14x lower SC exposure). No model "
        "constants were tuned."
    )
    lines.append("")
    lines.append("## Inclusion and exclusion")
    lines.append("")
    lines.append(
        "**Included:** PubMed-indexed human PK/PD studies with extractable numeric targets for routes/esters currently modelled "
        "(oral/sublingual/injection/gel/patch E2; oral CPA; oral/injection/SC/gel/patch/nasal/pellet T; free T, SHBG, Hct), with the "
        "population, dose/regimen, matrix/assay and source location recorded. **Excluded from the numeric table:** regulatory labels "
        "(Climara, Angeliq, Xyosted, Aveed, Nebido, Azmiro, Androcur/Dianette), secondary tabulations (e.g. Transfem Science article "
        "tables), papers without a verified PubMed record, non-human studies, unmodelled drugs (spironolactone, MPA, GnRH agonists, "
        "raloxifene, bicalutamide), food-effect arms (no meal model), and studies without a numeric outcome in the accessible record. "
        "Existing `tests/literature.test.ts` remains the place for the four tracked expected-failure gaps."
    )
    lines.append("")
    lines.append("## Baseline accuracy aggregates")
    lines.append("")
    lines.append("| Group | N | Median fold error | Within 1.5x | Within 2x | Pass (band) |")
    lines.append("|---|---:|---:|---:|---:|---:|")

    def agg_row(name: str, a: dict[str, Any]) -> str:
        med = "—" if a["medianFoldError"] is None else f"{a['medianFoldError']:.2f}x"
        w15 = "—" if a["within1_5xPct"] is None else f"{a['within1_5xPct']:.1f}%"
        w2 = "—" if a["within2xPct"] is None else f"{a['within2xPct']:.1f}%"
        pct = "—" if a["passPct"] is None else f"{a['passPct']:.1f}%"
        return f"| {name} | {a['n']} | {med} | {w15} | {w2} | {a['passCount']}/{a['n']} ({pct}) |"

    lines.append(agg_row("Overall", aggregates["overall"]))
    for key in ("E2_PK", "T_PK", "CPA_PK", "PD"):
        if key in aggregates["byCategory"]:
            lines.append(agg_row(key, aggregates["byCategory"][key]))
    for key, a in sorted(aggregates["byRoute"].items()):
        lines.append(agg_row(f"route: {key}", a))
    lines.append("")
    lines.append("## Target results")
    for cat in ("E2_PK", "T_PK", "CPA_PK", "PD"):
        cat_rows = [r for r in rows if r["category"] == cat]
        if not cat_rows:
            continue
        lines.append("")
        lines.append(f"### {cat}")
        lines.append("")
        lines.append("| Target | PMID | Route | Metric | Observed | Predicted (used wt) | Predicted @70 kg | Fold | Pass | Notes |")
        lines.append("|---|---|---|---|---|---:|---:|---:|---|---|")
        for r in cat_rows:
            obs = r["observed"]
            disp = r.get("dispersion")
            obs_txt = f"{fmt_num(obs)} {r['unit']}"
            if disp:
                obs_txt += f" ({disp})"
            wt = f"{r['bodyWeightKgUsed']:g} kg"
            pred_txt = f"{fmt_num(r['predicted'])} {r['unit']} @ {wt}"
            pred70 = f"{fmt_num(r['predictedAt70Kg'])} {r['unit']}"
            fold = "—" if r["foldError"] is None else f"{r['foldError']:.2f}x"
            res = "PASS" if r["passed"] else "FAIL"
            if r.get("knownGap"):
                res += f" ({r['knownGap']})"
            note = r.get("shortNote") or ""
            line = (
                f"| `{r['id']}` | [{r['pmid']}](https://pubmed.ncbi.nlm.nih.gov/{r['pmid']}/) | {r['route']} | "
                f"{r['metric']} | {obs_txt} | {pred_txt} | {pred70} | {fold} | {res} | {note} |"
            )
            lines.append(line)
    lines.append("")
    lines.append("## Known gaps retained")
    lines.append("")
    for g in known_gaps:
        tgt = f" Target: `{g['targetId']}`." if g.get("targetId") else ""
        lines.append(f"- **{g['id']} ({g['severity']}, {g['status']})** — {g['description']}{tgt}")
    lines.append("")
    lines.append("## Mismatches and limitations")
    lines.append("")
    fails = [r for r in rows if not r["passed"]]
    fails_sorted = sorted(fails, key=lambda r: (r["foldError"] is None, -(r["foldError"] or 0)))
    if fails_sorted:
        lines.append("Targets outside their predeclared acceptance band (honest baseline, not tuned):")
        lines.append("")
        for r in fails_sorted:
            fold = "—" if r["foldError"] is None else f"{r['foldError']:.2f}x"
            lines.append(
                f"- `{r['id']}` ({r['category']}, PMID {r['pmid']}): observed {fmt_num(r['observed'])} {r['unit']}, "
                f"predicted {fmt_num(r['predicted'])} {r['unit']} ({fold}). {r.get('shortNote') or ''}".rstrip()
            )
        lines.append("")
    lines.append(
        "Other limitations: the model is a deterministic single-subject curve compared against population means (often with wide SD/CV "
        "and sometimes mean-of-individual maxima, e.g. Cmax/Tmax); many PubMed records do not report body weight, so 70 kg is used as "
        "documented; assay platform (RIA vs LC-MS/MS vs immunoassay), baseline correction, tablet hold time, application area, food, "
        "formulation, and coadministered drugs differ across studies; several targets (e.g. free T, SHBG, Hct) carry assumptions about "
        "unmeasured SHBG/albumin or baseline; Tmax comparisons use a 2x predeclared time band; and the four known gaps F11-01..F11-04 remain open."
    )
    lines.append("")
    lines.append("## Independent Python cross-language check")
    lines.append("")
    max_rel = max((c["relativeDiff"] for c in cross_checks), default=0.0)
    lines.append(
        f"Checked {len(cross_checks)} targets against the independent Python implementation; "
        f"{sum(1 for c in cross_checks if c['passed'])}/{len(cross_checks)} passed their tolerance; max relative difference {max_rel:.3e}. "
        f"Checked {len(conversion_checks)} source-value conversions; {sum(1 for c in conversion_checks if c['passed'])}/{len(conversion_checks)} passed."
    )
    lines.append("")
    lines.append("## Reproducibility")
    lines.append("")
    lines.append("```bash")
    lines.append("npm run validate:pk")
    lines.append("# equivalent steps:")
    lines.append("npx esbuild scripts/pk_validation_runner.ts --bundle --platform=node --format=esm --outfile=docs/validation/.pk_validation_runner.mjs")
    lines.append("node docs/validation/.pk_validation_runner.mjs --dataset docs/validation/pkpd-targets.json --out docs/validation/predictions.json")
    lines.append("python3 scripts/pkpd_validation.py --dataset docs/validation/pkpd-targets.json --predictions docs/validation/predictions.json")
    lines.append("```")
    lines.append("")
    lines.append("Files: `docs/validation/pkpd-targets.json` (curated targets/provenance), `docs/validation/predictions.json` (TS model output), "
                 "`docs/validation/results.json` (full deterministic results incl. cross-language checks), `docs/validation/pkpd-validation-report.md` (this report), "
                 "`scripts/pk_validation_runner.ts`, `scripts/pkpd_validation.py`, `scripts/run_pk_validation.mjs`.")
    lines.append("")
    lines.append("## Verified references")
    lines.append("")
    for sid, src in sorted(sources.items(), key=lambda kv: (kv[1].get("pmid", ""), kv[0])):
        doi = f", doi:{src.get('doi')}" if src.get("doi") else ""
        pmc = f", {src.get('pmcid')}" if src.get("pmcid") else ""
        lines.append(
            f"- **{sid}**: {src.get('citation', sid)}. PMID [{src['pmid']}](https://pubmed.ncbi.nlm.nih.gov/{src['pmid']}/){doi}{pmc}. "
            f"PubMed-verified {src.get('verifiedOn')}: {src.get('verifiedEvidence', '')}"
        )
    context_sources = dataset.get("contextSources", {})
    if context_sources:
        lines.append("")
        lines.append("Context references checked via PubMed (not used as numeric targets unless in the table above):")
        lines.append("")
        for sid, src in sorted(context_sources.items(), key=lambda kv: (kv[1].get("pmid", ""), kv[0])):
            lines.append(
                f"- **{sid}**: PMID [{src['pmid']}](https://pubmed.ncbi.nlm.nih.gov/{src['pmid']}/) — {src.get('verifiedEvidence', '')}"
            )
    lines.append("")
    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def _to_native(value):
    if isinstance(value, dict):
        return {key: _to_native(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [_to_native(item) for item in value]
    return value


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dataset", default=str(DEFAULT_DATASET))
    ap.add_argument("--predictions", default=str(DEFAULT_PREDICTIONS))
    ap.add_argument("--results", default=str(DEFAULT_RESULTS))
    ap.add_argument("--report", default=str(DEFAULT_REPORT))
    ap.add_argument("--fail-on-accuracy", action="store_true")
    args = ap.parse_args()

    dataset_path = Path(args.dataset)
    predictions_path = Path(args.predictions)
    results_path = Path(args.results)
    report_path = Path(args.report)
    dataset = json.loads(dataset_path.read_text(encoding="utf-8"))
    pred_doc = json.loads(predictions_path.read_text(encoding="utf-8"))

    try:
        preds, conversion_checks = validate_dataset_and_predictions(dataset, pred_doc)
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 1

    target_by_id = {t["id"]: t for t in dataset["targets"]}
    pred_by_id = {p["id"]: p for p in preds}
    sources = dataset["sources"]
    now_h = float(dataset["evaluationNowH"])
    rows: list[dict[str, Any]] = []
    cross_checks: list[dict[str, Any]] = []
    errors: list[str] = []

    for target in dataset["targets"]:
        tid = target["id"]
        pred = pred_by_id[tid]
        predicted = float(pred["value"])
        observed = float(target["observed"]["value"])
        if predicted > 0 and observed > 0 and math.isfinite(predicted) and math.isfinite(observed):
            ratio = predicted / observed
            fold = max(ratio, 1.0 / ratio) if ratio > 0 else math.inf
        else:
            ratio = predicted / observed if observed else math.inf
            fold = None
        passed = fold is not None and math.isfinite(fold) and fold <= float(target["acceptanceFactor"]) + 1e-12

        # Independent Python reimplementation cross-check.
        try:
            py_val, py_details = eval_target_py(target, now_h, float(target["bodyWeightKg"]))
            py_val = float(py_val)
            py_details = _to_native(py_details)
            tol = line_acceptance_tolerance(target)
            denom = max(abs(py_val), abs(predicted), 1e-12)
            rel_diff = float(abs(py_val - predicted) / denom)
            cross_ok = (
                bool(rel_diff <= tol + 1e-12)
                if math.isfinite(py_val) and math.isfinite(predicted)
                else False
            )
            cross = {
                "id": tid,
                "tsValue": predicted,
                "pythonValue": py_val,
                "relativeDiff": rel_diff,
                "tolerance": tol,
                "passed": cross_ok,
                "pythonDetails": py_details,
            }
            cross_checks.append(cross)
            if not cross_ok:
                errors.append(
                    f"{tid}: Python/TS cross-language mismatch: ts={predicted!r} python={py_val!r} rel={rel_diff:.3e} tol={tol}"
                )
        except Exception as exc:  # harness error, not an accuracy failure
            errors.append(f"{tid}: Python independent evaluator failed: {exc}")
            cross_checks.append(
                {
                    "id": tid,
                    "tsValue": predicted,
                    "pythonValue": None,
                    "relativeDiff": None,
                    "tolerance": line_acceptance_tolerance(target),
                    "passed": False,
                    "error": str(exc),
                }
            )

        obs = target["observed"]
        rows.append(
            {
                "id": tid,
                "category": target["category"],
                "route": target["route"],
                "sourceId": target["sourceId"],
                "pmid": sources[target["sourceId"]]["pmid"],
                "metric": target["metric"],
                "unit": target["unit"],
                "observed": observed,
                "dispersion": obs.get("dispersion"),
                "predicted": predicted,
                "predictedAt70Kg": float(pred["valueAt70Kg"]),
                "bodyWeightKgUsed": float(pred["bodyWeightKgUsed"]),
                "weightBasis": target["weightBasis"],
                "ratio": ratio,
                "foldError": fold,
                "within1_5x": fold is not None and fold <= 1.5 + 1e-12,
                "within2x": fold is not None and fold <= 2.0 + 1e-12,
                "acceptanceFactor": float(target["acceptanceFactor"]),
                "passed": passed,
                "knownGap": target.get("knownGap"),
                "shortNote": (target.get("notes") or "")[:260],
            }
        )

    if errors:
        print("Validation/harness errors:\n- " + "\n- ".join(errors), file=sys.stderr)
        return 1

    by_category: dict[str, Any] = {}
    for cat in sorted({r["category"] for r in rows}):
        by_category[cat] = aggregate([r for r in rows if r["category"] == cat])
    by_route: dict[str, Any] = {}
    for route in sorted({r["route"] for r in rows}):
        by_route[route] = aggregate([r for r in rows if r["route"] == route])
    aggregates = {
        "overall": aggregate(rows),
        "byCategory": by_category,
        "byRoute": by_route,
    }
    results = {
        "schemaVersion": 1,
        "frozenModelCommit": dataset["frozenModelCommit"],
        "frozenDate": dataset["frozenDate"],
        "evaluationNowH": dataset["evaluationNowH"],
        "evaluationNowIso": dataset["evaluationNowIso"],
        "parametersPolicy": dataset["parametersPolicy"],
        "weightPolicy": dataset["weightPolicy"],
        "targetCount": len(rows),
        "aggregates": aggregates,
        "knownGaps": dataset["knownGaps"],
        "conversionChecks": conversion_checks,
        "crossLanguageChecks": cross_checks,
        "targets": rows,
    }
    rows = _to_native(rows)
    aggregates = _to_native(aggregates)
    cross_checks = _to_native(cross_checks)
    conversion_checks = _to_native(conversion_checks)
    results = _to_native(results)
    results_path.parent.mkdir(parents=True, exist_ok=True)
    results_path.write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
    write_report(dataset, pred_doc, rows, aggregates, cross_checks, conversion_checks, report_path)

    acc_fails = [r["id"] for r in rows if not r["passed"]]
    print(
        f"PK/PD validation complete: {len(rows)} targets; overall median fold {aggregates['overall']['medianFoldError']}x; "
        f"within 1.5x {aggregates['overall']['within1_5xPct']}% / 2x {aggregates['overall']['within2xPct']}%; "
        f"{len(acc_fails)} targets outside predeclared band."
    )
    print(f"Wrote {results_path} and {report_path}")
    max_rel = max((c["relativeDiff"] for c in cross_checks), default=0.0)
    print(f"Cross-language: {len(cross_checks)}/{len(cross_checks)} matched tolerances (max rel diff {max_rel:.3e}); "
          f"{len(conversion_checks)} conversions checked.")
    if args.fail_on_accuracy and acc_fails:
        print("Accuracy failures (--fail-on-accuracy): " + ", ".join(acc_fails), file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
