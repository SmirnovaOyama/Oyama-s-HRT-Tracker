import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { TRANSLATIONS } from '../src/i18n/translations';

// public/reminders-sw.js as the browser runs it: a plain script in the service
// worker, here with stand-ins for what a browser gives it.

const read = (path: string) => readFileSync(join(__dirname, '..', path), 'utf8');
const script = read('public/reminders-sw.js');

interface Shown {
    title: string;
    body: string;
    lang: string;
}
interface OpenPage {
    url: string;
    focus: () => void;
}

/** The worker with these words kept for it. An Error stands for a cache that cannot be opened. */
const worker = (kept?: object | Error, pages: OpenPage[] = []) => {
    const listeners: Record<string, (event: object) => void> = {};
    const shown: Shown[] = [];
    const opened: string[] = [];
    runInNewContext(script, {
        URL,
        Date,
        caches: {
            open: async (name: string) => {
                if (kept instanceof Error) throw kept;
                return {
                    match: async (path: string) =>
                        kept && name === 'reminder-text-v1' && path === '/reminder-text'
                            ? new Response(JSON.stringify(kept))
                            : undefined,
                };
            },
        },
        self: {
            addEventListener: (type: string, listener: (event: object) => void) => {
                listeners[type] = listener;
            },
            registration: {
                showNotification: async (title: string, options: Omit<Shown, 'title'>) => {
                    shown.push({ ...options, title });
                },
            },
            clients: {
                matchAll: async () => pages,
                openWindow: async (url: string) => {
                    opened.push(url);
                },
            },
        },
    });
    const fire = async (type: string, event: object = {}) => {
        let done: Promise<unknown> = Promise.resolve();
        listeners[type]({
            ...event,
            waitUntil: (work: Promise<unknown>) => {
                done = work;
            },
        });
        await done;
    };
    return { fire, shown, opened };
};

const nowS = () => Math.floor(Date.now() / 1000);
const words = { title: 'お薬の通知', body: 'プランに予定があります', end: 'アプリを開いてください', lang: 'ja' };

describe('what a reminder says', () => {
    it('uses the words kept on the device, since the push itself is empty', async () => {
        const { fire, shown } = worker({ ...words, lastAt: nowS() + 600 });
        await fire('push');
        expect(shown).toMatchObject([{ title: words.title, body: words.body, lang: 'ja' }]);
    });

    it('asks for the app to be opened once the last time has come', async () => {
        const { fire, shown } = worker({ ...words, lastAt: nowS() });
        await fire('push');
        expect(shown).toMatchObject([{ title: words.title, body: words.end, lang: 'ja' }]);
    });

    it.each([
        ['nothing is kept', undefined],
        ['the cache cannot be read', new Error('no storage')],
    ])('still says that something is due when %s', async (_, kept) => {
        const { fire, shown } = worker(kept);
        await fire('push');
        expect(shown).toMatchObject([{ body: TRANSLATIONS.en['reminder.push_body'], lang: 'en' }]);
    });

    it('finds the words where the app leaves them', () => {
        const app = read('src/services/reminders.ts');
        for (const name of ['TEXT_CACHE', 'TEXT_URL']) {
            const value = new RegExp(`const ${name} = '([^']+)'`).exec(app)?.[1];
            expect(value).toBeTruthy();
            expect(script).toContain(`'${value}'`);
        }
    });

    // The words for the last time stand in place of the usual ones. For an
    // injection every twelve weeks they are the only ones ever shown.
    it.each(Object.entries(TRANSLATIONS))('says in %s that something is due, the last time too', (_, texts) => {
        const { 'reminder.push_body': usual, 'reminder.push_end': last } = texts as Record<string, string>;
        expect(last.startsWith(usual)).toBe(true);
        expect(last.length).toBeGreaterThan(usual.length + 5);
    });
});

describe('tapping a reminder', () => {
    const notification = { close: () => {} };
    const page = (path: string) => {
        const seen = { url: `https://hrt.example${path}`, focused: 0, focus: () => {} };
        seen.focus = () => {
            seen.focused += 1;
        };
        return seen;
    };

    it('goes back to the app that is open', async () => {
        const shared = page('/share/abc');
        const app = page('/plan');
        const { fire, opened } = worker(undefined, [shared, app]);
        await fire('notificationclick', { notification });
        expect([shared.focused, app.focused, opened]).toEqual([0, 1, []]);
    });

    it('opens the app when none is, or only a page someone shared', async () => {
        for (const pages of [[], [page('/share/abc')]]) {
            const { fire, opened } = worker(undefined, pages);
            await fire('notificationclick', { notification });
            expect(opened).toEqual(['/']);
        }
    });
});
