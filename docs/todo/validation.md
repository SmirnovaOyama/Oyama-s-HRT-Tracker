# Phase 10 — Validation (transmasculine)

- VPC: simulate N subjects, compute 5/50/95 percentile bands of T concentration over time; compare to observed.
- Calibration: EKF + MIPD dose adjustment (see `ekfStep`, `mipdDoseAdjust`).
- Sensitivity: vary ka, CL, Vd; report AUC and Cmax spread.
- Scenarios: hysterectomy before/after, GnRH agonist, finasteride, oral TU vs injection.

## Completed baselines

- **PubMed literature validation (frozen model `c0a9669`):** 47 targets, 27/47 pass the predeclared band, median fold error 1.4101x, within 1.5x 55.3%, within 2x 74.5%, 20 targets outside band including tracked gaps F11-01/F11-02. Report: [pkpd-validation-report.md](../validation/pkpd-validation-report.md). Run with `npm run validate:pk`.
- **Deterministic PK/PD stress test (frozen model `c0a9669`):** 4 modes × 5,000 runs/round × 10 rounds = 200,000 runs, zero failures; deterministic seeds, frozen evaluation clock, no model tuning or calibration. Report: [pk-stress-report.md](../validation/pk-stress-report.md); baseline accuracy plots: [docs/validation/plots](../validation/plots/); JSON: [pk-stress-results.json](../validation/pk-stress-results.json). Run with `npm run stress:pk`.
- **Full VPC pipeline:** still pending (scaffolding complete: EKF/MIPD + integration wrapper).
