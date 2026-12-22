/* What the level chart hands the Overview's picture (utils/levelPicture.ts):
   its readings as numbers rather than as the SVG drawn on the page, so the
   picture can lay them out for a still image. A picture has no hover, no
   range buttons and no room to explain a tall injection peak, so it draws
   its own axes from these.

   The chart keeps the latest of these against its own element; the picture
   asks for the one belonging to the chart it was given. */

import type { LevelPicture } from './levelPicture';

export type PictureRange = '7d' | '30d' | 'all';

export interface PictureSeries {
    /** The hormone, as the chart names it. */
    label: string;
    unit: string;
    decimals: number;
    colour: string;
    /** Drawn dotted, as mono draws cyproterone. */
    dotted: boolean;
    /** The level at "now", or null where the model has none. */
    now: number | null;
    /** A fitted forecast can start at a different level from the current reading. */
    fittedStart?: number | null;
}

export interface ChartPicture {
    range: PictureRange;
    now: number;
    /** Every sample the chart has, ms since the epoch: `p` the upper plot, `s` the lower. */
    data: { t: number; p: number | null; s: number | null; primaryOnly?: boolean }[];
    primary: PictureSeries;
    /** Cyproterone in its own plot under estradiol, when both are logged. */
    secondary: PictureSeries | null;
    /** The typical range for the upper plot's hormone. */
    target: { low: number; high: number } | null;
    /** The fitted estradiol curve's typical error as a log-space half-width at a moment. */
    errorSdFn?: ((timeH: number) => number) | null;
    /** Doses, by which plot their compound belongs to. */
    doses: { t: number; axis: 'p' | 's' }[];
    /** Lab results on the upper plot's scale. */
    labs: { t: number; v: number }[];
    colours: { grid: string; axis: string; dot: string; lab: string };
    timeZone?: string;
}

const pictures = new WeakMap<Element, () => ChartPicture>();

export const keepChartPicture = (el: Element, read: () => ChartPicture) => pictures.set(el, read);
export const chartPicture = (el: Element): ChartPicture | null => pictures.get(el)?.() ?? null;

/* The Overview's picture as it was when "Save as image" was tapped, held for
   the page that saves it (pages/PicturePage.tsx): that page replaces the
   Overview, and the chart with it, so it draws from this copy instead. */
let held: LevelPicture | null = null;
export const holdPicture = (p: LevelPicture) => {
    held = p;
};
export const heldPicture = () => held;
