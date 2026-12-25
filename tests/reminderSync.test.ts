import { act, createElement, type FC, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DoseEvent } from '../src/domain';
import type { PlanItem } from '../src/utils/plan';

// useReminderSync and signing in, rendered for real against stand-ins for the
// browser, the push API and the server. React only needs enough of a document
// here to run effects: nothing that is rendered puts anything on the page.
const DAY_S = 86_400;
const SETTLE_MS = 1500;
const START = Date.UTC(2027, 2, 10, 8);
const TODAY_AT_9 = Date.UTC(2027, 2, 10, 9) / 1000;

type Listener = (event: { key?: string | null }) => void;
const target = () => {
    const listeners = new Map<string, Set<Listener>>();
    return {
        addEventListener: (type: string, l: Listener) => {
            listeners.set(type, (listeners.get(type) ?? new Set()).add(l));
        },
        removeEventListener: (type: string, l: Listener) => void listeners.get(type)?.delete(l),
        fire: (type: string, event = {}) => [...(listeners.get(type) ?? [])].forEach(l => l(event)),
    };
};

let store: Map<string, string>;
let page: ReturnType<typeof target> & { hidden: boolean };
let win: ReturnType<typeof target>;
/** What the server was told, and how often it was asked for its key. */
let sent: { method: string; keepalive?: boolean; body: { times?: number[] } }[];
let asked: number;
let answer: () => Response | Promise<Response>;
/** Keeps the server's answer about its key back. */
let hold: Promise<void> | null;
let hook: typeof import('../src/hooks/useReminders');
let service: typeof import('../src/services/reminders');
let root: { render: (node: ReactNode) => void; unmount: () => void };

const nextTurn = setImmediate;
/** Lets everything already under way finish, which the frozen clock does not hold up. */
const settle = async () => {
    for (let i = 0; i < 20; i++) await new Promise(resolve => nextTurn(resolve));
};
const pass = (ms: number) =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
        await settle();
    });

beforeEach(async () => {
    vi.resetModules();
    vi.useRealTimers();
    vi.useFakeTimers({ now: START });
    store = new Map();
    sent = [];
    asked = 0;
    hold = null;
    answer = () => new Response('{"ok":true}');
    page = Object.assign(target(), { hidden: false });
    win = target();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('HTMLIFrameElement', class {});
    const document = Object.assign(page, { nodeType: 9, activeElement: null, documentElement: {} });
    vi.stubGlobal('document', document);
    vi.stubGlobal(
        'window',
        Object.assign(win, {
            document,
            setTimeout,
            clearTimeout,
            setInterval,
            clearInterval,
            getSelection: () => null,
            HTMLIFrameElement: class {},
        }),
    );
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
        key: (i: number) => [...store.keys()][i] ?? null,
        get length() {
            return store.size;
        },
    });
    vi.stubGlobal('Notification', { permission: 'granted', requestPermission: async () => 'granted' });
    let subscription: object | null = null;
    const pushManager = {
        getSubscription: async () => subscription,
        subscribe: async () =>
            (subscription = {
                endpoint: 'https://fcm.googleapis.com/fcm/send/1',
                options: {},
                unsubscribe: async () => {
                    subscription = null;
                    return true;
                },
            }),
    };
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => ({ pushManager }) }, userAgent: '' });
    vi.stubGlobal('caches', { open: async () => ({ put: async () => {} }), delete: async () => true });
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
        if (!init?.method) {
            asked += 1;
            await hold;
            return new Response(JSON.stringify({ publicKey: Buffer.alloc(65, 4).toString('base64url') }));
        }
        sent.push({ method: init.method, keepalive: init.keepalive, body: JSON.parse(String(init.body)) });
        return answer();
    });
    const t = (key: string) => key;
    vi.doMock('../src/contexts/LanguageContext', () => ({ useTranslation: () => ({ t, lang: 'en' }) }));
    service = await import('../src/services/reminders');
    hook = await import('../src/hooks/useReminders');
    const { createRoot } = await import('react-dom/client');
    const container = {
        nodeType: 1,
        tagName: 'DIV',
        nodeName: 'DIV',
        namespaceURI: 'http://www.w3.org/1999/xhtml',
        ownerDocument: document,
        childNodes: [],
        addEventListener: () => {},
        removeEventListener: () => {},
    };
    root = createRoot(container as unknown as Element);
});
afterEach(async () => {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.doUnmock('../src/contexts/LanguageContext');
    vi.doUnmock('../src/contexts/DialogContext');
    vi.doUnmock('../src/services/auth');
    vi.doUnmock('../src/utils/cloudBackup');
});

const daily: PlanItem = {
    id: 'a',
    route: 'oral',
    ester: 'E2',
    doseMG: 2,
    extras: {},
    everyDays: 1,
    timesPerDay: 1,
} as PlanItem;
const dose = (ms: number): DoseEvent =>
    ({ id: String(ms), route: 'oral', ester: 'E2', timeH: ms / 3_600_000, doseMG: 2, extras: {} }) as DoseEvent;

type Props = Parameters<typeof import('../src/hooks/useReminders').useReminderSync>[0];
const Sync: FC<Props> = props => {
    hook.useReminderSync(props);
    return null;
};
/** Saves the records as the app does, then shows them. */
const show = (plan: PlanItem[], events: DoseEvent[], more: Partial<Props> = {}) => {
    const owner = more.owner ?? 'local';
    const prefix = owner === 'local' ? 'hrt-' : `hrt-u${owner}-`;
    if (more.ready !== false) {
        store.set(`${prefix}plan`, JSON.stringify(plan));
        store.set(`${prefix}events`, JSON.stringify(events));
    }
    return act(async () =>
        root.render(createElement(Sync, { plan, events, owner, mode: 'transfem', ready: true, ...more })),
    );
};
const turnOn = (owner = 'local') => act(async () => void (await service.turnRemindersOn(owner)));
const hide = () =>
    act(async () => {
        page.hidden = true;
        page.fire('visibilitychange');
    });
const methods = () => sent.map(s => s.method);

describe('keeping the server in step with the plan', () => {
    it('sends the times once on, follows a logged dose, and takes them back when off', async () => {
        await show([daily], []);
        await pass(5000);
        expect(sent).toEqual([]);
        await turnOn();
        await pass(SETTLE_MS);
        expect(service.reminderState().clocks).toEqual({ a: 540 });
        expect(sent[0].body.times![0]).toBe(TODAY_AT_9);
        await show([daily], [dose(Date.now() - 60_000)]);
        await pass(SETTLE_MS);
        expect(sent[1].body.times![0]).toBe(TODAY_AT_9 + DAY_S);
        await act(async () => void (await service.turnRemindersOff()));
        await pass(SETTLE_MS);
        expect(methods()).toEqual(['PUT', 'PUT', 'DELETE']);
        await pass(3 * 3_600_000);
        expect(sent).toHaveLength(3);
    });

    it('sends a dose logged just before the app is closed, at once', async () => {
        await turnOn();
        await show([daily], []);
        await pass(SETTLE_MS);
        asked = 0;
        await show([daily], [dose(Date.now() - 60_000)]);
        await hide();
        expect(sent).toHaveLength(2);
        expect(sent[1]).toMatchObject({ method: 'PUT', keepalive: true });
        expect(sent[1].body.times![0]).toBe(TODAY_AT_9 + DAY_S);
        expect(asked).toBe(0);
        // Closed straight after, it does not send the same again.
        win.fire('pagehide');
        await settle();
        expect(sent).toHaveLength(2);
    });

    it('does not put an older list over the one sent as the app was closed', async () => {
        await turnOn();
        await show([daily], []);
        await pass(SETTLE_MS);
        // A change of time is on its way out, still waiting for the server's key...
        let open!: () => void;
        hold = new Promise<void>(resolve => (open = resolve));
        await act(async () => service.setReminderClocks({ a: 600 }));
        await pass(SETTLE_MS);
        expect(sent).toHaveLength(1);
        // ...when the dose is logged and the app closed.
        await show([daily], [dose(Date.now() - 60_000)]);
        await hide();
        expect(sent).toHaveLength(2);
        open();
        await settle();
        expect(sent).toHaveLength(2);
        expect(sent[1].body.times![0]).toBe(TODAY_AT_9 + DAY_S + 3600);
    });

    it('sends nothing when the app is hidden with no change', async () => {
        await turnOn();
        await show([daily], []);
        await pass(SETTLE_MS);
        await hide();
        win.fire('pagehide');
        expect(sent).toHaveLength(1);
    });

    it('tries again a minute after a failure, and once back online', async () => {
        await turnOn();
        answer = () => {
            throw new TypeError('offline');
        };
        await show([daily], []);
        await pass(SETTLE_MS);
        expect(service.reminderState().unsent).toBe(true);
        await pass(SETTLE_MS);
        const tried = sent.length;
        await pass(50_000);
        expect(sent).toHaveLength(tried);
        await pass(10_000);
        expect(sent).toHaveLength(tried + 1);
        answer = () => new Response('{"ok":true}');
        win.fire('online');
        await pass(0);
        expect(service.reminderState().unsent).toBe(false);
    });
});

describe('when the plan on screen changes hands', () => {
    it('waits while the records are being swapped', async () => {
        await turnOn();
        await show([daily], []);
        await pass(SETTLE_MS);
        await show([], [], { ready: false });
        await pass(3 * 3_600_000);
        expect(methods()).toEqual(['PUT']);
    });

    it('does not empty the list when a session runs out with an update still waiting', async () => {
        await show([daily], [], { owner: 'ann' });
        await turnOn('ann');
        await pass(SETTLE_MS);
        // Asleep for days, then two wake-ups, the first of them still being
        // answered when the 401 comes in.
        vi.setSystemTime(Date.now() + 4 * DAY_S * 1000);
        let open!: () => void;
        const gate = new Promise<void>(resolve => (open = resolve));
        answer = async () => {
            await gate;
            return new Response('{"ok":true}');
        };
        page.fire('visibilitychange');
        win.fire('online');
        await settle();
        expect(sent).toHaveLength(2);
        await show([], []);
        open();
        await pass(3 * 3_600_000);
        await hide();
        expect(methods()).toEqual(['PUT', 'PUT']);
        expect(service.reminderState().on).toBe(true);
        // Signed in again, it goes on from there.
        page.hidden = false;
        await show([daily], [dose(Date.now() - 60_000)], { owner: 'ann' });
        await pass(SETTLE_MS);
        expect(methods()).toEqual(['PUT', 'PUT', 'PUT']);
    });
});

describe('two tabs', () => {
    it('sends what is stored, not this tab\u2019s older copy of it', async () => {
        await turnOn();
        await show([daily], []);
        await pass(SETTLE_MS);
        // Another tab logs a dose, sends the shorter list and says so.
        store.set('hrt-events', JSON.stringify([dose(Date.now() - 60_000)]));
        vi.resetModules();
        const other = await import('../src/services/reminders');
        const { reminderTimes } = await import('../src/utils/reminderTimes');
        const events = JSON.parse(store.get('hrt-events')!) as DoseEvent[];
        await other.syncReminders({
            owner: 'local',
            words: { title: 'T', body: 'B', end: 'E', lang: 'en' },
            times: () => reminderTimes([daily], events, { a: 540 }, Date.now()),
            current: () => true,
        });
        expect(sent).toHaveLength(2);
        // This one is told, comes to the front, waits, and is closed.
        await act(async () => win.fire('storage', { key: 'app-reminders' }));
        page.fire('visibilitychange');
        await pass(60_000);
        await hide();
        await pass(0);
        expect(sent).toHaveLength(2);
        expect(sent[1].body.times![0]).toBe(TODAY_AT_9 + DAY_S);
    });
});

describe('signing in', () => {
    const signIn = async (id: string) => {
        const session = { token: 'x', user: { id, username: id } };
        vi.doMock('../src/contexts/DialogContext', () => ({ useDialog: () => ({ showDialog: () => {} }) }));
        vi.doMock('../src/services/auth', () => ({
            authService: { login: async () => session, register: async () => session },
            rememberDevicePass: () => {},
            sessionIdFromToken: () => null,
        }));
        vi.doMock('../src/utils/cloudBackup', () => ({
            cacheCloudKey: () => {},
            deriveAndCacheCloudKey: async () => {},
            getCloudKey: async () => null,
        }));
        const { AuthProvider, useAuth } = await import('../src/contexts/AuthContext');
        let auth!: ReturnType<typeof useAuth>;
        const Page: FC = () => {
            auth = useAuth();
            return null;
        };
        await act(async () => root.render(createElement(AuthProvider, null, createElement(Page))));
        return {
            form: () => auth.login(id, 'pw'),
            passkey: () => auth.loginWithToken(session as never),
            join: () => auth.register(id, 'pw'),
        };
    };

    it.each(['form', 'passkey', 'join'] as const)('ends the reminders another account left on (%s)', async way => {
        await turnOn('ann');
        const ways = await signIn('bea');
        await act(async () => {
            await ways[way]();
            await settle();
        });
        expect(service.reminderState().on).toBe(false);
    });

    it('keeps one\u2019s own, and those switched on while signed out', async () => {
        for (const owner of ['ann', 'local']) {
            await turnOn(owner);
            const ways = await signIn('ann');
            await act(async () => {
                await ways.form();
                await settle();
            });
            expect(service.reminderState().on).toBe(true);
        }
    });
});
