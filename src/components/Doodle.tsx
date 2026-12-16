import React from 'react';
import { Route } from '../../logic';
import { DUOTONE } from './icons/phosphor';

const WASH = 'fill-[var(--illustration-wash)]';
const SHADE = 'fill-[var(--illustration-shade)]';
const DEEP = 'fill-[var(--illustration-deep)]';

// The syringe's washes, kept out of the drawing below so its strokes read. In
// the syringe's own frame: the barrel along x, the needle to the left.
const SYRINGE = {
    shadow: 'M8.6 35.4 C 13.6 34.4, 26.6 34.6, 31.6 35.6 C 26.4 36.6, 13.4 36.5, 8.6 35.4 Z',
    liquid: 'M-8 -4.1 C -5 -4.3, -1 -4, 1.6 -4.1 C 0.8 -2.8, 0.6 2.8, 1.6 4.1 C -1 4.2, -5 4.3, -8 4.1 C -9.3 3.4, -9.7 1.6, -9.7 0 C -9.7 -1.6, -9.3 -3.4, -8 -4.1 Z',
    underside:
        'M-8.4 2.1 C -5 2.5, -1.4 2.4, 1.1 2.2 C 1.2 2.9, 1.3 3.5, 1.6 4.1 C -1 4.2, -5 4.3, -8 4.1 C -8.6 3.6, -8.6 2.8, -8.4 2.1 Z',
    stopper:
        'M1.6 -4.1 C 2.5 -4.2, 3.3 -4.1, 4 -4.1 C 3.2 -2.8, 3 2.8, 4 4.1 C 3.3 4.2, 2.5 4.2, 1.6 4.1 C 0.6 2.8, 0.8 -2.8, 1.6 -4.1 Z',
    rod: 'M4 -1 C 7.4 -1.1, 10.8 -0.9, 13.6 -1 C 13.6 -0.3, 13.6 0.4, 13.6 1 C 10.8 1.1, 7.4 0.9, 4 1 Z',
};

/** One pen stroke. */
const Line: React.FC<{ d: string; w?: number }> = ({ d, w }) => <path d={d} strokeWidth={w} />;

/**
 * The routes, hand-drawn in the same hand as DoseDoodle: one line colour, a
 * flat wash, paths a little off true. A route is what a dose row is about, so
 * it keeps its own drawing rather than a stock icon. On a 40-unit grid.
 */
const ROUTE_DRAWINGS: Partial<Record<Route, React.ReactNode>> = {
    // A syringe drawn with volume, needle down to the left: a plump barrel
    // with the dose in it, its underside a shade deeper and a glint along its
    // top, the rubber stopper, the plunger through the flange to a thumb rest
    // seen a little end-on, the hub and the needle, and a soft shadow.
    [Route.injection]: (
        <>
            <path className={SHADE} stroke="none" d={SYRINGE.shadow} />
            <g transform="translate(20.6 19) rotate(-38)">
                <path className={SHADE} stroke="none" d={SYRINGE.liquid} />
                <path className={DEEP} stroke="none" d={SYRINGE.underside} />
                <path className={DEEP} stroke="none" d={SYRINGE.stopper} />
                <path className={DEEP} stroke="none" d={SYRINGE.rod} />
                {/* The plunger rod */}
                <Line d="M4 -1 C 7.4 -1.1, 10.8 -0.9, 13.6 -1 M4 1 C 7.4 1.1, 10.8 0.9, 13.6 1" w={1.4} />
                {/* The flange, and the thumb rest seen a little end-on */}
                <path
                    className={DEEP}
                    d="M8 -6.9 C 8.9 -7.1, 9.6 -6.6, 9.7 -5.8 C 9.8 -1.9, 9.8 1.9, 9.7 5.8 C 9.6 6.6, 8.9 7.1, 8 6.9 C 7.2 6.7, 6.9 6.1, 6.9 5.5 C 6.9 1.8, 6.9 -1.8, 6.9 -5.5 C 6.9 -6.1, 7.2 -6.7, 8.2 -6.9"
                />
                <path
                    className={WASH}
                    d="M14.6 -4.4 C 15.8 -4.4, 16.5 -2.4, 16.5 0 C 16.5 2.4, 15.8 4.4, 14.6 4.4 C 13.4 4.4, 12.7 2.4, 12.7 0 C 12.7 -2.4, 13.4 -4.4, 14.8 -4.3"
                />
                {/* The barrel, round at the needle end, open at the flange */}
                <Line d="M6.9 -4.2 C 2 -4.4, -4 -4, -8 -4.2 C -9.4 -3.5, -9.9 -1.7, -9.9 0 C -9.9 1.7, -9.4 3.5, -8 4.2 C -4 4.4, 2 4, 6.9 4.2" />
                {/* The stopper's two edges */}
                <Line d="M1.6 -4.1 C 0.6 -2.8, 0.6 2.8, 1.6 4.1" w={1.3} />
                <Line d="M4 -4.1 C 3 -2.8, 3 2.8, 4 4.1" w={1.3} />
                {/* The hub and the needle */}
                <path
                    className={WASH}
                    d="M-9.8 -1.6 C -10.6 -1.7, -11.4 -1.6, -12 -1.5 C -12.3 -0.5, -12.3 0.5, -12 1.5 C -11.4 1.6, -10.6 1.7, -9.8 1.6"
                />
                <Line d="M-12.1 0 C -14.2 0.1, -16.4 -0.1, -18.4 0" w={1.4} />
                {/* Marks on the barrel, and light along its top */}
                <Line d="M-5.6 -4.2 L -5.6 -2.6 M-2.6 -4.2 L -2.6 -2.9 M0.4 -4.2 L 0.4 -2.6" w={1.1} />
                <path
                    className="stroke-[var(--illustration-shine)]"
                    d="M-7.2 -1.4 C -5.2 -1.6, -2.6 -1.5, -0.6 -1.6"
                    strokeWidth={1.6}
                />
            </g>
        </>
    ),
    // DoseDoodle's capsule, brought down to this size.
    [Route.oral]: (
        <g transform="translate(20 20) scale(0.58) rotate(-28) translate(-48.8 -37.4)" strokeWidth={3.2}>
            <path
                className={WASH}
                stroke="none"
                d="M34.6 27.2 C 29 26.6, 23.6 30.6, 23 37.6 C 22.6 43.4, 27 47, 34 46.6 C 39 46.4, 43.6 46.8, 46 46.4 C 46.8 40, 45.6 33.4, 46.2 27.6 C 42 27.4, 38.4 27.6, 34.6 27.2 Z"
            />
            <Line d="M34 25.6 C 47 24.4, 62 26, 65 25.2 C 73.4 24.4, 78.8 30.6, 78 37.6 C 77.2 45, 71.6 50, 64.6 49.2 C 52.6 50.4, 40.4 48.8, 32.8 49.6 C 24.6 50.2, 19.4 44.4, 19.8 37.2 C 20.2 30, 26 25.4, 35.2 25.5" />
            <Line d="M47 25.6 C 45.8 31.4, 48.2 43, 46.6 49.4" />
            <Line d="M56 31.4 C 60 30.6, 64 31, 67.4 30.4" w={2.4} />
        </g>
    ),
    // A scored tablet, beginning to dissolve: a crumb has come away from its
    // edge. (Lines radiating off it read as a shine, not as melting.)
    [Route.sublingual]: (
        <>
            <path
                className={WASH}
                stroke="none"
                d="M20.2 12.6 C 26 12.4, 30.4 16.6, 30.2 22.2 C 30.4 27.8, 26 32, 20.2 31.8 C 14.4 32, 10 27.8, 10.2 22.2 C 10 16.6, 14.4 12.4, 20.2 12.6 Z"
            />
            {/* The tablet */}
            <Line d="M20.2 12.6 C 26 12.4, 30.4 16.6, 30.2 22.2 C 30.4 27.8, 26 32, 20.2 31.8 C 14.4 32, 10 27.8, 10.2 22.2 C 10 16.6, 14.4 12.4, 20.6 12.7" />
            {/* Score line */}
            <Line d="M11.4 22.4 C 16 21.8, 25 22.4, 29 21.9" w={1.6} />
            {/* Crumbs come away */}
            <Line
                d="M32.6 10.2 C 33.4 9.6, 34.4 9.8, 34.6 10.8 C 34.6 11.6, 33.6 12.2, 32.8 11.6 C 32.4 11.2, 32.3 10.6, 32.8 10.1"
                w={1.4}
            />
            <Line d="M34.9 15.8 L 35 16" w={2.2} />
        </>
    ),
    // A tube, squeezed: crimped end up to the right, a bead of gel at the nozzle.
    [Route.gel]: (
        <g transform="translate(21.6 18.6) rotate(-40)">
            <path
                className={WASH}
                stroke="none"
                d="M-11.6 -0.2 C -12.8 -2.6, -16.6 -2.8, -17.6 -0.2 C -18.2 2.2, -15.8 3.6, -13.8 2.8 C -12.4 2.2, -11.2 1.2, -11.6 -0.2 Z"
            />
            {/* Body */}
            <Line d="M14 -7.2 C 8 -6.6, 0 -5.6, -6.2 -4.6 C -6.6 -1.6, -5.9 1.8, -6.3 4.7 C 0 5.7, 8 6.5, 14.2 7.2 C 13.7 2.4, 14.4 -2.6, 13.9 -7.7" />
            {/* Crimp */}
            <Line d="M10.8 -6.7 C 10.4 -2, 11.1 2.4, 10.7 6.7" w={1.5} />
            {/* Nozzle */}
            <Line d="M-6.2 -2.2 C -7.4 -2.4, -8.4 -2.1, -9.4 -2.3 C -9.7 -0.6, -9.2 0.8, -9.5 2.3 C -8.4 2.5, -7.4 2.1, -6.3 2.3" />
            {/* Gel */}
            <Line
                d="M-11.6 -0.2 C -12.8 -2.6, -16.6 -2.8, -17.6 -0.2 C -18.2 2.2, -15.8 3.6, -13.8 2.8 C -12.4 2.2, -11.2 1.2, -11.7 -0.6"
                w={1.5}
            />
        </g>
    ),
    // A patch, its backing peeled up at one corner.
    [Route.patchApply]: (
        <g transform="rotate(-6 20 20)">
            <path
                className={WASH}
                stroke="none"
                d="M13.6 13.8 C 16 13.4, 19 13.9, 21.6 13.5 C 21.3 16, 21.8 19, 21.5 21.6 C 19 21.9, 16 21.4, 13.5 21.8 C 13.8 19, 13.3 16, 13.6 13.8 Z"
            />
            {/* Outline, round at three corners and cut across the fourth */}
            <Line d="M14.2 8.8 C 18 8.4, 22 9.2, 26 8.8 C 29.4 8.6, 31.4 10.8, 31.2 14 C 30.8 17, 31.4 20, 31 23.2 C 28.4 25.8, 25.8 28.4, 23.2 31 C 20 31.4, 17 30.8, 14 31.2 C 10.8 31.4, 8.6 29.2, 8.8 26 C 9.2 22, 8.4 18, 8.8 14 C 8.6 10.8, 10.6 8.6, 14.6 8.7" />
            {/* The corner, curled back over the patch */}
            <Line d="M31 23.2 C 28.4 22.8, 25.6 23.2, 24.2 24.4 C 23 25.8, 22.9 28.4, 23.2 31" w={1.5} />
        </g>
    ),
    // The same patch coming off: smaller, tipped the other way and lifted
    // clear, its cut corner curled right back, and a loose stroke underneath
    // where it came away. The wash is the backing the curl turns up. Drawn
    // from the one above so that on and off read as a pair down the list.
    [Route.patchRemove]: (
        <>
            <g transform="rotate(14 20 15)">
                <path
                    className={WASH}
                    stroke="none"
                    d="M29 14.6 C 25.4 13.6, 21.6 14, 20 16.2 C 18.6 18.6, 18.9 21.4, 19.5 24.1 C 22.6 21, 25.8 17.8, 29 14.6 Z"
                />
                {/* Outline, cut across the corner the curl starts from */}
                <Line d="M15.4 6 C 18.4 5.7, 21.6 6.4, 24.8 6 C 27.5 5.9, 29.1 7.6, 29 10.2 C 28.7 11.8, 29.1 13.2, 29 14.6 C 25.8 17.8, 22.6 21, 19.5 24.1 C 18 24.2, 16.6 23.7, 15.2 24 C 12.6 24.1, 10.9 22.4, 11 19.8 C 11.4 16.6, 10.7 13.4, 11 10.2 C 10.9 7.6, 12.5 5.9, 15.7 6" />
                {/* The corner, curled back over itself */}
                <Line d="M29 14.6 C 25.4 13.6, 21.6 14, 20 16.2 C 18.6 18.6, 18.9 21.4, 19.5 24.1" w={1.5} />
            </g>
            {/* Where it came away */}
            <Line d="M13.2 33.6 C 16.6 32.8, 20.6 33.8, 24.6 32.9 C 25.8 32.7, 26.8 32.8, 27.8 32.5" w={1.5} />
        </>
    ),
};

/**
 * The larger drawings: one for each route a dose can take (at the head of a
 * row), and the ones the empty pages and the intro carry. The routes are
 * hand-drawn (ROUTE_DRAWINGS above); the rest are Phosphor's duotone icons, in
 * the illustration colour: the line, with a 20% wash of the same colour under
 * it. `asleep` greys one out (a row whose turn has not come).
 */
export type DoodleName =
    | Route
    | 'syringe'
    | 'chart'
    | 'vial'
    | 'lock'
    | 'cloud'
    | 'caution'
    | 'code'
    | 'heart'
    | 'house'
    | 'notebook'
    | 'gear'
    | 'person'
    | 'report'
    | 'lens'
    | 'flask'
    | 'pencil'
    | 'shield'
    | 'molecule'
    | 'question'
    | 'scales'
    | 'calendar'
    | 'sparkle';

interface DoodleProps {
    name: DoodleName;
    /** Rendered width and height in rem, so it scales with the type beside it. */
    size?: number;
    /** Grey: a row whose turn has not come, or that can't be chosen. */
    asleep?: boolean;
    className?: string;
}

const Doodle: React.FC<DoodleProps> = ({ name, size = 2.25, asleep = false, className = '' }) => {
    const drawn = ROUTE_DRAWINGS[name as Route];
    if (drawn) {
        return (
            <svg
                viewBox="0 0 40 40"
                aria-hidden="true"
                focusable="false"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ width: `${size}rem`, height: `${size}rem` }}
                className={`shrink-0 text-[var(--illustration-line)] ${asleep ? 'dd-asleep' : ''} ${className}`}
            >
                {drawn}
            </svg>
        );
    }
    const art = DUOTONE[name as keyof typeof DUOTONE] ?? DUOTONE.question;
    return (
        <svg
            viewBox="0 0 256 256"
            aria-hidden="true"
            focusable="false"
            fill="currentColor"
            style={{ width: `${size}rem`, height: `${size}rem` }}
            className={`shrink-0 ${asleep ? 'text-[var(--text-disabled)]' : 'text-[var(--illustration-line)]'} ${className}`}
        >
            {art.wash && <path d={art.wash} opacity={0.2} />}
            <path d={art.line} />
        </svg>
    );
};

export default Doodle;
