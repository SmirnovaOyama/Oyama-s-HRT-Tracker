import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REMINDER_HORIZON_S } from '../src/shared/reminderPolicy';

// The browser's side of reminders against stand-ins for the push API, the
// cache and the server.
const words = { title: 'T', body: 'B', end: 'E', lang: 'en' };
const KEY_1 = Buffer.alloc(65, 4).toString('base64url');
const KEY_2 = Buffer.alloc(65, 5).toString('base64url');

type Service = typeof import('../src/services/reminders');
interface Subscription {
    endpoint: string;
    options: { applicationServerKey: ArrayBuffer };
    unsubscribe: () => Promise<boolean>;
}

let store: Map<string, string>;
let sent: { method: string; body: any; keepalive?: boolean }[];
/** Asked for the server's key, which every full look at the server starts with. */
let asked: number;
let answer: () => Response | Promise<Response>;
let serverKey: string;
let subscription: Subscription | null;
let made: number;
let kept: any[];
let notification: { permission: string; requestPermission: () => Promise<string> };
let storageListeners: ((e: { key: string | null }) => void)[];
let service: Service;

const reply = (status: number, body: unknown = { ok: true }) => new Response(JSON.stringify(body), { status });
const openTab = async (): Promise<Service> => {
    vi.resetModules();
    return import('../src/services/reminders');
};
const stored = () => JSON.parse(store.get('app-reminders')!);

beforeEach(async () => {
    store = new Map();
    sent = [];
    asked = 0;
    answer = () => reply(200);
    serverKey = KEY_1;
    subscription = null;
    made = 0;
    kept = [];
    storageListeners = [];
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
    });
    vi.stubGlobal('window', {
        addEventListener: (type: string, l: (typeof storageListeners)[number]) => {
            if (type === 'storage') storageListeners.push(l);
        },
    });
    notification = {
        permission: 'default',
        requestPermission: async () => (notification.permission = 'granted'),
    };
    vi.stubGlobal('Notification', notification);
    const pushManager = {
        getSubscription: async () => subscription,
        subscribe: async ({ applicationServerKey }: { applicationServerKey: Uint8Array<ArrayBuffer> }) =>
            (subscription = {
                endpoint: `https://fcm.googleapis.com/fcm/send/${++made}`,
                options: { applicationServerKey: applicationServerKey.slice().buffer },
                unsubscribe: async () => {
                    subscription = null;
                    return true;
                },
            }),
    };
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => ({ pushManager }) } });
    vi.stubGlobal('caches', {
        open: async () => ({ put: async (_url: string, text: Response) => void kept.push(await text.json()) }),
        delete: async () => true,
    });
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
        if (!init?.method) {
            asked += 1;
            return reply(200, { publicKey: serverKey });
        }
        const { method, keepalive } = init;
        sent.push({ method, body: JSON.parse(String(init.body)), keepalive });
        return answer();
    });
    service = await openTab();
});
afterEach(() => {
    vi.unstubAllGlobals();
});

const offline = () => {
    throw new TypeError('offline');
};
const from = (times: number[], owner = 'local', current = () => true) => ({
    owner,
    words,
    times: () => times,
    current,
});
const sync = (times: number[], owner?: string) => service.syncReminders(from(times, owner));
const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const methods = () => sent.map(s => s.method);
/** Until `open()` is called, the server keeps its answer back. */
const holdAnswer = () => {
    let open!: () => void;
    const gate = new Promise<void>(resolve => (open = resolve));
    answer = async () => {
        await gate;
        return reply(200);
    };
    return () => {
        answer = () => reply(200);
        open();
    };
};

describe('keeping the server in step', () => {
    it('sends the address and the times only when they change', async () => {
        expect(await service.turnRemindersOn('local')).toBe('on');
        await sync([300, 600]);
        await sync([300, 600]);
        await sync([600]);
        expect(sent.map(s => [s.method, s.body.times])).toEqual([
            ['PUT', [300, 600]],
            ['PUT', [600]],
        ]);
        expect(Object.keys(sent[0].body).sort()).toEqual(['endpoint', 'key', 'times']);
        expect(sent[0].body.key).toBe(sent[1].body.key);
    });

    it('stays off when the person says no', async () => {
        notification.requestPermission = async () => 'denied';
        expect(await service.turnRemindersOn('local')).toBe('blocked');
        expect(service.reminderState().on).toBe(false);
        expect(made).toBe(0);
    });

    it('cancels the address at once when switched off, and tells the server when it can', async () => {
        await service.turnRemindersOn('local');
        await sync([300]);
        answer = offline;
        await service.turnRemindersOff();
        expect(subscription).toBeNull();
        // Neither the times nor whose they were stay behind in the browser.
        expect(stored()).toMatchObject({ on: false, owner: null, address: null, sent: null });
        await sync([300]);
        expect(service.remindersToSettle()).toBe(true);
        answer = () => reply(200);
        await sync([300]);
        expect(sent.at(-1)).toMatchObject({ method: 'DELETE', body: { key: sent[0].body.key } });
        expect(service.remindersToSettle()).toBe(false);
    });

    it('reports a list that did not arrive or was turned down, and sends it later', async () => {
        await service.turnRemindersOn('local');
        for (const failing of [offline, () => reply(503, { code: 'UNAVAILABLE' })]) {
            answer = failing;
            await sync([300]);
            expect(service.reminderState().unsent).toBe(true);
        }
        answer = () => reply(200);
        await sync([300]);
        expect(service.reminderState().unsent).toBe(false);
        expect(methods()).toEqual(['PUT', 'PUT', 'PUT']);
    });

    it('sends the earlier list again when it is not known which one arrived', async () => {
        await service.turnRemindersOn('local');
        await sync([300, 600]);
        // The shorter list gets there, but its answer is lost; then the dose is taken back.
        answer = offline;
        await sync([600]);
        answer = () => reply(200);
        await sync([300, 600]);
        expect(sent.map(s => s.body.times)).toEqual([[300, 600], [600], [300, 600]]);
        expect(service.reminderState().unsent).toBe(false);
    });

    it('forgets the times when the plan is emptied or notifications are refused', async () => {
        await service.turnRemindersOn('local');
        await sync([300]);
        await sync([]);
        await sync([]);
        expect(methods()).toEqual(['PUT', 'DELETE']);
        await sync([300]);
        notification.permission = 'denied';
        await sync([300]);
        expect(methods()).toEqual(['PUT', 'DELETE', 'PUT', 'DELETE']);
        expect(service.reminderState().blocked).toBe(true);
    });

    it('does not take "not asked yet" for a refusal', async () => {
        // What an iPhone may answer in an app it has opened from a notification.
        await service.turnRemindersOn('local');
        await sync([300]);
        notification.permission = 'default';
        await sync([300, 600]);
        expect(sent.map(s => [s.method, s.body.times])).toEqual([
            ['PUT', [300]],
            ['PUT', [300, 600]],
        ]);
        expect(service.reminderState().blocked).toBe(false);
        // Without an address it says so, asks nobody, and leaves the server's list alone.
        subscription = null;
        await sync([600]);
        expect(service.reminderState().blocked).toBe(true);
        expect(made).toBe(1);
        expect(methods()).toEqual(['PUT', 'PUT']);
        notification.permission = 'granted';
        await sync([600]);
        expect(service.reminderState().blocked).toBe(false);
        expect(sent.at(-1)!.body).toMatchObject({ endpoint: expect.stringMatching(/\/2$/), times: [600] });
    });

    it('makes a new address only for a new server key', async () => {
        await service.turnRemindersOn('local');
        await sync([300]);
        await sync([600]);
        expect(made).toBe(1);
        serverKey = KEY_2;
        await sync([600]);
        expect(made).toBe(2);
        expect(sent.at(-1)!.body.endpoint).toMatch(/\/2$/);
    });

    it('leaves the words in the browser, also where Response.json() is missing', async () => {
        // Safari before version 17.
        const Older = class extends Response {};
        Object.defineProperty(Older, 'json', { value: undefined });
        vi.stubGlobal('Response', Older);
        await service.turnRemindersOn('local');
        await sync([300, 600]);
        expect(kept).toEqual([{ ...words, lastAt: 600 }]);
        expect(methods()).toEqual(['PUT']);
        expect(service.reminderState().unsent).toBe(false);
    });

    it('asks for the app to be opened from the last time within the horizon', async () => {
        const now = Math.floor(Date.now() / 1000);
        const far = now + REMINDER_HORIZON_S + 20 * 86_400;
        await service.turnRemindersOn('local');
        await sync([now + 300, now + 600, far]);
        expect(kept.at(-1)).toMatchObject({ lastAt: now + 600 });
        await sync([far]);
        expect(kept.at(-1)).toMatchObject({ lastAt: far });
    });

    it('sends nothing when switched off while it was looking up the address', async () => {
        await service.turnRemindersOn('local');
        let open!: () => void;
        const gate = new Promise<void>(resolve => (open = resolve));
        const plain = globalThis.fetch;
        vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
            if (!init?.method) await gate;
            return plain(url, init);
        });
        const running = sync([300]);
        await settle();
        await service.turnRemindersOff();
        open();
        await running;
        expect(sent).toEqual([]);
    });
});

describe('when the page is hidden or closed', () => {
    it('sends a change at once, without asking the server anything first', async () => {
        await service.turnRemindersOn('local');
        await sync([300, 600]);
        asked = 0;
        service.flushReminders(from([600]));
        // Under way before the handler has returned, in a request that outlives the page.
        expect(sent.at(-1)).toMatchObject({ method: 'PUT', keepalive: true, body: { times: [600] } });
        expect(asked).toBe(0);
        // Hidden and then closed is told once.
        service.flushReminders(from([600]));
        await settle();
        service.flushReminders(from([600]));
        await sync([600]);
        expect(sent).toHaveLength(2);
    });

    it('sends the first list of reminders just switched on', async () => {
        await service.turnRemindersOn('local');
        service.flushReminders(from([300]));
        await settle();
        expect(sent).toMatchObject([{ method: 'PUT', body: { times: [300] } }]);
        expect(kept).toEqual([{ ...words, lastAt: 300 }]);
    });

    it('takes back the times of reminders just switched off, and keeps the key until that is confirmed', async () => {
        await service.turnRemindersOn('local');
        await sync([300]);
        await service.turnRemindersOff();
        answer = offline;
        service.flushReminders(from([300]));
        const queued = sync([300]);
        await settle();
        await queued;
        expect(sent.at(-1)).toMatchObject({ method: 'DELETE', keepalive: true });
        expect(service.remindersToSettle()).toBe(true);
        answer = () => reply(200);
        await sync([300]);
        expect(service.remindersToSettle()).toBe(false);
    });

    it('sends a list again when two were on their way together', async () => {
        await service.turnRemindersOn('local');
        const open = holdAnswer();
        const running = sync([300, 600]);
        await settle();
        service.flushReminders(from([600]));
        expect(sent.map(s => s.body.times)).toEqual([[300, 600], [600]]);
        open();
        await running;
        await settle();
        // Either may have arrived last.
        expect(stored().sent).toBeNull();
        await sync([600]);
        expect(sent.at(-1)!.body.times).toEqual([600]);
        expect(sent).toHaveLength(3);
        await sync([600]);
        expect(sent).toHaveLength(3);
    });
});

describe('whose reminders they are', () => {
    it('keeps an account\u2019s reminders while its sign-in has run out', async () => {
        await service.turnRemindersOn('ann');
        await sync([300], 'ann');
        expect(service.remindersFollow('local')).toBe(false);
        expect(service.remindersFollow('ann')).toBe(true);
        await sync([], 'local');
        service.flushReminders(from([], 'local'));
        await service.endOthersReminders('ann');
        await sync([300], 'ann');
        expect(methods()).toEqual(['PUT']);
        expect(service.reminderState().on).toBe(true);
    });

    it('switches them off when another account signs in, and sends none of its times', async () => {
        await service.turnRemindersOn('ann');
        await sync([300], 'ann');
        await service.endOthersReminders('bea');
        expect(service.reminderState().on).toBe(false);
        expect(subscription).toBeNull();
        await sync([600], 'bea');
        expect(methods()).toEqual(['PUT', 'DELETE']);
        expect(service.remindersToSettle()).toBe(false);
    });

    it('takes reminders switched on while signed out over to the account, once it has a plan', async () => {
        await service.turnRemindersOn('local');
        await sync([300], 'local');
        await service.endOthersReminders('ann');
        expect(service.reminderState().on).toBe(true);
        // Its records are still on their way from the cloud.
        await sync([], 'ann');
        service.flushReminders(from([], 'ann'));
        expect(methods()).toEqual(['PUT']);
        await sync([600], 'ann');
        expect(sent.at(-1)).toMatchObject({ method: 'PUT', body: { times: [600] } });
        expect(service.remindersFollow('local')).toBe(false);
        // From then on an empty plan is an empty plan.
        await sync([], 'ann');
        expect(sent.at(-1)!.method).toBe('DELETE');
    });

    it('drops an update whose plan has left the screen before its turn came', async () => {
        await service.turnRemindersOn('ann');
        const open = holdAnswer();
        let onScreen = true;
        const running = service.syncReminders(from([300], 'ann', () => onScreen));
        const queued = service.syncReminders(from([], 'ann', () => onScreen));
        await settle();
        onScreen = false;
        open();
        await Promise.all([running, queued]);
        expect(methods()).toEqual(['PUT']);
    });
});

describe('more than one tab', () => {
    it('stops when another tab switched reminders off', async () => {
        await service.turnRemindersOn('local');
        await sync([300]);
        const other = await openTab();
        await other.turnRemindersOff();
        await other.syncReminders(from([300]));
        storageListeners.forEach(l => l({ key: 'app-reminders' }));
        expect(service.reminderState().on).toBe(false);
        await sync([600]);
        expect(methods()).toEqual(['PUT', 'DELETE']);
    });

    it('does not send what another tab has sent, nor lose what it has set', async () => {
        await service.turnRemindersOn('local');
        const other = await openTab();
        await sync([300]);
        // Before the browser has told the other tab anything.
        await other.syncReminders(from([300]));
        expect(sent).toHaveLength(1);
        service.setReminderClocks({ a: 60 });
        other.setReminderClocks({ b: 120 });
        expect(stored().clocks).toEqual({ a: 60, b: 120 });
    });

    it('is not woken by what another tab saves, unless it changes something here', async () => {
        await service.turnRemindersOn('local');
        service.setReminderClocks({ a: 540 });
        let woken = 0;
        service.subscribeReminders(() => (woken += 1));
        const before = service.reminderState();
        const other = await openTab();
        await other.syncReminders(from([300]));
        storageListeners.forEach(l => l({ key: 'app-reminders' }));
        expect(woken).toBe(0);
        expect(service.reminderState()).toBe(before);
        other.setReminderClocks({ a: 600 });
        storageListeners.forEach(l => l({ key: 'app-reminders' }));
        expect(woken).toBe(1);
        expect(service.reminderState().clocks).toEqual({ a: 600 });
    });

    it('does not take them back for a plan another tab has since signed out of', async () => {
        await service.turnRemindersOn('local');
        await sync([300], 'local');
        const other = await openTab();
        await other.syncReminders(from([600], 'ann'));
        // This tab still shows the signed-out plan.
        await sync([300], 'local');
        service.flushReminders(from([300], 'local'));
        await settle();
        expect(sent.map(s => s.body.times)).toEqual([[300], [600]]);
    });
});
