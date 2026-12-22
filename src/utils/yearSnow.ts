/* The year as a winter landscape: what stands where, in pixels. The drawing
   and its motion are in utils/yearSnowArt.ts.

   Every month is a range of snow, January the furthest away and December in
   front, and the ground is as high as the estimated level was that day. A
   weekly injection makes a row of peaks, a daily dose rolling hills, a missed
   week a pass. Every dose is a tree, in its medicine's own colour, on the day
   it was taken. No figure and no name is in it, so it can be shown without
   giving a level or a medicine away. */

import type { YearReview } from './yearReview';

/** The scene's width in its own pixels; two to a CSS pixel in the picture, the cats' grain. */
export const SNOW_W = 195;
const MONTHS = 12;

export interface SnowTree {
    /** The month's range it stands on, 0 for January. */
    range: number;
    x: number;
    /** The ground's height under it. */
    ground: number;
    /** Which medicine: its place in the review's list. */
    drug: number;
}

export interface SnowScene {
    /** Each month's ground, a height for every column, 0 to 1. */
    ranges: number[][];
    /** Every dose, first to last. */
    trees: SnowTree[];
}

export function snowScene(r: YearReview): SnowScene {
    const a_day = r.trace.length / r.perDay.length;
    // A day's average: tablets every few hours would otherwise saw the hills to bits.
    const reach = Math.floor(a_day / 2);
    // Where the record stops the ground comes down over a day or two, not off a cliff.
    let last = 0;
    const smooth = r.trace.map((v, i) => {
        if (v === null) return (last *= 0.82);
        let sum = 0;
        let n = 0;
        for (let k = Math.max(0, i - reach); k <= Math.min(r.trace.length - 1, i + reach); k++) {
            const w = r.trace[k];
            if (w === null) continue;
            sum += w;
            n++;
        }
        return (last = sum / n);
    });
    const top = Math.max(1, ...smooth);

    const firstDay = Array.from({ length: MONTHS + 1 }, (_, m) =>
        Math.round((Date.UTC(r.year, m, 1) - Date.UTC(r.year, 0, 1)) / 86400000),
    );
    const ranges = Array.from({ length: MONTHS }, (_, m) => {
        const days = firstDay[m + 1] - firstDay[m];
        return Array.from({ length: SNOW_W }, (_, x) => {
            const at = (firstDay[m] + ((x + 0.5) / SNOW_W) * days) * a_day;
            return smooth[Math.min(smooth.length - 1, Math.floor(at))] / top;
        });
    });

    const taken = new Set<string>();
    const trees = r.doseTimes.map(({ at, drug }) => {
        // On the device's own clock, so a clock change moves nothing.
        const d = new Date(at);
        const range = d.getMonth();
        const days = firstDay[range + 1] - firstDay[range];
        const day = d.getDate() - 1 + (d.getHours() + d.getMinutes() / 60) / 24;
        let x = Math.min(SNOW_W - 1, Math.floor((day / days) * SNOW_W));
        // Two medicines at one hour stand side by side.
        for (let i = 0; i < 3 && taken.has(`${range} ${x}`) && x < SNOW_W - 1; i++) x++;
        taken.add(`${range} ${x}`);
        return { range, x, ground: ranges[range][x], drug };
    });
    return { ranges, trees };
}
