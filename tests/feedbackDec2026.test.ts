import { describe, expect, it } from 'vitest';
import {
    Ester,
    ExtraKey,
    Route,
    getToE2Factor,
    hasNoE2Equivalent,
    sublingualThetaFromHold,
    type DoseEvent,
} from '../src/domain';
import { hormoneOf } from '../src/utils/regimen';
import {
    draftHoldOk,
    draftToItem,
    freshDraft,
    itemToDraft,
    nextDoseDayH,
    parseFrequency,
    planStatus,
    regimensFromPlan,
    type PlanItem,
} from '../src/utils/plan';

// From a user's feedback email, December 2026.

const dayH = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h).getTime() / 3600000;

describe('bicalutamide is an anti-androgen, not an estradiol', () => {
    it('has no estradiol equivalent: its dose stays the number typed', () => {
        expect(getToE2Factor(Ester.BICA)).toBe(1);
        expect(hasNoE2Equivalent(Ester.BICA)).toBe(true);
        expect(hasNoE2Equivalent(Ester.CPA)).toBe(true);
        expect(hasNoE2Equivalent(Ester.EV)).toBe(false);
    });

    it('is not taken for the estradiol regimen the what-if starts from', () => {
        expect(hormoneOf(Ester.BICA)).toBe('AA');
        const plan: PlanItem[] = [
            { id: 'b', route: Route.oral, ester: Ester.BICA, doseMG: 50, extras: {}, everyDays: 1, timesPerDay: 1 },
        ];
        const [r] = regimensFromPlan(plan, [], dayH(2026, 12, 5, 12));
        expect(r.hormone).toBe('AA');
    });
});

describe('every so many half days', () => {
    it('reads a typed half-day rhythm', () => {
        expect(parseFrequency('e1.5')).toMatchObject({ everyDays: 1.5, timesPerDay: 1 });
    });

    it('every 1.5 days, taken each morning, falls on days 0, 1, 3, 4, 6', () => {
        const at = (d: number) => dayH(2026, 12, 1 + d, 8);
        const times: number[] = [at(0)];
        const days: number[] = [0];
        for (let i = 0; i < 4; i++) {
            const next = nextDoseDayH(1.5, times);
            const d = Math.round((next - dayH(2026, 12, 1)) / 24);
            days.push(d);
            times.push(at(d));
        }
        expect(days).toEqual([0, 1, 3, 4, 6]);
    });

    it('a patch twice a week stays on the same two weekdays', () => {
        const at = (d: number) => dayH(2026, 12, 1 + d, 9);
        expect(Math.round((nextDoseDayH(3.5, [at(0), at(3)]) - dayH(2026, 12, 1)) / 24)).toBe(7);
        expect(Math.round((nextDoseDayH(3.5, [at(3), at(7)]) - dayH(2026, 12, 1)) / 24)).toBe(10);
    });

    it('rests on the day between, then is due', () => {
        const item: PlanItem = {
            id: 'b',
            route: Route.oral,
            ester: Ester.BICA,
            doseMG: 50,
            extras: {},
            everyDays: 1.5,
            timesPerDay: 1,
        };
        const ev = (h: number): DoseEvent => ({
            id: String(h),
            route: Route.oral,
            ester: Ester.BICA,
            doseMG: 50,
            extras: {},
            timeH: h,
        });
        const events = [ev(dayH(2026, 12, 1, 8)), ev(dayH(2026, 12, 2, 8))];
        expect(planStatus(item, events, dayH(2026, 12, 3, 12)).kind).toBe('rest');
        expect(planStatus(item, events, dayH(2026, 12, 4, 7)).kind).toBe('due');
    });
});

describe('a sublingual plan item with its own hold time', () => {
    it('stores the hold time as θ and reads it back', () => {
        const draft = { ...freshDraft(Route.sublingual, Ester.E2), slHold: 20 };
        const item = draftToItem(draft, 'x')!;
        expect(item.extras[ExtraKey.sublingualTheta]).toBeCloseTo(sublingualThetaFromHold(20), 12);
        expect(item.extras[ExtraKey.sublingualTier]).toBeUndefined();
        expect(itemToDraft(item).slHold).toBeCloseTo(20, 1);
    });

    it('keeps a tier when no time is typed, and refuses a time out of range', () => {
        const tier = draftToItem(freshDraft(Route.sublingual, Ester.E2), 'x')!;
        expect(tier.extras[ExtraKey.sublingualTier]).toBe(2);
        expect(itemToDraft(tier).slHold).toBeNull();
        const bad = { ...freshDraft(Route.sublingual, Ester.E2), slHold: NaN };
        expect(draftHoldOk(bad)).toBe(false);
        expect(draftToItem(bad, 'x')).toBeNull();
    });
});
