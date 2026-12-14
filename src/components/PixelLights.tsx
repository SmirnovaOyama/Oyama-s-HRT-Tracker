import React from 'react';
import { useChristmas } from '../lib/season';

/**
 * A string of pixel fairy lights along the top of a page's title bar, in
 * December. One stretch of wire, sagging between two hooks with five bulbs on
 * it, is a pattern tile, so the string runs the bar's full width at any size
 * without being measured. Pixels are 2px, like the snow and the larger cats;
 * the bulbs take their colours from the cats and the hat, plus one gold.
 *
 * Every other bulb catches the light in turn, a slow on-off in whole steps
 * rather than a fade, which is how a pixel lamp blinks. With reduced motion
 * asked for, the string stays lit as it is.
 *
 * Every page has its own title bar, so a new string is made on each page
 * change. Two things keep it looking like the same string hanging still: the
 * blinking keeps time with the clock rather than starting over with each new
 * string, and a page move leaves it out of the sliding page (motion.css,
 * "Christmas lights").
 */

const TILE = 60; // pixels per stretch, hook to hook
const H = 9; // pixels tall: the wire's sag plus a hanging bulb
const BULBS = [6, 18, 30, 42, 54];
const COLOURS = [
    'var(--pixel-hat)',
    'var(--pixel-gold)',
    'var(--pixel-holly)',
    'var(--pixel-blue-shade)',
    'var(--pixel-pink-shade)',
];

/** Where the wire is at each column of the stretch: 0 at the hooks, 3 rows down mid-way. */
const sag = (x: number) => Math.round(Math.sin((Math.PI * x) / TILE) * 3);

function wire(): React.ReactNode[] {
    const out: React.ReactNode[] = [];
    for (let x = 0; x < TILE; x++) {
        const y = sag(x);
        const prev = sag(x - 1);
        // Where it steps two rows at once, fill the gap so the wire stays whole.
        const top = Math.min(y, prev + 1);
        out.push(<rect key={`w${x}`} x={x} y={top} width={1} height={y - top + 1} />);
    }
    return out;
}

const WIRE = wire();

/** One full blink, on and off, in ms (motion.css's pixel-glint). */
const BLINK = 3200;

const PixelLights: React.FC = () => {
    const { on } = useChristmas();
    const id = React.useId().replace(/:/g, '');
    // How far into the blink the clock already is, taken once, when this
    // string is hung: a string on a new page then lights the same bulbs the
    // last one had lit, instead of starting the blink over.
    const [phase] = React.useState(() => Date.now() % BLINK);
    if (!on) return null;
    const glint = (odd: boolean) =>
        BULBS.filter((_, i) => i % 2 === (odd ? 1 : 0)).map(x => (
            <rect key={x} x={x} y={sag(x) + 2} width={1} height={1} fill="var(--pixel-glint)" />
        ));
    return (
        <svg className="pixel-lights" aria-hidden="true" width="100%" height={H * 2} shapeRendering="crispEdges">
            <defs>
                {/* Tiles are drawn at 2px a pixel: the pattern is in page pixels, its contents scaled. */}
                <pattern id={`${id}-string`} width={TILE * 2} height={H * 2} patternUnits="userSpaceOnUse">
                    <g transform="scale(2)">
                        <g fill="var(--pixel-wire)">{WIRE}</g>
                        {BULBS.map((x, i) => {
                            const y = sag(x);
                            return (
                                <React.Fragment key={x}>
                                    <rect x={x} y={y + 1} width={2} height={1} fill="var(--pixel-wire)" />
                                    <rect x={x} y={y + 2} width={2} height={3} fill={COLOURS[i]} />
                                </React.Fragment>
                            );
                        })}
                    </g>
                </pattern>
                <pattern id={`${id}-a`} width={TILE * 2} height={H * 2} patternUnits="userSpaceOnUse">
                    <g transform="scale(2)">{glint(false)}</g>
                </pattern>
                <pattern id={`${id}-b`} width={TILE * 2} height={H * 2} patternUnits="userSpaceOnUse">
                    <g transform="scale(2)">{glint(true)}</g>
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${id}-string)`} />
            <rect
                className="pixel-glint-a"
                style={{ animationDelay: `${-phase}ms` }}
                width="100%"
                height="100%"
                fill={`url(#${id}-a)`}
            />
            <rect
                className="pixel-glint-b"
                style={{ animationDelay: `${-phase - BLINK / 2}ms` }}
                width="100%"
                height="100%"
                fill={`url(#${id}-b)`}
            />
        </svg>
    );
};

export default PixelLights;
