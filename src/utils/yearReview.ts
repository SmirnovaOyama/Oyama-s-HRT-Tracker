/* A year of the log, looked back on (pages/YearReview.tsx): what was taken and
   when, how the estimated level ran, and the labs. Worked out on the device
   from what is already in memory; nothing here is stored or sent.

   Only what has happened counts. A batch add writes doses up to a year ahead,
   and those are plans, not a record. Taking a patch off ends a dose and isn't
   one, as in the heatmap. Days are the device's own calendar days. */

import { Ester, isT_LabUnit, Route, type DoseEvent, type LabResult, type SimulationResult } from '../domain';

const HOUR = 3600000;
const DAY = 24 * HOUR;

export interface YearDrug {
    ester: Ester;
    route: Route;
    customName?: string;
    doses: number;
    /** First and last dose of it in the year, ms. */
    first: number;
    last: number;
    /** Never logged before this year, in a log that was already going. */
    isNew: boolean;
}

export interface YearStretch {
    ester: Ester;
    route: Route;
    customName?: string;
    /** Calendar days from its first dose to its last, both counted. */
    days: number;
    first: number;
    last: number;
}

export interface YearWeek {
    /** The middle of the days it covers, ms. */
    t: number;
    average: number;
    /** The lowest and highest of its days' averages. */
    low: number;
    high: number;
}

export interface YearReview {
    year: number;
    /** Where the year on record starts and ends: the log's own first day if it
     *  began this year, and now if the year isn't over. */
    from: number;
    to: number;
    doses: number;
    /** When each was taken, ms, and which of `drugs` it was. */
    doseTimes: { at: number; drug: number }[];
    daysWithDose: number;
    /** Doses on each day of the year, 1 January first; null for days still to come. */
    perDay: (number | null)[];
    stretch: YearStretch | null;
    drugs: YearDrug[];
    /** Estimated level: pg/mL of estradiol, or ng/dL of total testosterone. Empty without a model. */
    weeks: YearWeek[];
    average: number | null;
    /** The level every three hours of the year; null where there is none, as before the
     *  first dose and in days still to come. */
    trace: (number | null)[];
    /** This hormone's results, oldest first. */
    labs: LabResult[];
}

const msOf = (e: { timeH: number }) => e.timeH * HOUR;
const isDose = (e: DoseEvent, now: number) => e.route !== Route.patchRemove && msOf(e) <= now;

/** A calendar day's number, so days subtract cleanly across a clock change. */
const dayNumber = (ms: number) => {
    const d = new Date(ms);
    return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
};

/** The years with something logged, newest first. */
export function yearsLogged(events: readonly DoseEvent[], now: number): number[] {
    const years = new Set<number>();
    for (const e of events) {
        const y = new Date(msOf(e)).getFullYear();
        if (isDose(e, now) && Number.isFinite(y)) years.add(y);
    }
    return [...years].sort((a, b) => b - a);
}

/** The year people are looking back on: this one in December, the last one in January, none otherwise. */
export function yearInSeason(now: number): number | null {
    const d = new Date(now);
    if (d.getMonth() === 11) return d.getFullYear();
    return d.getMonth() === 0 ? d.getFullYear() - 1 : null;
}

/** Fewer days than this with a dose show no rhythm to keep. */
const MIN_STRETCH_DOSE_DAYS = 3;

/**
 * The longest run of one medicine without a gap much longer than its usual
 * one: up to half as long again, so a weekly injection three days late keeps
 * it going and a missed week doesn't. Days in a row would only ever have
 * credited people whose medicine is a daily one.
 */
function longestStretch(byDrug: Map<string, DoseEvent[]>): YearStretch | null {
    let best: YearStretch | null = null;
    for (const list of byDrug.values()) {
        // One entry a day: the first dose of each.
        const days: { n: number; ms: number }[] = [];
        for (const e of list) {
            const n = dayNumber(msOf(e));
            if (days[days.length - 1]?.n !== n) days.push({ n, ms: msOf(e) });
        }
        if (days.length < MIN_STRETCH_DOSE_DAYS) continue;
        const gaps = days.slice(1).map((d, i) => d.n - days[i].n);
        const usual = [...gaps].sort((a, b) => a - b)[Math.floor((gaps.length - 1) / 2)];
        const longest = Math.floor(usual * 1.5);
        let start = 0;
        for (let i = 1; i <= days.length; i++) {
            if (i < days.length && gaps[i - 1] <= longest) continue;
            const length = days[i - 1].n - days[start].n + 1;
            if (i - start >= MIN_STRETCH_DOSE_DAYS && length > (best?.days ?? 0)) {
                const { ester, route, customName } = list[0];
                best = {
                    ester,
                    route,
                    ...(ester === Ester.CUSTOM && customName ? { customName } : {}),
                    days: length,
                    first: days[start].ms,
                    last: days[i - 1].ms,
                };
            }
            start = i;
        }
    }
    return best;
}

/** Points of `trace` in a day. */
const TRACE_A_DAY = 8;

/** Each day's average level, then each seven days' average and spread. */
function levels(
    sim: SimulationResult | null,
    levelAt: (sim: SimulationResult, i: number) => number,
    dayStarts: readonly number[],
    now: number,
): Pick<YearReview, 'weeks' | 'average' | 'trace'> {
    const none = {
        weeks: [],
        average: null,
        trace: dayStarts.slice(1).flatMap(() => Array<null>(TRACE_A_DAY).fill(null)),
    };
    if (!sim || !sim.timeH.length) return none;
    // The model's grid starts a day before the first dose; that day has no level to speak of.
    const from = Math.max(dayStarts[0], (sim.timeH[0] + 24) * HOUR);
    const to = Math.min(now, dayStarts[dayStarts.length - 1]);
    const days: { t: number; v: number }[] = [];
    let day = 0;
    let sum = 0;
    let count = 0;
    const close = () => {
        if (count) days.push({ t: (dayStarts[day] + dayStarts[day + 1]) / 2, v: sum / count });
        sum = count = 0;
    };
    for (let i = 0; i < sim.timeH.length; i++) {
        const t = sim.timeH[i] * HOUR;
        if (t < from) continue;
        if (t >= to) break;
        if (t >= dayStarts[day + 1]) {
            close();
            while (t >= dayStarts[day + 1]) day++;
        }
        const v = levelAt(sim, i);
        if (!Number.isFinite(v)) continue;
        sum += v;
        count++;
    }
    close();
    // Only drugs with no level of this hormone: nothing to draw.
    if (!days.some(d => d.v >= 1)) return none;

    const weeks: YearWeek[] = [];
    for (let i = 0; i < days.length;) {
        // A last week of a day or two would swing on its own; it joins the one before.
        const end = days.length - (i + 7) < 3 ? days.length : i + 7;
        const part = days.slice(i, end);
        const vs = part.map(d => d.v);
        weeks.push({
            t: (part[0].t + part[part.length - 1].t) / 2,
            average: vs.reduce((a, b) => a + b, 0) / vs.length,
            low: Math.min(...vs),
            high: Math.max(...vs),
        });
        i = end;
    }
    // On the clock's own hours, read off between the model's points.
    let k = 0;
    const trace = none.trace.map((_, i) => {
        const d = new Date(dayStarts[Math.floor(i / TRACE_A_DAY)]);
        const t = d.setHours((i % TRACE_A_DAY) * (24 / TRACE_A_DAY));
        if (t < from || t > to) return null;
        while (k < sim.timeH.length && sim.timeH[k] * HOUR < t) k++;
        if (k === 0 || k === sim.timeH.length) return null;
        const [t0, t1] = [sim.timeH[k - 1] * HOUR, sim.timeH[k] * HOUR];
        const [a, b] = [levelAt(sim, k - 1), levelAt(sim, k)];
        const v = a + ((b - a) * (t - t0)) / (t1 - t0 || 1);
        return Number.isFinite(v) ? v : null;
    });
    return { weeks, average: days.reduce((a, d) => a + d.v, 0) / days.length, trace };
}

export function reviewYear({
    year,
    events,
    labResults,
    simulation,
    calibrationFn,
    isTransmasc,
    now,
}: {
    year: number;
    events: readonly DoseEvent[];
    labResults: readonly LabResult[];
    simulation: SimulationResult | null;
    /** Labs' correction to the estradiol estimate, as on the Overview. */
    calibrationFn: (timeH: number) => number;
    isTransmasc: boolean;
    now: number;
}): YearReview {
    // Midnight of every day of the year, then the next year's first.
    const dayStarts: number[] = [];
    for (let i = 0; ; i++) {
        const d = new Date(year, 0, 1 + i);
        dayStarts.push(d.getTime());
        if (d.getFullYear() > year) break;
    }
    const start = dayStarts[0];
    const end = dayStarts[dayStarts.length - 1];
    const inYear = (ms: number) => ms >= start && ms < end && ms <= now;

    const all = events.filter(e => isDose(e, now)).sort((a, b) => a.timeH - b.timeH);
    const doses = all.filter(e => inYear(msOf(e)));
    const logStart = all.length ? msOf(all[0]) : start;

    const keyOf = (e: DoseEvent) =>
        e.ester === Ester.CUSTOM
            ? `${e.ester}|${e.route}|${(e.customName ?? '').trim().toLowerCase()}`
            : `${e.ester}|${e.route}`;
    const before = new Set(all.filter(e => msOf(e) < start).map(keyOf));
    const byDrug = new Map<string, DoseEvent[]>();
    const first = dayNumber(start);
    const perDay: (number | null)[] = dayStarts.slice(0, -1).map(ms => (ms <= now ? 0 : null));
    for (const e of doses) {
        const key = keyOf(e);
        const list = byDrug.get(key);
        if (list) list.push(e);
        else byDrug.set(key, [e]);
        const n = dayNumber(msOf(e)) - first;
        perDay[n] = (perDay[n] ?? 0) + 1;
    }

    const ranked = [...byDrug.entries()].sort(([, a], [, b]) => b.length - a.length || a[0].timeH - b[0].timeH);
    const rank = new Map(ranked.map(([key], i) => [key, i]));

    return {
        year,
        from: Math.max(start, logStart),
        to: Math.min(now, end - 1),
        doses: doses.length,
        doseTimes: doses.map(e => ({ at: msOf(e), drug: rank.get(keyOf(e)) ?? 0 })),
        daysWithDose: perDay.filter(n => n).length,
        perDay,
        stretch: longestStretch(byDrug),
        drugs: ranked.map(([key, list]) => ({
            ester: list[0].ester,
            route: list[0].route,
            ...(list[0].ester === Ester.CUSTOM && list[0].customName ? { customName: list[0].customName } : {}),
            doses: list.length,
            first: msOf(list[0]),
            last: msOf(list[list.length - 1]),
            isNew: before.size > 0 && !before.has(key),
        })),
        ...levels(
            simulation,
            isTransmasc ? (s, i) => s.concNGdL_T[i] : (s, i) => s.concPGmL_E2[i] * calibrationFn(s.timeH[i]),
            dayStarts,
            now,
        ),
        labs: labResults
            .filter(l => isT_LabUnit(l.unit) === isTransmasc && inYear(msOf(l)))
            .sort((a, b) => a.timeH - b.timeH),
    };
}
