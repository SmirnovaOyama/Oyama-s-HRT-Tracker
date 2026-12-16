#!/usr/bin/env python3
"""Validate PK/PD stress-test results and write the baseline accuracy plots/report.

Reads:
  - docs/validation/pk-stress-results.json  (TS stress runner output)
  - docs/validation/results.json            (PubMed literature-validation baseline)

Does:
  1. validates the stress JSON schema, deterministic seeds, mode/round/run
     counts, failure rates, runtime fields and provenance metadata; exits
     non-zero on schema errors or any stress failures,
  2. validates the baseline literature accuracy aggregates against its targets,
  3. writes four deterministic pure-SVG fold-error plots from the literature
     validation baseline targets (NOT the synthetic stress runs),
  4. writes docs/validation/pk-stress-report.md with fixed date strings only.

Uses only the Python standard library; no matplotlib/cairosvg or network access.
"""
from __future__ import annotations

import argparse
import html
import json
import math
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_STRESS = ROOT / "docs" / "validation" / "pk-stress-results.json"
DEFAULT_ACCURACY = ROOT / "docs" / "validation" / "results.json"
DEFAULT_REPORT = ROOT / "docs" / "validation" / "pk-stress-report.md"
DEFAULT_PLOTS_DIR = ROOT / "docs" / "validation" / "plots"

EXPECTED_MODES = ["transfem_pk", "transmasc_pk", "pd_feedback", "boundary_extremes"]
EXPECTED_ROUNDS = 10
EXPECTED_RUNS_PER_ROUND = 5000
EXPECTED_TOTAL_PER_MODE = 50000
EXPECTED_TOTAL_RUNS = 200000
EXPECTED_MASTER_SEED = 20261215
EXPECTED_DATE = "2026-12-15"
EXPECTED_MODEL_COMMIT = "c0a9669"
EXPECTED_BASE_BRANCH = "feat/pk-stress-test"
EXPECTED_BASE_COMMIT = "527820f"

CATEGORY_COLORS = {
    "E2_PK": "#2f6fb3",
    "T_PK": "#c45a2c",
    "CPA_PK": "#6a51a3",
    "PD": "#2e8b57",
}
CATEGORY_ORDER = ["E2_PK", "T_PK", "CPA_PK", "PD"]
TEXT_COLOR = "#1f2933"
MUTED_COLOR = "#52606d"
GRID_COLOR = "#e4e7eb"

# -----------------------------------------------------------------------------
# Stress JSON validation
# -----------------------------------------------------------------------------


def is_finite_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(float(value))


def check_finite_recursive(value: Any, path: str, errors: list[str]) -> None:
    if isinstance(value, dict):
        for key, item in value.items():
            check_finite_recursive(item, f"{path}.{key}", errors)
    elif isinstance(value, list):
        for idx, item in enumerate(value):
            check_finite_recursive(item, f"{path}[{idx}]", errors)
    elif isinstance(value, float) and not math.isfinite(value):
        errors.append(f"{path} is not finite: {value!r}")


def js_derive_round_seed(master_seed: int, mode: str, round_no: int) -> int:
    """Independent Python port of xmur3-based deriveRoundSeed in TS."""
    mask = 0xFFFFFFFF

    def imul32(a: int, b: int) -> int:
        return ((a & mask) * (b & mask)) & mask

    source = f"{master_seed}|{mode}|{round_no}"
    h = (1779033703 ^ len(source)) & mask
    for ch in source:
        h = imul32(h ^ ord(ch), 3432918353)
        h = ((h << 13) | (h >> 19)) & mask
    h = imul32(h ^ (h >> 16), 2246822507)
    h = imul32(h ^ (h >> 13), 3266489909)
    return (h ^ (h >> 16)) & mask


def validate_runtime_fields(obj: dict[str, Any], path: str, errors: list[str]) -> None:
    fields = ["durationMs", "meanMs", "p50Ms", "p95Ms", "p99Ms", "maxMs"]
    values: dict[str, float] = {}
    for field in fields:
        value = obj.get(field)
        if not is_finite_number(value) or float(value) < 0:
            errors.append(f"{path}.{field} must be finite and >= 0, got {value!r}")
        else:
            values[field] = float(value)
    if len(values) == len(fields):
        if values["p50Ms"] > values["p95Ms"] + 1e-9:
            errors.append(f"{path}: p50Ms > p95Ms")
        if values["p95Ms"] > values["p99Ms"] + 1e-9:
            errors.append(f"{path}: p95Ms > p99Ms")
        if values["p99Ms"] > values["maxMs"] + 1e-9:
            errors.append(f"{path}: p99Ms > maxMs")
        if values["meanMs"] > values["maxMs"] + 1e-6:
            errors.append(f"{path}: meanMs > maxMs")


def validate_stress_doc(doc: Any, smoke: bool) -> tuple[list[str], dict[str, Any]]:
    errors: list[str] = []
    info: dict[str, Any] = {}
    if not isinstance(doc, dict):
        return ["stress results root must be a JSON object"], info
    check_finite_recursive(doc, "root", errors)
    if doc.get("schemaVersion") != 1:
        errors.append(f"schemaVersion must be 1, got {doc.get('schemaVersion')!r}")
    if doc.get("generatedDate") != EXPECTED_DATE:
        errors.append(f"generatedDate must be fixed {EXPECTED_DATE!r}, got {doc.get('generatedDate')!r}")
    tool = doc.get("stressTool")
    if not isinstance(tool, dict) or tool.get("name") != "pk_stress_runner" or not isinstance(tool.get("version"), str):
        errors.append("stressTool must be {name: 'pk_stress_runner', version: string}")

    config = doc.get("config")
    if not isinstance(config, dict):
        errors.append("config must be an object")
        config = {}
    master_seed = config.get("masterSeed")
    rounds = config.get("rounds")
    runs_per_round = config.get("runsPerRound")
    modes = config.get("modes")
    if not isinstance(master_seed, int) or isinstance(master_seed, bool):
        errors.append(f"config.masterSeed must be an integer, got {master_seed!r}")
        master_seed_int = 0
    else:
        master_seed_int = master_seed
    if not isinstance(rounds, int) or rounds <= 0:
        errors.append(f"config.rounds must be a positive integer, got {rounds!r}")
        rounds_int = 0
    else:
        rounds_int = rounds
    if not isinstance(runs_per_round, int) or runs_per_round <= 0:
        errors.append(f"config.runsPerRound must be a positive integer, got {runs_per_round!r}")
        runs_int = 0
    else:
        runs_int = runs_per_round
    if not isinstance(modes, list) or not modes or any(not isinstance(m, str) for m in modes):
        errors.append("config.modes must be a non-empty string list")
        modes_list: list[str] = []
    else:
        modes_list = list(modes)
    if len(set(modes_list)) != len(modes_list):
        errors.append("config.modes contains duplicates")
    if any(m not in EXPECTED_MODES for m in modes_list):
        errors.append(f"config.modes contains unknown mode(s): {modes_list}")
    if config.get("frozenClock") is not True:
        errors.append("config.frozenClock must be true")
    if config.get("evaluationNowH") != 499260:
        errors.append(f"config.evaluationNowH must be 499260, got {config.get('evaluationNowH')!r}")
    if config.get("evaluationNowIso") != "2026-12-15T12:00:00Z":
        errors.append("config.evaluationNowIso must be 2026-12-15T12:00:00Z")
    if not smoke:
        if master_seed_int != EXPECTED_MASTER_SEED:
            errors.append(f"config.masterSeed must be {EXPECTED_MASTER_SEED} for full run, got {master_seed!r}")
        if rounds_int != EXPECTED_ROUNDS:
            errors.append(f"config.rounds must be {EXPECTED_ROUNDS} for full run, got {rounds!r}")
        if runs_int != EXPECTED_RUNS_PER_ROUND:
            errors.append(f"config.runsPerRound must be {EXPECTED_RUNS_PER_ROUND} for full run, got {runs_per_round!r}")
        if modes_list != EXPECTED_MODES:
            errors.append(f"config.modes must be {EXPECTED_MODES} for full run, got {modes_list}")

    prov = doc.get("modelProvenance")
    if not isinstance(prov, dict):
        errors.append("modelProvenance must be an object")
        prov = {}
    if prov.get("frozenModelCommit") != EXPECTED_MODEL_COMMIT:
        errors.append(f"modelProvenance.frozenModelCommit must be {EXPECTED_MODEL_COMMIT}")
    if prov.get("modelFixCommit") != EXPECTED_MODEL_COMMIT:
        errors.append(f"modelProvenance.modelFixCommit must be {EXPECTED_MODEL_COMMIT}")
    if prov.get("baseBranch") != EXPECTED_BASE_BRANCH:
        errors.append(f"modelProvenance.baseBranch must be {EXPECTED_BASE_BRANCH}")
    if prov.get("baseCommit") != EXPECTED_BASE_COMMIT:
        errors.append(f"modelProvenance.baseCommit must be {EXPECTED_BASE_COMMIT}")
    for key in ("parameterOverrides", "calibrationApplied", "tuningApplied"):
        if prov.get(key) is not False:
            errors.append(f"modelProvenance.{key} must be false (no tuning/overrides)")
    if not isinstance(prov.get("parametersPolicy"), str) or "no overrides" not in prov["parametersPolicy"].lower():
        errors.append("modelProvenance.parametersPolicy must document no overrides/no tuning")

    criteria = doc.get("criteria")
    if not isinstance(criteria, dict):
        errors.append("criteria must be an object")
        criteria = {}
    if not isinstance(criteria.get("common"), list) or not criteria["common"]:
        errors.append("criteria.common must be a non-empty list")
    criteria_modes = criteria.get("modes")
    if not isinstance(criteria_modes, dict):
        errors.append("criteria.modes must be an object")
        criteria_modes = {}
    for mode in modes_list:
        if not isinstance(criteria_modes.get(mode), list) or not criteria_modes[mode]:
            errors.append(f"criteria.modes.{mode} must be a non-empty list")

    modes_doc = doc.get("modes")
    if not isinstance(modes_doc, dict):
        errors.append("modes must be an object")
        modes_doc = {}
    if set(modes_doc.keys()) != set(modes_list):
        errors.append(f"modes keys {sorted(modes_doc.keys())} must match config.modes {sorted(modes_list)}")

    seen_seeds: set[int] = set()
    total_mode_runs = 0
    total_mode_failures = 0
    total_mode_duration = 0.0
    all_round_durations: list[float] = []
    for mode in modes_list:
        mode_obj = modes_doc.get(mode)
        base = f"modes.{mode}"
        if not isinstance(mode_obj, dict):
            errors.append(f"{base} must be an object")
            continue
        if not isinstance(mode_obj.get("description"), str) or not mode_obj["description"]:
            errors.append(f"{base}.description must be non-empty")
        rounds_list = mode_obj.get("rounds")
        if not isinstance(rounds_list, list):
            errors.append(f"{base}.rounds must be a list")
            rounds_list = []
        if rounds_int and len(rounds_list) != rounds_int:
            errors.append(f"{base}.rounds length {len(rounds_list)} != config.rounds {rounds_int}")
        mode_runs = 0
        mode_failures = 0
        mode_duration = 0.0
        round_numbers: list[int] = []
        for idx, rnd in enumerate(rounds_list):
            rbase = f"{base}.rounds[{idx}]"
            if not isinstance(rnd, dict):
                errors.append(f"{rbase} must be an object")
                continue
            round_no = rnd.get("round")
            if not isinstance(round_no, int) or isinstance(round_no, bool):
                errors.append(f"{rbase}.round must be an integer")
            else:
                round_numbers.append(round_no)
            seed = rnd.get("seed")
            if not isinstance(seed, int) or isinstance(seed, bool):
                errors.append(f"{rbase}.seed must be an integer")
            else:
                if seed in seen_seeds:
                    errors.append(f"{rbase}.seed {seed} is not unique")
                seen_seeds.add(seed)
                if rounds_int and isinstance(round_no, int):
                    expected_seed = js_derive_round_seed(master_seed_int, mode, round_no)
                    if seed != expected_seed:
                        errors.append(f"{rbase}.seed {seed} != deterministic seed {expected_seed}")
            runs = rnd.get("runs")
            failures = rnd.get("failures")
            rate = rnd.get("failureRate")
            if not isinstance(runs, int) or runs <= 0:
                errors.append(f"{rbase}.runs must be a positive integer, got {runs!r}")
                runs_val = 0
            else:
                runs_val = runs
                if runs_int and runs_val != runs_int:
                    errors.append(f"{rbase}.runs {runs_val} != config.runsPerRound {runs_int}")
            if not isinstance(failures, int) or failures < 0:
                errors.append(f"{rbase}.failures must be a non-negative integer, got {failures!r}")
                failures_val = 0
            else:
                failures_val = failures
                if runs_val and failures_val > runs_val:
                    errors.append(f"{rbase}.failures {failures_val} > runs {runs_val}")
            if not is_finite_number(rate):
                errors.append(f"{rbase}.failureRate must be finite")
            elif runs_val:
                expected_rate = failures_val / runs_val
                if not math.isclose(float(rate), expected_rate, rel_tol=1e-9, abs_tol=1e-12):
                    errors.append(f"{rbase}.failureRate {rate!r} != failures/runs {expected_rate!r}")
            validate_runtime_fields(rnd, rbase, errors)
            mode_runs += runs_val
            mode_failures += failures_val
            if is_finite_number(rnd.get("durationMs")):
                mode_duration += float(rnd["durationMs"])
                all_round_durations.append(float(rnd["durationMs"]))
        if round_numbers != list(range(1, len(rounds_list) + 1)):
            errors.append(f"{base}.rounds must be numbered 1..{len(rounds_list)} in order")
        totals = mode_obj.get("totals")
        if not isinstance(totals, dict):
            errors.append(f"{base}.totals must be an object")
            totals = {}
        if totals.get("runs") != mode_runs:
            errors.append(f"{base}.totals.runs {totals.get('runs')!r} != sum of rounds {mode_runs}")
        if totals.get("failures") != mode_failures:
            errors.append(f"{base}.totals.failures {totals.get('failures')!r} != sum of rounds {mode_failures}")
        if not is_finite_number(totals.get("failureRate")) or not math.isclose(
            float(totals.get("failureRate", -1)),
            mode_failures / mode_runs if mode_runs else 0.0,
            rel_tol=1e-9,
            abs_tol=1e-12,
        ):
            errors.append(f"{base}.totals.failureRate is inconsistent")
        validate_runtime_fields(totals, f"{base}.totals", errors)
        if is_finite_number(totals.get("durationMs")) and abs(float(totals["durationMs"]) - mode_duration) > 0.02 + 0.0005 * len(rounds_list):
            errors.append(f"{base}.totals.durationMs {totals.get('durationMs')} != sum of rounds {mode_duration}")
        if not smoke:
            if mode_runs != EXPECTED_TOTAL_PER_MODE:
                errors.append(f"{base} total runs {mode_runs} != {EXPECTED_TOTAL_PER_MODE}")
            if mode_failures != 0:
                errors.append(f"{base} has {mode_failures} stress failures (full run requires 0)")
        samples = mode_obj.get("failureSamples")
        if not isinstance(samples, list):
            errors.append(f"{base}.failureSamples must be a list")
            samples = []
        if mode_failures == 0 and samples:
            errors.append(f"{base}.failureSamples must be empty when failures=0")
        if mode_failures > 0 and not samples:
            errors.append(f"{base}.failureSamples must include failure details when failures>0")
        for sidx, sample in enumerate(samples):
            if not isinstance(sample, dict):
                errors.append(f"{base}.failureSamples[{sidx}] must be an object")
                continue
            for key in ("mode", "round", "runIndex", "seed", "check", "error", "case"):
                if key not in sample:
                    errors.append(f"{base}.failureSamples[{sidx}] missing {key}")
            if sample.get("mode") != mode:
                errors.append(f"{base}.failureSamples[{sidx}].mode mismatch")
        total_mode_runs += mode_runs
        total_mode_failures += mode_failures
        total_mode_duration += mode_duration

    totals = doc.get("totals")
    if not isinstance(totals, dict):
        errors.append("totals must be an object")
        totals = {}
    if totals.get("runs") != total_mode_runs:
        errors.append(f"totals.runs {totals.get('runs')!r} != sum of modes {total_mode_runs}")
    if totals.get("failures") != total_mode_failures:
        errors.append(f"totals.failures {totals.get('failures')!r} != sum of modes {total_mode_failures}")
    if not is_finite_number(totals.get("failureRate")) or not math.isclose(
        float(totals.get("failureRate", -1)),
        total_mode_failures / total_mode_runs if total_mode_runs else 0.0,
        rel_tol=1e-9,
        abs_tol=1e-12,
    ):
        errors.append("totals.failureRate is inconsistent")
    validate_runtime_fields(totals, "totals", errors)
    if is_finite_number(totals.get("durationMs")) and abs(float(totals["durationMs"]) - total_mode_duration) > 0.05 + 0.001 * max(1, len(modes_list)):
        errors.append(f"totals.durationMs {totals.get('durationMs')} != sum of mode durations {total_mode_duration}")
    if not smoke:
        if total_mode_runs != EXPECTED_TOTAL_RUNS:
            errors.append(f"total runs {total_mode_runs} != {EXPECTED_TOTAL_RUNS}")
        if total_mode_failures != 0:
            errors.append(f"total stress failures {total_mode_failures} != 0")
    top_samples = doc.get("failureSamples")
    if not isinstance(top_samples, list):
        errors.append("failureSamples must be a list")
        top_samples = []
    if total_mode_failures == 0 and top_samples:
        errors.append("top-level failureSamples must be empty when failures=0")
    if total_mode_failures > 0 and not top_samples:
        errors.append("top-level failureSamples must include details when failures>0")

    runtime_summary = doc.get("runtimeSummary")
    if not isinstance(runtime_summary, dict):
        errors.append("runtimeSummary must be an object")
        runtime_summary = {}
    for key in ("totalDurationMs", "wallDurationMs"):
        if not is_finite_number(runtime_summary.get(key)) or float(runtime_summary[key]) < 0:
            errors.append(f"runtimeSummary.{key} must be finite and >= 0")
    by_mode = runtime_summary.get("byMode")
    if not isinstance(by_mode, dict) or set(by_mode.keys()) != set(modes_list):
        errors.append("runtimeSummary.byMode must have one entry per mode")
    else:
        for mode, item in by_mode.items():
            if not isinstance(item, dict):
                errors.append(f"runtimeSummary.byMode.{mode} must be an object")
            else:
                validate_runtime_fields(item, f"runtimeSummary.byMode.{mode}", errors)
                for field in ("durationMs", "meanMs", "p50Ms", "p95Ms", "p99Ms", "maxMs"):
                    if field not in item:
                        errors.append(f"runtimeSummary.byMode.{mode} missing {field}")
    if runtime_summary.get("roundsPerMode") != rounds_int:
        errors.append("runtimeSummary.roundsPerMode mismatch")
    if runtime_summary.get("runsPerRound") != runs_int:
        errors.append("runtimeSummary.runsPerRound mismatch")
    if runtime_summary.get("totalRuns") != total_mode_runs:
        errors.append("runtimeSummary.totalRuns mismatch")
    slowest = runtime_summary.get("slowestRound")
    if slowest is not None and slowest is not False:
        if not isinstance(slowest, dict) or not is_finite_number(slowest.get("durationMs")):
            errors.append("runtimeSummary.slowestRound is invalid")
        elif slowest.get("mode") not in modes_list or not isinstance(slowest.get("round"), int):
            errors.append("runtimeSummary.slowestRound mode/round invalid")

    info = {
        "masterSeed": master_seed_int,
        "rounds": rounds_int,
        "runsPerRound": runs_int,
        "modes": modes_list,
        "totalRuns": total_mode_runs,
        "totalFailures": total_mode_failures,
        "seedsUnique": len(seen_seeds),
    }
    return errors, info


# -----------------------------------------------------------------------------
# Baseline accuracy loading / validation
# -----------------------------------------------------------------------------


def quantile(values: list[float], q: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    if len(ordered) == 1:
        return float(ordered[0])
    idx = (len(ordered) - 1) * q
    lo = int(math.floor(idx))
    hi = int(math.ceil(idx))
    if lo == hi:
        return float(ordered[lo])
    frac = idx - lo
    return float(ordered[lo] + (ordered[hi] - ordered[lo]) * frac)


def median(values: list[float]) -> float:
    return quantile(values, 0.5)


def known_gap_ids(rows: list[dict[str, Any]]) -> list[str]:
    return sorted({str(row["knownGap"]) for row in rows if row.get("knownGap")})


def join_with_and(items: list[str]) -> str:
    if not items:
        return ""
    if len(items) == 1:
        return items[0]
    return ", ".join(items[:-1]) + " and " + items[-1]


def load_and_validate_accuracy(path: Path) -> tuple[dict[str, Any], list[dict[str, Any]], dict[str, Any]]:
    doc = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(doc, dict) or doc.get("schemaVersion") != 1:
        raise ValueError("accuracy results schemaVersion must be 1")
    targets = doc.get("targets")
    if not isinstance(targets, list) or not targets:
        raise ValueError("accuracy results targets missing/empty")
    if doc.get("targetCount") != len(targets):
        raise ValueError("accuracy targetCount does not match targets length")
    rows: list[dict[str, Any]] = []
    seen: set[str] = set()
    for idx, target in enumerate(targets):
        if not isinstance(target, dict):
            raise ValueError(f"accuracy target[{idx}] is not an object")
        tid = target.get("id")
        if not isinstance(tid, str) or not tid:
            raise ValueError(f"accuracy target[{idx}] missing id")
        if tid in seen:
            raise ValueError(f"duplicate accuracy target id {tid}")
        seen.add(tid)
        observed = target.get("observed")
        predicted = target.get("predicted")
        if not is_finite_number(observed) or float(observed) <= 0:
            raise ValueError(f"{tid}: observed must be finite > 0")
        if not is_finite_number(predicted) or float(predicted) <= 0:
            raise ValueError(f"{tid}: predicted must be finite > 0")
        obs_f = float(observed)
        pred_f = float(predicted)
        ratio = pred_f / obs_f
        fold = max(ratio, 1.0 / ratio)
        if is_finite_number(target.get("foldError")):
            if not math.isclose(fold, float(target["foldError"]), rel_tol=1e-6, abs_tol=1e-9):
                raise ValueError(f"{tid}: foldError inconsistent with predicted/observed")
        row = {
            "id": tid,
            "category": str(target.get("category", "unknown")),
            "route": str(target.get("route", "unknown")),
            "metric": str(target.get("metric", "")),
            "unit": str(target.get("unit", "")),
            "observed": obs_f,
            "predicted": pred_f,
            "ratio": ratio,
            "foldError": fold,
            "signedLog2": math.log2(ratio),
            "passed": bool(target.get("passed")),
            "acceptanceFactor": float(target.get("acceptanceFactor", 1.5)),
            "knownGap": target.get("knownGap"),
            "pmid": target.get("pmid"),
        }
        rows.append(row)
    folds = [r["foldError"] for r in rows]
    passed = sum(1 for r in rows if r["passed"])
    computed = {
        "n": len(rows),
        "medianFoldError": median(folds),
        "within1_5xPct": 100.0 * sum(1 for f in folds if f <= 1.5 + 1e-12) / len(folds),
        "within2xPct": 100.0 * sum(1 for f in folds if f <= 2.0 + 1e-12) / len(folds),
        "passCount": passed,
        "passPct": 100.0 * passed / len(rows),
        "outsideCount": len(rows) - passed,
    }
    aggregates = doc.get("aggregates")
    if isinstance(aggregates, dict) and isinstance(aggregates.get("overall"), dict):
        overall = aggregates["overall"]
        checks = [
            ("n", computed["n"], 0),
            ("medianFoldError", computed["medianFoldError"], 1e-4),
            ("within1_5xPct", computed["within1_5xPct"], 0.06),
            ("within2xPct", computed["within2xPct"], 0.06),
            ("passCount", computed["passCount"], 0),
        ]
        for key, expected, tol in checks:
            actual = overall.get(key)
            if not is_finite_number(actual) or abs(float(actual) - expected) > tol:
                raise ValueError(f"accuracy aggregate overall.{key}={actual!r} inconsistent with targets ({expected!r})")
    return doc, rows, computed


# -----------------------------------------------------------------------------
# Pure SVG plotting helpers
# -----------------------------------------------------------------------------


def esc(value: Any) -> str:
    return html.escape(str(value), quote=True)


def fmt_num(value: float, digits: int = 2) -> str:
    if value == 0:
        return "0"
    if abs(value) >= 1000:
        return f"{value:.0f}"
    if abs(value) >= 10:
        return f"{value:.1f}"
    return f"{value:.{digits}f}".rstrip("0").rstrip(".")


def svg_document(width: int, height: int, title: str, desc: str, body: list[str]) -> str:
    style = """
    text { font-family: 'DejaVu Sans', Arial, Helvetica, sans-serif; fill: #1f2933; }
    .title { font-size: 22px; font-weight: 700; }
    .subtitle { font-size: 12.5px; fill: #52606d; }
    .axis-label { font-size: 13px; font-weight: 600; fill: #334e68; }
    .tick-label { font-size: 11px; fill: #52606d; }
    .small { font-size: 10.5px; fill: #52606d; }
    .legend { font-size: 11.5px; fill: #334e68; }
    .grid { stroke: #e4e7eb; stroke-width: 1; }
    .axis { stroke: #52606d; stroke-width: 1.2; }
    """
    parts = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
            f'viewBox="0 0 {width} {height}" role="img" aria-labelledby="plot-title plot-desc">'
        ),
        f'<title id="plot-title">{esc(title)}</title>',
        f'<desc id="plot-desc">{esc(desc)}</desc>',
        f"<style>{style}</style>",
        f'<rect x="0" y="0" width="{width}" height="{height}" fill="#ffffff"/>',
    ]
    parts.extend(body)
    parts.append("</svg>")
    return "\n".join(parts) + "\n"


def svg_text(
    x: float,
    y: float,
    text: str,
    size: float = 12,
    anchor: str = "start",
    weight: str = "normal",
    fill: str = TEXT_COLOR,
    extra: str = "",
) -> str:
    return (
        f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size:g}" text-anchor="{anchor}" '
        f'font-weight="{weight}" fill="{fill}"{extra}>{esc(text)}</text>'
    )


def svg_line(x1: float, y1: float, x2: float, y2: float, stroke: str, width: float = 1.0, dash: str = "", opacity: float = 1.0) -> str:
    dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
    return (
        f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" '
        f'stroke="{stroke}" stroke-width="{width:g}"{dash_attr} opacity="{opacity:g}"/>'
    )


def svg_rect(x: float, y: float, w: float, h: float, fill: str, stroke: str = "none", stroke_width: float = 0, rx: float = 0, opacity: float = 1.0, extra: str = "") -> str:
    return (
        f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" '
        f'stroke="{stroke}" stroke-width="{stroke_width:g}" rx="{rx:g}" opacity="{opacity:g}"{extra}/>'
    )


def svg_circle(cx: float, cy: float, r: float, fill: str, stroke: str = "none", stroke_width: float = 0, opacity: float = 1.0) -> str:
    return (
        f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:g}" fill="{fill}" stroke="{stroke}" '
        f'stroke-width="{stroke_width:g}" opacity="{opacity:g}"/>'
    )


def svg_polygon(points: list[tuple[float, float]], fill: str, opacity: float = 1.0, stroke: str = "none", stroke_width: float = 0) -> str:
    pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in points)
    return f'<polygon points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="{stroke_width:g}" opacity="{opacity:g}"/>'


def category_legend(
    x: float,
    y: float,
    categories: list[str],
    counts: dict[str, int] | None = None,
    swatch: int = 11,
    gap: int = 105,
    per_row: int = 4,
) -> tuple[list[str], float]:
    parts: list[str] = []
    for idx, cat in enumerate(categories):
        row = idx // per_row
        col = idx % per_row
        cx = x + col * gap
        cy = y + row * 20
        color = CATEGORY_COLORS.get(cat, "#64748b")
        parts.append(svg_rect(cx, cy - swatch + 2, swatch, swatch, color, rx=2))
        label = cat if counts is None else f"{cat} (n={counts.get(cat, 0)})"
        parts.append(svg_text(cx + swatch + 6, cy, label, size=11.5, fill="#334e68"))
    height = ((len(categories) + per_row - 1) // per_row) * 20
    return parts, height


# -----------------------------------------------------------------------------
# Plot 1: signed log2 fold-error waterfall
# -----------------------------------------------------------------------------


def plot_waterfall(rows: list[dict[str, Any]], dest: Path) -> None:
    ordered = sorted(rows, key=lambda r: (-r["signedLog2"], r["id"]))
    known_gaps = known_gap_ids(rows)
    if len(known_gaps) > 1:
        known_gaps_note = f"known gaps {join_with_and(known_gaps)} are labelled explicitly"
    elif known_gaps:
        known_gaps_note = f"known gap {known_gaps[0]} is labelled explicitly"
    else:
        known_gaps_note = "no tracked known gaps are flagged"
    width = 1500
    height = 1140
    left = 400
    right = 90
    top = 138
    bottom = 132
    plot_w = width - left - right
    plot_h = height - top - bottom
    row_h = plot_h / len(ordered)
    bar_h = min(14.0, row_h * 0.68)
    x_min, x_max = -4.5, 6.0

    def map_x(value: float) -> float:
        return left + (value - x_min) / (x_max - x_min) * plot_w

    body: list[str] = []
    body.append(svg_text(32, 36, "Baseline literature accuracy: signed log2 fold-error waterfall", size=22, weight="700"))
    body.append(
        svg_text(
            32,
            58,
            f"{len(rows)} PubMed-validated targets; fold = max(predicted/observed, observed/predicted); "
            "positive = overprediction, negative = underprediction",
            size=12.5,
            fill=MUTED_COLOR,
        )
    )
    categories = [c for c in CATEGORY_ORDER if any(r["category"] == c for r in ordered)]
    counts = {c: sum(1 for r in ordered if r["category"] == c) for c in categories}
    legend_parts, _ = category_legend(32, 86, categories, counts, swatch=11, gap=145, per_row=4)
    body.extend(legend_parts)

    # Guide lines and band.
    band_left = map_x(-math.log2(1.5))
    band_right = map_x(math.log2(1.5))
    body.append(svg_rect(band_left, top, band_right - band_left, plot_h, "#e8f5e9", opacity=0.55))
    for factor, dash, color, width_line in (
        (1.5, "6,4", "#047857", 1.3),
        (2.0, "2,4", "#b45309", 1.3),
    ):
        for sign in (-1, 1):
            gx = map_x(sign * math.log2(factor))
            body.append(svg_line(gx, top, gx, top + plot_h, color, width_line, dash, 0.9))
    body.append(svg_line(map_x(0), top, map_x(0), top + plot_h, "#334e68", 1.4))
    for tick in range(-4, 7):
        tx = map_x(float(tick))
        body.append(svg_line(tx, top, tx, top + plot_h, GRID_COLOR, 0.8, "", 0.75))
        fold_ticks = {-4: "1/16", -3: "1/8", -2: "1/4", -1: "1/2", 0: "1", 1: "2", 2: "4", 3: "8", 4: "16", 5: "32", 6: "64"}
        body.append(svg_text(tx, top + plot_h + 18, str(tick), size=11, anchor="middle", fill=MUTED_COLOR))
        body.append(svg_text(tx, top + plot_h + 33, f"{fold_ticks[tick]}x", size=10, anchor="middle", fill=MUTED_COLOR))
    body.append(svg_text(left + plot_w / 2, top + plot_h + 74, "Signed log2 fold error = log2(predicted / observed)", size=13, anchor="middle", weight="600", fill="#334e68"))
    # Guide labels at top.
    body.append(svg_text(map_x(-math.log2(2)) - 4, top - 8, "2x under", size=10, anchor="end", fill="#b45309"))
    body.append(svg_text(map_x(-math.log2(1.5)) - 4, top - 8, "1.5x", size=10, anchor="end", fill="#047857"))
    body.append(svg_text(map_x(math.log2(1.5)) + 4, top - 8, "1.5x", size=10, anchor="start", fill="#047857"))
    body.append(svg_text(map_x(math.log2(2)) + 4, top - 8, "2x over", size=10, anchor="start", fill="#b45309"))

    for idx, row in enumerate(ordered):
        y_center = top + (idx + 0.5) * row_h
        if idx % 2 == 0:
            body.append(svg_rect(left, y_center - row_h / 2, plot_w, row_h, "#f8fafc", opacity=0.8))
        value = row["signedLog2"]
        x0 = map_x(0)
        x1 = map_x(value)
        bx = min(x0, x1)
        bw = max(1.0, abs(x1 - x0))
        color = CATEGORY_COLORS.get(row["category"], "#64748b")
        body.append(svg_rect(bx, y_center - bar_h / 2, bw, bar_h, color, stroke="none", rx=1.5))
        label_color = "#9b1c1c" if not row["passed"] else TEXT_COLOR
        label = f"{row['id']}"
        if row["knownGap"]:
            label = f"{row['id']}  [{row['knownGap']}]"
        body.append(svg_text(left - 10, y_center + 4, label, size=10.5, anchor="end", fill=label_color))
        fold_txt = f"{row['foldError']:.2f}x"
        if value >= 0:
            body.append(svg_text(x1 + 5, y_center + 4, fold_txt, size=10, anchor="start", fill=label_color))
        else:
            body.append(svg_text(x1 - 5, y_center + 4, fold_txt, size=10, anchor="end", fill=label_color))
    body.append(
        svg_text(
            32,
            height - 22,
            "Bars sorted descending by signed log2 fold error. Red labels mark targets outside the predeclared acceptance band "
            f"({known_gaps_note}).",
            size=10.5,
            fill=MUTED_COLOR,
        )
    )
    dest.write_text(
        svg_document(
            width,
            height,
            "Baseline accuracy signed log2 fold-error waterfall",
            f"Per-target signed log2 fold error for {len(rows)} literature validation targets, sorted descending, with 1.5x and 2x guide lines.",
            body,
        ),
        encoding="utf-8",
    )


# -----------------------------------------------------------------------------
# Plot 2: distribution of log fold error
# -----------------------------------------------------------------------------


def plot_density(rows: list[dict[str, Any]], overall: dict[str, Any], dest: Path) -> None:
    width = 1220
    height = 820
    left = 84
    right = 52
    top = 132
    bottom = 158
    plot_w = width - left - right
    plot_h = height - top - bottom
    x_min, x_max = -4.0, 5.5
    bin_w = 0.5
    n_bins = int(round((x_max - x_min) / bin_w))
    counts: dict[tuple[int, str], int] = defaultdict(int)
    for row in rows:
        value = row["signedLog2"]
        if value < x_min or value >= x_max:
            continue
        bin_idx = min(n_bins - 1, int((value - x_min) / bin_w))
        counts[(bin_idx, row["category"])] += 1
    max_bin = max((sum(counts[(i, c)] for c in CATEGORY_ORDER) for i in range(n_bins)), default=1)
    y_max = max(2, int(math.ceil(max_bin * 1.2 / 2.0) * 2))

    def map_x(value: float) -> float:
        return left + (value - x_min) / (x_max - x_min) * plot_w

    def map_y(count: float) -> float:
        return top + plot_h - (count / y_max) * plot_h

    body: list[str] = []
    body.append(svg_text(32, 36, "Baseline literature accuracy: distribution of log fold error", size=22, weight="700"))
    body.append(
        svg_text(
            32,
            58,
            f"Signed log2(predicted / observed) across all {len(rows)} targets, stacked by category; 1.5x and 2x boundaries shown",
            size=12.5,
            fill=MUTED_COLOR,
        )
    )
    categories = [c for c in CATEGORY_ORDER if any(r["category"] == c for r in rows)]
    cat_counts = {c: sum(1 for r in rows if r["category"] == c) for c in categories}
    legend_parts, _ = category_legend(32, 86, categories, cat_counts, swatch=11, gap=125, per_row=4)
    body.extend(legend_parts)

    # Grid and y ticks.
    for i in range(0, y_max + 1, max(1, y_max // 5)):
        y = map_y(float(i))
        body.append(svg_line(left, y, left + plot_w, y, GRID_COLOR, 0.9))
        body.append(svg_text(left - 10, y + 4, str(i), size=11, anchor="end", fill=MUTED_COLOR))
    body.append(svg_line(left, top, left, top + plot_h, "#52606d", 1.2))
    body.append(svg_line(left, top + plot_h, left + plot_w, top + plot_h, "#52606d", 1.2))
    body.append(svg_text(left - 55, top + plot_h / 2, "Target count (stacked)", size=13, anchor="middle", weight="600", fill="#334e68", extra=f' transform="rotate(-90 {left - 55:.1f} {top + plot_h / 2:.1f})"'))

    # Stacked bars.
    for i in range(n_bins):
        x0 = map_x(x_min + i * bin_w) + 1.5
        x1 = map_x(x_min + (i + 1) * bin_w) - 1.5
        cumulative = 0
        for cat in categories:
            count = counts.get((i, cat), 0)
            if count <= 0:
                continue
            y_bottom = map_y(cumulative)
            y_top = map_y(cumulative + count)
            body.append(svg_rect(x0, y_top, x1 - x0, y_bottom - y_top, CATEGORY_COLORS[cat], opacity=0.92))
            cumulative += count
    # Shape outline of overall histogram.
    outline_pts: list[tuple[float, float]] = []
    for i in range(n_bins):
        total = sum(counts[(i, c)] for c in categories)
        x0 = map_x(x_min + i * bin_w)
        x1 = map_x(x_min + (i + 1) * bin_w)
        outline_pts.append((x0, map_y(0)))
        outline_pts.append((x0, map_y(total)))
        outline_pts.append((x1, map_y(total)))
        outline_pts.append((x1, map_y(0)))
    if outline_pts:
        pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in outline_pts)
        body.append(f'<polyline points="{pts}" fill="none" stroke="#334e68" stroke-width="1.1" opacity="0.55"/>')

    # Guide lines.
    guides = [
        (0.0, "#334e68", "1.5", "solid"),
        (-math.log2(1.5), "#047857", "1.2", "6,4"),
        (math.log2(1.5), "#047857", "1.2", "6,4"),
        (-1.0, "#b45309", "1.1", "2,4"),
        (1.0, "#b45309", "1.1", "2,4"),
    ]
    for value, color, width_line, dash in guides:
        gx = map_x(value)
        body.append(svg_line(gx, top, gx, top + plot_h, color, float(width_line), "" if dash == "solid" else dash, 0.9))
    # X ticks: signed log2 and fold factor.
    fold_labels = {
        -4: "1/16x",
        -3: "1/8x",
        -2: "1/4x",
        -1: "1/2x",
        0: "1x",
        1: "2x",
        2: "4x",
        3: "8x",
        4: "16x",
        5: "32x",
    }
    for tick in range(-4, 6):
        tx = map_x(float(tick))
        body.append(svg_line(tx, top + plot_h, tx, top + plot_h + 5, "#52606d", 1.0))
        body.append(svg_text(tx, top + plot_h + 20, str(tick), size=11, anchor="middle", fill=MUTED_COLOR))
        body.append(svg_text(tx, top + plot_h + 35, fold_labels[tick], size=10, anchor="middle", fill=MUTED_COLOR))
    body.append(svg_text(left + plot_w / 2, height - 66, "Signed log2 fold error = log2(predicted / observed)", size=13, anchor="middle", weight="600", fill="#334e68"))

    # Rug marks.
    rug_y = top + plot_h - 5
    for row in rows:
        value = row["signedLog2"]
        if x_min <= value <= x_max:
            rx = map_x(value)
            body.append(svg_line(rx, rug_y, rx, rug_y + 8, CATEGORY_COLORS.get(row["category"], "#64748b"), 1.8, "", 0.75))

    # Annotation box.
    box_x = left + plot_w - 248
    box_y = top + 12
    box_w = 232
    box_h = 118
    body.append(svg_rect(box_x, box_y, box_w, box_h, "#ffffff", "#cbd5e1", 1.0, rx=6, opacity=0.96))
    body.append(svg_text(box_x + 12, box_y + 22, "Baseline accuracy", size=12, weight="700", fill="#334e68"))
    lines = [
        f"n = {overall['n']} targets",
        f"median fold error = {overall['medianFoldError']:.4f}x",
        f"{overall['passCount']}/{overall['n']} pass predeclared band",
        f"within 1.5x = {overall['within1_5xPct']:.1f}%",
        f"within 2x = {overall['within2xPct']:.1f}%",
    ]
    for idx, line in enumerate(lines):
        body.append(svg_text(box_x + 12, box_y + 42 + idx * 15, line, size=10.5, fill=TEXT_COLOR))
    body.append(
        svg_text(
            32,
            height - 22,
            "Guide lines: zero error (solid), ±1.5x (green dashed, ±0.585 log2), ±2x (amber dotted, ±1 log2). "
            "Rug marks at bottom show individual targets.",
            size=10.5,
            fill=MUTED_COLOR,
        )
    )
    dest.write_text(
        svg_document(
            width,
            height,
            "Baseline accuracy log fold-error distribution",
            f"Stacked histogram of signed log2 fold error for {len(rows)} literature validation targets with 1.5x and 2x boundaries and median fold annotation.",
            body,
        ),
        encoding="utf-8",
    )


# -----------------------------------------------------------------------------
# Plot 3: box plots by route
# -----------------------------------------------------------------------------


def plot_box(rows: list[dict[str, Any]], dest: Path) -> None:
    groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in rows:
        groups[row["route"]].append(row)
    ordered_names = sorted(groups.keys(), key=lambda name: (-len(groups[name]), name))
    width = 1280
    height = 820
    left = 96
    right = 46
    top = 126
    bottom = 128
    plot_w = width - left - right
    plot_h = height - top - bottom
    max_fold = max(r["foldError"] for r in rows)
    if max_fold <= 40:
        y_max = 40.0
    else:
        y_max = 10 ** math.ceil(math.log10(max_fold * 1.1))
    y_min = 1.0

    def map_y(value: float) -> float:
        log_value = math.log10(max(y_min, value))
        log_min = math.log10(y_min)
        log_max = math.log10(y_max)
        return top + plot_h - (log_value - log_min) / (log_max - log_min) * plot_h

    body: list[str] = []
    body.append(svg_text(32, 36, "Baseline literature accuracy: fold-error box plots by route", size=22, weight="700"))
    body.append(
        svg_text(
            32,
            58,
            "Tukey boxes over fold error (log y-axis): median, IQR, 1.5×IQR whiskers, outliers and n per route; points coloured by category",
            size=12.5,
            fill=MUTED_COLOR,
        )
    )
    categories = [c for c in CATEGORY_ORDER if any(r["category"] == c for r in rows)]
    cat_counts = {c: sum(1 for r in rows if r["category"] == c) for c in categories}
    legend_parts, _ = category_legend(32, 86, categories, cat_counts, swatch=11, gap=125, per_row=4)
    body.extend(legend_parts)

    y_ticks = [1.0, 1.25, 1.5, 2.0, 3.0, 5.0, 10.0, 20.0, 30.0, 40.0]
    y_ticks = [tick for tick in y_ticks if tick <= y_max]
    if y_max not in y_ticks:
        y_ticks.append(y_max)
    for tick in y_ticks:
        y = map_y(tick)
        body.append(svg_line(left, y, left + plot_w, y, GRID_COLOR, 0.9))
        label = f"{tick:g}x"
        body.append(svg_text(left - 10, y + 4, label, size=11, anchor="end", fill=MUTED_COLOR))
    body.append(svg_line(left, top, left, top + plot_h, "#52606d", 1.2))
    body.append(svg_line(left, top + plot_h, left + plot_w, top + plot_h, "#52606d", 1.2))
    body.append(svg_text(left - 58, top + plot_h / 2, "Fold error (log scale)", size=13, anchor="middle", weight="600", fill="#334e68", extra=f' transform="rotate(-90 {left - 58:.1f} {top + plot_h / 2:.1f})"'))

    # Acceptance guide lines.
    for value, label, color, dash in ((1.5, "1.5x", "#047857", "6,4"), (2.0, "2x", "#b45309", "2,4")):
        y = map_y(value)
        body.append(svg_line(left, y, left + plot_w, y, color, 1.2, dash, 0.85))
        body.append(svg_text(left + plot_w - 4, y - 5, label, size=10, anchor="end", fill=color))

    slot = plot_w / len(ordered_names)
    box_w = min(54.0, slot * 0.44)
    for g_idx, name in enumerate(ordered_names):
        members = groups[name]
        center_x = left + (g_idx + 0.5) * slot
        values = sorted(m["foldError"] for m in members)
        q1 = quantile(values, 0.25)
        med = quantile(values, 0.5)
        q3 = quantile(values, 0.75)
        iqr = q3 - q1
        lower_fence = q1 - 1.5 * iqr
        upper_fence = q3 + 1.5 * iqr
        inliers = [v for v in values if lower_fence <= v <= upper_fence]
        whisker_lo = min(inliers) if inliers else min(values)
        whisker_hi = max(inliers) if inliers else max(values)
        outliers = [v for v in values if v < lower_fence or v > upper_fence]
        y_lo = map_y(whisker_lo)
        y_hi = map_y(whisker_hi)
        body.append(svg_line(center_x, y_lo, center_x, y_hi, "#334e68", 1.5))
        body.append(svg_line(center_x - box_w * 0.32, y_lo, center_x + box_w * 0.32, y_lo, "#334e68", 1.5))
        body.append(svg_line(center_x - box_w * 0.32, y_hi, center_x + box_w * 0.32, y_hi, "#334e68", 1.5))
        y_q3 = map_y(q3)
        y_q1 = map_y(q1)
        box_top = min(y_q3, y_q1)
        box_bottom = max(y_q3, y_q1)
        body.append(svg_rect(center_x - box_w / 2, box_top, box_w, max(2.0, box_bottom - box_top), "#dbeafe", "#334e68", 1.4, rx=2))
        y_med = map_y(med)
        body.append(svg_line(center_x - box_w / 2, y_med, center_x + box_w / 2, y_med, "#0f3d5e", 2.8))
        # Deterministic jitter of individual points, plus Tukey outlier rings.
        n = len(members)
        sorted_members = sorted(members, key=lambda r: (r["foldError"], r["id"]))
        for p_idx, member in enumerate(sorted_members):
            if n == 1:
                offset = 0.0
            else:
                offset = (p_idx - (n - 1) / 2) / max(1, n - 1) * box_w * 0.72
            px = center_x + offset
            py = map_y(member["foldError"])
            is_outlier = member["foldError"] < lower_fence or member["foldError"] > upper_fence
            color = CATEGORY_COLORS.get(member["category"], "#64748b")
            if is_outlier:
                body.append(svg_circle(px, py, 4.2, "#ffffff", stroke="#9b1c1c", stroke_width=1.6))
            body.append(svg_circle(px, py, 2.8 if not is_outlier else 2.4, color, stroke="#ffffff", stroke_width=0.5, opacity=0.9))
        # Label extreme outliers (fold >= 5) to the right of the point.
        for member in sorted_members:
            if member["foldError"] >= 5.0:
                px = center_x + box_w * 0.5 + 4
                py = map_y(member["foldError"]) + 3
                label = f"{member['id']} ({member['foldError']:.1f}x)"
                if member["knownGap"]:
                    label = f"{member['knownGap']}: {label}"
                # Avoid running off plot on the far right group.
                anchor = "start" if center_x + box_w / 2 + 115 < left + plot_w else "end"
                if anchor == "end":
                    px = center_x - box_w * 0.5 - 4
                body.append(svg_text(px, py, label, size=9.5, anchor=anchor, fill="#9b1c1c"))
        # X label with n.
        label_x = center_x
        short_name = name
        body.append(svg_text(label_x, top + plot_h + 20, short_name, size=11.5, anchor="middle", fill=TEXT_COLOR))
        body.append(svg_text(label_x, top + plot_h + 36, f"n = {n}", size=10.5, anchor="middle", fill=MUTED_COLOR))
        body.append(svg_line(center_x, top + plot_h, center_x, top + plot_h + 5, "#52606d", 1.0))
    body.append(svg_text(left + plot_w / 2, height - 32, "Route group (component = PD component targets)", size=13, anchor="middle", weight="600", fill="#334e68"))
    body.append(
        svg_text(
            32,
            height - 12,
            "Boxes show Q1–Q3 with median line; whiskers reach the furthest values within 1.5×IQR; hollow red rings mark Tukey outliers. "
            "Points are jittered deterministically and coloured by category.",
            size=10,
            fill=MUTED_COLOR,
        )
    )
    dest.write_text(
        svg_document(
            width,
            height,
            "Baseline accuracy fold-error box plots by route",
            f"Box plots of fold error by route for {len(rows)} literature validation targets, showing medians, IQRs, whiskers, outliers and n per group.",
            body,
        ),
        encoding="utf-8",
    )


# -----------------------------------------------------------------------------
# Plot 4: observed vs predicted scatter
# -----------------------------------------------------------------------------


def plot_scatter(rows: list[dict[str, Any]], overall: dict[str, Any], dest: Path) -> None:
    width = 1420
    height = 900
    left = 86
    right = 360
    top = 112
    bottom = 86
    plot_w = width - left - right
    plot_h = height - top - bottom
    x_min_log, x_max_log = -3.0, 4.0
    y_min_log, y_max_log = -3.0, 4.0

    def map_x(value: float) -> float:
        return left + (math.log10(value) - x_min_log) / (x_max_log - x_min_log) * plot_w

    def map_y(value: float) -> float:
        return top + (y_max_log - math.log10(value)) / (y_max_log - y_min_log) * plot_h

    def map_log_x(log_value: float) -> float:
        return left + (log_value - x_min_log) / (x_max_log - x_min_log) * plot_w

    def map_log_y(log_value: float) -> float:
        return top + (y_max_log - log_value) / (y_max_log - y_min_log) * plot_h

    body: list[str] = []
    body.append(svg_text(32, 36, "Baseline literature accuracy: observed vs predicted", size=22, weight="700"))
    body.append(
        svg_text(
            32,
            58,
            f"{len(rows)} PubMed-validated targets on log–log axes (each in its own reported unit); bands show 1.5x and 2x fold-error regions",
            size=12.5,
            fill=MUTED_COLOR,
        )
    )

    # Bands: 2x first then 1.5x.
    for band, fill_color, opacity in ((2.0, "#f59e0b", 0.14), (1.5, "#10b981", 0.16)):
        # Region where both x and band*x are within [1e-3, 1e4] in log space.
        x_lo = max(x_min_log, y_min_log + math.log10(band))
        x_hi = min(x_max_log, y_max_log - math.log10(band))
        if x_hi > x_lo:
            points = [
                (map_log_x(x_lo), map_log_y(x_lo + math.log10(band))),
                (map_log_x(x_hi), map_log_y(x_hi + math.log10(band))),
                (map_log_x(x_hi), map_log_y(x_hi - math.log10(band))),
                (map_log_x(x_lo), map_log_y(x_lo - math.log10(band))),
            ]
            body.append(svg_polygon(points, fill_color, opacity=opacity))

    # Grid and ticks.
    tick_powers = list(range(-3, 5))
    for power in tick_powers:
        value = 10.0**power
        x = map_x(value)
        y = map_y(value)
        body.append(svg_line(x, top, x, top + plot_h, GRID_COLOR, 0.8, "", 0.85))
        body.append(svg_line(left, y, left + plot_w, y, GRID_COLOR, 0.8, "", 0.85))
        body.append(svg_text(x, top + plot_h + 18, f"{value:g}", size=10.5, anchor="middle", fill=MUTED_COLOR))
        body.append(svg_text(left - 10, y + 4, f"{value:g}", size=10.5, anchor="end", fill=MUTED_COLOR))
    body.append(svg_line(left, top, left, top + plot_h, "#52606d", 1.2))
    body.append(svg_line(left, top + plot_h, left + plot_w, top + plot_h, "#52606d", 1.2))
    body.append(svg_text(left + plot_w / 2, height - 22, "Observed value (log scale, target unit)", size=13, anchor="middle", weight="600", fill="#334e68"))
    body.append(svg_text(left - 52, top + plot_h / 2, "Predicted value (log scale, target unit)", size=13, anchor="middle", weight="600", fill="#334e68", extra=f' transform="rotate(-90 {left - 52:.1f} {top + plot_h / 2:.1f})"'))

    # Diagonal lines.
    body.append(svg_line(map_log_x(x_min_log), map_log_y(x_min_log), map_log_x(x_max_log), map_log_y(x_max_log), "#111827", 1.8))
    for factor, color, dash, width_line in (
        (1.5, "#047857", "6,4", 1.4),
        (2.0, "#b45309", "2,4", 1.4),
    ):
        for sign in (-1, 1):
            log_factor = sign * math.log10(factor)
            x_lo = max(x_min_log, y_min_log - log_factor)
            x_hi = min(x_max_log, y_max_log - log_factor)
            if x_hi > x_lo:
                body.append(
                    svg_line(
                        map_log_x(x_lo),
                        map_log_y(x_lo + log_factor),
                        map_log_x(x_hi),
                        map_log_y(x_hi + log_factor),
                        color,
                        width_line,
                        dash,
                        0.9,
                    )
                )

    # Points and occupied boxes for label placement.
    occupied: list[tuple[float, float, float, float]] = []
    label_items: list[dict[str, Any]] = []
    for row in sorted(rows, key=lambda r: (r["id"],)):
        px = map_x(row["observed"])
        py = map_y(row["predicted"])
        color = CATEGORY_COLORS.get(row["category"], "#64748b")
        known = bool(row["knownGap"])
        body.append(
            svg_circle(
                px,
                py,
                5.2,
                color,
                stroke="#9b1c1c" if known else "#ffffff",
                stroke_width=2.0 if known else 1.0,
                opacity=0.9,
            )
        )
        occupied.append((px - 6, py - 6, px + 6, py + 6))
        if known or row["foldError"] >= 2.0:
            label_items.append({"row": row, "px": px, "py": py})
    label_items.sort(key=lambda item: (-item["row"]["foldError"], item["row"]["id"]))

    def overlaps(a: tuple[float, float, float, float], b: tuple[float, float, float, float], pad: float = 2.5) -> bool:
        return not (a[2] + pad < b[0] or b[2] + pad < a[0] or a[3] + pad < b[1] or b[3] + pad < a[1])

    # Reserve a right-side legend/notes panel.
    legend_x = left + plot_w + 20
    legend_y = top
    legend_w = right - 36
    body.append(svg_rect(legend_x, legend_y, legend_w, 520, "#f8fafc", "#cbd5e1", 1.0, rx=8))
    body.append(svg_text(legend_x + 14, legend_y + 24, "Legend", size=13, weight="700", fill="#334e68"))
    ly = legend_y + 48
    categories = [c for c in CATEGORY_ORDER if any(r["category"] == c for r in rows)]
    for cat in categories:
        count = sum(1 for r in rows if r["category"] == cat)
        body.append(svg_circle(legend_x + 22, ly - 4, 5.0, CATEGORY_COLORS[cat]))
        body.append(svg_text(legend_x + 36, ly, f"{cat} (n={count})", size=11, fill=TEXT_COLOR))
        ly += 22
    body.append(svg_circle(legend_x + 22, ly - 4, 5.0, "#ffffff", stroke="#9b1c1c", stroke_width=2.0))
    body.append(svg_text(legend_x + 36, ly, "tracked known gap", size=11, fill=TEXT_COLOR))
    ly += 28
    body.append(svg_line(legend_x + 12, ly - 4, legend_x + 40, ly - 4, "#111827", 1.8))
    body.append(svg_text(legend_x + 48, ly, "1:1 identity", size=11, fill=TEXT_COLOR))
    ly += 22
    body.append(svg_line(legend_x + 12, ly - 4, legend_x + 40, ly - 4, "#047857", 1.4, "6,4"))
    body.append(svg_text(legend_x + 48, ly, "±1.5x band edge", size=11, fill=TEXT_COLOR))
    ly += 22
    body.append(svg_line(legend_x + 12, ly - 4, legend_x + 40, ly - 4, "#b45309", 1.4, "2,4"))
    body.append(svg_text(legend_x + 48, ly, "±2x band edge", size=11, fill=TEXT_COLOR))
    ly += 30
    body.append(svg_line(legend_x + 12, ly - 14, legend_x + legend_w - 14, ly - 14, "#cbd5e1", 1.0))
    ly += 8
    summary_lines = [
        f"n = {overall['n']} targets",
        f"median fold error = {overall['medianFoldError']:.4f}x",
        f"{overall['passCount']}/{overall['n']} pass ({overall['passPct']:.1f}%)",
        f"within 1.5x = {overall['within1_5xPct']:.1f}%",
        f"within 2x = {overall['within2xPct']:.1f}%",
        f"{overall['outsideCount']} outside predeclared band",
    ]
    for line in summary_lines:
        body.append(svg_text(legend_x + 14, ly, line, size=11.5, fill=TEXT_COLOR))
        ly += 20
    ly += 8
    for line in (
        "Values use each target's own reported",
        "unit (concentration, exposure, half-life,",
        "ratio, fraction and release rate);",
        "the diagonal checks relative accuracy.",
        "Outliers (fold >= 2) and known gaps are",
        "labelled with target ids.",
    ):
        body.append(svg_text(legend_x + 14, ly, line, size=10.5, fill=MUTED_COLOR))
        ly += 16
    occupied.append((legend_x - 3, legend_y - 3, legend_x + legend_w + 3, legend_y + 523))

    bounds = (12.0, top - 6.0, width - 12.0, height - 38.0)
    font_size = 9.5
    for item in label_items:
        row = item["row"]
        px, py = item["px"], item["py"]
        text = row["id"]
        if row["knownGap"]:
            text = f"{row['knownGap']}: {row['id']}"
        text_w = min(300.0, len(text) * font_size * 0.56 + 10.0)
        text_h = font_size + 7.0
        offsets = [
            (10.0, -text_h / 2),
            (-text_w - 10.0, -text_h / 2),
            (0.0, -text_h - 9.0),
            (0.0, 11.0),
            (10.0, -text_h - 9.0),
            (-text_w - 10.0, -text_h - 9.0),
            (10.0, 11.0),
            (-text_w - 10.0, 11.0),
            (18.0, -1.5 * text_h - 10.0),
            (-text_w - 18.0, -1.5 * text_h - 10.0),
            (18.0, text_h + 12.0),
            (-text_w - 18.0, text_h + 12.0),
        ]
        chosen: tuple[float, float] | None = None
        for dx, dy in offsets:
            lx = px + dx
            ly_top = py + dy
            rect = (lx, ly_top, lx + text_w, ly_top + text_h)
            if lx < bounds[0] or ly_top < bounds[1] or lx + text_w > bounds[2] or ly_top + text_h > bounds[3]:
                continue
            if any(overlaps(rect, existing) for existing in occupied):
                continue
            chosen = (lx, ly_top)
            break
        if chosen is None:
            lx = min(max(px + 8.0, bounds[0]), bounds[2] - text_w)
            ly_top = min(max(py - text_h / 2, bounds[1]), bounds[3] - text_h)
            chosen = (lx, ly_top)
        lx, ly_top = chosen
        rect = (lx, ly_top, lx + text_w, ly_top + text_h)
        occupied.append((rect[0] - 2, rect[1] - 2, rect[2] + 2, rect[3] + 2))
        # Connector to nearest edge of label rect.
        anchor_x = min(max(px, rect[0]), rect[2])
        anchor_y = min(max(py, rect[1]), rect[3])
        if math.hypot(anchor_x - px, anchor_y - py) > 11.0:
            body.append(svg_line(px, py, anchor_x, anchor_y, "#94a3b8", 0.8, "", 0.85))
        body.append(svg_rect(rect[0], rect[1], text_w, text_h, "#ffffff", "#cbd5e1", 0.7, rx=2, opacity=0.9))
        body.append(svg_text(rect[0] + 4, rect[3] - 4, text, size=font_size, fill="#7f1d1d" if row["passed"] is False else TEXT_COLOR))
    dest.write_text(
        svg_document(
            width,
            height,
            "Baseline accuracy observed vs predicted scatter",
            f"Log-log scatter of observed versus predicted values for {len(rows)} literature validation targets, with 1:1, 1.5x and 2x bands.",
            body,
        ),
        encoding="utf-8",
    )


# -----------------------------------------------------------------------------
# Markdown report
# -----------------------------------------------------------------------------


def md_table(headers: list[str], rows: list[list[str]], aligns: list[str]) -> list[str]:
    """Prettier-compatible GFM table formatting."""
    assert len(headers) == len(aligns)
    string_rows = [[str(cell) for cell in row] for row in rows]
    widths = []
    for idx, header in enumerate(headers):
        col_vals = [header] + [row[idx] for row in string_rows]
        widths.append(max(3, max(len(value) for value in col_vals)))
    def fmt_cell(value: str, width: int, align: str) -> str:
        if align == "r":
            return value.rjust(width)
        return value.ljust(width)
    lines = [
        "| " + " | ".join(fmt_cell(headers[i], widths[i], aligns[i]) for i in range(len(headers))) + " |",
        "| " + " | ".join(
            ("-" * (widths[i] - 1) + ":") if aligns[i] == "r" else ("-" * widths[i])
            for i in range(len(headers))
        ) + " |",
    ]
    for row in string_rows:
        lines.append("| " + " | ".join(fmt_cell(row[i], widths[i], aligns[i]) for i in range(len(headers))) + " |")
    return lines


def write_report(
    stress_doc: dict[str, Any],
    accuracy_doc: dict[str, Any],
    accuracy_rows: list[dict[str, Any]],
    overall: dict[str, Any],
    report_path: Path,
) -> None:
    config = stress_doc["config"]
    modes = config["modes"]
    stress_modes = stress_doc["modes"]
    prov = stress_doc["modelProvenance"]
    total_runs = int(stress_doc["totals"]["runs"])
    total_failures = int(stress_doc["totals"]["failures"])
    wall_ms = float(stress_doc["runtimeSummary"]["wallDurationMs"])
    total_ms = float(stress_doc["totals"]["durationMs"])
    rounds = int(config["rounds"])
    runs_per_round = int(config["runsPerRound"])
    lines: list[str] = []
    lines.append("# PK/PD stress-test report")
    lines.append("")
    lines.append(
        f"**Generated date:** {stress_doc['generatedDate']}  \n"
        f"**Stress tool:** `{stress_doc['stressTool']['name']}` v{stress_doc['stressTool']['version']}  \n"
        f"**Frozen model commit:** `{prov['frozenModelCommit']}` (model wiring fix commit `{prov['modelFixCommit']}`)  \n"
        f"**Base branch:** `{prov['baseBranch']}` at `{prov['baseCommit']}`  \n"
        f"**Parameters:** {prov['parametersPolicy']}  \n"
        f"**Evaluation clock:** `{config['evaluationNowIso']}` (`{config['evaluationNowH']}` h since 1970)"
    )
    lines.append("")
    lines.append("## Methodology")
    lines.append("")
    lines.append(
        "- **Synthetic numerical stress, not clinical validation.** The stress runner generates seeded, valid "
        "regimens within the app/model sanitizer bounds and checks that `runSimulation` and the PD feature functions "
        "never throw, return finite arrays, nonnegative concentrations, monotonic time grids, consistent array lengths "
        "and physically bounded PD outputs. It does not assess clinical predictive accuracy or tune the model."
    )
    lines.append(
        "- **Deterministic protocol.** A TypeScript xmur3 hash derives a unique 32-bit seed per `(masterSeed, mode, round)` "
        "and a mulberry32 PRNG drives case generation; no `Math.random` or wall-clock timestamp enters generated cases. "
        "The simulation clock is frozen at `NOW_H = 499260` h (`2026-12-15T12:00:00Z`). Default full protocol: "
        f"**{runs_per_round:,} runs per round × {rounds} rounds = {runs_per_round * rounds:,} runs per mode**, "
        f"for **{total_runs:,} total runs** across {len(modes)} modes "
        f"(master seed `{config['masterSeed']}`)."
    )
    lines.append(
        "- **Frozen model provenance.** The runner imports the unmodified model at commit "
        f"`{prov['frozenModelCommit']}` ({prov['modelWiringFix']}); no constants, parameter values, calibration or "
        "tuning are changed. `parameterOverrides`, `calibrationApplied` and `tuningApplied` are all `false`."
    )
    lines.append(
        "- **Stress modes.** `transfem_pk` samples oral/sublingual/injection/gel/patch E2 across E2/EB/EV/EC/EN/EU, "
        "oral CPA and E2+CPA combinations; `transmasc_pk` samples injection/gel/patch/nasal/sc/pellet/oral T across "
        "T/TC/TE/TU where supported; `pd_feedback` forces `dynamicShbg: true` on oral/injection E2 and probes free T, "
        "SHBG, Hct, body composition, amenorrhea hazard and HPG; `boundary_extremes` mixes deterministic edge cases "
        "(every supported route/ester pair at low/high dose, zero dose, weight/dose/time/interval/extras bounds, "
        "single vs many doses, short/long horizons, patch removal and dynamic SHBG) with seeded boundary cases."
    )
    lines.append(
        "- **Failure semantics.** Any thrown exception or failed validity check increments the failure count and stores "
        "detailed failure samples (mode, round, case JSON, check and error); the full run exits non-zero on any failure. "
        "Runtime measurements are machine-dependent; all other committed fields are deterministic."
    )
    lines.append("")
    lines.append("## Stress results")
    lines.append("")
    mode_table_rows: list[list[str]] = []
    for mode in modes:
        mode_doc = stress_modes[mode]
        totals = mode_doc["totals"]
        mode_table_rows.append(
            [
                f"`{mode}`",
                str(len(mode_doc["rounds"])),
                f"{int(totals['runs']) // max(1, rounds):,}",
                f"{int(totals['runs']):,}",
                f"{int(totals['failures']):,}",
                f"{100.0 * float(totals['failureRate']):.4f}%",
                f"{float(totals['durationMs']) / 1000:.2f} s",
                f"{float(totals['meanMs']):.3f}",
                f"{float(totals['p50Ms']):.3f}",
                f"{float(totals['p95Ms']):.3f}",
                f"{float(totals['p99Ms']):.3f}",
                f"{float(totals['maxMs']):.3f}",
            ]
        )
    lines.extend(
        md_table(
            [
                "Mode",
                "Rounds",
                "Runs/round",
                "Total runs",
                "Failures",
                "Failure %",
                "Total time",
                "Mean ms/run",
                "p50 ms",
                "p95 ms",
                "p99 ms",
                "Max ms",
            ],
            mode_table_rows,
            ["l", "r", "r", "r", "r", "r", "r", "r", "r", "r", "r", "r"],
        )
    )
    lines.append("")
    totals = stress_doc["totals"]
    lines.append(
        f"**Overall:** {int(totals['runs']):,} runs, **{int(totals['failures']):,} failures** "
        f"({100.0 * float(totals['failureRate']):.4f}%); mean {float(totals['meanMs']):.3f} ms/run, "
        f"p50 {float(totals['p50Ms']):.3f} ms, p95 {float(totals['p95Ms']):.3f} ms, "
        f"p99 {float(totals['p99Ms']):.3f} ms, max {float(totals['maxMs']):.3f} ms; "
        f"wall time {wall_ms / 1000:.2f} s (summed round time {total_ms / 1000:.2f} s)."
    )
    lines.append("")
    if total_failures == 0:
        lines.append("No stress failures occurred; both per-mode and top-level failure sample lists are empty.")
    else:
        lines.append(f"**Failures recorded:** {total_failures}; see `docs/validation/pk-stress-results.json` failureSamples.")
    lines.append("")
    lines.append("### Stress criteria")
    lines.append("")
    criteria = stress_doc["criteria"]
    for item in criteria["common"]:
        lines.append(f"- {item}")
    lines.append("")
    for mode in modes:
        lines.append(f"**{mode}:**")
        lines.append("")
        for item in criteria["modes"][mode]:
            lines.append(f"- {item}")
        lines.append("")
    lines.append("## Baseline literature-validation accuracy")
    lines.append("")
    known_gaps = known_gap_ids(accuracy_rows)
    if known_gaps:
        known_gap_labels = [f"**{gap}**" for gap in known_gaps]
        known_gap_phrase = f"including the tracked known gaps {join_with_and(known_gap_labels)}"
    else:
        known_gap_phrase = "with no tracked known gaps flagged"
    lines.append(
        f"The separate PubMed literature-validation baseline (`docs/validation/results.json`, frozen commit "
        f"`{accuracy_doc.get('frozenModelCommit', EXPECTED_MODEL_COMMIT)}`) contains **{overall['n']} targets** "
        f"from verified PubMed records. **{overall['passCount']}/{overall['n']} targets pass** their predeclared "
        f"acceptance band ({overall['passPct']:.1f}%); median fold error is **{overall['medianFoldError']:.4f}x**; "
        f"**{overall['within1_5xPct']:.1f}%** are within 1.5x and **{overall['within2xPct']:.1f}%** within 2x; "
        f"**{overall['outsideCount']} targets are outside band**, {known_gap_phrase}. No calibration or parameter "
        "tuning was applied; this is the honest baseline."
    )
    lines.append("")
    cat_rows: list[list[str]] = []
    for category in CATEGORY_ORDER:
        cat_members = [r for r in accuracy_rows if r["category"] == category]
        if not cat_members:
            continue
        folds = [r["foldError"] for r in cat_members]
        passed = sum(1 for r in cat_members if r["passed"])
        cat_rows.append(
            [
                category,
                str(len(cat_members)),
                f"{median(folds):.4f}x",
                f"{100.0 * sum(1 for f in folds if f <= 1.5 + 1e-12) / len(folds):.1f}%",
                f"{100.0 * sum(1 for f in folds if f <= 2.0 + 1e-12) / len(folds):.1f}%",
                f"{passed}/{len(cat_members)} ({100.0 * passed / len(cat_members):.1f}%)",
            ]
        )
    lines.extend(
        md_table(
            ["Category", "N", "Median fold", "Within 1.5x", "Within 2x", "Pass (band)"],
            cat_rows,
            ["l", "r", "r", "r", "r", "r"],
        )
    )
    lines.append("")
    cross_checks = accuracy_doc.get("crossLanguageChecks", [])
    if cross_checks:
        max_rel = max(
            (float(c.get("relativeDiff", 0.0)) for c in cross_checks if is_finite_number(c.get("relativeDiff"))),
            default=0.0,
        )
        lines.append(
            f"Independent Python cross-language checks: {sum(1 for c in cross_checks if c.get('passed'))}/{len(cross_checks)} "
            f"targets matched within tolerance (max relative difference {max_rel:.3e}); "
            f"{len(accuracy_doc.get('conversionChecks', []))} source-value conversions checked."
        )
        lines.append("")
    lines.append("## Baseline accuracy plots")
    lines.append("")
    lines.append(
        f"Plots are generated from the {len(accuracy_rows)} literature-validation targets in `docs/validation/results.json`, not from stress runs."
    )
    lines.append("")
    plot_specs = [
        (
            "plots/accuracy-waterfall.svg",
            "Signed log2 fold-error waterfall",
            "Per-target signed log2(predicted/observed) sorted descending, with 1.5x/2x guide lines and outlier/known-gap labels.",
        ),
        (
            "plots/accuracy-density.svg",
            "Distribution of log fold error",
            "Stacked histogram of signed log2 fold error overall with 1.5x/2x boundaries, median fold annotation and target rug marks.",
        ),
        (
            "plots/accuracy-box.svg",
            "Fold-error box plots by route",
            "Tukey median/IQR/whisker/outlier box plots by route with n per group and category-coloured target points.",
        ),
        (
            "plots/accuracy-scatter.svg",
            "Observed vs predicted scatter",
            "Log-log observed versus predicted scatter coloured by category, with 1:1 and 1.5x/2x bands and labelled extreme outliers/known gaps.",
        ),
    ]
    for path, title, caption in plot_specs:
        lines.append(f"### {title}")
        lines.append("")
        lines.append(f"![{title}]({path})")
        lines.append("")
        lines.append(caption)
        lines.append("")
    lines.append("## Interpretation and limitations")
    lines.append("")
    lines.append(
        "- **Synthetic stress is not clinical accuracy.** Zero stress failures mean the model stayed finite, nonnegative, "
        "deterministic and within physical PD bounds over valid generated inputs; they say nothing about agreement with "
        "human PK/PD data. The separate literature-validation baseline above is the accuracy measure."
    )
    if known_gaps:
        known_gap_sentence = (
            f"The validation dataset flags tracked known gaps {join_with_and(known_gaps)}; "
            "other tracked gaps are covered by `tests/literature.test.ts`. "
        )
    else:
        known_gap_sentence = (
            "No tracked known gaps are flagged in the validation dataset; see `tests/literature.test.ts`. "
        )
    lines.append(
        f"- **Known gaps remain open.** {known_gap_sentence}"
        f"{overall['outsideCount']} of {overall['n']} PubMed targets are outside their predeclared acceptance band "
        "at the frozen baseline. No calibration, parameter tuning or model-behavior change was performed in this stress package."
    )
    lines.append(
        "- **Model simplification.** The model is a deterministic single-subject curve compared against population means; "
        "the stress cases are synthetic regimens, not patients. Boundary/extreme cases check robustness inside the app's "
        "valid sanitizer bounds, not the plausibility of extreme dosing."
    )
    lines.append(
        "- **Runtime caveats.** Per-run timings are wall-clock measurements on the machine that produced "
        "`docs/validation/pk-stress-results.json`; full runs may execute rounds in parallel, so wall time and summed "
        "round time differ. Failure counts, seeds, mode/round invariants and accuracy aggregates are deterministic."
    )
    lines.append(
        "- **Plots are fold-error summaries.** Log-log scatter mixes targets with different units (concentrations, "
        "exposures, half-lives, ratios, fractions, release rate), using each target's own reported unit; use it for "
        "relative fold-error inspection, not for cross-unit comparison."
    )
    lines.append("")
    lines.append("## Reproducibility")
    lines.append("")
    lines.append("```bash")
    lines.append("npm run stress:pk")
    lines.append("npm run validate:pk")
    lines.append("# equivalent direct steps for the stress run:")
    lines.append(
        "npx esbuild scripts/pk_stress_runner.ts --bundle --platform=node --format=esm --outfile=docs/validation/.pk_stress_runner.mjs"
    )
    lines.append("node docs/validation/.pk_stress_runner.mjs --out docs/validation/pk-stress-results.json")
    lines.append("python3 scripts/pk_stress_analysis.py")
    lines.append("# small smoke example (does not replace the committed full artifacts):")
    lines.append("npm run stress:pk -- --runs 50 --rounds 2 --mode transfem_pk --out .pk-stress-tmp/smoke.json")
    lines.append("```")
    lines.append("")
    lines.append(
        "Files: `docs/validation/pk-stress-results.json` (stress JSON), `docs/validation/pk-stress-report.md` (this report), "
        "`docs/validation/plots/accuracy-waterfall.svg`, `docs/validation/plots/accuracy-density.svg`, "
        "`docs/validation/plots/accuracy-box.svg`, `docs/validation/plots/accuracy-scatter.svg`, "
        "`scripts/pk_stress_runner.ts`, `scripts/pk_stress_analysis.py`, `scripts/run_pk_stress.mjs`, "
        "`scripts/pk_stress_wrapper_plan.mjs`."
    )
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--stress", default=str(DEFAULT_STRESS))
    parser.add_argument("--accuracy", default=str(DEFAULT_ACCURACY))
    parser.add_argument("--report", default=str(DEFAULT_REPORT))
    parser.add_argument("--plots-dir", default=str(DEFAULT_PLOTS_DIR))
    parser.add_argument("--smoke", action="store_true", help="allow custom runs/rounds/mode counts (schema consistency still enforced)")
    args = parser.parse_args()

    stress_path = Path(args.stress)
    accuracy_path = Path(args.accuracy)
    report_path = Path(args.report)
    plots_dir = Path(args.plots_dir)
    if not stress_path.exists():
        print(f"stress results not found: {stress_path}", file=sys.stderr)
        return 1
    try:
        stress_doc = json.loads(stress_path.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"could not parse stress results {stress_path}: {exc}", file=sys.stderr)
        return 1

    errors, info = validate_stress_doc(stress_doc, smoke=args.smoke)
    if errors:
        print("Stress results schema/invariant errors:", file=sys.stderr)
        for err in errors:
            print(f"- {err}", file=sys.stderr)
        return 1
    if int(info["totalFailures"]) > 0:
        print(
            f"Stress failures detected: {info['totalFailures']} failures in {info['totalRuns']} runs; "
            "refusing to report success.",
            file=sys.stderr,
        )
        return 1

    try:
        accuracy_doc, accuracy_rows, overall = load_and_validate_accuracy(accuracy_path)
    except Exception as exc:
        print(f"accuracy results schema error: {exc}", file=sys.stderr)
        return 1

    plots_dir.mkdir(parents=True, exist_ok=True)
    plot_waterfall(accuracy_rows, plots_dir / "accuracy-waterfall.svg")
    plot_density(accuracy_rows, overall, plots_dir / "accuracy-density.svg")
    plot_box(accuracy_rows, plots_dir / "accuracy-box.svg")
    plot_scatter(accuracy_rows, overall, plots_dir / "accuracy-scatter.svg")
    write_report(stress_doc, accuracy_doc, accuracy_rows, overall, report_path)

    print(
        f"PK/PD stress analysis complete: {info['totalRuns']:,} runs, {info['totalFailures']} failures, "
        f"{info['seedsUnique']} unique seeds; baseline accuracy: {overall['passCount']}/{overall['n']} pass, "
        f"median fold {overall['medianFoldError']:.4f}x, within 1.5x {overall['within1_5xPct']:.1f}%, "
        f"within 2x {overall['within2xPct']:.1f}%."
    )
    print(f"Wrote {report_path} and plots in {plots_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
