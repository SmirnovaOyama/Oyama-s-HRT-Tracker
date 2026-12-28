/* A year kept as a picture, drawn on this device on a canvas as the
   Overview's is (utils/levelPicture.ts): three times the page's size, in the
   theme the app is in. The year's winter landscape fills the top, as it
   stands once everything has landed (utils/yearSnowArt.ts); what it is, a few
   totals and the app's name go under it.

   Pictures of a year get posted, so what names a medicine or gives a result
   is off until it's turned on, and the level is only ever the height of the
   snow: no figure, and no word on which hormone. The words come in the
   reader's language already. */

import { loadImage, tokens } from './levelPicture';
import { placePictureFooter } from './pictureFooter';
import type { YearReview } from './yearReview';
import { SNOW_W, snowScene } from './yearSnow';
import { SNOW_SETTLED, snowArt, treeColour } from './yearSnowArt';

export interface YearPictureOptions {
    /** The figures under the landscape. */
    totals: boolean;
    /** Each medicine by name. */
    medicines: boolean;
    /** Lab results, listed. */
    labs: boolean;
    /** The thanks written in the snow, and Christmas wishes in season. */
    greeting: boolean;
    /** The app's icon, name and address at the foot. */
    footer: boolean;
}

export const DEFAULT_YEAR_PICTURE: YearPictureOptions = {
    totals: true,
    medicines: false,
    labs: false,
    greeting: true,
    footer: true,
};

/** A name and what goes with it, set at the two ends of a line. */
export interface YearPictureRow {
    name: string;
    value: string;
    /** A medicine's place in the review's list, for its tree's colour. */
    drug?: number;
}

export interface YearPicture {
    review: YearReview;
    /** The days it covers, under the year. */
    span: string;
    title: string;
    totals: { label: string; value: string; unit: string }[];
    /** How to read the landscape. */
    caption: string;
    medicines: { heading: string; rows: YearPictureRow[] };
    labs: { heading: string; rows: YearPictureRow[] };
    /** While the decorations are up: the wish, the tree and the lights. */
    christmas: boolean;
    /** The site's own name, never translated. */
    name: [string, string];
    host: string;
}

const S = 3;
const W = 390;
const PAD = 24;

/** The picture, as a PNG. */
export async function drawYearPicture(p: YearPicture, o: YearPictureOptions): Promise<Blob> {
    const T = tokens();
    const logo = o.footer ? await loadImage('/pwa-192x192.png').catch(() => null) : null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No canvas');

    const inner = W - PAD * 2;
    const font = (weight: number, px: number, face = T.sans) => `${weight} ${px * S}px ${face}`;
    const measure = (str: string, weight: number, px: number, face = T.sans) => {
        ctx.font = font(weight, px, face);
        return ctx.measureText(str).width / S;
    };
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
    /** Over as many lines as it needs, broken between words, or between characters where there are none. */
    const wrap = (str: string, width: number, weight: number, px: number): string[] => {
        const parts = str.includes(' ') ? str.split(/(?<= )/) : [...str];
        const lines = [''];
        for (const part of parts) {
            const last = lines[lines.length - 1];
            if (last && measure((last + part).trimEnd(), weight, px) > width) lines.push(part);
            else lines[lines.length - 1] = last + part;
        }
        return lines.map(l => l.trim());
    };

    const art = snowArt(snowScene(p.review), {
        year: p.review.year,
        thanks: o.greeting,
        christmas: p.christmas,
    });
    // The scene's own pixels, to the picture's edges.
    const grain = W / SNOW_W;

    const layout = (draw: boolean) => {
        if (draw) {
            const scene = document.createElement('canvas');
            scene.width = SNOW_W;
            scene.height = art.height;
            art.draw(scene.getContext('2d')!, SNOW_SETTLED);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(scene, 0, 0, W * S, art.height * grain * S);
            ctx.imageSmoothingEnabled = true;
        }
        let y = art.height * grain + 22;
        if (draw) {
            text(p.title, PAD, y + 15, 500, 15, T.text);
            text(p.span, W - PAD, y + 15, 400, 13, T.muted, 'right');
        }
        y += 15 + 10;
        for (const l of wrap(p.caption, inner, 400, 12)) {
            if (draw) text(l, PAD, y + 12, 400, 12, T.muted);
            y += 17;
        }

        if (o.totals) {
            y += 20;
            const col = inner / p.totals.length;
            const cells = p.totals.map(s => ({ ...s, lines: wrap(s.label, col - 12, 400, 12) }));
            const labelH = Math.max(...cells.map(s => s.lines.length)) * 16;
            if (draw)
                cells.forEach((s, k) => {
                    const x = PAD + k * col;
                    s.lines.forEach((l, n) => text(l, x, y + 12 + n * 16, 400, 12, T.muted));
                    const vw = measure(s.value, 300, 28, T.display);
                    text(s.value, x, y + labelH + 28, 300, 28, T.text, 'left', T.display);
                    if (s.unit) text(s.unit, x + vw + 4, y + labelH + 28, 400, 12, T.muted);
                });
            y += labelH + 30;
        }

        for (const list of [o.medicines ? p.medicines : null, o.labs ? p.labs : null]) {
            if (!list?.rows.length) continue;
            y += 28;
            if (draw) text(list.heading, PAD, y + 14, 500, 14, T.text);
            y += 14 + 6;
            for (const row of list.rows) {
                const mark = row.drug === undefined ? 0 : 18;
                const lines = wrap(row.name, inner - mark - measure(row.value, 400, 13) - 16, 400, 13);
                if (draw) {
                    if (row.drug !== undefined) {
                        ctx.fillStyle = treeColour(row.drug);
                        for (let i = 0; i < 5; i++)
                            ctx.fillRect((PAD + 4 - i) * S, (y + 8 + i * 2) * S, (2 + i * 2) * S, 2 * S);
                    }
                    lines.forEach((l, n) => text(l, PAD + mark, y + 18 + n * 18, 400, 13, T.text));
                    text(row.value, W - PAD, y + 18, 400, 13, T.muted, 'right');
                }
                y += 6 + lines.length * 18;
            }
        }

        if (!o.footer) return y + PAD;
        y += 26;
        if (draw) {
            ctx.fillStyle = T.border;
            ctx.fillRect(PAD * S, y * S, inner * S, S);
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
        return y + Math.max(icon, footer.contentHeight) + PAD;
    };

    canvas.width = W * S;
    canvas.height = 10;
    canvas.height = Math.ceil(layout(false) * S);
    ctx.fillStyle = T.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    layout(true);

    return new Promise((resolve, reject) =>
        canvas.toBlob(b => (b ? resolve(b) : reject(new Error('No picture'))), 'image/png'),
    );
}
