import type { CalibrationResult } from '../domain/calibration';

/*
 * The band drawn around the estimated curve on the Overview: how far the
 * estimate typically falls from this person's own blood tests.
 *
 * It is the calibration's own fit error, so it exists only once there are
 * enough labs to estimate one, and only for estradiol, the curve the
 * calibration fits. It is one standard deviation in log space — the same
 * "typical error" the calibration page names — and not a confidence interval:
 * it says nothing about the assay's own error, nor about how far the model
 * sits from the literature (docs/validation). The error is a ratio rather
 * than a number of pg/mL, so the band is the curve multiplied and divided by
 * the same factor, never a strip of fixed height.
 */

/** A ±% as a half-width in log space, the space the fit's error is measured in. */
export const logSdFromPct = (pct: number): number => Math.log(1 + pct / 100);

/** The reverse, for naming the band on screen. */
export const pctFromLogSd = (sd: number): number => (Math.exp(sd) - 1) * 100;

/** The band's label: a small positive band reads as "under 1%", never as ±0%. */
export const formatBandPct = (pct: number): string => {
    if (!Number.isFinite(pct) || pct <= 0) return '';
    return pct < 0.5 ? '±<1%' : `±${Math.round(pct)}%`;
};

/**
 * The band's half-width at a moment, or null when nothing estimates one:
 * testosterone has no calibration, and neither has estradiol before two labs.
 *
 * Full Bayes and Personal PK carry a posterior SD per moment, which tightens
 * around a lab and widens as it ages; every other method has a single width
 * for the whole curve. A posterior SD that comes back as nothing usable
 * (outside the sampled window) falls back to that single width rather than
 * collapsing the band to the bare line, which would read as certainty.
 */
export function errorSdFn(
    calibration: Pick<CalibrationResult, 'fitErrPct' | 'factorSdFn'>,
    isTransmasc: boolean,
): ((timeH: number) => number) | null {
    const pct = calibration.fitErrPct;
    if (isTransmasc || pct == null || !Number.isFinite(pct) || pct <= 0) return null;
    const flat = logSdFromPct(pct);
    const perTime = calibration.factorSdFn;
    if (!perTime) return () => flat;
    return (timeH: number) => {
        const sd = perTime(timeH);
        return Number.isFinite(sd) && sd > 0 ? sd : flat;
    };
}

/** The curve's value as a range. */
export const bandAround = (value: number, sd: number): { lo: number; hi: number } => {
    const factor = Math.exp(sd);
    return { lo: value / factor, hi: value * factor };
};
