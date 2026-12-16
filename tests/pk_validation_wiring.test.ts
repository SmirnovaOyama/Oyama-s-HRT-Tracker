import { describe, expect, it } from 'vitest';
import { Ester, Route, runSimulation } from '../src/domain';
import { tClearance } from '../src/domain/shared/params';
import { DEFAULT_SHBG_MODEL, shbgCurve } from '../src/domain/shbg';
import { BW, NOW_H, regimen } from './helpers';

describe('validation-discovered model wiring fixes', () => {
    it('treats subcutaneous testosterone as a depot route sharing injection clearance', () => {
        const event = { id: 'sc-test', route: Route.sc, ester: Ester.TE, doseMG: 100, timeH: NOW_H, extras: {} };
        const clearance = tClearance(event, null, BW);
        expect(clearance).toBeCloseTo(tClearance({ ...event, route: Route.injection }, null, BW), 12);
        expect(clearance).toBeLessThan(tClearance({ ...event, route: Route.gel }, null, BW));
    });

    it('drives dynamic SHBG from swallowed oral estradiol when only dynamicShbg is requested', () => {
        const events = regimen(Route.oral, Ester.E2, 2, 24, 30, NOW_H - 24);
        const sim = runSimulation(events, BW, null, { dynamicShbg: true })!;
        expect(sim.concPGmL_E2_swallowed).toBeDefined();
        expect(Math.max(...(sim.concPGmL_E2_swallowed ?? []))).toBeGreaterThan(0);
        expect(sim.shbgNM).toBeDefined();
        expect(sim.concPGmL_E2_free_dynamic).toBeDefined();
        expect(Math.max(...(sim.shbgNM ?? [0]))).toBeGreaterThan(40);
        expect(sim.shbgNM?.[sim.shbgNM.length - 1]).toBeCloseTo(
            shbgCurve(sim, DEFAULT_SHBG_MODEL)[sim.timeH.length - 1]!,
            9,
        );
    });
});
