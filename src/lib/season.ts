import { useCallback, useSyncExternalStore } from 'react';

/* The site's Christmas clothes: the cats' hats and the few pixel things laid
   over the pages. They come out by themselves from 1 December to 6 January
   (Twelfth Night, when the decorations come down) and go away again without
   anyone having to remember them. Someone who would rather not see them turns
   them off in Settings; that choice is kept on this device, like the theme,
   and only lasts the season, so next December they come back once. */

const KEY = 'app-christmas';

/** 1 December to 6 January, by the device's own calendar. */
export function isChristmasSeason(d: Date = new Date()): boolean {
    const m = d.getMonth();
    return m === 11 || (m === 0 && d.getDate() <= 6);
}

/** The season a date belongs to, named by the December it starts in. */
const seasonOf = (d: Date) => (d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear());

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

function readOff(): boolean {
    try {
        // Stored as the season it was turned off in, so the choice lapses.
        return localStorage.getItem(KEY) === `off-${seasonOf(new Date())}`;
    } catch {
        return false;
    }
}

const snapshot = () => isChristmasSeason() && !readOff();

export function setChristmas(on: boolean) {
    try {
        if (on) localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, `off-${seasonOf(new Date())}`);
    } catch {
        /* private mode: the choice lasts as long as the page */
    }
    listeners.forEach(fn => fn());
}

/** Whether the Christmas things are showing, and whether it is the season at all. */
export function useChristmas(): { on: boolean; season: boolean; set: (on: boolean) => void } {
    const on = useSyncExternalStore(subscribe, snapshot, () => false);
    const set = useCallback((v: boolean) => setChristmas(v), []);
    return { on, season: isChristmasSeason(), set };
}
