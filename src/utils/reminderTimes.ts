import type { DoseEvent } from '../domain';
import { MAX_REMINDER_TIMES, REMINDER_HORIZON_S, REMINDER_REACH_S, REMINDER_STEP_S } from '../shared/reminderPolicy';
import { MAX_TIMES_PER_DAY, type PlanItem, matchesItem, nextDoseDayH, planStatus } from './plan';

const HOUR_MS = 3_600_000;
const STEP_MS = REMINDER_STEP_S * 1000;
const DAY_MIN = 24 * 60;
/** When a drug has never been logged, as in the calendar file. */
const FALLBACK_CLOCK = 9 * 60;

/** Minutes after midnight each plan item is reminded at, by item id. */
export type ReminderClocks = Record<string, number>;

/**
 * The time of day an item starts out with: its last dose's. Kept from then on
 * rather than read off the log each time, since a dose is logged a little
 * after its reminder and the time would creep later every day.
 */
export function startingClock(item: PlanItem, events: DoseEvent[], nowMs: number): number {
    const nowH = nowMs / HOUR_MS;
    const last = events.reduce(
        (max, e) => (matchesItem(item, e) && e.timeH <= nowH && e.timeH > max ? e.timeH : max),
        -Infinity,
    );
    if (last === -Infinity) return FALLBACK_CLOCK;
    const d = new Date(last * HOUR_MS);
    return (Math.round((d.getHours() * 60 + d.getMinutes()) / 5) * 5) % DAY_MIN;
}

type Rhythm = Pick<PlanItem, 'everyDays' | 'timesPerDay'>;

/** The times of day an item is due at on a dose day, spread evenly from `clock` for several a day. */
export function clocksOfDay(item: Rhythm, clock: number): number[] {
    // An imported plan can say any number of times a day.
    const n = item.everyDays <= 1 ? Math.min(MAX_TIMES_PER_DAY, Math.max(1, item.timesPerDay)) : 1;
    return Array.from({ length: n }, (_, k) => (clock + Math.round((k * DAY_MIN) / n)) % DAY_MIN).sort((a, b) => a - b);
}

/** A dose this close before its reminder answers it: a quarter of the time between two doses in a day. */
const earlyMinutes = (item: Rhythm, clock: number): number => DAY_MIN / clocksOfDay(item, clock).length / 4;

/**
 * When an item's day begins, in hours from midnight, for planStatus. Midnight
 * itself, unless a reminder is so close to it that its dose could fall on the
 * other side: due at 23:00 and taken at 00:20, or due at 00:10 and taken at
 * 23:45. The day then begins that much after or before the reminder instead,
 * and the dose counts for the reminder it was taken for.
 */
export function dayTurnH(item: Rhythm, clock: number): number {
    const clocks = clocksOfDay(item, clock);
    const margin = earlyMinutes(item, clock);
    const sinceLast = DAY_MIN - clocks[clocks.length - 1];
    const untilFirst = clocks[0];
    if (sinceLast < margin) return (margin - sinceLast) / 60;
    if (untilFirst < margin) return (untilFirst - margin) / 60;
    return 0;
}

/** `minute` by the clock on the wall, `days` after the day `ms` falls on. */
const wall = (ms: number, days: number, minute: number): number => {
    const d = new Date(ms);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 0, minute).getTime();
};
const toStep = (ms: number): number => Math.round(ms / STEP_MS) * STEP_MS;

/** When one item is due, from its present day on, without end. */
function* itemTimes(item: PlanItem, events: DoseEvent[], clock: number, nowMs: number): Generator<number> {
    const nowH = nowMs / HOUR_MS;
    const turnH = dayTurnH(item, clock);
    const today = nowMs - turnH * HOUR_MS;
    const status = planStatus(item, events, nowH, turnH);
    const taken = events
        .filter(e => matchesItem(item, e) && e.timeH <= nowH)
        .map(e => e.timeH)
        .sort((a, b) => a - b);

    if (item.everyDays <= 1) {
        const earlyMs = earlyMinutes(item, clock) * 60_000;
        for (let day = 0; ; day++) {
            for (const minute of clocksOfDay(item, clock)) {
                const at = wall(today, day, minute);
                if (day === 0) {
                    if (status.kind === 'taken') continue;
                    if (taken.some(h => h * HOUR_MS <= at && h * HOUR_MS > at - earlyMs)) continue;
                }
                yield at;
            }
        }
    }

    // From here the days are the plan's own (nextDoseDayH), each dose taken to
    // be on time. Whole days are counted from noon, clear of clock changes.
    const whole = Number.isInteger(item.everyDays);
    const times = taken.map(h => h - turnH);
    let dayMs =
        status.kind === 'due'
            ? today
            : status.kind === 'rest'
              ? status.nextH * HOUR_MS
              : nextDoseDayH(item.everyDays, times) * HOUR_MS;
    // Still due after today's time has passed: tomorrow is the next to remind on.
    if (toStep(wall(dayMs, 0, clock)) <= nowMs) dayMs = wall(dayMs, 1, 0);
    for (;;) {
        yield wall(dayMs, 0, clock);
        times.push(whole ? wall(dayMs, 0, DAY_MIN / 2) / HOUR_MS : wall(dayMs, 0, clock) / HOUR_MS - turnH);
        // Never the same day again, whatever the rhythm and a clock change make of it.
        dayMs = Math.max(nextDoseDayH(item.everyDays, times) * HOUR_MS, wall(dayMs, 1, 0));
    }
}

/**
 * When to remind, as the server takes it: Unix seconds in whole steps, in
 * order, from now to the horizon, and each item's next time even when it lies
 * past that. Doses due together are one reminder.
 */
export function reminderTimes(plan: PlanItem[], events: DoseEvent[], clocks: ReminderClocks, nowMs: number): number[] {
    const horizonMs = nowMs + REMINDER_HORIZON_S * 1000;
    const reachMs = nowMs + REMINDER_REACH_S * 1000;
    const next = new Set<number>();
    const later = new Set<number>();
    for (const item of plan) {
        const clock = clocks[item.id] ?? startingClock(item, events, nowMs);
        let found = false;
        for (const at of itemTimes(item, events, clock, nowMs)) {
            // Asked this way round, a date too far off to exist ends the list too.
            if (!(at <= (found ? horizonMs : reachMs))) break;
            const s = toStep(at) / 1000;
            if (s * 1000 <= nowMs) continue;
            (found ? later : next).add(s);
            found = true;
        }
    }
    // Where there are too many, the furthest are left out, and the next ones last of all.
    const inOrder = (times: Iterable<number>) => [...times].sort((a, b) => a - b);
    const byNeed = new Set([...inOrder(next), ...inOrder(later)]);
    return inOrder([...byNeed].slice(0, MAX_REMINDER_TIMES));
}

/**
 * The time from which a notification also asks for the app to be opened: the
 * last within the horizon, since the daily ones end there even when a single
 * dose far ahead is still to come.
 */
export function closingTime(times: number[], nowMs: number): number {
    const horizon = nowMs / 1000 + REMINDER_HORIZON_S;
    return times.filter(s => s <= horizon).at(-1) ?? times[times.length - 1];
}

export const clockText = (minute: number): string =>
    `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

/** What a time field holds, in minutes after midnight; null while it is incomplete. */
export const parseClock = (text: string): number | null => {
    const m = /^(\d{2}):(\d{2})$/.exec(text);
    if (!m) return null;
    const minute = Number(m[1]) * 60 + Number(m[2]);
    return Number(m[1]) < 24 && Number(m[2]) < 60 ? minute : null;
};
