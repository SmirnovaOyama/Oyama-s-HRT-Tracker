import { describe, expect, it } from 'vitest';
import { bandAround, errorSdFn, formatBandPct, logSdFromPct, pctFromLogSd } from '../src/utils/chartBand';

const cal = (fitErrPct: number | null, factorSdFn?: (timeH: number) => number) => ({ fitErrPct, factorSdFn });

describe('the chart error band', () => {
    it('turns a ±% into log space and back', () => {
        for (const pct of [5, 18, 42, 150]) expect(pctFromLogSd(logSdFromPct(pct))).toBeCloseTo(pct, 9);
    });

    it('is a ratio, so it reaches further up than down', () => {
        const { lo, hi } = bandAround(200, logSdFromPct(20));
        expect(hi).toBeCloseTo(240, 6);
        expect(lo).toBeCloseTo(200 / 1.2, 6);
        // A level can be low, but never negative, however wide the band.
        expect(bandAround(10, logSdFromPct(400)).lo).toBeGreaterThan(0);
    });

    it('draws nothing without labs enough to estimate an error', () => {
        expect(errorSdFn(cal(null), false)).toBeNull();
    });

    it('draws nothing for testosterone, which has no calibration', () => {
        expect(errorSdFn(cal(18), true)).toBeNull();
        expect(
            errorSdFn(
                cal(18, () => 0.3),
                true,
            ),
        ).toBeNull();
    });

    it('refuses an error that is not a usable number', () => {
        for (const pct of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) expect(errorSdFn(cal(pct), false)).toBeNull();
    });

    it('uses one width for the methods that report only one', () => {
        const sd = errorSdFn(cal(18), false)!;
        expect(sd(0)).toBeCloseTo(logSdFromPct(18), 9);
        expect(sd(10_000)).toBeCloseTo(sd(0), 9);
    });

    it('follows the per-moment width when the method reports one', () => {
        // Full Bayes: tight at the lab, wider a month later.
        const sd = errorSdFn(
            cal(18, t => (t < 100 ? 0.1 : 0.4)),
            false,
        )!;
        expect(sd(0)).toBeCloseTo(0.1, 9);
        expect(sd(500)).toBeCloseTo(0.4, 9);
    });

    it('falls back to the single width where the per-moment one says nothing', () => {
        const flat = logSdFromPct(18);
        const sd = errorSdFn(
            cal(18, () => Number.NaN),
            false,
        )!;
        expect(sd(0)).toBeCloseTo(flat, 9);
        // Zero would draw the band onto the line itself and read as certainty.
        expect(
            errorSdFn(
                cal(18, () => 0),
                false,
            )!(0),
        ).toBeCloseTo(flat, 9);
    });

    it('names a small band as under one percent instead of rounding it to zero', () => {
        expect(formatBandPct(0.4)).toBe('±<1%');
        expect(formatBandPct(0.5)).toBe('±1%');
        expect(formatBandPct(18.4)).toBe('±18%');
        expect(formatBandPct(0)).toBe('');
        expect(formatBandPct(Number.NaN)).toBe('');
    });
});
