# PK/PD stress-test report

**Generated date:** 2026-12-15  
**Stress tool:** `pk_stress_runner` v1.0.0  
**Frozen model commit:** `c0a9669` (model wiring fix commit `c0a9669`)  
**Base branch:** `feat/pk-stress-test` at `527820f`  
**Parameters:** Frozen DEFAULT_PK_PARAMS from src/domain/constants.ts at commit c0a9669; model behaviour, constants and parameter values unchanged; no overrides, calibration or tuning applied.  
**Evaluation clock:** `2026-12-15T12:00:00Z` (`499260` h since 1970)

## Methodology

- **Synthetic numerical stress, not clinical validation.** The stress runner generates seeded, valid regimens within the app/model sanitizer bounds and checks that `runSimulation` and the PD feature functions never throw, return finite arrays, nonnegative concentrations, monotonic time grids, consistent array lengths and physically bounded PD outputs. It does not assess clinical predictive accuracy or tune the model.
- **Deterministic protocol.** A TypeScript xmur3 hash derives a unique 32-bit seed per `(masterSeed, mode, round)` and a mulberry32 PRNG drives case generation; no `Math.random` or wall-clock timestamp enters generated cases. The simulation clock is frozen at `NOW_H = 499260` h (`2026-12-15T12:00:00Z`). Default full protocol: **5,000 runs per round × 10 rounds = 50,000 runs per mode**, for **200,000 total runs** across 4 modes (master seed `20261215`).
- **Frozen model provenance.** The runner imports the unmodified model at commit `c0a9669` (c0a9669 fix(pk): drive dynamic SHBG from swallowed E2 and treat SC as depot route); no constants, parameter values, calibration or tuning are changed. `parameterOverrides`, `calibrationApplied` and `tuningApplied` are all `false`.
- **Stress modes.** `transfem_pk` samples oral/sublingual/injection/gel/patch E2 across E2/EB/EV/EC/EN/EU, oral CPA and E2+CPA combinations; `transmasc_pk` samples injection/gel/patch/nasal/sc/pellet/oral T across T/TC/TE/TU where supported; `pd_feedback` forces `dynamicShbg: true` on oral/injection E2 and probes free T, SHBG, Hct, body composition, amenorrhea hazard and HPG; `boundary_extremes` mixes deterministic edge cases (every supported route/ester pair at low/high dose, zero dose, weight/dose/time/interval/extras bounds, single vs many doses, short/long horizons, patch removal and dynamic SHBG) with seeded boundary cases.
- **Failure semantics.** Any thrown exception or failed validity check increments the failure count and stores detailed failure samples (mode, round, case JSON, check and error); the full run exits non-zero on any failure. Runtime measurements are machine-dependent; all other committed fields are deterministic.

## Stress results

| Mode                | Rounds | Runs/round | Total runs | Failures | Failure % | Total time | Mean ms/run | p50 ms | p95 ms | p99 ms |  Max ms |
| ------------------- | -----: | ---------: | ---------: | -------: | --------: | ---------: | ----------: | -----: | -----: | -----: | ------: |
| `transfem_pk`       |     10 |      5,000 |     50,000 |        0 |   0.0000% |   225.02 s |       4.495 |  3.985 |  7.687 | 13.673 |  92.501 |
| `transmasc_pk`      |     10 |      5,000 |     50,000 |        0 |   0.0000% |   195.86 s |       3.912 |  3.433 |  6.203 | 10.793 |  85.822 |
| `pd_feedback`       |     10 |      5,000 |     50,000 |        0 |   0.0000% |   352.15 s |       7.037 |  6.532 | 11.069 | 17.888 | 190.030 |
| `boundary_extremes` |     10 |      5,000 |     50,000 |        0 |   0.0000% |   238.45 s |       4.764 |  3.812 |  9.894 | 15.572 | 434.286 |

**Overall:** 200,000 runs, **0 failures** (0.0000%); mean 5.052 ms/run, p50 4.301 ms, p95 9.155 ms, p99 15.257 ms, max 434.286 ms; wall time 257.06 s (summed round time 1011.48 s).

No stress failures occurred; both per-mode and top-level failure sample lists are empty.

### Stress criteria

- runSimulation returns a non-null result and does not throw for valid inputs
- timeH is finite, strictly increasing, has 2,000..100,000 points, and spans firstDose-24h through max(lastDose+14d, evaluationClock+24h)
- all required concentration and PD arrays exist, have the same length as timeH, contain only finite values, and stay within sanity bounds
- concentration arrays are nonnegative within 1e-9 floating tolerance and below 1e12
- AUC is finite and nonnegative; free/bioavailable fractions satisfy 0 <= free <= bioavailable <= total
- interpolated E2, CPA, total/free/bioavailable T, free/bioavailable E2, SHBG and dynamic free E2 values at sampled times are finite and nonnegative
- PD outputs satisfy physical bounds: Hct 0.2..0.7, amenorrhea probability and VTE risk 0..1, HPG activity 0..1, body-composition variables 0..10, LDL 0..1000, SHBG 0.001..1000
- generated inputs stay inside model/app bounds: body weight 20..400 kg, dose 0..10000 mg, event time 0..1,500,000 h, supported route/ester pairs, valid extras
- simulation clock is frozen at NOW_H = 499260 h (2026-12-15T12:00:00Z); no Math.random or wall-clock timestamps in generated cases

**transfem_pk:**

- random valid oral/sublingual/injection/gel/patch E2 regimens across E2/EB/EV/EC/EN/EU, oral CPA, and E2+CPA combinations
- optional baseline-T suppression options exercise anchored endogenous T, free/bioavailable T and derived PD arrays
- interpolated E2/CPA and free/bioavailable T checked at dose, clock and grid sample times

**transmasc_pk:**

- random valid injection/gel/patch/nasal/sc/pellet/oral regimens across T/TC/TE/TU where supported
- interpolated total T and free/bioavailable T checked; Hct, amenorrhea, DHT and endogenous E2 arrays checked when present

**pd_feedback:**

- random oral or injection E2 regimens with dynamicShbg:true; swallowed E2 is positive/equal to total for oral and zero for injection, using the c0a9669 wiring
- SHBG stays within physical induction bounds [40, 160] nmol/L (oral) or [40, 120] nmol/L (injection), aliases agree, and dynamic free E2 stays <= total E2
- random baseline-T options exercise Hct/amenorrhea curves; pure free T, bioavailable T, hctStep, bodyCompStep and amenorrheaHazard probes stay finite and within physical bounds

**boundary_extremes:**

- deterministic edge cases cover every supported route/ester combination at low/high dose, zero dose, min/max body weight, single vs many doses, min/max dosing intervals, short/long horizons, event-time bounds, extras edges, patch removal and dynamic SHBG
- seeded boundary cases sample low/high doses, extreme weights, minimum/maximum intervals, many doses, extras edges and long horizons inside valid bounds

## Baseline literature-validation accuracy

The separate PubMed literature-validation baseline (`docs/validation/results.json`, frozen commit `c0a9669`) contains **47 targets** from verified PubMed records. **27/47 targets pass** their predeclared acceptance band (57.4%); median fold error is **1.4101x**; **55.3%** are within 1.5x and **74.5%** within 2x; **20 targets are outside band**, including the tracked known gaps **F11-01** and **F11-02**. No calibration or parameter tuning was applied; this is the honest baseline.

| Category |   N | Median fold | Within 1.5x | Within 2x |   Pass (band) |
| -------- | --: | ----------: | ----------: | --------: | ------------: |
| E2_PK    |  24 |     1.3520x |       62.5% |     83.3% | 16/24 (66.7%) |
| T_PK     |  16 |     1.5218x |       43.8% |     68.8% |  7/16 (43.8%) |
| CPA_PK   |   2 |     1.9576x |       50.0% |     50.0% |   1/2 (50.0%) |
| PD       |   5 |     1.1751x |       60.0% |     60.0% |   3/5 (60.0%) |

Independent Python cross-language checks: 47/47 targets matched within tolerance (max relative difference 2.847e-03); 20 source-value conversions checked.

## Baseline accuracy plots

Plots are generated from the 47 literature-validation targets in `docs/validation/results.json`, not from stress runs.

### Signed log2 fold-error waterfall

![Signed log2 fold-error waterfall](plots/accuracy-waterfall.svg)

Per-target signed log2(predicted/observed) sorted descending, with 1.5x/2x guide lines and outlier/known-gap labels.

### Distribution of log fold error

![Distribution of log fold error](plots/accuracy-density.svg)

Stacked histogram of signed log2 fold error overall with 1.5x/2x boundaries, median fold annotation and target rug marks.

### Fold-error box plots by route

![Fold-error box plots by route](plots/accuracy-box.svg)

Tukey median/IQR/whisker/outlier box plots by route with n per group and category-coloured target points.

### Observed vs predicted scatter

![Observed vs predicted scatter](plots/accuracy-scatter.svg)

Log-log observed versus predicted scatter coloured by category, with 1:1 and 1.5x/2x bands and labelled extreme outliers/known gaps.

## Interpretation and limitations

- **Synthetic stress is not clinical accuracy.** Zero stress failures mean the model stayed finite, nonnegative, deterministic and within physical PD bounds over valid generated inputs; they say nothing about agreement with human PK/PD data. The separate literature-validation baseline above is the accuracy measure.
- **Known gaps remain open.** The validation dataset flags tracked known gaps F11-01 and F11-02; other tracked gaps are covered by `tests/literature.test.ts`. 20 of 47 PubMed targets are outside their predeclared acceptance band at the frozen baseline. No calibration, parameter tuning or model-behavior change was performed in this stress package.
- **Model simplification.** The model is a deterministic single-subject curve compared against population means; the stress cases are synthetic regimens, not patients. Boundary/extreme cases check robustness inside the app's valid sanitizer bounds, not the plausibility of extreme dosing.
- **Runtime caveats.** Per-run timings are wall-clock measurements on the machine that produced `docs/validation/pk-stress-results.json`; full runs may execute rounds in parallel, so wall time and summed round time differ. Failure counts, seeds, mode/round invariants and accuracy aggregates are deterministic.
- **Plots are fold-error summaries.** Log-log scatter mixes targets with different units (concentrations, exposures, half-lives, ratios, fractions, release rate), using each target's own reported unit; use it for relative fold-error inspection, not for cross-unit comparison.

## Reproducibility

```bash
npm run stress:pk
npm run validate:pk
# equivalent direct steps for the stress run:
npx esbuild scripts/pk_stress_runner.ts --bundle --platform=node --format=esm --outfile=docs/validation/.pk_stress_runner.mjs
node docs/validation/.pk_stress_runner.mjs --out docs/validation/pk-stress-results.json
python3 scripts/pk_stress_analysis.py
# small smoke example (does not replace the committed full artifacts):
npm run stress:pk -- --runs 50 --rounds 2 --mode transfem_pk --out .pk-stress-tmp/smoke.json
```

Files: `docs/validation/pk-stress-results.json` (stress JSON), `docs/validation/pk-stress-report.md` (this report), `docs/validation/plots/accuracy-waterfall.svg`, `docs/validation/plots/accuracy-density.svg`, `docs/validation/plots/accuracy-box.svg`, `docs/validation/plots/accuracy-scatter.svg`, `scripts/pk_stress_runner.ts`, `scripts/pk_stress_analysis.py`, `scripts/run_pk_stress.mjs`, `scripts/pk_stress_wrapper_plan.mjs`.
