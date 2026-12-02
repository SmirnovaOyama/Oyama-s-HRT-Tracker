/* The Overview's chart kept as a picture, as Oyama Journal keeps a night:
   drawn on this device on a canvas, so nothing leaves it, and laid out as the
   app lays out the page, at three times its size, in the theme the app is in.

   - At the top, the reading: the hormone, its estimated level as the big
     figure with its unit, and the time it was read.
   - The chart's heading and the range chosen, then the chart itself, copied
     from the page as it is drawn there (its SVG, each part's computed colours
     and type written onto it), so the picture looks as the app draws it.
   - At the foot, the app's icon and name, and the address it was read on.

   Flat throughout: no gradient, glow or shadow. The page hands over its words
   already in the reader's language; nothing here translates. */

export interface LevelPicture {
    /** The chart's box on the page: [data-picture="chart"] in ResultChart. */
    chart: HTMLElement;
    /** The hormone the reading is of, as the Overview names it. */
    hormone: string;
    value: string;
    unit: string;
    /** When it was read, already written out in the reader's language. */
    when: string;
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

const SVG_NS = 'http://www.w3.org/2000/svg';

/** What a copied part of the chart needs to look as it does on the page:
 *  everything the stylesheet gives it, which the copy won't have. Transforms
 *  stay as the drawing's own attributes (a computed one would override them). */
const PROPS = [
    'fill',
    'fill-opacity',
    'stroke',
    'stroke-opacity',
    'stroke-width',
    'stroke-dasharray',
    'stroke-dashoffset',
    'stroke-linecap',
    'stroke-linejoin',
    'opacity',
    'font-family',
    'font-size',
    'font-weight',
    'font-style',
    'letter-spacing',
    'text-anchor',
    'dominant-baseline',
    'visibility',
    'display',
    'paint-order',
] as const;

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

/** The chart's SVG as an image, as it is drawn on the page now. */
async function chartImage(svg: SVGSVGElement): Promise<{ img: HTMLImageElement; w: number; h: number }> {
    // Its entrance (the line sweeping in, the marks landing) finished first,
    // so what is copied is the drawing, not a frame of its arrival.
    for (const a of svg.getAnimations?.({ subtree: true }) ?? []) {
        try {
            const iterations = a.effect?.getTiming().iterations ?? 1;
            if (Number.isFinite(iterations)) a.finish();
        } catch {
            /* one still running is drawn where it is */
        }
    }
    const box = svg.getBoundingClientRect();
    const w = Math.round(box.width);
    const h = Math.round(box.height);
    const copy = svg.cloneNode(true) as SVGSVGElement;
    const from = [svg, ...Array.from(svg.querySelectorAll('*'))];
    const to = [copy, ...Array.from(copy.querySelectorAll('*'))];
    from.forEach((el, i) => {
        const target = to[i];
        if (!target) return;
        const cs = getComputedStyle(el);
        target.setAttribute('style', PROPS.map(p => `${p}:${cs.getPropertyValue(p)}`).join(';'));
        target.removeAttribute('class');
    });
    copy.setAttribute('xmlns', SVG_NS);
    copy.setAttribute('width', String(w));
    copy.setAttribute('height', String(h));
    if (!copy.getAttribute('viewBox')) copy.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const xml = new XMLSerializer().serializeToString(copy);
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
    try {
        return { img: await loadImage(url), w, h };
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** The picture, as a PNG. */
export async function drawLevelPicture(p: LevelPicture): Promise<Blob> {
    const svg = p.chart.querySelector<SVGSVGElement>('[data-picture="plot"] svg');
    if (!svg) throw new Error('No chart on the page');
    const heading = p.chart.querySelector('[data-picture="title"]')?.textContent?.trim() ?? '';
    const range = p.chart.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim() ?? '';
    const T = tokens();
    const chart = await chartImage(svg);
    const logo = await loadImage('/pwa-192x192.png').catch(() => null);

    // As wide as the chart's column on the page: the plot there bleeds 16px
    // into the padding on either side, so it sits 8px from each edge and the
    // words keep the page's 24. Everything below is in CSS pixels × S.
    const BLEED = 8;
    const W = chart.w + BLEED * 2;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No canvas');

    // Measured first at a throwaway size, then drawn.
    const font = (weight: number, px: number, face = T.sans) => `${weight} ${px * S}px ${face}`;
    const layout = (draw: boolean) => {
        let y = PAD;
        const line = (text: string, weight: number, px: number, ink: string, face = T.sans, x = PAD) => {
            ctx.font = font(weight, px, face);
            ctx.fillStyle = ink;
            ctx.textBaseline = 'alphabetic';
            if (draw) ctx.fillText(text, x * S, (y + px) * S);
            return ctx.measureText(text).width / S;
        };
        // The reading: the hormone, then its figure and unit on one baseline.
        line(p.hormone, 500, 13, T.muted);
        y += 13 + 10;
        const valueW = line(p.value, 300, 44, T.text, T.display);
        if (draw) {
            ctx.font = font(400, 14);
            ctx.fillStyle = T.muted;
            ctx.fillText(p.unit, (PAD + valueW + 8) * S, (y + 44) * S);
        }
        y += 44 + 12;
        line(p.when, 400, 12, T.muted);
        y += 12 + 28;

        // The chart's heading and range, then the chart as drawn.
        line(heading, 500, 14, T.text);
        if (range && draw) {
            ctx.font = font(500, 13);
            ctx.fillStyle = T.muted;
            const rw = ctx.measureText(range).width / S;
            ctx.fillText(range, (W - PAD - rw) * S, (y + 14) * S);
        }
        y += 14 + 12;
        if (draw) ctx.drawImage(chart.img, BLEED * S, y * S, chart.w * S, chart.h * S);
        y += chart.h + 24;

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
        const nameX = PAD + (logo ? icon + 10 : 0);
        ctx.font = font(400, 17, T.display);
        const first = ctx.measureText(`${p.name[0]} `).width / S;
        if (draw) {
            ctx.fillStyle = T.text;
            ctx.fillText(`${p.name[0]} `, nameX * S, (y + 20) * S);
            ctx.font = font(300, 17, T.display);
            ctx.fillStyle = T.muted;
            ctx.fillText(p.name[1], (nameX + first) * S, (y + 20) * S);
            ctx.font = font(400, 12);
            const hw = ctx.measureText(p.host).width / S;
            ctx.fillText(p.host, (W - PAD - hw) * S, (y + 19) * S);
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
