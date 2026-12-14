import React from 'react';
import { useChristmas } from '../lib/season';

/**
 * A pixel snowwoman beside the Overview's title, in December: a little dopey
 * on purpose, with dot eyes set wide apart, rosy cheeks, a stub of a carrot
 * nose, a pink bow on her head and the hat's red for her scarf. Pixels are 2px, like the lights, the snow and
 * the larger cats, and the colours are theirs, so she dims with them in the
 * dark theme. She stands on the title's line and is a little taller than it,
 * reaching up toward the lights without making the bar any taller.
 */

/* One letter a pixel, top row first. */
const ROWS = [
    '..........PP.PP...',
    '.........PpPKPpP..',
    '......oooooooo....',
    '.....owwwwwwwwo...',
    '....owwwwwwwwwwo..',
    '...owwwwwwwwwwwso.',
    '...owwwwwwwwwwwso.',
    '...owwewwwwwewwso.',
    '...owcwwwnnwwcwso.',
    '...owwwwwwwwwwwso.',
    '....owwwwwwwwwso..',
    '.....RRRRRRRRRR...',
    '......rrrrrrRRo...',
    '....owwwwwwwRRwo..',
    '...owwwwwwwwwwwso.',
    '..owwwwwwwwwwwwwso',
    '..owwwwwwwwwwwwwso',
    '..owwwwwwwwwwwwwso',
    '...owwwwwwwwwwwso.',
    '....ooooooooooo...',
];

const FILL: Record<string, string> = {
    P: 'var(--pixel-pink-edge)',
    p: 'var(--pixel-pink)',
    K: 'var(--pixel-berry)',
    o: 'var(--pixel-white-edge)',
    w: 'var(--pixel-white)',
    s: 'var(--pixel-white-shade)',
    e: 'var(--pixel-eye)',
    l: 'var(--pixel-eye)',
    c: 'var(--pixel-pink)',
    n: 'var(--pixel-fish)',
    m: 'var(--pixel-zzz)',
    R: 'var(--pixel-hat)',
    r: 'var(--pixel-hat-shade)',
    T: 'var(--pixel-wire)',
    g: 'var(--pixel-holly)',
};

const W = ROWS[0].length;
const H = ROWS.length;

/** Runs of one colour along each row, so she is a few dozen rects, not three hundred. */
const PIXELS: React.ReactNode[] = [];
ROWS.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
        const c = row[x];
        let end = x + 1;
        while (end < row.length && row[end] === c) end++;
        if (FILL[c]) PIXELS.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} fill={FILL[c]} />);
        x = end;
    }
});

const PixelSnowwoman: React.FC = () => {
    const { on } = useChristmas();
    if (!on) return null;
    return (
        // A 32px slot on the title's line; she stands in it and rises above it.
        <span aria-hidden="true" className="relative block h-8 w-9 shrink-0">
            <svg
                className="absolute bottom-0 left-0"
                width={W * 2}
                height={H * 2}
                viewBox={`0 0 ${W} ${H}`}
                shapeRendering="crispEdges"
            >
                {PIXELS}
            </svg>
        </span>
    );
};

export default PixelSnowwoman;
