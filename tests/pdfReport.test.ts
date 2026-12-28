import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DoseEvent, Ester, ExtraKey, LabResult, Route } from '../src/domain';
import type { PlanItem } from '../src/utils/plan';
import { REPORT_INK, buildPDFDocument } from '../src/services/pdfReport';

const at = (y: number, m: number, d: number, h = 9, min = 5) => new Date(y, m - 1, d, h, min).getTime() / 3600000;
const dose = (timeH: number, over: Partial<DoseEvent> = {}): DoseEvent => ({
    id: `d${timeH}`,
    route: Route.injection,
    timeH,
    doseMG: 4,
    ester: Ester.EV,
    extras: {},
    ...over,
});
const lab = (timeH: number, over: Partial<LabResult> = {}): LabResult => ({
    id: `l${timeH}`,
    timeH,
    concValue: 182,
    unit: 'pg/ml',
    ...over,
});

const now = new Date(2026, 11, 20, 15, 19);
/** The text of each page, in the order it was written. jsPDF leaves pages uncompressed. */
const pagesOf = (events: DoseEvent[], labResults: LabResult[] = [], plan: PlanItem[] = []) => {
    const doc = buildPDFDocument({ events, labResults, plan }, now);
    const pages = (doc.internal as unknown as { pages: string[][] }).pages.slice(1);
    return pages.map(ops =>
        [...ops.join('\n').matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map(m => m[1].replace(/\\([()\\])/g, '$1')),
    );
};

/** oklch() to 8-bit sRGB. */
const toRgb = (L: number, C: number, hDeg: number) => {
    const h = (hDeg * Math.PI) / 180;
    const [a, b] = [C * Math.cos(h), C * Math.sin(h)];
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map(v => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))));
};

describe('PDF report', () => {
    it.each(Object.entries(REPORT_INK))('draws --%s as the light theme has it', (name, rgb) => {
        const css = readFileSync(new URL('../src/styles/transgender-hrt-tokens.css', import.meta.url), 'utf8');
        const token = css.match(new RegExp(`--${name}: oklch\\(([\\d.]+)% ([\\d.]+) ([\\d.]+)\\)`));
        expect(token).not.toBeNull();
        expect(toRgb(Number(token![1]) / 100, Number(token![2]), Number(token![3]))).toEqual([...rgb]);
    });

    it('signs every page with the project name', () => {
        const [page] = pagesOf([dose(at(2026, 3, 2))]);
        const text = page.join(' ');
        expect(text).toContain('Transgender');
        expect(text).toContain('HRT Tracker');
    });

    it('gives every record its year and time', () => {
        const [page] = pagesOf([dose(at(2025, 3, 2, 21, 30)), dose(at(2026, 3, 2))], [lab(at(2024, 7, 9, 8, 0))]);
        expect(page).toEqual(
            expect.arrayContaining(['March 2025', 'Sun 2', '21:30', 'March 2026', 'Mon 2', '09:05', '9 Jul 2024']),
        );
        expect(page).toContain('Generated on 20 Dec 2026 at 15:19');
    });

    it('writes medicines, routes and units as the app does, not as stored codes', () => {
        const [page] = pagesOf([dose(at(2026, 3, 2))], [lab(at(2026, 3, 1)), lab(at(2026, 2, 1), { unit: 'nmol/l' })]);
        const all = expect.arrayContaining(['Estradiol valerate (EV)', 'Injection', '4 mg', '182 pg/mL', '182 nmol/L']);
        expect(page).toEqual(all);
    });

    it('shows the rate of a patch logged by rate, and no dose for a removal', () => {
        const [page] = pagesOf([
            dose(at(2026, 3, 2), {
                route: Route.patchApply,
                ester: Ester.E2,
                doseMG: 0,
                extras: { [ExtraKey.releaseRateUGPerDay]: 100 },
            }),
            dose(at(2026, 3, 5), { route: Route.patchRemove, ester: Ester.E2, doseMG: 0 }),
        ]);
        expect(page).toContain('100 µg/d');
        expect(page).toContain('Patch remove');
        expect(page).not.toContain('0 mg');
    });

    it('goes from the summary to the labs to the doses, each newest first', () => {
        const [page] = pagesOf(
            [dose(at(2026, 1, 1)), dose(at(2026, 5, 1))],
            [lab(at(2026, 2, 1)), lab(at(2026, 6, 1))],
        );
        const order = [
            'Summary',
            'Lab results',
            '1 Jun 2026',
            '1 Feb 2026',
            'Dose history',
            'May 2026',
            'January 2026',
        ];
        const found = order.map(text => page.indexOf(text));
        expect(found).not.toContain(-1);
        expect(found).toEqual([...found].sort((a, b) => a - b));
    });

    it('leaves out a section with no records', () => {
        const [doses] = pagesOf([dose(at(2026, 1, 1))]);
        expect(doses).not.toContain('Lab results');
        expect(doses).not.toContain('Current medicines');
        expect(pagesOf([], [lab(at(2026, 1, 1))])[0]).not.toContain('Dose history');
    });

    it('sums up the period and the latest result of each test, leaving out doses logged ahead', () => {
        const [page] = pagesOf(
            [dose(at(2025, 3, 2)), dose(at(2026, 12, 18)), dose(at(2027, 1, 4))],
            [lab(at(2026, 2, 1), { concValue: 90 }), lab(at(2026, 6, 1)), lab(at(2026, 5, 1), { unit: 'ng/dl' })],
        );
        expect(page).toContain('2 Mar 2025 to 18 Dec 2026');
        expect(page[page.indexOf('Latest estradiol') + 1]).toBe('182 pg/mL on 1 Jun 2026');
        expect(page[page.indexOf('Latest testosterone') + 1]).toBe('182 ng/dL on 1 May 2026');
    });

    it('takes the current medicines from the plan', () => {
        const item = { id: 'p', route: Route.oral, ester: Ester.CPA, doseMG: 12.5, extras: {} };
        const patch = { [ExtraKey.releaseRateUGPerDay]: 100 };
        const [page] = pagesOf(
            [dose(at(2026, 12, 18))],
            [],
            [
                { ...item, everyDays: 1, timesPerDay: 2 },
                {
                    ...item,
                    route: Route.patchApply,
                    ester: Ester.E2,
                    doseMG: 0,
                    extras: patch,
                    everyDays: 3.5,
                    timesPerDay: 1,
                },
            ],
        );
        const from = page.indexOf('Current medicines');
        expect(page.slice(from, from + 14)).toEqual([
            ...['Current medicines', 'From the medication plan', 'Medicine', 'Route', 'How often', 'Dose'],
            ...['Cyproterone acetate (CPA)', 'Oral', '2 times a day', '12.5 mg'],
            ...['Estradiol (E2)', 'Patch', 'Every 3.5 days', '100 µg/d'],
        ]);
    });

    it('works the current medicines out from the log when there is no plan, and says so', () => {
        const [page] = pagesOf([1, 8, 15].map(d => dose(at(2026, 12, d))));
        expect(page).toContain('Worked out from the doses logged in the past 6 weeks');
        expect(page).toContain('Weekly');
    });

    it('repeats the month and headings, and numbers every page of a long history', () => {
        const pages = pagesOf(Array.from({ length: 120 }, (_, i) => dose(at(2026, 1, 1) + i * 24)));
        expect(pages.length).toBeGreaterThan(2);
        pages.forEach((page, i) => {
            expect(page).toContain('Medicine');
            expect(page.some(text => /^[A-Z][a-z]+ 2026$/.test(text))).toBe(true);
            expect(page).toContain(`Page ${i + 1} of ${pages.length}`);
        });
        expect(pages.flat().filter(text => text === '4 mg')).toHaveLength(120);
    });

    it('never leaves a heading alone at the foot of a page', () => {
        for (let labs = 1; labs < 60; labs++) {
            const pages = pagesOf(
                [dose(at(2026, 1, 1))],
                Array.from({ length: labs }, (_, i) => lab(at(2026, 1, 1) + i * 24)),
            );
            const page = pages.find(p => p.includes('Dose history'))!;
            expect(page).toContain('4 mg');
        }
    });

    it('never leaves a month heading alone at the foot of a page', () => {
        for (let doses = 1; doses < 60; doses++) {
            const march = Array.from({ length: doses }, (_, i) => dose(at(2026, 3, 1) + i));
            const pages = pagesOf([...march, dose(at(2026, 1, 1), { doseMG: 7 })]);
            expect(pages.find(p => p.includes('January 2026'))).toContain('7 mg');
        }
    });

    it('survives a date that cannot be represented', () => {
        expect(pagesOf([dose(1e15)])[0]).toContain('Invalid date');
    });
});
