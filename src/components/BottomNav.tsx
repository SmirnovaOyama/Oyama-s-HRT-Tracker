import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useSlidingMark } from '../hooks/useSlidingMark';
import { PHONE_TAB_ICONS } from './PhoneTabIcons';
import Doodle, { NAV_DOODLES } from './Doodle';

interface NavTab {
    id: string;
    label: string;
    icon: React.ElementType;
}

/** Brisk timings for the line gesture: the bead's hop, then its landing press
 * and the line's rebound which begins just before the bead touches down. */
const JUMP_MS = 210;
const IMPACT_MS = 190;
const IMPACT_LEAD_MS = 35;
const JUMP_STEPS = 24;

/** How far the line bows down under the landing bead, then springs back. */
const LINE_SAG_MAX = 2.8;
const LINE_SAG_REBOUND = -0.45;
const LINE_SAG_SETTLE = 0.12;

interface LineGeometry {
    center: number;
}

/** The bead's resting point at the centre of the active tab. */
function lineGeometry(mark: { left: number; width: number }): LineGeometry {
    return { center: mark.left + mark.width / 2 };
}

const easeOutQuad = (t: number) => 1 - (1 - t) ** 2;

/** A taut line full of tension: held flat while the bead is in the air, bowed
 * down under its landing weight, then springing past level and settling. */
function lineBendKeyframes(segmentWidth: number, direction: 1 | -1): Keyframe[] {
    const width = Math.max(1, segmentWidth);
    const frames: Array<{ offset: number; sag: number }> = [
        { offset: 0, sag: 0 },
        { offset: 0.28, sag: LINE_SAG_MAX },
        { offset: 0.58, sag: LINE_SAG_REBOUND },
        { offset: 0.8, sag: LINE_SAG_SETTLE },
        { offset: 1, sag: 0 },
    ];
    return frames.map(({ offset, sag }) => {
        const degrees = (Math.atan2(sag, width) * 180) / Math.PI;
        return {
            transform: `rotate(${(degrees * direction).toFixed(3)}deg)`,
            offset,
        };
    });
}

/** The bead sinks a little with the line as it lands, then is carried back to
 * rest; it never hops back up. */
function beadPressKeyframes(): Keyframe[] {
    return [
        { translate: '0 0px', offset: 0 },
        { translate: '0 2.3px', offset: 0.28 },
        { translate: '0 0px', offset: 0.62 },
        { translate: '0 0px', offset: 1 },
    ];
}

/** A bead hopping from the old tab centre to the new one: its horizontal
 * travel slows into the landing while its height follows a parabola. */
function beadJumpKeyframes(fromCenter: number, toCenter: number): Keyframe[] {
    const dx = fromCenter - toCenter;
    const distance = Math.abs(toCenter - fromCenter);
    if (distance < 0.5) return [];
    const height = Math.min(12, Math.max(7, distance * 0.08 + 4));
    const frames: Keyframe[] = [];
    for (let i = 0; i <= JUMP_STEPS; i++) {
        const t = i / JUMP_STEPS;
        const x = dx * (1 - easeOutQuad(t));
        const y = -4 * height * t * (1 - t);
        frames.push({
            transform: `translate(calc(-50% + ${x.toFixed(2)}px), ${y.toFixed(2)}px)`,
            offset: t,
        });
    }
    return frames;
}

/**
 * The bottom bar on a phone, as Oyama Journal has it: a floating island that
 * content scrolls visibly beneath, drawn with the same hairline as the rest
 * of the page and no shadow. A taut terracotta ink line runs from the left of
 * the bar to the right; its bead hops from the old tab to the new one in an
 * arc, and on landing its weight bows the line down and lets it rebound
 * without the bead bouncing. The current tab is terracotta and the others
 * grey. The colour eases over, icon and label as one, since the icon takes its
 * ink from the label's (index.css, .nav-tab); a tab pressed sinks a little
 * under the finger. The icons are the hand-drawn doodles the sidebar shows, in
 * one ink like the label under them.
 *
 * Labels stay on one line: a wrapped one raised its icon above the rest and
 * grew the island past the scroller's bottom padding. Below 340px they drop to
 * 10px rather than being cut off, and the packs keep them short enough for
 * that. The longest, Turkish Genel bakış, is the name that pack's other
 * strings give the page, so it stays, and its tab takes a few pixels more
 * than the rest. Each tab is rounded so the focus ring nests in the island.
 *
 * Reading down a long page, the bar slides out of the way so it no longer
 * sits over what's being read; a short scroll back up, the top of the page or
 * its end brings it back, and so does every new page. `pageKey` is the page
 * being shown, so the bar knows when that happens.
 *
 * It also stays out of the way for as long as something on the page holds it
 * there (useNavHeldAway): a form a dose or a result is written in, whose Save
 * would otherwise sit under the bar.
 */
const BottomNav: React.FC<{
    tabs: NavTab[];
    activeTab: string;
    onSelect: (id: string) => void;
    pageKey?: string;
}> = ({ tabs, activeTab, onSelect, pageKey }) => {
    const navRef = useRef<HTMLElement>(null);

    // The bar's real height, for the page's bottom clearance (--nav-clearance):
    // larger text or a longer label makes it taller than any fixed figure.
    useLayoutEffect(() => {
        const nav = navRef.current;
        if (!nav) return;
        const root = document.documentElement;
        const measure = () => {
            const h = nav.offsetHeight;
            if (h > 0) root.style.setProperty('--nav-h', `${h}px`);
        };
        measure();
        if (typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(measure);
        ro.observe(nav);
        return () => {
            ro.disconnect();
            root.style.removeProperty('--nav-h');
        };
    }, []);

    const scrolledAway = useScrollAway(pageKey);
    const held = useSyncExternalStore(watchHolds, () => holds > 0);
    const hidden = scrolledAway || held;
    const { rowRef, itemRefs, mark } = useSlidingMark(activeTab, tabs);
    const lineGeom = mark ? lineGeometry(mark) : null;
    const lineLeftRef = useRef<HTMLSpanElement>(null);
    const lineRightRef = useRef<HTMLSpanElement>(null);
    const dotRef = useRef<HTMLSpanElement>(null);
    const lineAnimationsRef = useRef<Animation[]>([]);
    const previousLineRef = useRef<{ tab: string; geom: LineGeometry } | null>(null);

    useLayoutEffect(() => {
        if (!mark) return;
        const activeEl = itemRefs.current[activeTab];
        const row = rowRef.current;
        if (!activeEl || !row) return;
        // useSlidingMark catches up in its own layout effect after the tab
        // changes; wait for that measurement rather than starting from stale
        // coordinates.
        if (Math.abs(mark.left - activeEl.offsetLeft) > 0.5 || Math.abs(mark.width - activeEl.offsetWidth) > 0.5)
            return;
        const nextGeom = lineGeometry(mark);
        const previous = previousLineRef.current;
        previousLineRef.current = { tab: activeTab, geom: nextGeom };
        if (!previous || previous.tab === activeTab) return;
        const dot = dotRef.current;
        const lineLeft = lineLeftRef.current;
        const lineRight = lineRightRef.current;
        if (!dot || !lineLeft || !lineRight) return;
        for (const animation of lineAnimationsRef.current) animation.cancel();
        lineAnimationsRef.current = [];
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

        const rowWidth = row.clientWidth;
        const jump = beadJumpKeyframes(previous.geom.center, nextGeom.center);
        const timing = {
            duration: IMPACT_MS,
            delay: Math.max(0, JUMP_MS - IMPACT_LEAD_MS),
            easing: 'linear',
            fill: 'none' as const,
        };
        const animations: Animation[] = [];
        if (jump.length > 0) animations.push(dot.animate(jump, { duration: JUMP_MS, easing: 'linear' }));
        animations.push(lineLeft.animate(lineBendKeyframes(nextGeom.center, 1), timing));
        animations.push(lineRight.animate(lineBendKeyframes(Math.max(1, rowWidth - nextGeom.center), -1), timing));
        animations.push(dot.animate(beadPressKeyframes(), timing));
        lineAnimationsRef.current = animations;
    }, [activeTab, itemRefs, mark, rowRef]);

    return (
        <nav
            ref={navRef}
            data-hidden={hidden ? '' : undefined}
            className="bottom-nav fixed bg-[var(--surface)] left-4 right-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 md:hidden rounded-[var(--radius-xl)] border-(length:--hairline) border-[var(--border)]"
        >
            <div className="p-1.5">
                <div ref={rowRef} className="relative flex items-stretch gap-0.5">
                    {lineGeom && (
                        <span aria-hidden="true" data-nav-indicator className="nav-indicator nav-indicator-line">
                            <span data-nav-line className="nav-line">
                                <span
                                    ref={lineLeftRef}
                                    className="nav-line-half nav-line-half-left"
                                    style={{ width: lineGeom.center }}
                                />
                                <span
                                    ref={lineRightRef}
                                    className="nav-line-half nav-line-half-right"
                                    style={{ left: lineGeom.center }}
                                />
                            </span>
                            <span
                                ref={dotRef}
                                data-nav-dot
                                className="nav-line-dot"
                                style={{ left: lineGeom.center }}
                            />
                        </span>
                    )}
                    {tabs.map(({ id, icon, label }) => {
                        // The sidebar's doodle where there is one; the line set otherwise.
                        const doodle = NAV_DOODLES[id];
                        const TabIcon = PHONE_TAB_ICONS[id] ?? icon;
                        const isActive = activeTab === id;
                        return (
                            <button
                                key={id}
                                ref={el => {
                                    itemRefs.current[id] = el;
                                }}
                                onClick={() => onSelect(id)}
                                aria-current={isActive ? 'page' : undefined}
                                className={`nav-tab relative z-10 flex-1 flex flex-col items-center justify-center gap-0.5 py-1 rounded-[var(--radius-lg)] ${isActive ? 'text-[var(--accent-ink)]' : 'text-[var(--text-muted)]'}`}
                            >
                                <span className="nav-ico grid h-[30px] w-[52px] place-items-center">
                                    {doodle ? (
                                        <Doodle name={doodle} size={1.875} className="-my-1" />
                                    ) : (
                                        <TabIcon size={22} />
                                    )}
                                </span>
                                <span className="whitespace-nowrap text-xs leading-4 font-medium">{label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </nav>
    );
};

// How many things on the page are holding the bar away just now.
let holds = 0;
const holdWatchers = new Set<() => void>();
const watchHolds = (fn: () => void) => {
    holdWatchers.add(fn);
    return () => {
        holdWatchers.delete(fn);
    };
};
const setHolds = (by: number) => {
    holds += by;
    holdWatchers.forEach(fn => fn());
};

/**
 * Keeps the phone's bottom bar out of the way while `held` (by default, for as
 * long as the component calling it is on the page), wherever the page is
 * scrolled: for a form that needs the whole screen and is closed by its own
 * buttons. A form that stays mounted folded away passes whether it's open.
 * The bar comes back the moment the last one holding it is gone.
 */
export function useNavHeldAway(held = true) {
    useEffect(() => {
        if (!held) return;
        setHolds(1);
        return () => setHolds(-1);
    }, [held]);
}

/** How far the page must move one way before the bar follows, so a finger
 * resting on the glass or a small correction doesn't make it flicker. */
const TRAVEL = 24;
/** Near the top of a page the bar always shows. */
const TOP = 48;

/**
 * Whether the bar should be out of the way: true once the page has been
 * scrolled down a little, false again after a little scroll up, at the top,
 * at the end, or on a new page. Any scroller counts, the page area or one
 * inside it, since scroll events are caught on their way down.
 */
function useScrollAway(pageKey?: string): boolean {
    // Hidden on the page it was hidden on; a new page starts with it shown.
    const [hiddenOn, setHiddenOn] = useState<string | undefined | null>(null);

    useEffect(() => {
        const setHidden = (hide: boolean) => setHiddenOn(hide ? pageKey : null);
        const last = new WeakMap<EventTarget, number>();
        let travel = 0;
        const onScroll = (e: Event) => {
            const el = e.target instanceof Element ? e.target : (document.scrollingElement ?? document.documentElement);
            const top = el.scrollTop;
            const prev = last.get(el);
            last.set(el, top);
            // A sideways scroller (a chart, a row of chips) moves no rows.
            if (prev === undefined || top === prev) return;
            const max = el.scrollHeight - el.clientHeight;
            if (top <= TOP || top >= max - 2) {
                travel = 0;
                setHidden(false);
                return;
            }
            const delta = top - prev;
            // Start counting again whenever the direction turns.
            travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
            if (travel > TRAVEL) setHidden(true);
            else if (travel < -TRAVEL) setHidden(false);
        };
        document.addEventListener('scroll', onScroll, { capture: true, passive: true });
        return () => document.removeEventListener('scroll', onScroll, { capture: true });
    }, [pageKey]);

    return hiddenOn !== null && hiddenOn === pageKey;
}

export default BottomNav;
