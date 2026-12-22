/* The winter landscape of a year (utils/yearSnow.ts), drawn and moving.

   Pixel art on its own small canvas, one unit a pixel, scaled up by whoever
   shows it. Every frame is worked out from the time alone: the page plays it
   from nought, and the saved picture, and the page where less motion is asked
   for, are simply the frame at the end.

   Nothing moves at an even pace. The ranges spring up from the back to the
   front, the doses come down in a flurry that starts slowly and thins out,
   each swaying as it falls and faster as it nears the ground, and a tree
   shoots up past its height and settles where it lands. The snow leans with a
   wind that comes in gusts. The greeting blows in and falls into place. */

import { colour } from './levelPicture';
import { SNOW_W as W, type SnowScene } from './yearSnow';

/** When everything has landed, ms. Only the snow and the lights go on after it. */
export const SNOW_SETTLED = 11000;

const INKS = {
    sky0: '--winter-sky-0',
    sky1: '--winter-sky-1',
    sky2: '--winter-sky-2',
    sky3: '--winter-sky-3',
    sky4: '--winter-sky-4',
    far: '--winter-far',
    farShade: '--winter-far-shade',
    near: '--winter-near',
    nearShade: '--winter-near-shade',
    rock: '--winter-rock',
    snow: '--winter-snow',
    letter: '--winter-letter',
    red: '--winter-red',
    green: '--winter-green',
    log: '--winter-log',
    logShade: '--winter-log-shade',
    window: '--winter-window',
    tree0: '--winter-tree-0',
    tree1: '--winter-tree-1',
    tree2: '--winter-tree-2',
    tree3: '--winter-tree-3',
    tree4: '--winter-tree-4',
    gold: '--pixel-gold',
    blue: '--pixel-blue-shade',
    pink: '--pixel-pink-shade',
    wire: '--pixel-wire',
} as const;
type Ink = keyof typeof INKS;

type RGB = [number, number, number];
const css = (c: RGB) => `rgb(${c.map(Math.round).join(',')})`;
const mix = (a: RGB, b: RGB, k: number): RGB => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k) as RGB;

/** The scene's colours. The mono theme is a filter over the page, which a saved picture doesn't get, so it is applied here. */
function inks(): Record<Ink, RGB> {
    const root = document.documentElement;
    const style = getComputedStyle(root);
    const mono = root.classList.contains('mono');
    const out = {} as Record<Ink, RGB>;
    for (const [name, token] of Object.entries(INKS) as [Ink, string][]) {
        const [r, g, b] = colour(style.getPropertyValue(token).trim())
            .match(/[\d.]+/g)!
            .map(Number);
        const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        out[name] = mono ? [y, y, y] : [r, g, b];
    }
    return out;
}

const TREE_INKS: Ink[] = ['tree0', 'tree1', 'tree2', 'tree3', 'tree4'];

/** A medicine's tree colour as CSS, for naming it beside the scene. A sixth medicine starts over. */
export const treeColour = (drug: number) => css(inks()[TREE_INKS[drug % TREE_INKS.length]]);

/* ---- how things move ---- */

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Past the mark, then back to it. */
const spring = (k: number) => {
    const u = clamp(k) - 1;
    return 1 + 2.7 * u * u * u + 1.7 * u * u;
};
/** Slow, then quick, then slow. */
const swell = (k: number) => {
    const u = clamp(k);
    return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
};
/** Drops, and bounces twice. */
const bounce = (k: number) => {
    let u = clamp(k);
    if (u < 1 / 2.75) return 7.5625 * u * u;
    if (u < 2 / 2.75) return 7.5625 * (u -= 1.5 / 2.75) * u + 0.75;
    if (u < 2.5 / 2.75) return 7.5625 * (u -= 2.25 / 2.75) * u + 0.9375;
    return 7.5625 * (u -= 2.625 / 2.75) * u + 0.984375;
};
/** How far the wind has carried the snow by now, in gusts. */
const wind = (t: number) => t / 260 + 11 * Math.sin(t / 2300) + 5 * Math.sin(t / 870 + 1.3);

/** The same numbers every time, so a frame can be drawn again. */
const rnd = (n: number) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
};

/* ---- lettering, five by seven: a number a row, the leftmost pixel the highest bit ---- */

const FONT: Record<string, number[]> = {
    '0': [14, 17, 19, 21, 25, 17, 14],
    '1': [4, 12, 4, 4, 4, 4, 14],
    '2': [14, 17, 1, 2, 4, 8, 31],
    '3': [31, 2, 4, 2, 1, 17, 14],
    '4': [2, 6, 10, 18, 31, 2, 2],
    '5': [31, 16, 30, 1, 1, 17, 14],
    '6': [6, 8, 16, 30, 17, 17, 14],
    '7': [31, 1, 2, 4, 8, 8, 8],
    '8': [14, 17, 17, 14, 17, 17, 14],
    '9': [14, 17, 17, 15, 1, 2, 12],
    A: [14, 17, 17, 31, 17, 17, 17],
    C: [14, 17, 16, 16, 16, 17, 14],
    E: [31, 16, 16, 30, 16, 16, 31],
    H: [17, 17, 17, 31, 17, 17, 17],
    I: [14, 4, 4, 4, 4, 4, 14],
    K: [17, 18, 20, 24, 20, 18, 17],
    M: [17, 27, 21, 21, 17, 17, 17],
    N: [17, 25, 21, 19, 17, 17, 17],
    O: [14, 17, 17, 17, 17, 17, 14],
    R: [30, 17, 17, 30, 20, 18, 17],
    S: [15, 16, 16, 14, 1, 1, 30],
    T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14],
    Y: [17, 17, 10, 4, 4, 4, 4],
};

interface Dot {
    x: number;
    y: number;
    /** Which letter of the line. */
    letter: number;
    /** Nothing above it: where snow lies. */
    top: boolean;
    /** Nothing under it, and nothing to its right: the sides in shade. */
    foot: boolean;
    end: boolean;
}

/** A line of lettering centred on the scene, `size` pixels to each of the font's. */
function lettering(line: string, y: number, size: number): Dot[] {
    const advance = (c: string) => (c === ' ' ? 3 : 6);
    const width = [...line].reduce((w, c) => w + advance(c), -1) * size;
    let left = Math.round((W - width) / 2);
    const dots: Dot[] = [];
    [...line].forEach((c, letter) => {
        (FONT[c] ?? []).forEach((bits, row) => {
            for (let col = 0; col < 5; col++)
                if (bits & (16 >> col))
                    dots.push({
                        x: left + col * size,
                        y: y + row * size,
                        letter,
                        top: !row || !(FONT[c][row - 1] & (16 >> col)),
                        foot: row === 6 || !(FONT[c][row + 1] & (16 >> col)),
                        end: !(bits & (8 >> col)),
                    });
        });
        left += advance(c) * size;
    });
    return dots;
}

/* ---- the scene ---- */

/** Where a range's lowest ground is, and how much higher its highest. */
const baseOf = (m: number) => 112 + m * 12;
const riseOf = (m: number) => 20 + m * 1.5;
/** Trees by month: further away is smaller. */
const treeOf = (m: number) => 3 + Math.floor(m / 2);
const FIELD = 262;

export interface SnowArt {
    height: number;
    draw: (ctx: CanvasRenderingContext2D, t: number) => void;
}

export function snowArt(
    scene: SnowScene,
    { year, thanks, christmas }: { year: number; thanks: boolean; christmas: boolean },
): SnowArt {
    const C = inks();
    const height = FIELD + 34 + (thanks ? 22 : 0) + (thanks && christmas ? 20 : 0);

    const sheet = (h = height, w = W) => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        return { canvas, ctx: canvas.getContext('2d')! };
    };

    /* The sky: five inks, each worked into the next by a checker of pixels. */
    const sky = sheet();
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const skyInks = [C.sky0, C.sky1, C.sky2, C.sky3, C.sky4].map(css);
    for (let y = 0; y < 170; y++) {
        const at = Math.min(3.999, (y / 106) ** 1.1 * 4);
        const band = Math.floor(at);
        for (let x = 0; x < W; x++) {
            sky.ctx.fillStyle = skyInks[band + (at - band > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0)];
            sky.ctx.fillRect(x, y, 1, 1);
        }
    }
    const stars = Array.from({ length: 46 }, (_, i) => ({
        x: Math.floor(rnd(i) * W),
        y: Math.floor(rnd(i + 90) ** 1.4 * 78),
        big: rnd(i + 40) > 0.86,
    }));

    /* Each month's range: lit where the ground climbs, in shade where it falls, bare rock on the steep. */
    const relief = scene.ranges.map((heights, m) =>
        heights.map((h, x) => {
            const roll = 1.6 * Math.sin(x / (17 + (m % 4) * 5) + m * 2.1) + 1.1 * Math.sin(x / 7.3 + m * 4.7);
            return baseOf(m) - roll - h * riseOf(m);
        }),
    );
    const ground = relief.map(heights => heights.map(Math.round));
    const ranges = ground.map((tops, m) => {
        const layer = sheet();
        const near = (m / 11) ** 0.9;
        const lit = css(mix(C.far, C.near, near));
        const shade = css(mix(C.farShade, C.nearShade, near));
        const deep = css(mix(C.farShade, mix(C.nearShade, C.rock, 0.35), near));
        const rock = css(mix(C.farShade, C.rock, 0.25 + near * 0.6));
        for (let x = 0; x < W; x++) {
            const top = tops[x];
            // From the ground before it was rounded to pixels, or every step down a gentle hill would be a stripe.
            const slope = relief[m][Math.min(W - 1, x + 3)] - relief[m][Math.max(0, x - 3)];
            const rise = baseOf(m) - top;
            for (let y = top; y < height; y++) {
                const down = y - top;
                const grain = BAYER[(y % 4) * 4 + (x % 4)] / 16;
                const cap = 2 + rise * 0.22 + rnd(x * 3 + m * 57) * 3;
                let ink = down < 1 || slope <= 2.2 ? lit : shade;
                if (Math.abs(slope) >= 5 && down > cap && down < rise && grain > 0.35) ink = rock;
                else if (down > 5 + rise * 0.3 + grain * 16) ink = slope > 2.2 || grain > 0.5 ? deep : shade;
                layer.ctx.fillStyle = ink;
                layer.ctx.fillRect(x, y, 1, 1);
            }
        }
        return layer.canvas;
    });

    /* The field in front, where the greeting is written. */
    const fieldTop = (x: number) => Math.round(FIELD - 5 * Math.sin((x / W) * Math.PI * 1.5 + 0.5) + Math.sin(x / 9));
    const field = sheet();
    for (let x = 0; x < W; x++)
        for (let y = fieldTop(x); y < height; y++) {
            const speck = rnd(x * 7.7 + y * 13.3);
            field.ctx.fillStyle = css(speck > 0.995 ? C.nearShade : y === fieldTop(x) ? C.snow : C.near);
            field.ctx.fillRect(x, y, speck > 0.995 ? 2 : 1, 1);
        }

    /* A tree at every height it passes through as it grows. */
    const treeStamps = new Map<string, HTMLCanvasElement>();
    const treeStamp = (drug: number, h: number) => {
        const key = `${drug % TREE_INKS.length} ${h}`;
        const made = treeStamps.get(key);
        if (made) return made;
        const w = Math.max(3, Math.ceil(h * 0.7) | 1);
        const { canvas, ctx } = sheet(h, w);
        const ink = C[TREE_INKS[drug % TREE_INKS.length]];
        const mid = (w - 1) / 2;
        for (let y = 0; y < h; y++) {
            const trunk = y === h - 1 && h > 3;
            const half = trunk ? 0 : Math.min(mid, Math.round((y / Math.max(1, h - 2)) * mid + (y % 2 ? 0.2 : -0.3)));
            for (let x = mid - Math.max(0, half); x <= mid + Math.max(0, half); x++) {
                const right = x > mid;
                ctx.fillStyle = css(trunk ? C.logShade : right ? mix(ink, C.sky0, 0.28) : ink);
                ctx.fillRect(x, y, 1, 1);
            }
            // Snow on the tip, and on the lit end of every other branch.
            if (y === 0 || (h > 4 && y % 2 === 0 && !trunk)) {
                ctx.fillStyle = css(C.snow);
                ctx.fillRect(mid - Math.max(0, half), y, 1, 1);
            }
        }
        treeStamps.set(key, canvas);
        return canvas;
    };

    const n = scene.trees.length;
    const trees = scene.trees.map((tree, i) => {
        const m = tree.range;
        // The order they were taken in, on a pace that gathers and thins out.
        const k = n > 1 ? i / (n - 1) : 0.5;
        return {
            ...tree,
            // Down the slope a little, each its own way: a wood, not a hedge along the top.
            y: ground[m][tree.x] + Math.floor(rnd(i + 31) ** 1.5 * (6 + m * 0.4)),
            lands: 2300 + (0.35 * k + 0.65 * swell(k)) * 5600,
            falls: 850 + rnd(i) * 500,
            sway: (rnd(i + 7) - 0.5) * 16,
        };
    });
    const treesOn = ranges.map((_, m) => trees.filter(tree => tree.range === m));

    const digits = lettering(String(year), 26, 5);
    const greeting = thanks
        ? [
              ...lettering('THANK YOU', FIELD + 16, 2).map(d => ({ ...d, ink: C.letter })),
              ...(christmas
                  ? lettering('MERRY CHRISTMAS', FIELD + 38, 2).map(d => ({
                        ...d,
                        ink: d.letter < 5 ? C.red : C.green,
                    }))
                  : []),
          ].map((d, i) => ({ ...d, lands: 8000 + (d.x / W) * 1500 + rnd(i + 3) * 900, seed: rnd(i + 500) }))
        : [];

    const flakes = Array.from({ length: 130 }, (_, i) => {
        const depth = i % 3;
        return {
            depth,
            x: rnd(i + 200) * W,
            y: rnd(i + 700) * height,
            speed: [11, 19, 31][depth] * (0.8 + rnd(i) * 0.5),
        };
    });

    const px = (ctx: CanvasRenderingContext2D, ink: RGB, x: number, y: number, w = 1, h = 1) => {
        ctx.fillStyle = css(ink);
        ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };

    const cabin = (ctx: CanvasRenderingContext2D, t: number) => {
        const x = 16;
        const y = fieldTop(28) - 14;
        px(ctx, C.log, x, y, 25, 16);
        for (let i = 1; i < 16; i += 3) px(ctx, C.logShade, x, y + i, 25, 1);
        // The roof, deep in snow.
        for (let i = 0; i < 9; i++) {
            const w = 33 - i * 3;
            px(ctx, i < 2 ? C.logShade : C.near, x - 4 + i * 1.5, y - i, w, 1);
            if (i >= 2) px(ctx, C.nearShade, x + 12.5, y - i, w / 2 - 1, 1);
        }
        // Where it hangs over the eaves.
        for (let i = 0; i < 11; i++) px(ctx, C.near, x - 3 + i * 3, y - 1, 2, 1 + Math.floor(rnd(i + 60) * 2));
        px(ctx, C.snow, x + 9, y - 11, 7, 1);
        px(ctx, C.logShade, x + 19, y - 13, 4, 7);
        px(ctx, C.near, x + 18, y - 14, 6, 2);
        px(ctx, C.logShade, x + 4, y + 5, 6, 11);
        const lamp = t > 7600 || (t > 7200 && Math.floor(t / 90) % 2 === 0);
        const glow = lamp ? mix(C.window, C.snow, 0.12 * Math.max(0, Math.sin(t / 700))) : C.rock;
        px(ctx, C.logShade, x + 13, y + 4, 9, 8);
        px(ctx, glow, x + 14, y + 5, 3, 6);
        px(ctx, glow, x + 18, y + 5, 3, 6);
        px(ctx, C.near, x + 13, y + 12, 9, 1);
        if (lamp) {
            ctx.globalAlpha = 0.35;
            for (let i = 0; i < 5; i++) px(ctx, C.window, x + 12 - i, y + 16 + i, 11 + i * 2, 1);
            ctx.globalAlpha = 1;
            // Smoke, spreading and slowing as it goes up.
            for (let i = 0; i < 6; i++) {
                const k = (t / 4200 + i / 6) % 1;
                const up = 1 - (1 - k) ** 2;
                ctx.globalAlpha = 0.5 * (1 - k);
                px(ctx, C.near, x + 20 + 9 * k * k + 2 * Math.sin(k * 9 + i), y - 16 - up * 24, 2 + k * 3, 2 + k * 2);
            }
            ctx.globalAlpha = 1;
        }
    };

    const christmasTree = (ctx: CanvasRenderingContext2D, t: number) => {
        const grown = spring((t - 6400) / 1100);
        if (t < 6400) return;
        const cx = 163;
        const foot = fieldTop(cx) + 4;
        const h = Math.round(38 * grown);
        const bulbs = [C.red, C.gold, C.blue, C.pink];
        px(ctx, C.logShade, cx - 1, foot - 4, 3, 5);
        for (let i = 0; i < h; i++) {
            const tier = i % 10;
            const half = Math.floor((i / 38) * 9 + tier * 0.62);
            const y = foot - 4 - h + i;
            px(ctx, C.green, cx - half, y, half * 2 + 1, 1);
            px(ctx, mix(C.green, C.sky0, 0.3), cx + 1, y, half, 1);
            if (tier === 9 || i === h - 1) px(ctx, C.snow, cx - half, y, Math.ceil(half * 0.9), 1);
            if (i > 5 && i % 4 === 2)
                for (let b = -half + 2; b < half - 1; b += 5) {
                    const which = Math.abs(i * 3 + b) % 4;
                    const on = (Math.floor(t / 600) + which) % 4 !== 0;
                    px(ctx, on ? bulbs[which] : mix(bulbs[which], C.green, 0.6), cx + b, y, 2, 2);
                }
        }
        const top = foot - 4 - h;
        px(ctx, C.window, cx, top - 5, 1, 6);
        px(ctx, C.window, cx - 2, top - 3, 5, 1);
        px(ctx, C.window, cx - 1, top - 2, 3, 2);
    };

    const lights = (ctx: CanvasRenderingContext2D, t: number) => {
        const bulbs = [C.red, C.gold, C.green, C.blue, C.pink];
        for (let x = 0; x < W; x++) px(ctx, C.wire, x, 5 * Math.sin((Math.PI * (x % 65)) / 65), 1, 1);
        for (let x = 6, i = 0; x < W; x += 13, i++) {
            const y = Math.round(5 * Math.sin((Math.PI * (x % 65)) / 65)) + 1;
            const on = (Math.floor(t / 800) + i) % 3 !== 0;
            px(ctx, C.wire, x, y, 2, 1);
            px(ctx, on ? bulbs[i % 5] : mix(bulbs[i % 5], C.sky0, 0.55), x, y + 1, 2, 3);
            if (on) px(ctx, C.snow, x, y + 1);
        }
    };

    /** All but the snow and the blinking, at a moment. */
    const land = (ctx: CanvasRenderingContext2D, t: number) => {
        ranges.forEach((layer, m) => {
            const up = spring((t - m * 130) / 1300);
            const off = Math.round((1 - up) * (90 + m * 8));
            ctx.drawImage(layer, 0, off);
            // An overshoot lifts the range off the foot of the scene.
            if (off < 0) ctx.drawImage(layer, 0, height + off, W, -off, 0, height + off, W, -off);
            for (const tree of treesOn[m]) {
                const since = t - tree.lands;
                if (since < 0) continue;
                const h = Math.max(1, Math.round(treeOf(m) * spring(since / 620)));
                const stamp = treeStamp(tree.drug, h);
                ctx.drawImage(stamp, tree.x - (stamp.width - 1) / 2, tree.y - h + 1 + off);
            }
        });
        const rise = Math.round((1 - spring((t - 1500) / 1200)) * 120);
        ctx.drawImage(field.canvas, 0, rise);
        if (rise < 0) px(ctx, C.near, 0, height + rise, W, -rise);
    };

    let settled: HTMLCanvasElement | null = null;

    const draw = (ctx: CanvasRenderingContext2D, t: number) => {
        ctx.drawImage(sky.canvas, 0, 0);
        stars.forEach((s, i) => {
            const glint = Math.sin(t / (500 + rnd(i) * 900) + i * 2.4);
            ctx.globalAlpha = glint > 0.75 ? 1 : 0.6;
            px(ctx, C.snow, s.x, s.y);
            if (s.big && glint > 0) {
                ctx.globalAlpha = 0.45;
                px(ctx, C.snow, s.x - 1, s.y, 3, 1);
                px(ctx, C.snow, s.x, s.y - 1, 1, 3);
            }
        });
        ctx.globalAlpha = 1;

        // The year, a figure at a time, with snow gathering on it.
        for (const d of digits) {
            const y = d.y - (1 - bounce((t - 300 - d.letter * 190) / 1300)) * 90;
            px(ctx, C.near, d.x, y, 5, 5);
            if (d.foot) px(ctx, C.nearShade, d.x, y + 4, 5, 1);
            if (d.end) px(ctx, C.nearShade, d.x + 4, y, 1, 5);
            if (!d.top) continue;
            for (let i = 0; i < 5; i++) {
                const deep = Math.round(swell((t - 2600) / 5200) * (1.4 + rnd(d.x + i + d.y * 3) * 2.2));
                if (deep) px(ctx, C.snow, d.x + i, y - deep, 1, deep + 1);
            }
        }
        if (christmas) lights(ctx, t);

        // Once everything has landed the ground is drawn once and kept.
        if (t < SNOW_SETTLED) land(ctx, t);
        else {
            if (!settled) {
                const kept = sheet();
                land(kept.ctx, SNOW_SETTLED);
                settled = kept.canvas;
            }
            ctx.drawImage(settled, 0, 0);
        }
        if (t > 2700) cabin(ctx, t);
        if (christmas) christmasTree(ctx, t);

        // The doses on their way down.
        if (t < SNOW_SETTLED)
            for (const tree of trees) {
                const k = 1 - (tree.lands - t) / tree.falls;
                if (k <= 0 || k >= 1) continue;
                const x = tree.x + tree.sway * (1 - k) * Math.cos(k * 7);
                const y = (tree.y + 10) * k ** 1.9 - 10;
                px(ctx, C.snow, x - 1, y, 3, 1);
                px(ctx, C.snow, x, y - 1, 1, 3);
            }

        for (const d of greeting) {
            const k = 1 - (d.lands - t) / 1500;
            if (k <= 0) continue;
            const u = swell(k);
            // Blown in along a curl, white, and coloured once it is down.
            const x = d.x + (1 - u) * (-70 - d.seed * 90) + Math.sin(u * Math.PI) * 26 * (d.seed - 0.3);
            const y = d.y - (1 - u) * (70 + d.seed * 110) - Math.sin(u * Math.PI * 2) * 12;
            px(ctx, k < 1 ? mix(C.snow, d.ink, clamp(k * 4 - 3)) : d.ink, x, y, 2, 2);
        }

        for (const f of flakes) {
            const reach = [0.4, 0.75, 1.2][f.depth];
            const y = (f.y + (t / 1000) * f.speed) % height;
            const x = f.x + wind(t) * reach + (2 + f.depth) * Math.sin(y / 17 + f.x);
            const at = ((x % W) + W) % W;
            ctx.globalAlpha = [0.5, 0.8, 1][f.depth];
            if (f.depth === 2 && f.speed > 34) {
                px(ctx, C.snow, at - 1, y, 3, 1);
                px(ctx, C.snow, at, y - 1, 1, 3);
            } else px(ctx, C.snow, at, y, f.depth === 2 ? 2 : 1, f.depth === 2 ? 2 : 1);
        }
        ctx.globalAlpha = 1;
    };

    return { height, draw };
}
