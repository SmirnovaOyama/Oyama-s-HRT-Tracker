# PK/PD literature validation report

**Frozen model commit:** `c0a9669`  
**Frozen validation date:** 2026-12-15  
**Evaluation clock:** `2026-12-15T12:00:00Z` (`499260` h since 1970)  
**Parameters:** Frozen DEFAULT_PK_PARAMS from src/domain/constants.ts at commit c0a9669. No user overrides, calibration, or parameter tuning are applied.  
**Weights:** Each target is evaluated at the study mean body weight when the cited PubMed record reports it; otherwise at the 70 kg model reference weight. The runner also computes every target at 70 kg for weight-sensitivity. PD component checks (free T, pellet release) are weight-independent.

## Methodology

- **Targets and provenance.** Every paper used as a target source was retrieved and checked through the PubMed search MCP (`fetch_article_details`, plus `get_fulltext`/PMC article pages for open-access full text) on the frozen date. The curated dataset contains **47 targets** from **27 PubMed-verified sources**. No citation is included without a verified PubMed record. Regulatory labels and secondary tabulations are excluded from the numeric table.
- **Frozen evaluation.** The TS runner uses `DEFAULT_PK_PARAMS` with no user overrides or calibration and freezes `Date.now()` to the evaluation clock so the adaptive simulation grid is deterministic. It evaluates each target at the study mean weight when the PubMed record reports one, otherwise at the 70 kg reference weight; every prediction is also computed at 70 kg for sensitivity.
- **Metric extraction.** `Cmax`/`Cmin`/`Cavg`/`AUC`/`Tmax`/`C(t)` are read from the model's relevant concentration curve (`E2` pg/mL, `T` ng/dL, `CPA` ng/mL) over the stated post-dose window. `AUC` uses the trapezoidal rule; `Cavg` is AUC divided by the window length. Terminal half-life is a log-linear fit over the predeclared window in the dataset. Composite ratios compare two simulations; the Leinung dose slope is `(mean8mg - mean2mg)/6 mg`.
- **Accuracy definitions.** Fold error = `max(predicted/observed, observed/predicted)`. A target passes when fold error is at or below its predeclared `acceptanceFactor` (1.5 for concentrations/exposures/PD, 2.0 for Tmax/time endpoints and for tracked gap F11-01 as in the existing test). Aggregate reporting shows both the 1.5x and 2x band percentages regardless of the primary band.
- **Independent Python cross-check.** `scripts/pkpd_validation.py` independently reimplements the route formulas (2C/3C kernels, oral/sublingual/gel/patch/injection/SC/nasal/TU/CPA branches), free-T, SHBG and Hct PD components, unit conversions, fold errors and aggregates. TS predictions must agree with the independent Python values within the deterministic tolerances recorded in `docs/validation/results.json`; a mismatch exits non-zero as a harness error.
- **Implementation defects found during validation.** Two non-parameter wiring defects were corrected and covered by this harness: (1) `runSimulation` now accumulates the swallowed E2 share when `dynamicShbg` is requested alone (previously it returned zero oral drive unless `swallowedE2` was also passed, making dynamic SHBG look parenteral); (2) `tClearance` now treats `Route.sc` as a depot injection, matching `t-sc.ts`'s depot model, instead of applying the fast native clearance (~14x lower SC exposure). No model constants were tuned.

## Inclusion and exclusion

**Included:** PubMed-indexed human PK/PD studies with extractable numeric targets for routes/esters currently modelled (oral/sublingual/injection/gel/patch E2; oral CPA; oral/injection/SC/gel/patch/nasal/pellet T; free T, SHBG, Hct), with the population, dose/regimen, matrix/assay and source location recorded. **Excluded from the numeric table:** regulatory labels (Climara, Angeliq, Xyosted, Aveed, Nebido, Azmiro, Androcur/Dianette), secondary tabulations (e.g. Transfem Science article tables), papers without a verified PubMed record, non-human studies, unmodelled drugs (spironolactone, MPA, GnRH agonists, raloxifene, bicalutamide), food-effect arms (no meal model), and studies without a numeric outcome in the accessible record. Existing `tests/literature.test.ts` remains the place for the four tracked expected-failure gaps.

## Baseline accuracy aggregates

| Group | N | Median fold error | Within 1.5x | Within 2x | Pass (band) |
|---|---:|---:|---:|---:|---:|
| Overall | 47 | 1.41x | 55.3% | 74.5% | 27/47 (57.4%) |
| E2_PK | 24 | 1.35x | 62.5% | 83.3% | 16/24 (66.7%) |
| T_PK | 16 | 1.52x | 43.8% | 68.8% | 7/16 (43.8%) |
| CPA_PK | 2 | 1.96x | 50.0% | 50.0% | 1/2 (50.0%) |
| PD | 5 | 1.18x | 60.0% | 60.0% | 3/5 (60.0%) |
| route: component | 2 | 1.52x | 50.0% | 50.0% | 1/2 (50.0%) |
| route: gel | 6 | 1.34x | 66.7% | 100.0% | 4/6 (66.7%) |
| route: injection | 10 | 1.51x | 50.0% | 70.0% | 5/10 (50.0%) |
| route: nasal | 2 | 1.49x | 50.0% | 100.0% | 1/2 (50.0%) |
| route: oral | 11 | 1.41x | 54.5% | 63.6% | 7/11 (63.6%) |
| route: patch | 6 | 1.48x | 50.0% | 83.3% | 3/6 (50.0%) |
| route: pellet | 1 | 1.15x | 100.0% | 100.0% | 1/1 (100.0%) |
| route: sc | 3 | 1.15x | 66.7% | 66.7% | 2/3 (66.7%) |
| route: sublingual | 6 | 1.61x | 50.0% | 66.7% | 3/6 (50.0%) |

## Target results

### E2_PK

| Target | PMID | Route | Metric | Observed | Predicted (used wt) | Predicted @70 kg | Fold | Pass | Notes |
|---|---|---|---|---|---:|---:|---:|---|---|
| `zhang2024_oral_ev_1mg_cmax` | [39006193](https://pubmed.ncbi.nlm.nih.gov/39006193/) | oral | cmax | 18.9 pg/mL (mean +/- 7.24 (CV 38.31%)) | 14.9 pg/mL @ 70 kg | 14.9 pg/mL | 1.27x | PASS | Single-dose Cmax of estradiol after 1 mg oral estradiol valerate; LC-MS/MS; test formulation values used for continuity with existing literature.test.ts. |
| `zhang2024_oral_ev_1mg_auc` | [39006193](https://pubmed.ncbi.nlm.nih.gov/39006193/) | oral | auc | 563.0 h*pg/mL (mean +/- 215.64) | 399.3 h*pg/mL @ 70 kg | 399.3 h*pg/mL | 1.41x | PASS | Total estradiol exposure after oral EV 1 mg fasting. |
| `zhang2024_oral_ev_1mg_half_life` | [39006193](https://pubmed.ncbi.nlm.nih.gov/39006193/) | oral | half_life | 14.4 h (mean +/- 4.77) | 13.9 h @ 70 kg | 13.9 h | 1.04x | PASS | Log-linear fit over 48-120 h after the dose. |
| `zhang2024_oral_ev_1mg_tmax` | [39006193](https://pubmed.ncbi.nlm.nih.gov/39006193/) | oral | tmax | 10.0 h (median (range 4.00-48.00)) | 5.85 h @ 70 kg | 5.85 h | 1.71x | PASS | Time endpoint; a 2x band is predeclared because sampling was sparse. |
| `doll2022_oral_e2_1mg_8h` | [34781041](https://pubmed.ncbi.nlm.nih.gov/34781041/) | oral | conc_at_h | 35.0 pg/mL | 16.2 pg/mL @ 70 kg | 16.2 pg/mL | 2.15x | FAIL (F11-02) | Tracked gap F11-02; concentration at 8 h, not baseline-corrected in abstract. |
| `doll2022_sublingual_e2_1mg_cmax` | [34781041](https://pubmed.ncbi.nlm.nih.gov/34781041/) | sublingual | cmax | 144.0 pg/mL | 349.7 pg/mL @ 70 kg | 349.7 pg/mL | 2.43x | FAIL (F11-01) | Tracked gap F11-01; standard tier (theta=0.11); 2x band mirrors existing literature.test.ts. |
| `doll2022_sublingual_to_oral_auc0_8_ratio` | [34781041](https://pubmed.ncbi.nlm.nih.gov/34781041/) | sublingual | ratio | 1.80 ratio | 9.97 ratio @ 70 kg | 9.97 ratio | 5.54x | FAIL | Relative exposure check; both doses use the same model weight. |
| `pines1998_sublingual_e2_4mg_1h` | [9689200](https://pubmed.ncbi.nlm.nih.gov/9689200/) | sublingual | conc_at_h | 1759 pg/mL (mean +/- 704) | 1286 pg/mL @ 70 kg | 1286 pg/mL | 1.37x | PASS | RIA assay and unspecified hold time make this a noisy peak comparison; retained as published. |
| `rosano1993_sublingual_e2_1mg_40min` | [8101254](https://pubmed.ncbi.nlm.nih.gov/8101254/) | sublingual | conc_at_h | 647.2 pg/mL (baseline-corrected from 2531 +/- 1192 vs 155 +/- 168 pmol/L) | 349.6 pg/mL @ 70 kg | 349.6 pg/mL | 1.85x | FAIL | Baseline-corrected E2 concentration; RIA and cardiac population caveats. |
| `leinung2018_oral_e2_dose_slope` | [29756046](https://pubmed.ncbi.nlm.nih.gov/29756046/) | oral | dose_slope | 16.3 pg/mL per mg (SE 2.1) | 21.8 pg/mL per mg @ 70 kg | 21.8 pg/mL per mg | 1.34x | PASS | Model slope is computed from steady-state simulated 24 h averages at 2 and 8 mg/day: (mean8-mean2)/6. |
| `cortez2024_sublingual_2mg_qd_trough_rise` | [38962490](https://pubmed.ncbi.nlm.nih.gov/38962490/) | sublingual | conc_at_h | 26.8 pg/mL (52.6 +/- 9.6 minus baseline 25.8 +/- 2.9) | 24.4 pg/mL @ 82.1 kg | 27.3 pg/mL | 1.10x | PASS | Existing literature.test.ts target recast with study mean weight and baseline-subtracted rise. |
| `cortez2024_sublingual_1mg_bid_trough_rise` | [38962490](https://pubmed.ncbi.nlm.nih.gov/38962490/) | sublingual | conc_at_h | 31.8 pg/mL (55.2 +/- 5.2 minus baseline 23.4 +/- 3.5) | 34.8 pg/mL @ 74 kg | 36.2 pg/mL | 1.09x | PASS | Existing literature.test.ts target recast with study mean weight and baseline-subtracted rise. |
| `divigel2026_gel_0_5mg_cavg` | [42714801](https://pubmed.ncbi.nlm.nih.gov/42714801/) | gel | cavg | 12.4 pg/mL (mean +/- 7.0) | 23.4 pg/mL @ 49.9 kg | 18.1 pg/mL | 1.88x | FAIL | Gel applied to thigh 400 cm2; model arm/thigh F=0.05; finite 14-day run. |
| `divigel2026_gel_1_0mg_cavg` | [42714801](https://pubmed.ncbi.nlm.nih.gov/42714801/) | gel | cavg | 29.7 pg/mL (mean +/- 7.3) | 46.7 pg/mL @ 49.9 kg | 36.2 pg/mL | 1.57x | FAIL | Gel thigh application; model F=0.05; finite 14-day run. |
| `divigel2026_gel_1_5mg_cavg` | [42714801](https://pubmed.ncbi.nlm.nih.gov/42714801/) | gel | cavg | 55.0 pg/mL (mean +/- 33.1) | 70.1 pg/mL @ 49.9 kg | 54.4 pg/mL | 1.27x | PASS | Gel thigh application; model F=0.05; finite 14-day run. |
| `brennan2001_gel_0_75mg_cavg` | [11294513](https://pubmed.ncbi.nlm.nih.gov/11294513/) | gel | cavg | 32.0 pg/mL | 27.2 pg/mL @ 70 kg | 27.2 pg/mL | 1.18x | PASS | Different gel formulation and application area from Divigel; uncorrected for baseline E2. |
| `brennan2001_patch_50ug_cavg` | [11294513](https://pubmed.ncbi.nlm.nih.gov/11294513/) | patch | cavg | 38.5 pg/mL | 36.3 pg/mL @ 70 kg | 36.3 pg/mL | 1.06x | PASS | Patch model zero-order release 50 ug/day with 168 h wear; average over last patch wear interval. |
| `hossain2003_estradot_50_cmax` | [14585521](https://pubmed.ncbi.nlm.nih.gov/14585521/) | patch | cmax | 54.8 pg/mL | 36.3 pg/mL @ 70 kg | 36.3 pg/mL | 1.51x | FAIL | Baseline-uncorrected Cmax includes endogenous E2; model starts at zero. |
| `hossain2003_estradot_100_cmax` | [14585521](https://pubmed.ncbi.nlm.nih.gov/14585521/) | patch | cmax | 106.2 pg/mL | 72.6 pg/mL @ 70 kg | 72.6 pg/mL | 1.46x | PASS | Baseline-uncorrected Cmax includes endogenous E2; model starts at zero. |
| `thurman2013_ec_5mg_ss_cmax` | [23265980](https://pubmed.ncbi.nlm.nih.gov/23265980/) | injection | cmax | 254.0 pg/mL | 243.5 pg/mL @ 70 kg | 243.5 pg/mL | 1.04x | PASS | Simulates 4 monthly injections to reach steady state; no endogenous E2 in model; coadministered MPA not modeled. |
| `thurman2013_ec_5mg_ss_tmax` | [23265980](https://pubmed.ncbi.nlm.nih.gov/23265980/) | injection | tmax | 79.2 h | 90.0 h @ 70 kg | 90.0 h | 1.14x | PASS | Time endpoint; 2x band predeclared. |
| `rahimy1999_ec_5mg_terminal_half_life` | [10640167](https://pubmed.ncbi.nlm.nih.gov/10640167/) | injection | half_life | 192.0 h | 150.2 h @ 70 kg | 150.2 h | 1.28x | PASS | Single-dose simulation of same linear model; log-linear fit over 7-28 days. |
| `aedo1985_ev_5mg_ss_cmax` | [4028723](https://pubmed.ncbi.nlm.nih.gov/4028723/) | injection | cmax | 427.6 pg/mL (geometric mean range 870-2820 pmol/L -> 236.97-768.11 pg/mL) | 341.4 pg/mL @ 70 kg | 341.4 pg/mL | 1.25x | PASS | Simulates 4 monthly injections; progestin component not modeled; exogenous E2 maximum. |
| `wiemeyer1986_en_10mg_half_life` | [3814225](https://pubmed.ncbi.nlm.nih.gov/3814225/) | injection | half_life | 133.7 h | 4087 h @ 70 kg | 4087 h | 30.57x | FAIL | Log-linear fit over 3-10 days after dose; model has a small slow-tail component. |

### T_PK

| Target | PMID | Route | Metric | Observed | Predicted (used wt) | Predicted @70 kg | Fold | Pass | Notes |
|---|---|---|---|---|---:|---:|---:|---|---|
| `swerdloff2020_oral_tu_mean_dose_cavg` | [32382745](https://pubmed.ncbi.nlm.nih.gov/32382745/) | oral | cavg | 489.0 ng/dL (mean +/- 155 serum equivalent (403 +/- 128 NaF-EDTA plasma)) | 1850 ng/dL @ 101.4 kg | 2442 ng/dL | 3.78x | FAIL | Model route oral TU uses F=0.05 of TU ester; dose 325.1 mg TU every 12 h; serum-equivalent target matches model's serum T calibration. |
| `yin2012_oral_tu_200mg_t_eq_bid_cavg` | [21474786](https://pubmed.ncbi.nlm.nih.gov/21474786/) | oral | cavg | 516.2 ng/dL (17.9 +/- 2.0 nmol/L) | 2378 ng/dL @ 70 kg | 2378 ng/dL | 4.61x | FAIL | Dose is 200 mg T equivalents per dose converted to TU ester mass by 158.3/100; fed-state formulation. |
| `wang2000_t_gel_100mg_one_site_cavg` | [10720024](https://pubmed.ncbi.nlm.nih.gov/10720024/) | gel | cavg | 848.4 ng/dL (AUC0-24 706 +/- 59 nmol*h/L) | 1190 ng/dL @ 70 kg | 1190 ng/dL | 1.40x | PASS | Model gel arm F=0.10 and fixed k1=0.05; application area not modeled. |
| `wang2000_t_gel_100mg_four_site_cavg` | [10720024](https://pubmed.ncbi.nlm.nih.gov/10720024/) | gel | cavg | 1043 ng/dL (AUC0-24 868 +/- 72 nmol*h/L) | 1190 ng/dL @ 70 kg | 1190 ng/dL | 1.14x | PASS | Model does not vary F by application area; uses arm/thigh F=0.10. |
| `mazer2005_patch_gel_cavg_ratio` | [16422889](https://pubmed.ncbi.nlm.nih.gov/16422889/) | patch | ratio | 1.03 ratio (90% CI 0.936-1.133) | 1.00 ratio @ 70 kg | 1.00 ratio | 1.03x | PASS | Relative bioequivalence check at equal nominal daily delivery (5 mg/day systemic); patch applied daily with 24 h wear in model. |
| `mazer2005_patch_gel_cmax_ratio` | [16422889](https://pubmed.ncbi.nlm.nih.gov/16422889/) | patch | ratio | 1.09 ratio (90% CI 0.974-1.211) | 0.723 ratio @ 70 kg | 0.723 ratio | 1.50x | FAIL | Shape comparison: patch zero-order flat vs gel first-order peak; individual Cmax averaging caveat. |
| `singh2001_t_patch_10mg_cavg` | [11397836](https://pubmed.ncbi.nlm.nih.gov/11397836/) | patch | cavg | 506.0 ng/dL (mean +/- 88) | 1190 ng/dL @ 70 kg | 1190 ng/dL | 2.35x | FAIL | Model assumes F=1 for nominal patch release; study's nominal delivery wording taken literally from abstract. |
| `behre1999_tu_1000mg_half_life` | [10229906](https://pubmed.ncbi.nlm.nih.gov/10229906/) | injection | half_life | 813.6 h (33.9 +/- 4.9 days) | 1209 h @ 70 kg | 1209 h | 1.49x | PASS | Log-linear fit over 7-45 days after injection; model slow depot fitted to label peak/trough. |
| `moisey2008_tu_1000mg_w0_w6_week18_conc` | [18394021](https://pubmed.ncbi.nlm.nih.gov/18394021/) | injection | conc_at_h | 496.0 ng/dL (17.2 nmol/L (range 5.4-32.8 nmol/L = 155.7-946.0 ng/dL)) | 321.8 ng/dL @ 70 kg | 321.8 ng/dL | 1.54x | FAIL | Two injections at week 0 and 6; concentration evaluated at week 18 (12 weeks after second dose). |
| `turner2019_im_tu_1000mg_tmax` | [31384715](https://pubmed.ncbi.nlm.nih.gov/31384715/) | injection | tmax | 79.2 h | 169.0 h @ 70 kg | 169.0 h | 2.13x | FAIL | Time endpoint; 2x band predeclared. |
| `turner2019_im_tu_1000mg_cmax` | [31384715](https://pubmed.ncbi.nlm.nih.gov/31384715/) | injection | cmax | 960.0 ng/dL | 588.7 ng/dL @ 70 kg | 588.7 ng/dL | 1.63x | FAIL | Result reported by Turner et al. as model-predicted peak; same venous serum PK route. |
| `turner2019_sc_tu_1000mg_tmax` | [31384715](https://pubmed.ncbi.nlm.nih.gov/31384715/) | sc | tmax | 192.0 h | 190.8 h @ 70 kg | 190.8 h | 1.01x | PASS | Time endpoint; 2x band predeclared. |
| `turner2019_sc_tu_1000mg_cmax` | [31384715](https://pubmed.ncbi.nlm.nih.gov/31384715/) | sc | cmax | 840.0 ng/dL | 305.1 ng/dL @ 70 kg | 305.1 ng/dL | 2.75x | FAIL | Result reported by Turner et al. as model-predicted peak; SC route model halves depot k1 relative to IM. |
| `mcfarland2017_sc_tc_75mg_weekly_cavg` | [29264562](https://pubmed.ncbi.nlm.nih.gov/29264562/) | sc | cavg | 627.0 ng/dL (mean +/- 206 across 7 samples between injections) | 545.2 ng/dL @ 70 kg | 545.2 ng/dL | 1.15x | PASS | Model median dose 75 mg/week SC TC; evaluate 7-day interval after last dose at steady state. |
| `rogol2018_nasal_t_33mg_cavg` | [29603916](https://pubmed.ncbi.nlm.nih.gov/29603916/) | nasal | cavg | 160.0 ng/dL (baseline-corrected AUC24 3841 +/- 2713 h*ng/dL) | 271.2 ng/dL @ 84.9 kg | 313.4 ng/dL | 1.69x | FAIL | Study reported baseline-corrected increment; model simulates exogenous T starting at zero. 8 h steady-state interval average equals 24 h average. |
| `rogol2018_nasal_t_33mg_cmax` | [29603916](https://pubmed.ncbi.nlm.nih.gov/29603916/) | nasal | cmax | 527.0 ng/dL (mean +/- 176) | 681.1 ng/dL @ 84.9 kg | 810.7 ng/dL | 1.29x | PASS | Baseline-corrected exogenous peak; model starts at zero. |

### CPA_PK

| Target | PMID | Route | Metric | Observed | Predicted (used wt) | Predicted @70 kg | Fold | Pass | Notes |
|---|---|---|---|---|---:|---:|---:|---|---|
| `kuhnz1993_cpa_2mg_cmax` | [8131397](https://pubmed.ncbi.nlm.nih.gov/8131397/) | oral | cmax | 15.2 ng/mL (mean +/- 6.6) | 5.70 ng/mL @ 70 kg | 5.70 ng/mL | 2.67x | FAIL | Model is linear in dose and fitted to 100 mg single-dose label; low-dose CPA underprediction is a known model limitation. |
| `kuhnz1993_cpa_2mg_terminal_half_life` | [8131397](https://pubmed.ncbi.nlm.nih.gov/8131397/) | oral | half_life | 54.0 h (mean +/- 26.0 (biphasic 0.8 h and 54 h)) | 43.3 h @ 70 kg | 43.3 h | 1.25x | PASS | Model terminal beta half-life is 43.9 h; fit over 24-96 h. |

### PD

| Target | PMID | Route | Metric | Observed | Predicted (used wt) | Predicted @70 kg | Fold | Pass | Notes |
|---|---|---|---|---|---:|---:|---:|---|---|
| `mcfarland2017_free_t_at_total_627` | [29264562](https://pubmed.ncbi.nlm.nih.gov/29264562/) | component | pd_free_t | 14.6 ng/dL (146 +/- 51 pg/mL) | 14.1 ng/dL @ 70 kg | 14.1 ng/dL | 1.03x | PASS | Validates model free-T (Vermeulen) component at the study's observed total T; model simulation free T uses fixed SHBG 30 / albumin 4.3. |
| `singh2001_free_t_at_total_506` | [11397836](https://pubmed.ncbi.nlm.nih.gov/11397836/) | component | pd_free_t | 5.50 ng/dL (55 +/- 9 pg/mL) | 11.0 ng/dL @ 70 kg | 11.0 ng/dL | 2.00x | FAIL | Second free-T component comparison; demonstrates sensitivity to unmeasured SHBG/assay differences. |
| `kaminski2021_oral_e2_1mg_shbg_fold` | [34183565](https://pubmed.ncbi.nlm.nih.gov/34183565/) | oral | pd_shbg_fold | 1.96 fold (61.85 +/- 33.6 to 121.4 +/- 49.36 nmol/L) | 1.67 fold @ 70 kg | 1.67 fold | 1.18x | PASS | Dynamic SHBG model (opt-in) baseline 40 nmol/L, half-life 7 d, oral induction; simulated 84 days oral E2 1 mg/day. |
| `rivero2023_im_tc_200mg_q2w_hct_delta` | [37126399](https://pubmed.ncbi.nlm.nih.gov/37126399/) | injection | pd_hct_delta | 0.0390 fraction (baseline 42.7% to 46.6% at 4 months (IM arm n=31 completers)) | 0.0039 fraction @ 70 kg | 0.0039 fraction | 10.00x | FAIL | Model Hct turnover baseline default 0.42 (study baseline 0.427); compares change from baseline. 8 doses over 16 weeks, evaluated at week 16. |
| `handelsman1990_200mg_pellet_release_rate` | [2115044](https://pubmed.ncbi.nlm.nih.gov/2115044/) | pellet | pellet_release_rate | 1500 ug/day (95% CI 1.3-1.6 mg/day) | 1300 ug/day @ 70 kg | 1300 ug/day | 1.15x | PASS | Checks model pelletReleaseRateUGPerDay(200 mg) = 1.3 mg/day against published residue-derived release rate. |

## Known gaps retained

- **F11-01 (important, open)** — Sublingual estradiol 1 mg standard tier peaks above 2x the LC-MS/MS study value of 144 pg/mL (Doll 2022, PMID 34781041). Existing tests/literature.test.ts keeps the tracked expected failure; the RIA studies disagree in the opposite direction and tablet hold time is unrecorded. Target: `doll2022_sublingual_e2_1mg_cmax`.
- **F11-02 (important, open)** — Oral estradiol 1 mg concentration at 8 h is below the LC-MS/MS study value of 35 pg/mL (Doll 2022, PMID 34781041); the oral estrone pool delays the model peak. Existing tests/literature.test.ts keeps the tracked expected failure. Target: `doll2022_oral_e2_1mg_8h`.
- **F11-03 (important, open)** — Oral estradiol 1 mg/day steady-state Tmax is later than 4 h (Angeliq label median 2.01 h). The regulatory label is not a PubMed paper and is retained only in existing tests/literature.test.ts; the PubMed fasting oral EV study reports a later median Tmax (10 h), showing the single-dose/steady-state conflict.
- **F11-04 (important, open)** — Weekly testosterone enanthate at 73.9 mg/week troughs below 1.5x the Xyosted label Cmin of 436 ng/dL (model about 240 ng/dL). The regulatory label is not a PubMed paper and is retained only in existing tests/literature.test.ts.

## Mismatches and limitations

Targets outside their predeclared acceptance band (honest baseline, not tuned):

- `wiemeyer1986_en_10mg_half_life` (E2_PK, PMID 3814225): observed 133.7 h, predicted 4087 h (30.57x). Log-linear fit over 3-10 days after dose; model has a small slow-tail component.
- `rivero2023_im_tc_200mg_q2w_hct_delta` (PD, PMID 37126399): observed 0.0390 fraction, predicted 0.0039 fraction (10.00x). Model Hct turnover baseline default 0.42 (study baseline 0.427); compares change from baseline. 8 doses over 16 weeks, evaluated at week 16.
- `doll2022_sublingual_to_oral_auc0_8_ratio` (E2_PK, PMID 34781041): observed 1.80 ratio, predicted 9.97 ratio (5.54x). Relative exposure check; both doses use the same model weight.
- `yin2012_oral_tu_200mg_t_eq_bid_cavg` (T_PK, PMID 21474786): observed 516.2 ng/dL, predicted 2378 ng/dL (4.61x). Dose is 200 mg T equivalents per dose converted to TU ester mass by 158.3/100; fed-state formulation.
- `swerdloff2020_oral_tu_mean_dose_cavg` (T_PK, PMID 32382745): observed 489.0 ng/dL, predicted 1850 ng/dL (3.78x). Model route oral TU uses F=0.05 of TU ester; dose 325.1 mg TU every 12 h; serum-equivalent target matches model's serum T calibration.
- `turner2019_sc_tu_1000mg_cmax` (T_PK, PMID 31384715): observed 840.0 ng/dL, predicted 305.1 ng/dL (2.75x). Result reported by Turner et al. as model-predicted peak; SC route model halves depot k1 relative to IM.
- `kuhnz1993_cpa_2mg_cmax` (CPA_PK, PMID 8131397): observed 15.2 ng/mL, predicted 5.70 ng/mL (2.67x). Model is linear in dose and fitted to 100 mg single-dose label; low-dose CPA underprediction is a known model limitation.
- `doll2022_sublingual_e2_1mg_cmax` (E2_PK, PMID 34781041): observed 144.0 pg/mL, predicted 349.7 pg/mL (2.43x). Tracked gap F11-01; standard tier (theta=0.11); 2x band mirrors existing literature.test.ts.
- `singh2001_t_patch_10mg_cavg` (T_PK, PMID 11397836): observed 506.0 ng/dL, predicted 1190 ng/dL (2.35x). Model assumes F=1 for nominal patch release; study's nominal delivery wording taken literally from abstract.
- `doll2022_oral_e2_1mg_8h` (E2_PK, PMID 34781041): observed 35.0 pg/mL, predicted 16.2 pg/mL (2.15x). Tracked gap F11-02; concentration at 8 h, not baseline-corrected in abstract.
- `turner2019_im_tu_1000mg_tmax` (T_PK, PMID 31384715): observed 79.2 h, predicted 169.0 h (2.13x). Time endpoint; 2x band predeclared.
- `singh2001_free_t_at_total_506` (PD, PMID 11397836): observed 5.50 ng/dL, predicted 11.0 ng/dL (2.00x). Second free-T component comparison; demonstrates sensitivity to unmeasured SHBG/assay differences.
- `divigel2026_gel_0_5mg_cavg` (E2_PK, PMID 42714801): observed 12.4 pg/mL, predicted 23.4 pg/mL (1.88x). Gel applied to thigh 400 cm2; model arm/thigh F=0.05; finite 14-day run.
- `rosano1993_sublingual_e2_1mg_40min` (E2_PK, PMID 8101254): observed 647.2 pg/mL, predicted 349.6 pg/mL (1.85x). Baseline-corrected E2 concentration; RIA and cardiac population caveats.
- `rogol2018_nasal_t_33mg_cavg` (T_PK, PMID 29603916): observed 160.0 ng/dL, predicted 271.2 ng/dL (1.69x). Study reported baseline-corrected increment; model simulates exogenous T starting at zero. 8 h steady-state interval average equals 24 h average.
- `turner2019_im_tu_1000mg_cmax` (T_PK, PMID 31384715): observed 960.0 ng/dL, predicted 588.7 ng/dL (1.63x). Result reported by Turner et al. as model-predicted peak; same venous serum PK route.
- `divigel2026_gel_1_0mg_cavg` (E2_PK, PMID 42714801): observed 29.7 pg/mL, predicted 46.7 pg/mL (1.57x). Gel thigh application; model F=0.05; finite 14-day run.
- `moisey2008_tu_1000mg_w0_w6_week18_conc` (T_PK, PMID 18394021): observed 496.0 ng/dL, predicted 321.8 ng/dL (1.54x). Two injections at week 0 and 6; concentration evaluated at week 18 (12 weeks after second dose).
- `hossain2003_estradot_50_cmax` (E2_PK, PMID 14585521): observed 54.8 pg/mL, predicted 36.3 pg/mL (1.51x). Baseline-uncorrected Cmax includes endogenous E2; model starts at zero.
- `mazer2005_patch_gel_cmax_ratio` (T_PK, PMID 16422889): observed 1.09 ratio, predicted 0.723 ratio (1.50x). Shape comparison: patch zero-order flat vs gel first-order peak; individual Cmax averaging caveat.

Other limitations: the model is a deterministic single-subject curve compared against population means (often with wide SD/CV and sometimes mean-of-individual maxima, e.g. Cmax/Tmax); many PubMed records do not report body weight, so 70 kg is used as documented; assay platform (RIA vs LC-MS/MS vs immunoassay), baseline correction, tablet hold time, application area, food, formulation, and coadministered drugs differ across studies; several targets (e.g. free T, SHBG, Hct) carry assumptions about unmeasured SHBG/albumin or baseline; Tmax comparisons use a 2x predeclared time band; and the four known gaps F11-01..F11-04 remain open.

## Independent Python cross-language check

Checked 47 targets against the independent Python implementation; 47/47 passed their tolerance; max relative difference 2.847e-03. Checked 20 source-value conversions; 20/20 passed.

## Reproducibility

```bash
npm run validate:pk
# equivalent steps:
npx esbuild scripts/pk_validation_runner.ts --bundle --platform=node --format=esm --outfile=docs/validation/.pk_validation_runner.mjs
node docs/validation/.pk_validation_runner.mjs --dataset docs/validation/pkpd-targets.json --out docs/validation/predictions.json
python3 scripts/pkpd_validation.py --dataset docs/validation/pkpd-targets.json --predictions docs/validation/predictions.json
```

Files: `docs/validation/pkpd-targets.json` (curated targets/provenance), `docs/validation/predictions.json` (TS model output), `docs/validation/results.json` (full deterministic results incl. cross-language checks), `docs/validation/pkpd-validation-report.md` (this report), `scripts/pk_validation_runner.ts`, `scripts/pkpd_validation.py`, `scripts/run_pk_validation.mjs`.

## Verified references

- **behre1999**: Behre HM et al., 1999, Eur J Endocrinol 140(5):414-419. PMID [10229906](https://pubmed.ncbi.nlm.nih.gov/10229906/), doi:10.1530/eje.0.1400414. PubMed-verified 2026-12-15: PubMed abstract: 14 hypogonadal men, single 1000 mg IM TU in castor oil; half-life 33.9 +/- 4.9 days (mean +/- SEM).
- **rahimy1999**: Rahimy MH et al., 1999, Contraception 60(4):209-214. PMID [10640167](https://pubmed.ncbi.nlm.nih.gov/10640167/), doi:10.1016/s0010-7824(99)00086-4. PubMed-verified 2026-12-15: PubMed abstract: 14 women, 5 mg estradiol cypionate monthly; E2 terminal half-life approximately 8 days, peak 247 pg/mL at about 2 days.
- **wang2000**: Wang C et al., 2000, J Clin Endocrinol Metab 85(3):964-969. PMID [10720024](https://pubmed.ncbi.nlm.nih.gov/10720024/), doi:10.1210/jcem.85.3.6437. PubMed-verified 2026-12-15: PubMed abstract: 9 hypogonadal men, 100 mg T gel daily for 7 days; day-7 AUC0-24 706 +/- 59 (one site) and 868 +/- 72 (four sites) nmol*h/L.
- **brennan2001**: Brennan JJ et al., 2001, Ther Drug Monit 23(2):134-138. PMID [11294513](https://pubmed.ncbi.nlm.nih.gov/11294513/), doi:10.1097/00007691-200104000-00007. PubMed-verified 2026-12-15: PubMed abstract: week-12 median E2 0.625/1.25/2.5 g gel (0.375/0.75/1.5 mg E2) = 25.0/32.0/60.0 pg/mL; 50 ug/day patch = 38.5 pg/mL, RIA.
- **singh2001**: Singh AB et al., 2001, J Clin Endocrinol Metab 86(6):2437-2445. PMID [11397836](https://pubmed.ncbi.nlm.nih.gov/11397836/), doi:10.1210/jcem.86.6.7525. PubMed-verified 2026-12-15: PubMed abstract: 10 healthy hypogonadal men, two patches nominal 10 mg T/day for 28 days; steady-state total T Cavg 506 +/- 88 ng/dL and free T 55 +/- 9 pg/mL.
- **hossain2003**: Hossain M et al., 2003, Maturitas 46(3):187-198. PMID [14585521](https://pubmed.ncbi.nlm.nih.gov/14585521/), doi:10.1016/s0378-5122(03)00190-7. PubMed-verified 2026-12-15: PubMed abstract: single-dose 84 h Estradot 50 and 100 ug/day baseline-uncorrected Cmax 54.8 and 106.2 pg/mL.
- **mazer2005**: Mazer N et al., 2005, J Sex Med 2(2):213-226. PMID [16422889](https://pubmed.ncbi.nlm.nih.gov/16422889/), doi:10.1111/j.1743-6109.2005.20231.x. PubMed-verified 2026-12-15: PubMed abstract: 28 hypogonadal men, crossover patch 5 mg/day vs 1% gel 5 g/day (nominal 5 mg/day) for 14 days; patch/gel Cavg ratio 1.030 (90% CI 0.936-1.133), Cmax ratio 1.086 (90% CI 0.974-1.211).
- **moisey2008**: Moisey R et al., 2008, Clin Endocrinol (Oxf) 69(4):642-647. PMID [18394021](https://pubmed.ncbi.nlm.nih.gov/18394021/), doi:10.1111/j.1365-2265.2008.03251.x. PubMed-verified 2026-12-15: PubMed abstract: 51 hypogonadal men, 1000 mg IM TU at baseline and 6 weeks; week-18 mean total T 17.2 nmol/L (range 5.4-32.8).
- **handelsman1990**: Handelsman DJ, Conway AJ, Boylan LM, 1990, J Clin Endocrinol Metab 71(1):216-222. PMID [2115044](https://pubmed.ncbi.nlm.nih.gov/2115044/), doi:10.1210/jcem-71-1-216. PubMed-verified 2026-12-15: PubMed abstract: 111 pellet implantations in 43 men; residue-derived release rate 1.5 (95% CI 1.3-1.6) mg/day per 200 mg pellet.
- **yin2012**: Yin AY et al., 2012, J Androl 33(2):190-201. PMID [21474786](https://pubmed.ncbi.nlm.nih.gov/21474786/), doi:10.2164/jandrol.111.013169, PMC4168025. PubMed-verified 2026-12-15: PubMed record + PMC4168025 full text: 200 mg T-equivalent oral TU BID for 28 days; day-28 Cavg 17.9 +/- 2.0 nmol/L; formulation states 100 mg T equivalent = 158.3 mg TU.
- **thurman2013**: Thurman A et al., 2013, Contraception 87(6):738-743. PMID [23265980](https://pubmed.ncbi.nlm.nih.gov/23265980/), doi:10.1016/j.contraception.2012.11.010. PubMed-verified 2026-12-15: PubMed abstract: 15 surgically sterile women, three 5 mg estradiol cypionate injections every 28 days, steady-state mean E2 peak 254 pg/mL at 3.3 days, LC-MS/MS.
- **mcfarland2017**: McFarland J et al., 2017, J Endocr Soc 1(8):1095-1103. PMID [29264562](https://pubmed.ncbi.nlm.nih.gov/29264562/), doi:10.1210/js.2017-00148, PMC5686655. PubMed-verified 2026-12-15: PubMed record + PMC5686655 full text: 11 trans men on weekly SC testosterone cypionate, median dose 75 mg/week (range 50-100); 7-sample mean total T 627 +/- 206 ng/dL, free T 146 +/- 51 pg/mL by equilibrium dialysis.
- **rogol2018**: Rogol AD et al., 2018, Can Urol Assoc J 12(7):E349-E356. PMID [29603916](https://pubmed.ncbi.nlm.nih.gov/29603916/), doi:10.5489/cuaj.4898, PMC6118055. PubMed-verified 2026-12-15: PubMed record + PMC6118055 full text Tables 2-3: 18 eugonadal men (PK n=14, mean weight 84.9 kg), 11 mg T TID; baseline-corrected Cmax 527 +/- 176 ng/dL and AUC24 3841 +/- 2713 h*ng/dL.
- **leinung2018**: Leinung MC, Feustel PJ, Joseph J, 2018, Transgend Health 3(1):74-81. PMID [29756046](https://pubmed.ncbi.nlm.nih.gov/29756046/), doi:10.1089/trgh.2017.0035, PMC5944393. PubMed-verified 2026-12-15: PubMed record + PMC5944393 full text: multiple regression reported 17-beta estradiol increased by 16.3 (SE 2.1) pg/mL per mg/day of oral estradiol.
- **turner2019**: Turner L et al., 2019, J Endocr Soc 3(8):1531-1540. PMID [31384715](https://pubmed.ncbi.nlm.nih.gov/31384715/), doi:10.1210/js.2019-00134, PMC6676071. PubMed-verified 2026-12-15: PubMed abstract: 20 men, 1000 mg TU IM or SC; DBS-based PK Tmax 3.3 vs 8.0 days and model-predicted Cmax 9.6 vs 8.4 ng/mL (IM vs SC).
- **swerdloff2020**: Swerdloff RS et al., 2020, J Clin Endocrinol Metab 105(8):2515-2531. PMID [32382745](https://pubmed.ncbi.nlm.nih.gov/32382745/), doi:10.1210/clinem/dgaa238, PMC7282712. PubMed-verified 2026-12-15: PubMed record + PMC7282712 full text Tables 1-3: mean weight 101.4 kg, mean final dose 325.1 mg TU BID, NaF-EDTA plasma Cavg 403 ng/dL and serum-equivalent 489 +/- 155 ng/dL.
- **kaminski2021**: Kaminski J et al., 2021, Menopause 28(9):1044-1052. PMID [34183565](https://pubmed.ncbi.nlm.nih.gov/34183565/), doi:10.1097/GME.0000000000001811. PubMed-verified 2026-12-15: PubMed abstract: 10 women per arm, oral estradiol 1 mg/day for 12 weeks; SHBG 61.85 +/- 33.6 to 121.4 +/- 49.36 nmol/L.
- **doll2022**: Doll E et al., 2022, Endocr Pract 28(3):237-242. PMID [34781041](https://pubmed.ncbi.nlm.nih.gov/34781041/), doi:10.1016/j.eprac.2021.11.081. PubMed-verified 2026-12-15: PubMed abstract: 10 transgender women, single 1 mg oral and sublingual doses, LC-MS/MS.
- **rivero2023**: Rivero M-J et al., 2023, J Urol 210(1):162-170. PMID [37126399](https://pubmed.ncbi.nlm.nih.gov/37126399/), doi:10.1097/JU.0000000000003487. PubMed-verified 2026-12-15: PubMed abstract: randomized trial, IM testosterone cypionate 200 mg every 2 weeks for 4 months; mean Hct 42.7% to 46.6% in IM arm (n=31 completers).
- **wiemeyer1986**: Wiemeyer JC et al., 1986, Arzneimittelforschung 36(11):1674-1677. PMID [3814225](https://pubmed.ncbi.nlm.nih.gov/3814225/). PubMed-verified 2026-12-15: PubMed abstract: 10 mg IM estradiol enanthate, RIA; elimination half-life 5.57 days (K=0.12445/day), absorption half-life 0.46 days.
- **cortez2024**: Cortez S et al., 2024, J Endocr Soc 8(8):bvae108. PMID [38962490](https://pubmed.ncbi.nlm.nih.gov/38962490/), doi:10.1210/jendso/bvae108, PMC11220669. PubMed-verified 2026-12-15: PubMed record + PMC11220669 full text Tables 2-3: baseline and 1-month trough E2, mean weights by arm.
- **zhang2024**: Zhang L et al., 2024, Drug Des Devel Ther 18:2891-2904. PMID [39006193](https://pubmed.ncbi.nlm.nih.gov/39006193/), doi:10.2147/DDDT.S460681, PMC11246651. PubMed-verified 2026-12-15: PubMed record + PMC11246651 full-text Table 2/3 under fasting conditions.
- **aedo1985**: Aedo AR et al., 1985, Contraception 31(5):453-469. PMID [4028723](https://pubmed.ncbi.nlm.nih.gov/4028723/), doi:10.1016/0010-7824(85)90081-2. PubMed-verified 2026-12-15: PubMed abstract: 5 mg estradiol valerate + norethisterone enanthate (HRP-102) every 30 days; maximum exogenous E2 1570 (range 870-2820) pmol/L, RIA.
- **divigel2026**: Sirvio J et al., 2026, Drugs R D 26(3):241-254. PMID [42714801](https://pubmed.ncbi.nlm.nih.gov/42714801/), doi:10.1007/s40268-026-00552-x, PMC13771142. PubMed-verified 2026-12-15: PubMed record + PMC13771142 full text: 10 postmenopausal women, mean weight 49.9 +/- 3.1 kg, 14-day daily Divigel 0.5/1.0/1.5 mg, day-14 AUC0-24/24 values 12.4/29.7/55.0 pg/mL.
- **rosano1993**: Rosano GM et al., 1993, Lancet 342(8864):133-136. PMID [8101254](https://pubmed.ncbi.nlm.nih.gov/8101254/), doi:10.1016/0140-6736(93)91343-k. PubMed-verified 2026-12-15: PubMed abstract: 11 women with CAD, 1 mg sublingual estradiol, plasma E2 2531 +/- 1192 pmol/L at 40 min vs 155 +/- 168 pmol/L placebo.
- **kuhnz1993**: Kuhnz W et al., 1993, Contraception 48(6):557-575. PMID [8131397](https://pubmed.ncbi.nlm.nih.gov/8131397/), doi:10.1016/0010-7824(93)90118-q. PubMed-verified 2026-12-15: PubMed abstract: 15 women, single 2 mg CPA + 0.035 mg EE2; CPA Cmax 15.2 +/- 6.6 ng/mL, terminal half-life 54.0 +/- 26.0 h (biphasic 0.8 h and 54 h), CL 3.6 mL/min/kg.
- **pines1998**: Pines A et al., 1998, Menopause 5(2):79-85. PMID [9689200](https://pubmed.ncbi.nlm.nih.gov/9689200/). PubMed-verified 2026-12-15: PubMed abstract: 24 postmenopausal women, 4 mg sublingual estradiol, mean serum E2 at 60 min 1759 +/- 704 pg/mL.

Context references checked via PubMed (not used as numeric targets unless in the table above):

- **ropponen2005**: PMID [15784702](https://pubmed.ncbi.nlm.nih.gov/15784702/) — PubMed abstract: oral but not transdermal estradiol increased SHBG by 67-171% in control postmenopausal women.
- **madsen2021**: PMID [33599731](https://pubmed.ncbi.nlm.nih.gov/33599731/) — PubMed abstract: 1073 trans men; Hct 0.39 at baseline to 0.45 after 1 year.
- **nackeeran2022**: PMID [34445892](https://pubmed.ncbi.nlm.nih.gov/34445892/) — PubMed abstract: network meta-analysis of 29 RCTs; mean Hct increases 3.0% gel, 4.3% oral TU, 1.4% patch, 4.0% IM TE/TC, 1.6% IM TU.
- **okano2025**: PMID [39011565](https://pubmed.ncbi.nlm.nih.gov/39011565/) — PubMed abstract: systematic review, Hct increases with injectable testosterone esters/TU in trans men.
- **misakian2025**: PMID [40639470](https://pubmed.ncbi.nlm.nih.gov/40639470/) — PubMed abstract: 357 patients on weekly injectable E2; median E2 232 pg/mL and total T 17 ng/dL; 82.6% achieved T<50 ng/dL.
- **casper1981**: PMID [7454177](https://pubmed.ncbi.nlm.nih.gov/7454177/) — PubMed abstract verified qualitative rapid sublingual rise within 30 minutes after 2 mg; no absolute baseline concentration, so not used as a numeric target.
- **price1997**: PMID [9052581](https://pubmed.ncbi.nlm.nih.gov/9052581/) — PubMed abstract verified qualitative rapid sublingual burst/decline over first 6 hours; numeric 1 h/3 h levels quoted in existing tests are secondary and are not used as numeric targets here.

