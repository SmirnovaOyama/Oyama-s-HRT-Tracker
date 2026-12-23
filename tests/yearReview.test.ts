import { describe, expect, it } from 'vitest';
import { Ester, Route, runSimulation, type DoseEvent, type LabResult } from '../src/domain';
import { reviewYear, yearInSeason, yearsLogged } from '../src/utils/yearReview';
import { SNOW_W, snowScene } from '../src/utils/yearSnow';
import { calendarPlot, dateSpan, daysParts, levelPlot } from '../src/utils/yearPlot';

const HOUR = 3600000;
const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime();
let id = 0;
const dose = (ms: number, over: Partial<DoseEvent> = {}): DoseEvent => ({
    id: `d${id++}`,
    route: Route.injection,
    ester: Ester.EV,
    doseMG: 4,
    timeH: ms / HOUR,
    extras: {},
    ...over,
});
const lab = (ms: number, unit: LabResult['unit'] = 'pg/ml'): LabResult => ({
    id: `l${id++}`,
    timeH: ms / HOUR,
    concValue: 150,
    unit,
});
const review = (events: DoseEvent[], over: Partial<Parameters<typeof reviewYear>[0]> = {}) =>
    reviewYear({
        year: 2025,
        events,
        labResults: [],
        simulation: null,
        calibrationFn: () => 1,
        isTransmasc: false,
        now: at(2026, 6, 1),
        ...over,
    });
/** A dose every `step` days from a date, `n` of them. */
const every = (step: number, n: number, m: number, d: number, over: Partial<DoseEvent> = {}) =>
    Array.from({ length: n }, (_, i) => dose(at(2025, m, d + i * step), over));

describe('the year a review is of', () => {
    it('offers years with a dose already taken, newest first', () => {
        const events = [
            dose(at(2024, 3, 1)),
            dose(at(2026, 1, 2)),
            dose(at(2027, 1, 1)),
            dose(at(2023, 5, 1), { route: Route.patchRemove, ester: Ester.E2 }),
        ];
        expect(yearsLogged(events, at(2026, 6, 1))).toEqual([2026, 2024]);
    });

    it('is this year in December, the last one in January, and none in between', () => {
        expect(yearInSeason(at(2025, 12, 1, 0))).toBe(2025);
        expect(yearInSeason(at(2026, 1, 31, 23))).toBe(2025);
        expect(yearInSeason(at(2026, 2, 1, 0))).toBeNull();
        expect(yearInSeason(at(2025, 11, 30, 23))).toBeNull();
    });
});

describe('what is counted', () => {
    it('keeps to the calendar year, and leaves out planned doses and patch removals', () => {
        const now = at(2025, 7, 1);
        const r = review(
            [
                dose(at(2024, 12, 31, 23)),
                dose(at(2025, 1, 1, 0)),
                dose(at(2025, 1, 1, 20)),
                dose(at(2025, 5, 5), { route: Route.patchRemove }),
                dose(at(2025, 8, 1)),
            ],
            { now },
        );
        expect(r.doses).toBe(2);
        expect(r.daysWithDose).toBe(1);
        expect(r.perDay).toHaveLength(365);
        expect(r.perDay[0]).toBe(2);
        expect(r.perDay[1]).toBe(0);
        expect(r.perDay[364]).toBeNull();
        expect(r.to).toBe(now);
    });

    it('puts 31 December of a leap year on its last day', () => {
        const r = review([dose(at(2024, 12, 31, 23))], { year: 2024 });
        expect(r.perDay).toHaveLength(366);
        expect(r.perDay[365]).toBe(1);
        expect(calendarPlot(r, 600).cells).toHaveLength(366);
    });

    it('starts at the first dose of a log that began that year', () => {
        expect(review([dose(at(2025, 3, 4))]).from).toBe(at(2025, 3, 4));
        expect(review([dose(at(2024, 3, 4)), dose(at(2025, 3, 4))]).from).toBe(at(2025, 1, 1, 0));
    });

    it('calls a medicine new only in a log that was already going', () => {
        const cpa = { route: Route.oral, ester: Ester.CPA };
        expect(review([dose(at(2025, 1, 5)), dose(at(2025, 6, 1), cpa)]).drugs.map(d => d.isNew)).toEqual([
            false,
            false,
        ]);
        const r = review([dose(at(2024, 6, 1)), ...every(7, 3, 1, 5), dose(at(2025, 6, 1), cpa)]);
        expect(r.drugs.map(d => [d.ester, d.doses, d.isNew])).toEqual([
            [Ester.EV, 3, false],
            [Ester.CPA, 1, true],
        ]);
    });

    it('keeps the labs of the hormone the mode is about', () => {
        const labResults = [lab(at(2025, 9, 1)), lab(at(2025, 2, 1), 'pmol/l'), lab(at(2025, 3, 1), 'ng/dl')];
        expect(review([], { labResults }).labs.map(l => l.unit)).toEqual(['pmol/l', 'pg/ml']);
        expect(review([], { labResults, isTransmasc: true }).labs.map(l => l.unit)).toEqual(['ng/dl']);
    });
});

describe('the longest steady stretch', () => {
    it('credits a weekly injection for the weeks it covers', () => {
        expect(review(every(7, 10, 1, 6)).stretch?.days).toBe(64);
    });

    it('forgives a dose a few days late and ends at a missed one', () => {
        const late = [...every(7, 5, 1, 6), ...every(7, 5, 2, 13)]; // 3 Feb, then 13 Feb: 10 days
        expect(review(late).stretch?.days).toBe(28 + 10 + 28 + 1);
        const missed = [...every(7, 5, 1, 6), ...every(7, 6, 2, 17)]; // 3 Feb, then 17 Feb: 14 days
        expect(review(missed).stretch?.days).toBe(36);
    });

    it('ends a daily one at a day without', () => {
        const pills = { route: Route.sublingual, ester: Ester.E2 };
        const r = review([...every(1, 20, 1, 1, pills), ...every(1, 9, 1, 22, pills)]);
        expect(r.stretch?.days).toBe(20);
    });

    it('needs three days with a dose', () => {
        expect(review(every(7, 2, 1, 6)).stretch).toBeNull();
        expect(review([1, 5, 9, 13].map(h => dose(at(2025, 1, 6, h)))).stretch).toBeNull();
    });

    it('counts calendar days across a clock change', () => {
        expect(review(every(1, 120, 2, 1)).stretch?.days).toBe(120);
    });
});

describe('the level', () => {
    const events = every(7, 30, 3, 3);
    const simulation = runSimulation(events, 70);

    it('is averaged from the first dose on, by the week', () => {
        const r = review(events, { simulation });
        expect(r.weeks[0].t).toBeGreaterThan(at(2025, 3, 3, 0));
        for (const w of r.weeks) {
            expect(w.low).toBeLessThanOrEqual(w.average);
            expect(w.high).toBeGreaterThanOrEqual(w.average);
        }
        expect(r.average).toBeGreaterThan(0);
    });

    it('stops at now and follows the calibration', () => {
        const now = at(2025, 6, 1);
        const r = review(events, { simulation, now });
        expect(r.weeks[r.weeks.length - 1].t).toBeLessThan(now);
        const doubled = review(events, { simulation, now, calibrationFn: () => 2 });
        expect(doubled.average).toBeCloseTo(r.average! * 2, 6);
    });

    it('is absent where nothing taken has a level model', () => {
        const spiro = every(1, 60, 3, 3, { route: Route.oral, ester: Ester.SPIRO });
        const r = review(spiro, { simulation: runSimulation(spiro, 70) });
        expect(r.weeks).toEqual([]);
        expect(r.average).toBeNull();
        expect(levelPlot(r, 600, 160, true)).toBeNull();
        expect(r.doses).toBe(60);
    });

    it('is drawn within its plot, a lab above the curve included', () => {
        const high = { ...lab(at(2025, 5, 5)), concValue: 900 };
        const r = review(events, { simulation, labResults: [high] });
        const plot = levelPlot(r, 600, 160, true)!;
        expect(plot.labs).toHaveLength(1);
        expect(plot.labs[0].y).toBeGreaterThanOrEqual(0);
        expect(levelPlot(r, 600, 160, false)!.labs).toEqual([]);
        expect(plot.line + plot.band).not.toMatch(/NaN|Infinity/);
    });
});

it('sets a number of days apart from its unit in every language', () => {
    expect(daysParts(143, 'en-US')).toEqual({ value: '143', unit: 'days' });
    expect(daysParts(1, 'en-US')).toEqual({ value: '1', unit: 'day' });
    expect(daysParts(143, 'ru-RU')).toEqual({ value: '143', unit: 'дня' });
    for (const locale of ['zh-CN', 'zh-TW', 'zh-HK', 'ja-JP', 'ko-KR', 'tr-TR', 'uk-UA']) {
        const { value, unit } = daysParts(143, locale);
        expect(value).toBe('143');
        expect(unit).not.toBe('');
    }
});

describe('the year as a landscape', () => {
    const events = every(7, 30, 3, 3); // Mondays at 9, to 22 September
    const r = review(events, { simulation: runSimulation(events, 70), now: at(2025, 9, 1) });
    const scene = snowScene(r);

    it('is a range a month, all of it within the scene', () => {
        expect(scene.ranges).toHaveLength(12);
        for (const range of scene.ranges) {
            expect(range).toHaveLength(SNOW_W);
            for (const h of range) expect(h >= 0 && h <= 1).toBe(true);
        }
        expect(Math.max(...scene.ranges.flat())).toBeCloseTo(1, 1);
    });

    it('lies flat before the first dose and after now', () => {
        expect(Math.max(...scene.ranges[0], ...scene.ranges[1])).toBe(0);
        expect(Math.max(...scene.ranges[3])).toBeGreaterThan(0.5);
        expect(Math.max(...scene.ranges[10])).toBeLessThan(0.01);
    });

    it('plants a tree for every dose, on its day', () => {
        expect(scene.trees).toHaveLength(r.doses);
        const [first] = scene.trees;
        expect(first.range).toBe(2);
        expect(first.x).toBe(Math.floor(((2 + 9 / 24) / 31) * SNOW_W));
        for (const tree of scene.trees) {
            expect(tree.x).toBeLessThan(SNOW_W);
            expect(tree.ground).toBe(scene.ranges[tree.range][tree.x]);
        }
    });

    it('stands two medicines taken together side by side', () => {
        const cpa = { route: Route.oral, ester: Ester.CPA };
        const pair = snowScene(review([dose(at(2025, 5, 5)), dose(at(2025, 5, 5), cpa)])).trees;
        expect(pair[1].x).toBe(pair[0].x + 1);
        expect(new Set(pair.map(tree => tree.drug)).size).toBe(2);
    });

    it('is snowfields and trees where there is no level model', () => {
        const spiro = snowScene(review(every(1, 60, 3, 3, { route: Route.oral, ester: Ester.SPIRO })));
        expect(Math.max(...spiro.ranges.flat())).toBe(0);
        expect(spiro.trees).toHaveLength(60);
    });
});

it('writes a stretch of dates out in Chinese and Japanese', () => {
    const [a, b] = [at(2025, 1, 1), at(2025, 12, 22)];
    expect(dateSpan(a, b, 'zh-CN')).toBe('1月1日\u201312月22日');
    expect(dateSpan(a, a, 'ja-JP')).toBe('1月1日');
    expect(dateSpan(b, a, 'en-US')).toBe('Dec 22');
});
