import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { DoseEvent } from '../domain';
import { useTranslation } from '../contexts/LanguageContext';
import {
    flushReminders,
    reminderState,
    remindersFollow,
    remindersToSettle,
    setReminderClocks,
    subscribeReminders,
    syncReminders,
    type ReminderSource,
    type ReminderState,
} from '../services/reminders';
import { loadJSONFromStorage, modeKeyFor, readPlanFromStorage } from '../utils/backupState';
import type { PlanItem } from '../utils/plan';
import { reminderTimes, startingClock } from '../utils/reminderTimes';
import type { ModeKey } from '../utils/syncMerge';

const SETTLE_MS = 1500;
const RETRY_MS = 60_000;
const REFRESH_MS = 60 * 60_000;

export const useReminderState = (): ReminderState => useSyncExternalStore(subscribeReminders, reminderState);

/**
 * Keeps the reminders the server holds in step with the plan and the log: a
 * drug added, a rhythm or a time changed, a dose logged or taken back. Also
 * looks again as time passes and the app comes back to the front, since the
 * list only reaches so far ahead.
 */
export function useReminderSync({
    plan,
    events,
    owner,
    mode,
    ready,
}: {
    plan: PlanItem[];
    events: DoseEvent[];
    /** Whose records these are: the account's id, or LOCAL_OWNER. */
    owner: string;
    mode: ModeKey;
    /** False while the records of one account or mode are being swapped for another's. */
    ready: boolean;
}): void {
    const { t, lang } = useTranslation();
    const { on, clocks, blocked, unsent } = useReminderState();
    const log = useRef(events);
    useEffect(() => {
        log.current = events;
    }, [events]);
    const follows = ready && remindersFollow(owner);

    // A drug new to the plan starts at the time of day it was last taken.
    useEffect(() => {
        if (!on || !follows) return;
        const fresh = plan.filter(item => clocks[item.id] === undefined);
        if (fresh.length === 0) return;
        const now = Date.now();
        setReminderClocks(Object.fromEntries(fresh.map(item => [item.id, startingClock(item, log.current, now)])));
    }, [on, follows, plan, clocks]);

    useEffect(() => {
        // Switched off, there is no plan to wait for, only the server to tell.
        if ((on && !follows) || !remindersToSettle()) return;
        let current = true;
        const source: ReminderSource = {
            owner,
            words: {
                title: t('reminder.push_title'),
                body: t('reminder.push_body'),
                end: t('reminder.push_end'),
                lang,
            },
            // From storage, where every open tab saves its records. Each tab's
            // own copy lacks what was logged in another, and two tabs that send
            // different lists would go on replacing each other's.
            times: () =>
                reminderTimes(
                    readPlanFromStorage(localStorage, owner, mode) ?? [],
                    loadJSONFromStorage<DoseEvent[]>(localStorage, modeKeyFor(owner, mode, 'events'), []),
                    reminderState().clocks,
                    Date.now(),
                ),
            current: () => current,
        };
        const sync = () => void syncReminders(source);
        const flush = () => flushReminders(source);
        const onVisibility = () => (document.hidden ? flush() : sync());
        const first = window.setTimeout(sync, SETTLE_MS);
        const again = window.setInterval(sync, unsent ? RETRY_MS : REFRESH_MS);
        document.addEventListener('visibilitychange', onVisibility);
        // Closing a tab or leaving the page does not always hide it first.
        window.addEventListener('pagehide', flush);
        window.addEventListener('online', sync);
        return () => {
            current = false;
            window.clearTimeout(first);
            window.clearInterval(again);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pagehide', flush);
            window.removeEventListener('online', sync);
        };
    }, [follows, owner, mode, plan, events, on, clocks, blocked, unsent, t, lang]);
}
