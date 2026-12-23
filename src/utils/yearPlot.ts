/* How a year is laid out, shared by the page (pages/YearReview.tsx, as SVG)
   and the picture of it (utils/yearPicture.ts, on a canvas), so the two draw
   one thing: the level's weekly curve and the calendar of doses, both running
   from 1 January at the left to 31 December at the right, whatever day it is.
   All in the units of the width handed in. */

import { labInModelUnit } from '../domain';
import { monotonePath } from './chartGeometry';
import { axisTop } from './levelPicture';
import type { YearReview } from './yearReview';

export interface MonthMark {
    x: number;
    /** 0 for January. */
    month: number;
}

/** Where each month starts along `width`. */
export function monthMarks(year: number, width: number): MonthMark[] {
    const start = new Date(year, 0, 1).getTime();
    const span = new Date(year + 1, 0, 1).getTime() - start;
    return Array.from({ length: 12 }, (_, month) => ({
        month,
        x: ((new Date(year, month, 1).getTime() - start) / span) * width,
    }));
}

export interface LevelPlot {
    /** Each week's average, as one line. */
    line: string;
    /** Around it, each week's lowest day to its highest. */
    band: string;
    /** Zero, the middle and the top. */
    grid: { y: number; value: number }[];
    labs: { id: string; x: number; y: number }[];
}

/** The level's curve, or null with too little of one to draw. */
export function levelPlot(r: YearReview, width: number, height: number, withLabs: boolean): LevelPlot | null {
    if (r.weeks.length < 3) return null;
    const start = new Date(r.year, 0, 1).getTime();
    const span = new Date(r.year + 1, 0, 1).getTime() - start;
    const labs = withLabs
        ? r.labs.map(l => ({ id: l.id, t: l.timeH * 3600000, v: labInModelUnit(l) })).filter(l => Number.isFinite(l.v))
        : [];
    const top = axisTop(Math.max(...r.weeks.map(w => w.high), ...labs.map(l => l.v)), null);
    const X = (t: number) => ((t - start) / span) * width;
    const Y = (v: number) => height - (v / top) * height;
    const xs = r.weeks.map(w => X(w.t));
    const back = [...r.weeks].reverse();
    return {
        line: monotonePath(
            xs,
            r.weeks.map(w => Y(w.average)),
        ),
        band: `${monotonePath(
            xs,
            r.weeks.map(w => Y(w.high)),
        )}L${monotonePath(
            back.map(w => X(w.t)),
            back.map(w => Y(w.low)),
        ).slice(1)}Z`,
        grid: [0, top / 2, top].map(value => ({ value, y: Y(value) })),
        labs: labs.map(l => ({ id: l.id, x: X(l.t), y: Y(l.v) })),
    };
}

export interface DayCell {
    x: number;
    y: number;
    /** 0 for a day with no dose, then 1 to 4. */
    level: number;
}

export interface CalendarPlot {
    size: number;
    height: number;
    cells: DayCell[];
}

/** The year as the Overview's heatmap draws its weeks: a column a week, Monday at the top. */
export function calendarPlot(r: YearReview, width: number): CalendarPlot {
    // Monday is row 0.
    const lead = (new Date(r.year, 0, 1).getDay() + 6) % 7;
    const columns = Math.ceil((lead + r.perDay.length) / 7);
    const step = width / (columns - 0.2);
    const size = step * 0.8;
    // The heatmap's scale: four steps over the busiest day, never fewer than
    // four doses, so one a day doesn't paint the year in the darkest.
    const ceiling = Math.max(4, ...r.perDay.map(n => n ?? 0));
    return {
        size,
        height: step * 7 - step * 0.2,
        cells: r.perDay.flatMap((n, i) =>
            n === null
                ? []
                : [
                      {
                          x: Math.floor((lead + i) / 7) * step,
                          y: ((lead + i) % 7) * step,
                          level: n === 0 ? 0 : Math.min(4, Math.ceil((n / ceiling) * 4)),
                      },
                  ],
        ),
    };
}

/** "143" and "days" apart, so the number can be set large: Intl knows each language's plural. */
export function daysParts(n: number, locale: string): { value: string; unit: string } {
    const parts = new Intl.NumberFormat(locale, { style: 'unit', unit: 'day', unitDisplay: 'long' }).formatToParts(n);
    return {
        value: parts
            .filter(p => p.type === 'integer' || p.type === 'group')
            .map(p => p.value)
            .join(''),
        unit: parts
            .filter(p => p.type === 'unit')
            .map(p => p.value)
            .join(' ')
            .trim(),
    };
}

/** "Mar 4 – Dec 22", or one date when both are the same day. */
export function dateSpan(from: number, to: number, locale: string, month: 'short' | 'long' = 'short'): string {
    const f = new Intl.DateTimeFormat(locale, { month, day: 'numeric' });
    // In Chinese and Japanese a range falls back to 1/1 – 12/22; the two dates written out read better.
    if (!/^(zh|ja)/.test(locale)) return f.formatRange(from, Math.max(from, to));
    const [a, b] = [f.format(from), f.format(Math.max(from, to))];
    return a === b ? a : `${a}\u2013${b}`;
}
