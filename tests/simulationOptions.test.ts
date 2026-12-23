import { describe, expect, it } from 'vitest';
import { Ester, Route, runSimulation } from '../src/domain';
import { BW, NOW_H, dose } from './helpers';

const events = [dose(Route.oral, Ester.E2, 2, NOW_H - 100)];
const defaultKeys = Object.keys(runSimulation(events, BW)!).sort();
const keysWith = (options: Record<string, unknown>) => Object.keys(runSimulation(events, BW, null, options)!).sort();

describe('runSimulation options that are switched off', () => {
    // Each switch used to be read from its name alone, so `false` turned it on.
    it.each([
        ['dynamicShbg', false],
        ['dynamicShbg', null],
        ['dynamicShbg', 0],
        ['shbgDynamic', false],
        ['hpg', false],
        ['hpg', null],
        ['endogenous', false],
        ['bicalutamide', false],
        ['antiandrogen', false],
        ['swallowedE2', false],
    ])('%s: %s leaves the default result', (key, value) => {
        expect(keysWith({ [key]: value })).toEqual(defaultKeys);
    });

    // Number(null), Number('') and Number(false) are all 0, a valid baseline.
    it.each([null, '', '   ', false, true, [], 'abc', NaN, -1])('testosteroneBaseline: %j is no baseline', value => {
        for (const key of ['testosteroneBaseline', 'testosteroneBaselineNgDl', 'ttBaseline', 'ttBaselineNgDl']) {
            const sim = runSimulation(events, BW, null, { [key]: value })!;
            expect(Object.keys(sim).sort()).toEqual(defaultKeys);
            expect(sim.concNGdL_T.every(v => v === 0)).toBe(true);
        }
    });
});

describe('runSimulation options that are switched on', () => {
    it('dynamicShbg: true and shbg: "dynamic" both add the SHBG curve', () => {
        expect(runSimulation(events, BW, null, { dynamicShbg: true })!.shbgNM).toBeDefined();
        expect(runSimulation(events, BW, null, { shbg: 'dynamic' })!.shbgNM).toBeDefined();
    });

    it('hpg: true adds the HPG activity curve without a baseline', () => {
        const sim = runSimulation(events, BW, null, { hpg: true })!;
        expect(sim.rHPG).toHaveLength(sim.timeH.length);
        expect(sim.endogenousTNgDl).toBeUndefined();
    });

    it('a baseline of 0 is still a baseline', () => {
        const sim = runSimulation(events, BW, null, { testosteroneBaseline: 0 })!;
        expect(sim.rHPG).toBeDefined();
        expect(sim.endogenousTNgDl!.every(v => v === 0)).toBe(true);
    });

    it('a baseline given as a numeric string is read as that number', () => {
        const asNumber = runSimulation(events, BW, null, { testosteroneBaselineNgDl: 500 })!;
        const asString = runSimulation(events, BW, null, { testosteroneBaselineNgDl: ' 500 ' })!;
        expect(asString.concNGdL_T).toEqual(asNumber.concNGdL_T);
        expect(asString.endogenousTNgDl).toEqual(asNumber.endogenousTNgDl);
    });
});
