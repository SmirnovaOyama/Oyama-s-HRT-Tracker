import { describe, expect, it } from 'vitest';
import { bandLabels } from '../src/utils/railLabels';

// The Overview's scales, two decades each, spaced logarithmically.
const on = (from: number, v: number) => Math.log10(v / from) / 2;
const labels = (from: number, low: number, high: number, width: number) =>
    bandLabels({ text: String(low), at: on(from, low) }, { text: String(high), at: on(from, high) }, width);
const texts = (from: number, low: number, high: number, width: number) =>
    labels(from, low, high, width).map(l => l.text);
/** Room for the scale on a phone 375 px wide. */
const PHONE = 335;

describe('the limits written under the scale', () => {
    it('stand each under its own place while there is room', () => {
        expect(labels(10, 100, 200, PHONE)).toEqual([
            { text: '100', at: 0.5 },
            { text: '200', at: on(10, 200) },
        ]);
        expect(texts(10, 68, 163, PHONE)).toEqual(['68', '163']);
        expect(texts(30, 300, 1000, PHONE)).toEqual(['300', '1000']);
        expect(texts(10, 150, 170, 1400)).toEqual(['150', '170']);
        // Before the scale has been measured.
        expect(texts(10, 150, 170, 0)).toEqual(['150', '170']);
    });

    it('are written as one where they would run into each other', () => {
        expect(texts(10, 150, 170, PHONE)).toEqual(['150–170']);
        expect(texts(30, 288, 433, PHONE)).toEqual(['288–433']);
        expect(labels(10, 150, 170, PHONE)[0].at).toBeCloseTo((on(10, 150) + on(10, 170)) / 2, 10);
        // Limits that round to the same figure.
        expect(texts(10, 150, 150, PHONE)).toEqual(['150']);
    });

    it('never overlap, nor leave the scale when written as one', () => {
        for (const width of [240, 280, 320, 335, 350, 420, 600]) {
            for (let low = 10; low < 1000; low = Math.ceil(low * 1.13)) {
                for (let high = low + 1; high <= 1000; high = Math.ceil(high * 1.17)) {
                    const [a, b] = labels(10, low, high, width);
                    const half = (l: { text: string }) => (l.text.length * 8) / 2;
                    if (b) expect(b.at * width - half(b)).toBeGreaterThan(a.at * width + half(a));
                    else {
                        expect(a.at * width - half(a)).toBeGreaterThanOrEqual(-1e-9);
                        expect(a.at * width + half(a)).toBeLessThanOrEqual(width + 1e-9);
                    }
                }
            }
        }
    });
});
