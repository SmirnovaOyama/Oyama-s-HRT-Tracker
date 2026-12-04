/* The Overview's chart kept as a picture, as Oyama Journal keeps a night:
   drawn on this device on a canvas, so nothing leaves it, at three times the
   page's size, in the theme the app is in.

   - At the top, the readings: estradiol's estimated level as the big figure,
     and cyproterone's beside it when it is logged too, so the lower chart has
     a number of its own. The time below, without the year.
   - The chart's heading, with the range it covers folded in ("past 7 days"):
     a range button on a still picture looks like one that does nothing.
   - Each plot under a small caption, no legend. Three quiet gridlines each
     (zero, the middle, the top). The days as short numbers along the bottom.
   - The upper plot's axis is set by where the levels usually sit, not by an
     injection's peak: a peak of 1900 pg/mL on a 0 to 2500 axis left the
     reading that matters and the target range in the bottom few pixels. A
     peak past the top is cut there and its height written above it.
   - The target range's name sits outside the plot at the band's right end,
     clear of the curve. Doses are small ticks under each plot's baseline,
     not rings on the curve that read as readings.
   - At the foot, the app's icon and name, and the address it was read on.

   The window ends at "now": the picture is a record of the days just past,
   and the reading at the top is the curve's last point. Flat throughout: no
   gradient, glow or shadow. The page hands over its words already in the
   reader's language; nothing here translates. */

import { dayOf, monotonePath } from './chartGeometry';
import { chartPicture, type ChartPicture, type PictureRange, type PictureSeries } from './chartPicture';

export interface LevelPicture {
    /** The chart's box on the page: [data-picture="chart"] in ResultChart. */
    chart: HTMLElement;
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
function colour(css: string, fallback = '#000'): string {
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
function tokens() {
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

function loadImage(src: string): Promise<HTMLImageElement> {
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
    for (const m of [1, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * mag >= v - 1e-9) return m * mag;
    return 10 * mag;
}

/**
 * The top of a plot's axis, and whether peaks are cut there.
 *
 * Without a target range the axis simply holds everything. With one, it is
 * sized by the target range (two and a half times its top), the reading now
 * and any lab, and a peak that would stretch it by more than a third past
 * that is cut instead. A level that sits high all week raises the reading
 * now, and with it the axis, so only a brief peak is ever cut.
 */
export function axisTop(
    peak: number,
    now: number | null,
    target: { low: number; high: number } | null,
    labs: number[] = [],
): { top: number; capped: boolean } {
    const whole = niceTop(Math.max(peak, target ? target.high * 1.1 : 0) * 1.05);
    if (!target) return { top: whole, capped: false };
    const cap = niceTop(Math.max(target.high * 2.5, (now ?? 0) * 1.25, ...labs.map(v => v * 1.15)));
    if (peak <= cap * 1.3) return { top: whole, capped: false };
    return { top: cap, capped: true };
}

const fmtAxis = (v: number) => (v >= 100 || v % 1 === 0 ? String(Math.round(v)) : v < 1 ? v.toFixed(2) : v.toFixed(1));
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

/** The picture, as a PNG. */
export async function drawLevelPicture(p: LevelPicture): Promise<Blob> {
    const c = chartPicture(p.chart);
    if (!c || c.data.length === 0) throw new Error('No chart on the page');
    const T = tokens();
    const logo = await loadImage('/pwa-192x192.png').catch(() => null);

    // As wide as the chart's column on the page, within what reads as a card.
    const W = Math.round(Math.min(600, Math.max(340, p.chart.getBoundingClientRect().width + PAD * 2)));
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
    const hi = Math.min(Math.max(c.now, first), last);
    let lo = Math.max(first, hi - SPAN[c.range]);
    if (hi - lo < HOUR) lo = hi - DAY;
    const inWindow = (t: number) => t >= lo && t <= hi;

    // Each plot's axis, from the samples in the window and its edges.
    const plotOf = (key: 'p' | 's', series: PictureSeries, height: number) => {
        let peak = 0;
        for (const d of c.data) {
            const v = d[key];
            if (v != null && Number.isFinite(v) && inWindow(d.t)) peak = Math.max(peak, v);
        }
        for (const v of [valueAt(c.data, key, lo), valueAt(c.data, key, hi), series.now])
            if (v != null && Number.isFinite(v)) peak = Math.max(peak, v);
        const labs = key === 'p' ? c.labs.filter(l => inWindow(l.t)).map(l => l.v) : [];
        peak = Math.max(peak, ...labs);
        const target = key === 'p' ? c.target : null;
        // Cyproterone's axis never spans less than 1 ng/mL, as on the page.
        const { top, capped } = axisTop(key === 's' ? Math.max(peak, 1) : peak, series.now, target, labs);
        return { key, series, height, top, capped, target };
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
    const swatch = (x: number, y: number, ink: string) => {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(x * S, y * S, 3.5 * S, 0, Math.PI * 2);
        ctx.fill();
    };

    // Measured first at a throwaway size, then drawn.
    const layout = (draw: boolean) => {
        let y = PAD;

        // The readings. Named in their own colours when there are two, so each
        // is tied to its plot below.
        const nameX = two ? PAD + 11 : PAD;
        const valueW = measure(p.value, 300, 44, T.display);
        const unitW = measure(p.unit, 400, 14);
        const leftW = Math.max(valueW + 8 + unitW, (two ? 11 : 0) + measure(p.hormone, 500, 13));
        const sec = c.secondary;
        const secValue = sec?.now != null ? fmtValue(sec.now, sec.decimals) : null;
        const secX = PAD + leftW + 32;
        const secFits =
            sec != null &&
            secValue != null &&
            secX +
                Math.max(
                    11 + measure(sec.label, 500, 13),
                    measure(secValue, 300, 26, T.display) + 6 + measure(sec.unit, 400, 12),
                ) <=
                W - PAD;
        if (draw) {
            if (two) swatch(PAD + 3.5, y + 8.5, c.primary.colour);
            text(p.hormone, nameX, y + 13, 500, 13, T.muted);
            if (secFits && sec) {
                swatch(secX + 3.5, y + 8.5, sec.colour);
                text(sec.label, secX + 11, y + 13, 500, 13, T.muted);
            }
        }
        y += 13 + 10;
        if (draw) {
            text(p.value, PAD, y + 44, 300, 44, T.text, 'left', T.display);
            text(p.unit, PAD + valueW + 8, y + 44, 400, 14, T.muted);
            if (secFits && sec && secValue) {
                const w = measure(secValue, 300, 26, T.display);
                text(secValue, secX, y + 44, 300, 26, T.text, 'left', T.display);
                text(sec.unit, secX + w + 6, y + 44, 400, 12, T.muted);
            }
        }
        y += 44 + 12;
        if (draw) text(p.when, PAD, y + 12, 400, 12, T.muted);
        y += 12;
        // No room beside it: cyproterone on a line of its own under the time.
        if (sec && secValue && !secFits) {
            y += 10;
            if (draw) {
                swatch(PAD + 3.5, y + 8.5, sec.colour);
                const line = `${sec.label} ${secValue} ${sec.unit}`;
                text(line, PAD + 11, y + 13, 400, 13, T.muted);
            }
            y += 13;
        }
        y += 28;

        // The heading, the range folded in.
        if (draw) text(p.titles[c.range], PAD, y + 14, 500, 14, T.text);
        y += 14 + 16;

        plots.forEach((pl, i) => {
            // A caption names the plot when there are two; one alone needs only its unit.
            const caption = two ? `${pl.series.label} ${pl.series.unit}` : pl.series.unit;
            if (draw) text(caption, PAD, y + 12, 400, 12, T.muted);
            y += 12 + (pl.capped ? 20 : 12);
            const top = y;
            const base = y + pl.height;
            const Y = (v: number) => base - (v / pl.top) * pl.height;

            if (draw) {
                // The target band: a wash, its name beside its right end.
                if (pl.target) {
                    const yHi = Math.max(top, Y(pl.target.high));
                    const yLo = Math.min(base, Y(pl.target.low));
                    if (yLo - yHi > 1) {
                        ctx.globalAlpha = 0.1;
                        ctx.fillStyle = pl.series.colour;
                        ctx.fillRect(plotL * S, yHi * S, (plotR - plotL) * S, (yLo - yHi) * S);
                        ctx.globalAlpha = 1;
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
                ctx.globalAlpha = 0.75;
                ctx.fillStyle = c.colours.grid;
                for (const v of [0, pl.top / 2, pl.top]) {
                    ctx.fillRect(plotL * S, Math.round(Y(v) * S - S / 2), (plotR - plotL) * S, S);
                }
                ctx.globalAlpha = 1;
                for (const v of [0, pl.top / 2, pl.top]) {
                    text(fmtAxis(v), plotL - 8, Y(v) + 4, 400, AXIS, c.colours.axis, 'right');
                }

                // The curve, cut at the plot's edges.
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
                c.data.forEach((d, k) => {
                    const v = d[pl.key];
                    const near =
                        inWindow(d.t) ||
                        (c.data[k + 1] && c.data[k + 1].t >= lo && d.t < lo) ||
                        (c.data[k - 1] && c.data[k - 1].t <= hi && d.t > hi);
                    if (!near || v == null || !Number.isFinite(v)) return flush();
                    xs.push(X(d.t));
                    ys.push(Y(v));
                });
                flush();
                ctx.save();
                ctx.beginPath();
                ctx.rect(plotL * S, (top - 1) * S, (plotR - plotL) * S, (pl.height + 2) * S);
                ctx.clip();
                ctx.strokeStyle = pl.series.colour;
                ctx.lineWidth = (pl.key === 'p' ? 2 : 1.5) * S;
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';
                ctx.setLineDash(pl.series.dotted ? [2 * S, 5 * S] : []);
                for (const d of paths) ctx.stroke(new Path2D(d));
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
                    ctx.arc(X(hi) * S, Y(nowV) * S, r * S, 0, Math.PI * 2);
                    ctx.fillStyle = pl.series.colour;
                    ctx.fill();
                    ctx.strokeStyle = c.colours.dot;
                    ctx.lineWidth = 2 * S;
                    ctx.stroke();
                }

                // A peak cut at the top: its height written just above it.
                if (pl.capped) {
                    let runMax = -Infinity;
                    let runT = 0;
                    let lastRight = -Infinity;
                    const label = () => {
                        if (runMax === -Infinity) return;
                        const str = fmtValue(runMax, 0);
                        const w = measure(str, 500, AXIS);
                        const x = Math.min(plotR - w / 2, Math.max(plotL + w / 2, X(runT)));
                        if (x - w / 2 > lastRight + 6) {
                            text(str, x, top - 5, 500, AXIS, pl.series.colour, 'center');
                            lastRight = x + w / 2;
                        }
                        runMax = -Infinity;
                    };
                    for (const d of c.data) {
                        const v = d[pl.key];
                        if (inWindow(d.t) && v != null && v > pl.top) {
                            if (v > runMax) {
                                runMax = v;
                                runT = d.t;
                            }
                        } else label();
                    }
                    label();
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
            y = base + 9;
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
        y += AXIS + 28;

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
        if (draw) {
            text(`${p.name[0]} `, brandX, y + 20, 400, 17, T.text, 'left', T.display);
            text(p.name[1], brandX + firstW, y + 20, 300, 17, T.muted, 'left', T.display);
            text(p.host, W - PAD, y + 19, 400, 12, T.muted, 'right');
        }
        y += icon + PAD;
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
