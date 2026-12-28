import { describe, expect, it } from 'vitest';
import {
    ADJUNCT_ORAL_PK,
    Ester,
    Route,
    gnrhDepotPK,
    interpolateConcentration_Adjunct,
    interpolateConcentration_CPA,
    interpolateConcentration_E2,
    runSimulation,
} from '../src/domain';
import { BW, NOW_H, dose, scan } from './helpers';

const DAY = 24;

const oralCases: { ester: Ester; dose: number; cmax: [number, number]; tmax: [number, number] }[] = [
    { ester: Ester.P4, dose: 100, cmax: [10, 25], tmax: [1.5, 3.5] },
    { ester: Ester.SPIRO, dose: 100, cmax: [80, 220], tmax: [3, 6] },
    { ester: Ester.ANA, dose: 1, cmax: [8, 15], tmax: [1.2, 3] },
    { ester: Ester.LET, dose: 2.5, cmax: [25, 45], tmax: [1, 2.5] },
    { ester: Ester.EXE, dose: 25, cmax: [10, 22], tmax: [1, 3] },
];

describe('modeled oral adjuncts', () => {
    it.each(oralCases)('$ester has a real first-order oral curve with a plausible peak', c => {
        expect(ADJUNCT_ORAL_PK[c.ester]?.tmaxH).toBeGreaterThan(0);
        const t0 = NOW_H - 100;
        const sim = runSimulation([dose(Route.oral, c.ester, c.dose, t0)], BW)!;
        expect(sim).not.toBeNull();
        const curve = sim.adjunctConc?.[c.ester];
        expect(curve).toBeDefined();
        expect(Math.max(...curve!)).toBeGreaterThan(0);
        const { cmax, tmaxH } = scan(
            sim,
            (_s, t) => interpolateConcentration_Adjunct(sim, c.ester, t),
            t0,
            t0 + 72,
            0.1,
        );
        expect(cmax).toBeGreaterThan(c.cmax[0]);
        expect(cmax).toBeLessThan(c.cmax[1]);
        expect(tmaxH).toBeGreaterThan(c.tmax[0]);
        expect(tmaxH).toBeLessThan(c.tmax[1]);
    });

    it('keeps the E2 curve unchanged and adds only optional adjunct fields', () => {
        const t0 = NOW_H - 20;
        const e2Only = runSimulation([dose(Route.oral, Ester.E2, 2, t0)], BW)!;
        expect(e2Only.adjunctConc).toBeUndefined();

        const combined = runSimulation([dose(Route.oral, Ester.E2, 2, t0), dose(Route.oral, Ester.P4, 100, t0)], BW)!;
        expect(Object.keys(combined.adjunctConc ?? {})).toEqual([Ester.P4]);
        for (const t of [t0, t0 + 2, t0 + 10, t0 + 24]) {
            expect(interpolateConcentration_E2(combined, t)).toBeCloseTo(interpolateConcentration_E2(e2Only, t)!, 9);
        }
        expect(interpolateConcentration_CPA(combined, t0 + 4)).toBe(0);
    });

    it('keeps CPA populated in both its legacy field and the generic adjunct map', () => {
        const sim = runSimulation([dose(Route.oral, Ester.CPA, 50, NOW_H - 10)], BW)!;
        expect(sim.adjunctConc?.[Ester.CPA]).toBeDefined();
        expect(Math.max(...sim.adjunctConc![Ester.CPA]!)).toBeGreaterThan(0);
        expect(Math.max(...sim.concPGmL_CPA)).toBeGreaterThan(0);
        expect(sim.adjunctConc![Ester.CPA]).toEqual(sim.concPGmL_CPA);
    });

    it('does not turn an unsupported route into an E2 or adjunct curve', () => {
        const sim = runSimulation([dose(Route.injection, Ester.P4, 100, NOW_H - 10)], BW);
        if (sim) {
            expect(Math.max(...(sim.adjunctConc?.[Ester.P4] ?? [0]))).toBe(0);
            expect(Math.max(...sim.concPGmL_E2)).toBe(0);
        }
    });
});

describe('depot GnRH agonists', () => {
    it('picks the depot release half-life from the dose strength', () => {
        expect(gnrhDepotPK(Ester.LEUP, 3.75).releaseHalfLifeDays).toBe(28);
        expect(gnrhDepotPK(Ester.TRIP, 11.25).releaseHalfLifeDays).toBe(84);
        expect(gnrhDepotPK(Ester.LEUP, 30).releaseHalfLifeDays).toBe(168);
        expect(gnrhDepotPK(Ester.LEUP, 3.75).burstFraction).toBeCloseTo(0.04, 12);
        expect(gnrhDepotPK(Ester.LEUP, 30).burstFraction).toBeCloseTo(0.005, 12);
    });

    it.each([Ester.LEUP, Ester.TRIP])('%s injection gives a sustained curve over the depot interval', ester => {
        const t0 = NOW_H - 40 * DAY;
        const sim = runSimulation([dose(Route.injection, ester, 3.75, t0)], BW)!;
        expect(sim).not.toBeNull();
        const at = (day: number) => interpolateConcentration_Adjunct(sim, ester, t0 + day * DAY)!;
        expect(at(2 / 24)).toBeGreaterThan(0);
        expect(at(14)).toBeGreaterThan(0.1);
        expect(at(28)).toBeGreaterThan(0.1);
        // Elimination is fast, so the levels rise to a release-driven plateau,
        // not a 28-day linear decay from the first day.
        expect(at(14) / at(1)).toBeGreaterThan(0.2);
    });
});

describe('truly unmodelled adjuncts stay out of simulation', () => {
    it.each([Ester.MPA, Ester.RLX, Ester.CUSTOM])('%s alone produces no result', ester => {
        expect(runSimulation([dose(Route.oral, ester, 10, NOW_H - 10)], BW)).toBeNull();
    });
});
