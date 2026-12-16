/* The geometry the level chart draws with, shared by the chart on the page
   (components/ResultChart.tsx) and the picture of it (utils/levelPicture.ts),
   so the two lay out days and bend their curves alike. */

const HOUR = 3600000;
const DAY = 24 * HOUR;

/**
 * The midnight that starts the day `ms` falls in, and that day's number
 * counted from 1970-01-01, in `timeZone` (a shared chart's) or the device's
 * own. What the x-axis ticks step along.
 */
export const dayOf = (ms: number, timeZone?: string): { start: number; n: number } => {
    if (!timeZone) {
        const d = new Date(ms);
        d.setHours(0, 0, 0, 0);
        return { start: d.getTime(), n: Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY) };
    }
    const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
    });
    // The date on the wall clock at `at`, as a day number, and how long the
    // clock says it has been since that date's midnight.
    const wall = (at: number) => {
        const parts = fmt.formatToParts(new Date(at));
        const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(p => p.type === type)?.value ?? 0);
        return {
            n: Math.round(Date.UTC(get('year'), get('month') - 1, get('day')) / DAY),
            since: ((get('hour') * 60 + get('minute')) * 60 + get('second')) * 1000 + (at % 1000),
        };
    };
    const here = wall(ms);
    // Stepping back by the clock's time since midnight is out by the size of
    // any clock change earlier that day: after a spring-forward it lands on
    // 23:00 the day before, after a fall-back on 01:00. Reading the clock
    // again where it landed and taking up the difference finds the midnight
    // itself.
    const guess = ms - here.since;
    const there = wall(guess);
    let start = there.n === here.n ? guess - there.since : guess + DAY - there.since;
    // A clock that goes back across midnight (Cuba's does) shows 00:00
    // twice, and the day starts at the first of them.
    const before = wall(start - 1);
    if (before.n === here.n) start -= 1 + before.since;
    return { start, n: here.n };
};

// Monotone cubic Hermite interpolation (Fritsch–Carlson), the same curve
// family as d3's curveMonotoneX: smoothly connects the sample points
// without ever overshooting past a local min/max, so a peak never renders
// higher than the data and a trough never dips below it. Straight `L`
// segments would always look faceted at the scale a PK curve is viewed at,
// no matter how dense the underlying simulation grid is.
export const monotonePath = (xs: number[], ys: number[]): string => {
    const n = xs.length;
    if (n === 0) return '';
    if (n === 1) return `M${xs[0].toFixed(1)} ${ys[0].toFixed(1)}`;

    const d: number[] = [];
    for (let i = 0; i < n - 1; i++) {
        const h = xs[i + 1] - xs[i];
        d.push(h !== 0 ? (ys[i + 1] - ys[i]) / h : 0);
    }

    const m: number[] = new Array(n);
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
        m[i] = d[i - 1] === 0 || d[i] === 0 || d[i - 1] < 0 !== d[i] < 0 ? 0 : (d[i - 1] + d[i]) / 2;
    }
    for (let i = 0; i < n - 1; i++) {
        if (d[i] === 0) {
            m[i] = 0;
            m[i + 1] = 0;
            continue;
        }
        const a = m[i] / d[i];
        const b = m[i + 1] / d[i];
        const s = a * a + b * b;
        if (s > 9) {
            const t = 3 / Math.sqrt(s);
            m[i] *= t;
            m[i + 1] *= t;
        }
    }

    let out = `M${xs[0].toFixed(1)} ${ys[0].toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
        const dx = (xs[i + 1] - xs[i]) / 3;
        const c1x = xs[i] + dx;
        const c1y = ys[i] + m[i] * dx;
        const c2x = xs[i + 1] - dx;
        const c2y = ys[i + 1] - m[i + 1] * dx;
        out += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${xs[i + 1].toFixed(1)} ${ys[i + 1].toFixed(1)}`;
    }
    return out;
};
