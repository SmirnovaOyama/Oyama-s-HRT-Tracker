/* The Overview's chart kept as a picture, as Oyama Journal keeps a night:
   drawn on this device on a canvas, so nothing leaves it, at three times the
   page's size, in the theme the app is in.

   - At the top, the readings as the Overview shows them: estradiol on the
     left and, when it is logged too, cyproterone on the right, so the lower
     chart has a number of its own. The time below, without the year.
   - The chart's heading, with the range it covers folded in ("past 7 days"):
     a range button on a still picture looks like one that does nothing.
   - Each plot under a small caption, no legend. Three quiet gridlines each
     (zero, the middle, the top). The days as short numbers along the bottom.
   - The target range's name sits outside the plot at the band's right end,
     clear of the curve. Doses are small ticks under each plot's baseline,
     not rings on the curve that read as readings.
   - At the foot, the app's icon and name, and the address it was read on.

   The window is the days just past up to "now", then a short stretch after
   it drawn dashed, as the page draws what the model expects next. Flat throughout: no
   gradient, glow or shadow. The page hands over its words already in the
   reader's language; nothing here translates.

   What it shows is the reader's to choose (PictureOptions): the range, and
   each part above on or off. Left out, a part takes no room. */

import { dayOf, monotonePath } from './chartGeometry';
import { bandAround } from './chartBand';
import { type ChartPicture, type PictureRange, type PictureSeries } from './chartPicture';
import { placePictureFooter } from './pictureFooter';

export interface LevelPicture {
    /** What the chart on the page had (utils/chartPicture.ts), read when the picture was asked for. */
    read: ChartPicture;
    /** The chart's width on the page, in CSS pixels. */
    width: number;
    /** The hormone the reading is of, as the Overview names it. */
    hormone: string;
    value: string;
    unit: string;
    /** When it was read, already written out in the reader's language. */
    when: string;
    /** The chart's heading for each range, the range folded in. */
    titles: Record<PictureRange, string>;
    /** The target band's name. */
    target: string;
    /** For the dates along the bottom, as Intl takes it. */
    locale: string;
    /** The site's own name, never translated. */
    name: [string, string];
    host: string;
    file: string;
}

/** What the picture shows. Every part is on unless turned off. */
export interface PictureOptions {
    /** The days it covers. Left out, the range the chart is showing. */
    range?: PictureRange;
    /** The readings at the top. */
    reading: boolean;
    /** The time under them. */
    time: boolean;
    /** The heading over the chart. */
    heading: boolean;
    /** Cyproterone's plot and reading, when it is logged. */
    secondary: boolean;
    /** The target band. */
    target: boolean;
    /** Lab results as diamonds. */
    labs: boolean;
    /** Dose ticks under the baseline. */
    doses: boolean;
    /** The dashed stretch after now. */
    ahead: boolean;
    /** The app's icon, name and address at the foot. */
    footer: boolean;
}

export const DEFAULT_PICTURE: PictureOptions = {
    reading: true,
    time: true,
    heading: true,
    secondary: true,
    target: true,
    labs: true,
    doses: true,
    ahead: true,
    footer: true,
};

/** Three times the page's own size: a phone's page comes out about the
 *  journal's 1080 wide, sharp on a phone's screen. */
const S = 3;
/** The page's side padding (px-6), in CSS pixels. */
const PAD = 24;
const HOUR = 3600000;
const DAY = 24 * HOUR;
const SPAN: Record<PictureRange, number> = { '7d': 7 * DAY, '30d': 30 * DAY, all: Infinity };

/** A colour as any canvas reads it: a token may be oklch(), which an older
 *  canvas doesn't know, so it is painted once and read back. */
export function colour(css: string, fallback = '#000'): string {
    const probe = document.createElement('canvas');
    probe.width = probe.height = 1;
    const ctx = probe.getContext('2d', { willReadFrequently: true });
    if (!ctx) return fallback;
    ctx.fillStyle = fallback;
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
}

/** The theme's tokens as the page has them now. */
export function tokens() {
    const root = getComputedStyle(document.documentElement);
    const v = (name: string) => root.getPropertyValue(name).trim();
    return {
        bg: colour(v('--bg'), '#fff'),
        text: colour(v('--text'), '#1a1a1a'),
        muted: colour(v('--text-muted'), '#777'),
        border: colour(v('--border'), '#ddd'),
        sans: getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif',
        display: v('--font-display') || getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif',
    };
}

export function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Couldn't load ${src.slice(0, 40)}`));
        img.src = src;
    });
}

/** The smallest round top at or above `v` whose half is round too. */
export function niceTop(v: number): number {
    if (!(v > 0)) return 1;
    const mag = Math.pow(10, Math.floor(Math.log10(v)));
    for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * mag >= v - 1e-9) return m * mag;
    return 10 * mag;
}

/** The top of a plot's axis: the whole curve, the peak included, and the
 *  target range when there is one. */
export function axisTop(peak: number, target: { low: number; high: number } | null): number {
    return niceTop(Math.max(peak, target ? target.high * 1.1 : 0) * 1.05);
}

export const fmtAxis = (v: number) =>
    v >= 100 || v % 1 === 0 ? String(Math.round(v)) : v < 1 ? v.toFixed(2) : v.toFixed(1);
const fmtValue = (v: number, decimals: number) => (v >= 10 ? v.toFixed(Math.min(1, decimals)) : v.toFixed(decimals));

/** Linear read-off between samples. */
function valueAt(data: ChartPicture['data'], key: 'p' | 's', time: number): number | null {
    let prev: (typeof data)[number] | null = null;
    for (const d of data) {
        if (d.t >= time) {
            const b = d[key];
            const a = prev?.[key];
            if (prev == null || a == null || b == null) return b ?? a ?? null;
            return a + ((b - a) * (time - prev.t)) / (d.t - prev.t || 1);
        }
        prev = d;
    }
    return prev?.[key] ?? null;
}

// Only the fitted primary curve has two values at the cutoff. Keep the
// other series continuous and clip the same path on each side as before.
export function pictureCurves(data: ChartPicture['data'], now: number, fittedStart?: number | null) {
    if (fittedStart == null) return { history: data, forecast: data };
    const next = data.findIndex(d => d.t > now);
    if (next < 0) return { history: data, forecast: data };
    return {
        history: data.slice(0, next),
        forecast: [{ t: now, p: fittedStart, s: null }, ...data.slice(next)],
    };
}

/** The saved picture's error band around one run, in the picture's coordinates. */
export function bandOutlinePath(
    points: ChartPicture['data'],
    sdFn: (timeH: number) => number,
    x: (t: number) => number,
    y: (v: number) => number,
): string {
    let d = '';
    let xs: number[] = [];
    let his: number[] = [];
    let los: number[] = [];
    const flush = () => {
        if (xs.length > 1) {
            const back = [...xs].reverse();
            d += `${monotonePath(xs, his)}L${monotonePath(back, [...los].reverse()).slice(1)}Z`;
        }
        xs = [];
        his = [];
        los = [];
    };
    for (const pt of points) {
        const sd = sdFn(pt.t / HOUR);
        if (pt.p == null || !Number.isFinite(pt.p) || !Number.isFinite(sd) || sd <= 0) {
            flush();
            continue;
        }
        const { lo, hi } = bandAround(pt.p, sd);
        xs.push(x(pt.t));
        his.push(y(hi));
        los.push(y(lo));
    }
    flush();
    return d;
}

/** The picture, as a PNG. */
export async function drawLevelPicture(p: LevelPicture, options: Partial<PictureOptions> = {}): Promise<Blob> {
    const o: PictureOptions = { ...DEFAULT_PICTURE, ...options };
    const read = p.read;
    if (read.data.length === 0) throw new Error('No chart on the page');
    const range = o.range ?? read.range;
    // The parts turned off are taken out of what was read, so the axes and
    // gutters are worked out as if they were never there.
    const c: ChartPicture = {
        ...read,
        range,
        secondary: o.secondary ? read.secondary : null,
        target: o.target ? read.target : null,
        labs: o.labs ? read.labs : [],
        doses: o.doses ? read.doses.filter(d => o.secondary || d.axis === 'p') : [],
    };
    const T = tokens();
    const logo = await loadImage('/pwa-192x192.png').catch(() => null);

    // As wide as the chart's column on the page, within what reads as a card.
    const W = Math.round(Math.min(600, Math.max(340, p.width + PAD * 2)));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No canvas');
    const font = (weight: number, px: number, face = T.sans) => `${weight} ${px * S}px ${face}`;
    const measure = (text: string, weight: number, px: number, face = T.sans) => {
        ctx.font = font(weight, px, face);
        return ctx.measureText(text).width / S;
    };

    // The window: the range chosen, ending now.
    const first = c.data[0].t;
    const last = c.data[c.data.length - 1].t;
    // The days before now, then a short stretch after it (a fifth as long),
    // drawn dashed: what the model expects next.
    const nowT = Math.min(Math.max(c.now, first), last);
    let lo = Math.max(first, nowT - SPAN[c.range]);
    if (nowT - lo < HOUR) lo = nowT - DAY;
    let hi = o.ahead ? Math.min(last, nowT + (nowT - lo) * 0.2) : nowT;
    if (hi - lo < HOUR) hi = Math.min(last, lo + DAY);
    const inWindow = (t: number) => t >= lo && t <= hi;

    // Each plot's axis, from the samples in the window and its edges.
    const plotOf = (key: 'p' | 's', series: PictureSeries, height: number) => {
        // E2 lab steps must not change the secondary curve's control points.
        const data = key === 's' ? c.data.filter(d => !d.primaryOnly) : c.data;
        const { history, forecast } = pictureCurves(data, nowT, series.fittedStart);
        let peak = 0;
        for (const d of data) {
            const v = d[key];
            if (v != null && Number.isFinite(v) && inWindow(d.t)) peak = Math.max(peak, v);
        }
        for (const v of [valueAt(history, key, lo), valueAt(forecast, key, hi), series.now, series.fittedStart])
            if (v != null && Number.isFinite(v)) peak = Math.max(peak, v);
        const labs = key === 'p' ? c.labs.filter(l => inWindow(l.t)).map(l => l.v) : [];
        peak = Math.max(peak, ...labs);
        const target = key === 'p' ? c.target : null;
        // Cyproterone's axis never spans less than 1 ng/mL, as on the page.
        const top = axisTop(key === 's' ? Math.max(peak, 1) : peak, target);
        const bandSd = key === 'p' ? (c.errorSdFn ?? null) : null;
        return { key, series, height, top, target, bandSd, history, forecast };
    };
    const two = !!c.secondary;
    const plots = [plotOf('p', c.primary, two ? 170 : 200), ...(c.secondary ? [plotOf('s', c.secondary, 84)] : [])];

    // The gutters: the axis numbers on the left, the target's name on the right.
    const AXIS = 11;
    const yLabelW = Math.max(...plots.flatMap(pl => [0, pl.top / 2, pl.top].map(v => measure(fmtAxis(v), 400, AXIS))));
    const targetLines = (() => {
        const w = measure(p.target, 400, AXIS);
        const words = p.target.split(' ');
        return w > 64 && words.length > 1
            ? [
                  words.slice(0, Math.ceil(words.length / 2)).join(' '),
                  words.slice(Math.ceil(words.length / 2)).join(' '),
              ]
            : [p.target];
    })();
    const targetW = c.target ? Math.max(...targetLines.map(l => measure(l, 400, AXIS))) + 8 : 0;
    const plotL = PAD + yLabelW + 8;
    const plotR = W - PAD - targetW;
    const X = (t: number) => plotL + ((t - lo) / (hi - lo)) * (plotR - plotL);

    // The dates along the bottom: a day at a time where they fit, else every
    // second day, and so on, as short numbers (12/1).
    const dateFmt = new Intl.DateTimeFormat(p.locale, { month: 'numeric', day: 'numeric', timeZone: c.timeZone });
    const xTicks = (() => {
        const gap = measure('12/30', 400, AXIS) + 20;
        const span = (hi - lo) / DAY;
        const step =
            [1, 2, 3, 7, 14, 28, 56, 91, 182, 364].find(s => ((plotR - plotL) * s) / span >= gap) ??
            Math.ceil((span * gap) / (plotR - plotL));
        const phase = step % 7 === 0 ? 3 : 0;
        const out: { x: number; label: string }[] = [];
        let day = dayOf(lo, c.timeZone);
        if (day.start < lo) day = dayOf(day.start + 1.5 * DAY, c.timeZone);
        const ahead = (step - ((day.n + phase) % step)) % step;
        if (ahead) day = dayOf(day.start + (ahead + 0.5) * DAY, c.timeZone);
        for (; day.start <= hi; day = dayOf(day.start + (step + 0.5) * DAY, c.timeZone))
            out.push({ x: X(day.start), label: dateFmt.format(new Date(day.start)) });
        return out;
    })();

    const text = (
        str: string,
        x: number,
        y: number,
        weight: number,
        px: number,
        ink: string,
        align: CanvasTextAlign = 'left',
        face = T.sans,
    ) => {
        ctx.font = font(weight, px, face);
        ctx.fillStyle = ink;
        ctx.textAlign = align;
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(str, x * S, y * S);
    };

    // Measured first at a throwaway size, then drawn.
    const layout = (draw: boolean) => {
        let y = PAD;

        // The readings, laid out as the Overview lays them out: estradiol on
        // the left, cyproterone on the right, each figure with its unit, at
        // one size, shrunk together only if the two would meet.
        const sec = c.secondary;
        const secValue = sec?.now != null ? fmtValue(sec.now, sec.decimals) : null;
        const pair = (size: number) => {
            const pw = measure(p.value, 300, size, T.display) + 6 + measure(p.unit, 400, 14);
            const sw = secValue && sec ? measure(secValue, 300, size, T.display) + 6 + measure(sec.unit, 400, 14) : 0;
            return { pw, sw, fits: !sw || pw + 24 + sw <= W - PAD * 2 };
        };
        let size = secValue ? 36 : 44;
        while (size > 24 && !pair(size).fits) size -= 2;
        const { sw } = pair(size);
        if (o.reading) {
            if (draw) {
                text(p.hormone, PAD, y + 13, 400, 13, T.muted);
                if (sec && secValue) text(sec.label, W - PAD, y + 13, 400, 13, T.muted, 'right');
            }
            y += 13 + 8;
            if (draw) {
                const vw = measure(p.value, 300, size, T.display);
                text(p.value, PAD, y + size, 300, size, T.text, 'left', T.display);
                text(p.unit, PAD + vw + 6, y + size, 400, 14, T.muted);
                if (sec && secValue) {
                    const x = W - PAD - sw;
                    const w = measure(secValue, 300, size, T.display);
                    text(secValue, x, y + size, 300, size, T.text, 'left', T.display);
                    text(sec.unit, x + w + 6, y + size, 400, 14, T.muted);
                }
            }
            y += size + 10;
        }
        if (o.time) {
            if (draw) text(p.when, PAD, y + 12, 400, 12, T.muted);
            y += 12;
        }
        if (o.reading || o.time) y += 24;

        // The heading, the range folded in.
        if (o.heading) {
            if (draw) text(p.titles[c.range], PAD, y + 14, 500, 14, T.text);
            y += 14 + 16;
        }

        plots.forEach((pl, i) => {
            // A caption names the plot when there are two; one alone needs only its unit.
            const caption = two ? `${pl.series.label} ${pl.series.unit}` : pl.series.unit;
            if (draw) text(caption, PAD, y + 12, 400, 12, T.muted);
            y += 12 + 12;
            const top = y;
            const base = y + pl.height;
            const Y = (v: number) => base - (v / pl.top) * pl.height;

            if (draw) {
                // The target range: two dashed edges and its name beside them,
                // matching the live chart (which no longer fills the band).
                if (pl.target) {
                    const yHi = Math.max(top, Math.min(base, Y(pl.target.high)));
                    const yLo = Math.max(top, Math.min(base, Y(pl.target.low)));
                    if (yLo - yHi > 1) {
                        ctx.save();
                        ctx.strokeStyle = pl.series.colour;
                        ctx.globalAlpha = 0.5;
                        ctx.lineWidth = 1 * S;
                        ctx.setLineDash([2 * S, 4 * S]);
                        for (const y of [yLo, yHi]) {
                            ctx.beginPath();
                            ctx.moveTo(plotL * S, y * S);
                            ctx.lineTo(plotR * S, y * S);
                            ctx.stroke();
                        }
                        ctx.restore();
                        const mid = (yHi + yLo) / 2;
                        const lh = AXIS + 2;
                        targetLines.forEach((l, k) =>
                            text(
                                l,
                                plotR + 8,
                                mid + 4 - ((targetLines.length - 1) * lh) / 2 + k * lh,
                                400,
                                AXIS,
                                c.colours.axis,
                            ),
                        );
                    }
                }

                // Three gridlines, quiet, with their numbers.
                ctx.globalAlpha = 0.55;
                ctx.fillStyle = c.colours.grid;
                for (const v of [0, pl.top / 2, pl.top]) {
                    ctx.fillRect(plotL * S, Math.round(Y(v) * S - S / 2), (plotR - plotL) * S, S);
                }
                ctx.globalAlpha = 1;
                for (const v of [0, pl.top / 2, pl.top]) {
                    text(fmtAxis(v), plotL - 8, Y(v) + 4, 400, AXIS, c.colours.axis, 'right');
                }

                // The typical error around the fitted curve, as a wash under it,
                // clipped at "now" like the dashed forecast.
                if (pl.bandSd) {
                    const xNow = X(nowT);
                    const x0 = plotL - 4;
                    const x1 = plotR + 4;
                    const drawBand = (path: string, from: number, to: number, alpha: number) => {
                        if (!path || to <= from) return;
                        ctx.save();
                        ctx.beginPath();
                        ctx.rect(from * S, (top - 4) * S, (to - from) * S, (pl.height + 8) * S);
                        ctx.clip();
                        ctx.globalAlpha = 0.16 * alpha;
                        ctx.fillStyle = pl.series.colour;
                        ctx.fill(new Path2D(path));
                        ctx.restore();
                    };
                    drawBand(bandOutlinePath(pl.history, pl.bandSd, X, Y), x0, Math.min(xNow, x1), 1);
                    drawBand(bandOutlinePath(pl.forecast, pl.bandSd, X, Y), Math.max(xNow, x0), x1, 0.7);
                }

                // The curve, cut at the plot's edges.
                const pathsFor = (data: ChartPicture['data']) => {
                    const xs: number[] = [];
                    const ys: number[] = [];
                    const paths: string[] = [];
                    const flush = () => {
                        if (xs.length)
                            paths.push(
                                monotonePath(
                                    xs.map(v => v * S),
                                    ys.map(v => v * S),
                                ),
                            );
                        xs.length = 0;
                        ys.length = 0;
                    };
                    data.forEach((d, k) => {
                        const v = d[pl.key];
                        const near =
                            inWindow(d.t) ||
                            (data[k + 1] && data[k + 1].t >= lo && d.t < lo) ||
                            (data[k - 1] && data[k - 1].t <= hi && d.t > hi);
                        if (!near || v == null || !Number.isFinite(v)) return flush();
                        xs.push(X(d.t));
                        ys.push(Y(v));
                    });
                    flush();
                    return paths;
                };
                const solid = pathsFor(pl.history);
                const dashed = pl.forecast === pl.history ? solid : pathsFor(pl.forecast);
                // Solid up to now; after it dashed and a step back, as on the page.
                const xNow = X(nowT);
                for (const after of [false, true]) {
                    ctx.save();
                    ctx.beginPath();
                    const x0 = after ? xNow : plotL - 4;
                    const x1 = after ? plotR + 4 : xNow;
                    ctx.rect(x0 * S, (top - 4) * S, (x1 - x0) * S, (pl.height + 8) * S);
                    ctx.clip();
                    ctx.strokeStyle = pl.series.colour;
                    ctx.globalAlpha = after ? 0.7 : 1;
                    ctx.lineWidth = (pl.key === 'p' ? 2.5 : 1.75) * S;
                    ctx.lineJoin = 'round';
                    ctx.lineCap = 'round';
                    ctx.setLineDash(pl.series.dotted ? [2 * S, 5 * S] : after ? [5 * S, 4 * S] : []);
                    for (const d of after ? dashed : solid) ctx.stroke(new Path2D(d));
                    ctx.restore();
                }
                ctx.save();
                ctx.beginPath();
                ctx.rect(plotL * S, (top - 4) * S, (plotR - plotL) * S, (pl.height + 8) * S);
                ctx.clip();
                ctx.setLineDash([]);

                // Labs as hollow diamonds, where they fit under the top.
                if (pl.key === 'p') {
                    for (const l of c.labs) {
                        if (!inWindow(l.t) || l.v > pl.top) continue;
                        const cx = X(l.t) * S;
                        const cy = Y(l.v) * S;
                        const r = 4.5 * S;
                        ctx.beginPath();
                        ctx.moveTo(cx, cy - r);
                        ctx.lineTo(cx + r, cy);
                        ctx.lineTo(cx, cy + r);
                        ctx.lineTo(cx - r, cy);
                        ctx.closePath();
                        ctx.fillStyle = c.colours.dot;
                        ctx.fill();
                        ctx.strokeStyle = c.colours.lab;
                        ctx.lineWidth = 2 * S;
                        ctx.lineJoin = 'round';
                        ctx.stroke();
                    }
                }
                ctx.restore();

                // Now: the curve's last point, the reading at the top.
                const nowV = pl.series.now;
                if (nowV != null && Number.isFinite(nowV) && nowV <= pl.top) {
                    const r = pl.key === 'p' ? 5 : 4;
                    ctx.beginPath();
                    ctx.arc(X(nowT) * S, Y(nowV) * S, r * S, 0, Math.PI * 2);
                    ctx.fillStyle = pl.series.colour;
                    ctx.fill();
                    ctx.strokeStyle = c.colours.dot;
                    ctx.lineWidth = 2 * S;
                    ctx.stroke();
                }

                // Doses: short ticks under the baseline, in the compound's colour.
                ctx.strokeStyle = pl.series.colour;
                ctx.lineWidth = 1.5 * S;
                ctx.lineCap = 'round';
                for (const d of c.doses) {
                    if (d.axis !== pl.key || !inWindow(d.t)) continue;
                    ctx.beginPath();
                    ctx.moveTo(X(d.t) * S, (base + 3) * S);
                    ctx.lineTo(X(d.t) * S, (base + 9) * S);
                    ctx.stroke();
                }
            }
            y = base + (c.doses.some(d => d.axis === pl.key) ? 9 : 2);
            if (i < plots.length - 1) y += 22;
        });

        // The days, once, under the last plot.
        y += 6;
        if (draw) {
            for (const tk of xTicks) {
                const w = measure(tk.label, 400, AXIS);
                const x = Math.min(W - PAD - w / 2, Math.max(PAD + w / 2, tk.x));
                text(tk.label, x, y + AXIS, 400, AXIS, c.colours.axis, 'center');
            }
        }
        y += AXIS;
        if (!o.footer) return y + PAD;
        y += 20;

        // A hairline, then the app's icon, name and address.
        if (draw) {
            ctx.fillStyle = T.border;
            ctx.fillRect(PAD * S, y * S, (W - PAD * 2) * S, 1 * S);
        }
        y += 20;
        const icon = 28;
        if (draw && logo) {
            ctx.save();
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(PAD * S, y * S, icon * S, icon * S, 8 * S);
            else ctx.rect(PAD * S, y * S, icon * S, icon * S);
            ctx.clip();
            ctx.drawImage(logo, PAD * S, y * S, icon * S, icon * S);
            ctx.restore();
        }
        const brandX = PAD + (logo ? icon + 10 : 0);
        const firstW = measure(`${p.name[0]} `, 400, 17, T.display);
        const secondW = measure(p.name[1], 300, 17, T.display);
        const hostW = measure(p.host, 400, 12);
        const footer = placePictureFooter(firstW, secondW, hostW, W - PAD - brandX);
        if (draw) {
            text(`${p.name[0]} `, brandX, y + 20, 400, 17, T.text, 'left', T.display);
            text(p.name[1], brandX + firstW, y + 20, 300, 17, T.muted, 'left', T.display);
            text(p.host, W - PAD, y + footer.hostBaselineOffset, 400, 12, T.muted, 'right');
        }
        y += Math.max(icon, footer.contentHeight) + PAD;
        return y;
    };

    canvas.width = W * S;
    canvas.height = 10;
    const H = layout(false);
    canvas.height = Math.ceil(H * S);
    ctx.fillStyle = T.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    layout(true);

    return new Promise((resolve, reject) =>
        canvas.toBlob(b => (b ? resolve(b) : reject(new Error('No picture'))), 'image/png'),
    );
}
