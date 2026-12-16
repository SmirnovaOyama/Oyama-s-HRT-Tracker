import React from 'react';
import { useChristmas } from '../lib/season';

/**
 * A little pixel snow in a page's title bar, in December. It falls only
 * inside the bar and thins out before the bar's lower edge, so it never
 * crosses a dose, a warning or a line of the page. Pixels are 2px, the same
 * grain as the cats at their larger sizes; most flakes are one pixel, a few
 * are the five-pixel cross. With reduced motion asked for, they stay where
 * they are.
 *
 * Every page has its own title bar and so its own snow. Each flake's fall
 * keeps time with the clock, so the next page's snow carries on from where
 * the last page's had got to instead of starting over, and a page move leaves
 * the snow out of the sliding page (motion.css, as the Christmas lights).
 */

const DOT = <rect x={1} y={1} width={1} height={1} />;
const CROSS = (
    <>
        <rect x={1} y={0} width={1} height={3} />
        <rect x={0} y={1} width={3} height={1} />
    </>
);

/** The same flakes every time: a page redrawn shouldn't reshuffle its snow. */
function flakes(n: number) {
    let s = 11;
    const rnd = () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
    return Array.from({ length: n }, (_, i) => ({
        left: (i + rnd() * 0.8) / n,
        cross: rnd() < 0.3,
        // Seconds per fall, and how far into it the flake starts.
        dur: 7 + rnd() * 5,
        delay: -rnd() * 12,
        drift: rnd() < 0.5 ? -1 : 1,
        // Where it rests when nothing may move.
        rest: Math.round(rnd() * 22) * 2,
    }));
}

const FLAKES = flakes(30);

const PixelSnow: React.FC = () => {
    const { on } = useChristmas();
    // The clock, in seconds, when this snow started falling: each flake is
    // put as far into its fall as the clock says it is.
    const [now] = React.useState(() => Date.now() / 1000);
    if (!on) return null;
    return (
        <div className="pixel-snow" aria-hidden="true">
            {FLAKES.map((f, i) => (
                <svg
                    key={i}
                    // A third of them only on wider screens, so a phone's
                    // narrow bar has about as many per inch as a desktop's.
                    className={`pixel-flake${i % 3 === 2 ? ' pixel-flake-wide' : ''}`}
                    viewBox="0 0 3 3"
                    width={6}
                    height={6}
                    shapeRendering="crispEdges"
                    style={
                        {
                            left: `${(f.left * 100).toFixed(1)}%`,
                            animationDuration: `${f.dur.toFixed(1)}s`,
                            animationDelay: `${(-((now - f.delay) % f.dur)).toFixed(2)}s`,
                            '--drift': `${f.drift * 4}px`,
                            '--rest': `${f.rest}px`,
                        } as React.CSSProperties
                    }
                >
                    {f.cross ? CROSS : DOT}
                </svg>
            ))}
        </div>
    );
};

export default PixelSnow;
