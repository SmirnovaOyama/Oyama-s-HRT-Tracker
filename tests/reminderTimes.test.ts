import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Ester, Route, type DoseEvent } from '../src/domain';
import {
    MAX_REMINDER_TIMES,
    REMINDER_HORIZON_S,
    REMINDER_REACH_S,
    REMINDER_STEP_S,
} from '../src/shared/reminderPolicy';
import { MAX_EVERY_DAYS, MAX_TIMES_PER_DAY, type PlanItem, planStatus } from '../src/utils/plan';
import {
    clocksOfDay,
    clockText,
    closingTime,
    dayTurnH,
    parseClock,
    reminderTimes,
    startingClock,
} from '../src/utils/reminderTimes';

// A zone with a clock change inside the window, which UTC would hide.
const zone = process.env.TZ;
beforeAll(() => {
    process.env.TZ = 'Europe/London';
});
afterAll(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
});

const ms = (day: number, h: number, m = 0) => new Date(2027, 2, day, h, m).getTime();
const item = (everyDays: number, timesPerDay = 1, id = 'a'): PlanItem => ({
    id,
    route: Route.oral,
    ester: Ester.E2,
    doseMG: 2,
    extras: {},
    everyDays,
    timesPerDay,
});
const dose = (at: number, ester = Ester.E2): DoseEvent => ({
    id: String(at),
    route: Route.oral,
    timeH: at / 3_600_000,
    doseMG: 2,
    ester,
    extras: {},
});
const text = (s: number) => {
    const d = new Date(s * 1000);
    return `${d.getMonth() + 1}-${d.getDate()} ${clockText(d.getHours() * 60 + d.getMinutes())}`;
};
const first = (plan: PlanItem[], events: DoseEvent[], clock: number, now: number, n = 4) =>
    reminderTimes(plan, events, { a: clock }, now).slice(0, n).map(text);

describe('reminder times', () => {
    it('reminds daily at the chosen time, by the clock on the wall across a clock change', () => {
        const all = reminderTimes([item(1)], [], { a: 9 * 60 }, ms(10, 8));
        expect(all.slice(0, 2).map(text)).toEqual(['3-10 09:00', '3-11 09:00']);
        expect(all.every(s => text(s).endsWith('09:00'))).toBe(true);
        // The clocks go forward in between, which brings the sixty-first just inside.
        expect(all).toHaveLength(61);
        expect(all.at(-1)! * 1000).toBeLessThanOrEqual(ms(10, 8) + REMINDER_HORIZON_S * 1000);
    });

    it('drops the reminder of a dose logged early, and keeps the next', () => {
        expect(first([item(1)], [dose(ms(10, 7))], 9 * 60, ms(10, 8), 1)).toEqual(['3-11 09:00']);
        // Two a day: the evening one stands, whether the morning one was early or late.
        expect(first([item(1, 2)], [dose(ms(10, 7))], 9 * 60, ms(10, 8), 2)).toEqual(['3-10 21:00', '3-11 09:00']);
        expect(first([item(1, 2)], [dose(ms(10, 11))], 9 * 60, ms(10, 12), 1)).toEqual(['3-10 21:00']);
        expect(first([item(1, 2)], [dose(ms(10, 9)), dose(ms(10, 19))], 9 * 60, ms(10, 19, 5), 1)).toEqual([
            '3-11 09:00',
        ]);
    });

    it('does not take another drug for this one', () => {
        expect(first([item(1)], [dose(ms(10, 7), Ester.CPA)], 9 * 60, ms(10, 8), 1)).toEqual(['3-10 09:00']);
    });

    it('counts a longer rhythm from the last dose, and follows it when it moves', () => {
        const now = ms(12, 12);
        expect(first([item(7)], [dose(ms(10, 20))], 20 * 60, now, 3)).toEqual([
            '3-17 20:00',
            '3-24 20:00',
            '3-31 20:00',
        ]);
        expect(first([item(7)], [dose(ms(11, 20))], 20 * 60, now, 2)).toEqual(['3-18 20:00', '3-25 20:00']);
    });

    it('starts an overdue or never logged rhythm at the next chosen time', () => {
        expect(first([item(7)], [dose(ms(1, 20))], 20 * 60, ms(12, 12), 2)).toEqual(['3-12 20:00', '3-19 20:00']);
        expect(first([item(7)], [], 20 * 60, ms(12, 12), 1)).toEqual(['3-12 20:00']);
    });

    it('reminds of an overdue dose the next day when its time today has passed', () => {
        // Due today at 09:00 and still not logged at 09:30, then added at 14:00.
        expect(first([item(7)], [dose(ms(1, 9))], 9 * 60, ms(8, 9, 30), 3)).toEqual([
            '3-9 09:00',
            '3-16 09:00',
            '3-23 09:00',
        ]);
        expect(first([item(7)], [], 9 * 60, ms(8, 14), 2)).toEqual(['3-9 09:00', '3-16 09:00']);
        expect(first([item(84)], [dose(ms(-90, 9))], 9 * 60, ms(8, 12))).toEqual(['3-9 09:00']);
        // A daily one simply goes on tomorrow.
        expect(first([item(1)], [], 9 * 60, ms(8, 14), 2)).toEqual(['3-9 09:00', '3-10 09:00']);
    });

    it('lists the next dose of a long rhythm as soon as the last is logged', () => {
        const day = 86_400;
        for (const every of [61, 84, 90, MAX_EVERY_DAYS]) {
            const all = reminderTimes([item(every)], [dose(ms(4, 9))], { a: 9 * 60 }, ms(4, 9, 1));
            expect(all).toHaveLength(1);
            expect(new Date(all[0] * 1000)).toEqual(new Date(2027, 2, 4 + every, 9));
        }
        // The longest the plan offers, taken as early and reminded as late in the day as can be.
        const furthest = reminderTimes([item(MAX_EVERY_DAYS)], [dose(ms(4, 0))], { a: 17 * 60 + 55 }, ms(4, 0));
        expect(furthest).toHaveLength(1);
        expect(REMINDER_REACH_S).toBeGreaterThan((MAX_EVERY_DAYS + 1) * day);
        // Past that nothing is sent, since the server would turn the whole list down.
        expect(reminderTimes([item(400)], [dose(ms(4, 9))], { a: 9 * 60 }, ms(4, 9, 1))).toEqual([]);
    });

    it('keeps a dose far ahead when the list is cut to its limit', () => {
        const daily = Array.from({ length: 6 }, (_, i) => item(1, 8, `i${i}`));
        const far = { ...item(84, 1, 'far'), ester: Ester.EV };
        const clocks = { ...Object.fromEntries(daily.map((p, i) => [p.id, i * 25])), far: 9 * 60 };
        const all = reminderTimes([...daily, far], [dose(ms(4, 9), Ester.EV)], clocks, ms(4, 9, 1));
        expect(all).toHaveLength(MAX_REMINDER_TIMES);
        expect(new Set(all).size).toBe(MAX_REMINDER_TIMES);
        expect(new Date(all.at(-1)! * 1000)).toEqual(new Date(2027, 2, 88, 9));
    });

    it('asks for the app to be opened from the last time within the horizon', () => {
        const now = ms(4, 9, 1);
        const far = { ...item(84, 1, 'far'), ester: Ester.EV };
        const log = [dose(ms(4, 9)), dose(ms(4, 9), Ester.EV)];
        const both = reminderTimes([item(1), far], log, { a: 540, far: 540 }, now);
        expect(both.at(-1)! - both.at(-2)!).toBeGreaterThan(20 * 86_400);
        expect(closingTime(both, now)).toBe(both.at(-2));
        const alone = reminderTimes([far], log, { far: 540 }, now);
        expect(closingTime(alone, now)).toBe(alone[0]);
    });

    it('comes to an end whatever an imported plan says', () => {
        const before = process.env.TZ;
        try {
            for (const zone of ['Europe/London', 'America/Santiago', 'Australia/Lord_Howe', 'Asia/Kolkata']) {
                process.env.TZ = zone;
                for (const now of [new Date(2027, 2, 27, 8), new Date(2027, 9, 30, 8), new Date(2027, 3, 2, 23, 58)]) {
                    const at = now.getTime();
                    for (const every of [1.0001, 1.01, 1.5, 2.3, 400, 1e8, 1e300]) {
                        const all = reminderTimes([item(every)], [dose(at - 3_600_000)], { a: 10 }, at);
                        expect(all.length).toBeLessThanOrEqual(62);
                        expect(all.every(s => Number.isInteger(s) && s * 1000 > at)).toBe(true);
                    }
                    const often = reminderTimes([item(1, 1_000_000)], [], { a: 0 }, at);
                    expect(often.length).toBeGreaterThan(60 * MAX_TIMES_PER_DAY - MAX_TIMES_PER_DAY);
                    expect(often.length).toBeLessThanOrEqual(62 * MAX_TIMES_PER_DAY);
                }
            }
        } finally {
            process.env.TZ = before;
        }
    });

    it('alternates 3 and 4 days for a patch changed twice a week', () => {
        const days = (list: string[]) => list.map(x => Number(x.split(' ')[0].split('-')[1]));
        const got = days(first([item(3.5)], [dose(ms(4, 9)), dose(ms(8, 9))], 9 * 60, ms(9, 12), 5));
        expect(got).toEqual([11, 15, 18, 22, 25]);
    });

    it('gives the server only whole steps, each once, within its limit', () => {
        const plan = Array.from({ length: 6 }, (_, i) => item(1, 8, `i${i}`));
        const clocks = Object.fromEntries(plan.map((p, i) => [p.id, i * 25]));
        const all = reminderTimes(plan, [], clocks, ms(10, 8, 2));
        expect(all).toHaveLength(MAX_REMINDER_TIMES);
        expect(new Set(all).size).toBe(all.length);
        expect(all.every(s => s % REMINDER_STEP_S === 0)).toBe(true);
        expect([...all].sort((a, b) => a - b)).toEqual(all);
        expect(reminderTimes([item(1, 1, 'a'), item(1, 1, 'b')], [], { a: 540, b: 540 }, ms(10, 8))).toHaveLength(61);
        expect(reminderTimes([], [], {}, ms(10, 8))).toEqual([]);
    });

    it('counts a dose taken after midnight for the evening before', () => {
        // Wednesday's, due at 23:00 and taken at 00:20: Thursday's still comes.
        expect(first([item(1)], [dose(ms(9, 23)), dose(ms(11, 0, 20))], 23 * 60, ms(11, 0, 21), 2)).toEqual([
            '3-11 23:00',
            '3-12 23:00',
        ]);
        expect(first([item(1)], [dose(ms(11, 0, 20))], 23 * 60, ms(11, 15), 1)).toEqual(['3-11 23:00']);
        // Two a day, the later one just before midnight.
        expect(first([item(1, 2)], [dose(ms(10, 11)), dose(ms(11, 0, 20))], 11 * 60, ms(11, 8), 2)).toEqual([
            '3-11 11:00',
            '3-11 23:00',
        ]);
        // A weekly one stays on its day of the week.
        expect(first([item(7)], [dose(ms(11, 0, 20))], 23 * 60, ms(11, 8), 2)).toEqual(['3-17 23:00', '3-24 23:00']);
    });

    it('lets a dose taken before midnight answer the reminder just after it', () => {
        expect(first([item(1)], [dose(ms(10, 23, 45))], 10, ms(10, 23, 46), 2)).toEqual(['3-12 00:10', '3-13 00:10']);
        expect(first([item(1, 2)], [dose(ms(10, 23, 45))], 10, ms(10, 23, 46), 2)).toEqual([
            '3-11 12:10',
            '3-12 00:10',
        ]);
        expect(first([item(7)], [dose(ms(10, 23, 45))], 10, ms(10, 23, 46), 1)).toEqual(['3-18 00:10']);
        // Not taken, it is announced.
        expect(first([item(1)], [dose(ms(9, 23, 45))], 10, ms(10, 23, 46), 1)).toEqual(['3-11 00:10']);
    });

    it('turns the day at midnight unless a reminder is close to it', () => {
        const turn = (clock: string, timesPerDay = 1, everyDays = 1) =>
            dayTurnH({ everyDays, timesPerDay }, parseClock(clock)!);
        expect(['09:00', '06:00', '18:00', '12:00'].map(c => turn(c))).toEqual([0, 0, 0, 0]);
        expect(turn('23:00')).toBe(5);
        expect(turn('23:00', 1, 7)).toBe(5);
        expect(turn('00:00')).toBe(-6);
        expect(turn('11:00', 2)).toBe(2);
        expect(turn('01:00', 2)).toBe(-2);
        // Whatever the time, each reminder of a day falls inside that day.
        for (let n = 1; n <= MAX_TIMES_PER_DAY; n++) {
            for (let clock = 0; clock < 1440; clock += 5) {
                const at = dayTurnH({ everyDays: 1, timesPerDay: n }, clock) * 60;
                const clocks = clocksOfDay({ everyDays: 1, timesPerDay: n }, clock);
                expect(clocks[0] - at).toBeGreaterThanOrEqual(0);
                expect(clocks[n - 1] - at).toBeLessThan(1440);
            }
        }
    });

    it('has the Overview count the same dose for the same day', () => {
        const turn = dayTurnH(item(1), 23 * 60);
        const late = [dose(ms(11, 0, 20))];
        const kind = (events: DoseEvent[], at: number, turnH: number, plan = item(1)) =>
            planStatus(plan, events, at / 3_600_000, turnH).kind;
        expect(kind([], ms(11, 0, 10), turn)).toBe('due');
        expect(kind(late, ms(11, 0, 30), turn)).toBe('taken');
        expect(kind(late, ms(11, 12), turn)).toBe('due');
        // By the calendar alone, and as it stays without reminders.
        expect(kind(late, ms(11, 12), 0)).toBe('taken');
        const weekly = planStatus(item(7), late, ms(11, 12) / 3_600_000, turn);
        expect(weekly).toMatchObject({ kind: 'rest', yesterday: true });
        expect(weekly.kind === 'rest' && new Date(weekly.nextH * 3_600_000)).toEqual(new Date(2027, 2, 17));
    });

    it('starts from the time of the last dose', () => {
        expect(startingClock(item(1), [], ms(10, 8))).toBe(540);
        expect(startingClock(item(1), [dose(ms(9, 7, 13)), dose(ms(9, 22, 58))], ms(10, 8))).toBe(23 * 60);
        expect(startingClock(item(1), [dose(ms(9, 23, 59))], ms(10, 8))).toBe(0);
    });

    it('spreads several a day evenly, and reads a time field', () => {
        expect(clocksOfDay({ everyDays: 1, timesPerDay: 3 }, 540).map(clockText)).toEqual(['01:00', '09:00', '17:00']);
        expect(clocksOfDay({ everyDays: 7, timesPerDay: 1 }, 540)).toEqual([540]);
        expect([parseClock('07:05'), parseClock(''), parseClock('24:00')]).toEqual([425, null, null]);
    });
});
