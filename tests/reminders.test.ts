import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeJwt, exportJWK, generateKeyPair, importJWK, jwtVerify } from 'jose';
import worker, { type Env } from '../src/server/worker';
import { REMINDER_CRON, parseTimes, pushEndpoint, sendDueReminders } from '../src/server/reminders';
import { MAX_REMINDER_TIMES, REMINDER_REACH_S, REMINDER_STEP_S } from '../src/shared/reminderPolicy';
import { d1, hasSqlite, migratedDatabase, type SqliteDatabase } from './sqliteD1';

const JWT_SECRET = 'K7fQ2vRm9pLxT4wYzA6bC1dE8fG3hJ5n';
const NOW = Math.ceil(1_800_000_000 / REMINDER_STEP_S) * REMINDER_STEP_S;
const at = (steps: number) => NOW + steps * REMINDER_STEP_S;
const KEY_A = Buffer.alloc(32, 1).toString('base64url');
const KEY_B = Buffer.alloc(32, 2).toString('base64url');
const FCM = 'https://fcm.googleapis.com/fcm/send/a';
const APPLE = 'https://web.push.apple.com/b';

let db: SqliteDatabase;
let env: Env;
let publicJwk: { x?: string; y?: string };

const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as Parameters<typeof worker.fetch>[2];
const call = async (method: string, body?: unknown, ip?: string) => {
    const response = await worker.fetch(
        new Request('https://example.com/api/reminders', {
            method,
            ...(ip ? { headers: { 'CF-Connecting-IP': ip } } : {}),
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        }),
        env,
        ctx,
    );
    return { status: response.status, body: (await response.json()) as Record<string, any> };
};
const rows = () =>
    (db.prepare('SELECT * FROM reminder_devices ORDER BY endpoint').all() as Record<string, any>[]).map(r => ({
        ...r,
        times: JSON.parse(r.times) as number[],
    })) as { id: string; endpoint: string; times: number[]; next_at: number }[];
type Answer = number | Error;
const push = (answer: Answer | ((url: string) => Answer)) =>
    vi.spyOn(globalThis, 'fetch').mockImplementation(async url => {
        const status = typeof answer === 'function' ? answer(String(url)) : answer;
        if (status instanceof Error) throw status;
        return new Response(null, { status });
    });
/** Devices put straight into the table, for more of them than one caller may add. */
const crowd = (count: number, address: string, times: number[]) => {
    const add = db.prepare('INSERT INTO reminder_devices VALUES (?, ?, ?, ?)');
    for (let i = 0; i < count; i++) add.run(`${address}${i}`, `${address}${i}`, JSON.stringify(times), times[0]);
};
const claimsOf = (init: RequestInit) => {
    const { Authorization } = init.headers as Record<string, string>;
    return decodeJwt(/^vapid t=([^,]+), k=/.exec(Authorization)![1]);
};
const newKeys = async () => {
    const { privateKey } = await generateKeyPair('ES256', { extractable: true });
    const { x, y, d } = await exportJWK(privateKey);
    const point = [Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')];
    return { x, y, publicKey: Buffer.concat(point).toString('base64url'), privateKey: d };
};

describe.skipIf(!hasSqlite)('dose reminders on the server', () => {
    beforeEach(async () => {
        vi.useFakeTimers({ now: NOW * 1000, toFake: ['Date'] });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const { x, y, publicKey, privateKey } = await newKeys();
        publicJwk = { x, y };
        db = migratedDatabase();
        env = {
            DB: d1(db),
            JWT_SECRET,
            VAPID_PUBLIC_KEY: publicKey,
            VAPID_PRIVATE_KEY: privateKey,
        } as unknown as Env;
    });
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('offers its key only when set up, and still lets a device leave when it is not', async () => {
        expect((await call('GET')).body.publicKey).toBe(env.VAPID_PUBLIC_KEY);
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1)] });
        env.VAPID_PRIVATE_KEY = 'not-a-key';
        expect((await call('GET')).body.publicKey).toBeNull();
        expect((await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1)] })).status).toBe(503);
        expect((await call('DELETE', { key: KEY_A })).status).toBe(200);
        expect(rows()).toEqual([]);
    });

    it('stores the address and the times, and neither the key nor anything else', async () => {
        const sent = { key: KEY_A, endpoint: FCM, times: [at(3), at(1), at(1)], drug: 'EV', user: 'someone' };
        expect((await call('PUT', sent)).status).toBe(200);
        const [row] = rows();
        expect(Object.keys(row).sort()).toEqual(['endpoint', 'id', 'next_at', 'times']);
        expect(row).toMatchObject({ endpoint: FCM, times: [at(1), at(3)], next_at: at(1) });
        expect(JSON.stringify(row)).not.toContain(KEY_A);
        expect(JSON.stringify(row)).not.toMatch(/EV|someone/);
    });

    it('replaces the list on a change, and forgets the device when nothing is left', async () => {
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1)] });
        await call('PUT', { key: KEY_A, endpoint: APPLE, times: [at(9)] });
        expect(rows()).toMatchObject([{ endpoint: APPLE, times: [at(9)], next_at: at(9) }]);
        await call('PUT', { key: KEY_A, endpoint: APPLE, times: [] });
        expect(rows()).toEqual([]);
    });

    it('keeps one list per browser, and one device cannot remove another', async () => {
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1)] });
        await call('DELETE', { key: KEY_B });
        expect(rows()).toHaveLength(1);
        await call('PUT', { key: KEY_B, endpoint: FCM, times: [at(2)] });
        expect(rows()).toMatchObject([{ times: [at(2)] }]);
    });

    it('turns down anything but a push service, a real key and sane times', async () => {
        for (const endpoint of [
            'http://fcm.googleapis.com/x',
            'https://fcm.googleapis.com.evil.test/x',
            'https://fcm.googleapis.com:8443/x',
            'https://user@fcm.googleapis.com/x',
            'https://127.0.0.1/x',
            'https://evilpush.apple.com.test/x',
            'https://jmt17.google.com.evil.test/x',
            'https://evil-jmt17.google.com/x',
            'https://www.google.com/x',
            42,
        ]) {
            expect(pushEndpoint(endpoint), String(endpoint)).toBeNull();
            expect((await call('PUT', { key: KEY_A, endpoint, times: [at(1)] })).status).toBe(400);
        }
        for (const key of ['', 'short', `${KEY_A}AAAA`, null])
            expect((await call('PUT', { key, endpoint: FCM, times: [at(1)] })).status).toBe(400);
        expect(parseTimes([NOW + 1], NOW)).toBeNull();
        expect(parseTimes([at(12 * 24 * 184)], NOW)).toBeNull();
        // A day over the furthest a device sends, for one whose clock runs ahead.
        expect(parseTimes([NOW + REMINDER_REACH_S + 86_400], NOW)).toHaveLength(1);
        expect(parseTimes(Array(MAX_REMINDER_TIMES + 1).fill(at(1)), NOW)).toBeNull();
        expect(parseTimes([at(-1), at(1)], NOW)).toEqual([at(1)]);
        expect(rows()).toEqual([]);
    });

    it('takes the addresses browsers are given, as they are', () => {
        for (const endpoint of [
            `${FCM}:APA91b-_x`,
            'https://jmt17.google.com/fcm/send/a:b',
            'https://updates.push.services.mozilla.com/wpush/v2/gAAAA-_x',
            'https://web.push.apple.com/QGuQ-_x',
            'https://db5p.notify.windows.com/w/?token=BQYAAAB%2bx%2fy%3d%3d',
        ])
            expect(pushEndpoint(endpoint)).toBe(endpoint);
    });

    it('knows one push address by one name only', async () => {
        const windows = 'https://db5p.notify.windows.com/w/?token=BQYA%2bx%2fy%3d';
        for (const [name, address] of [
            [`${FCM}#`, FCM],
            [`${FCM}?`, FCM],
            ['HTTPS://FCM.googleapis.com:443/fcm/x/../send/a', FCM],
            ['https://db5p.notify.windows.com/w/?token=BQYA%2Bx/%79=', windows],
            [`${FCM}#1`, null],
            [`${FCM}?x=1`, null],
            [FCM.replace(/a$/, '%61'), null],
            [`${windows}&x=1`, null],
            [`${windows}#1`, null],
            [windows.replace('token', 'x'), null],
            ['https://db5p.notify.windows.com/w/?token=%', null],
        ] as const)
            expect(pushEndpoint(name), name).toBe(address);
        for (let i = 0; i < 9; i++)
            await call('PUT', {
                key: Buffer.alloc(32, 10 + i).toString('base64url'),
                endpoint: i % 3 === 0 ? FCM : i % 3 === 1 ? `${FCM}#` : `${FCM}#${i}`,
                times: [at(1)],
            });
        expect(rows().map(r => r.endpoint)).toEqual([FCM]);
    });

    it('lets one caller add only a few new devices a minute, and still change those it has', async () => {
        env.TRUSTED_IP_SOURCE = 'cf';
        const add = async (n: number, ip: string) => {
            const key = Buffer.alloc(32, n).toString('base64url');
            return (await call('PUT', { key, endpoint: `${FCM}${n}`, times: [at(1)] }, ip)).status;
        };
        const answers: number[] = [];
        for (let n = 1; n <= 12; n++) answers.push(await add(n, '192.0.2.1'));
        expect(answers).toEqual([...Array(10).fill(200), 429, 429]);
        expect(await add(1, '192.0.2.1')).toBe(200);
        expect(await add(20, '192.0.2.2')).toBe(200);
        expect(rows()).toHaveLength(11);
        vi.setSystemTime((NOW + 61) * 1000);
        expect(await add(11, '192.0.2.1')).toBe(200);
    });

    it('offers nothing, and uses up no reminder, while its two keys do not belong together', async () => {
        const fetched = push(201);
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1), at(5)] });
        const working = env.VAPID_PRIVATE_KEY;
        const other = await newKeys();
        for (const wrong of [other.privateKey, '', `"${working}"`]) {
            env.VAPID_PRIVATE_KEY = wrong;
            expect((await call('GET')).body.publicKey, wrong).toBeNull();
            await sendDueReminders(env, at(1));
            expect(console.error).toHaveBeenLastCalledWith(expect.stringContaining('are not a pair'));
            expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(working);
        }
        expect(fetched).not.toHaveBeenCalled();
        expect(rows()).toMatchObject([{ times: [at(1), at(5)], next_at: at(1) }]);
        // Set right within the hour, the reminder still goes out.
        env.VAPID_PRIVATE_KEY = working;
        await sendDueReminders(env, at(3));
        expect(fetched).toHaveBeenCalledTimes(1);
    });

    it('sends an empty, signed push when one is due, once, and moves on', async () => {
        const fetched = push(201);
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1), at(5)] });
        await sendDueReminders(env, NOW);
        expect(fetched).not.toHaveBeenCalled();
        await sendDueReminders(env, at(1));
        await sendDueReminders(env, at(1));
        expect(fetched).toHaveBeenCalledTimes(1);
        expect(rows()).toMatchObject([{ times: [at(5)], next_at: at(5) }]);

        const [url, init] = fetched.mock.calls[0] as [string, RequestInit];
        expect(url).toBe(FCM);
        expect(init.body).toBeUndefined();
        const { Authorization } = init.headers as Record<string, string>;
        const [, token, k] = /^vapid t=([^,]+), k=(.+)$/.exec(Authorization)!;
        expect(k).toBe(env.VAPID_PUBLIC_KEY);
        const verified = await jwtVerify(
            token,
            await importJWK({ kty: 'EC', crv: 'P-256', ...publicJwk } as Parameters<typeof importJWK>[0], 'ES256'),
            { audience: 'https://fcm.googleapis.com' },
        );
        expect(verified.payload.sub).toMatch(/^(https:|mailto:)/);
        expect(verified.payload.exp! - at(1)).toBeLessThanOrEqual(24 * 3600);
    });

    it('does not tell the push service what kind of app is sending', async () => {
        const fetched = push(201);
        const contact = async () => {
            await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1), at(5)] });
            await sendDueReminders(env, at(1));
            return claimsOf(fetched.mock.lastCall![1]!).sub;
        };
        env.PUBLIC_APP_ORIGIN = 'https://hrt.example.org';
        const neutral = await contact();
        expect(neutral).toBe('mailto:reminders@example.com');
        // Only the operator's own choice says who they are, and only one a push service takes.
        env.VAPID_SUBJECT = 'mailto:operator@example.net';
        expect(await contact()).toBe('mailto:operator@example.net');
        for (const unusable of ['operator@example.net', 'mailto:', 'https://', 'mailto: a@example.net']) {
            env.VAPID_SUBJECT = unusable;
            expect(await contact(), unusable).toBe(neutral);
        }
    });

    it('signs for each push service apart, and follows no redirect', async () => {
        const fetched = push(201);
        crowd(3, FCM, [at(1)]);
        crowd(3, APPLE, [at(1)]);
        await sendDueReminders(env, at(1));
        expect(fetched).toHaveBeenCalledTimes(6);
        for (const [url, init] of fetched.mock.calls) {
            expect(claimsOf(init!).aud).toBe(new URL(String(url)).origin);
            expect(init!.redirect).toBe('manual');
        }
    });

    it('sends everything that is due in one run, however much it is', async () => {
        const fetched = push(201);
        crowd(450, FCM, [at(1)]);
        crowd(30, APPLE, [at(1), at(9)]);
        await sendDueReminders(env, at(1));
        expect(new Set(fetched.mock.calls.map(([url]) => String(url))).size).toBe(480);
        expect(fetched).toHaveBeenCalledTimes(480);
        expect(rows()).toHaveLength(30);
        expect(rows().every(r => r.next_at === at(9))).toBe(true);
    });

    it('lets one push service be down without holding up the others', async () => {
        // Every request to it hangs until its ten seconds are up, six at a time.
        let hanging: (() => void)[] = [];
        const hang = () =>
            new Promise<Response>((_, reject) => {
                hanging.push(() => reject(new Error('timed out')));
                if (hanging.length > 1) return;
                setTimeout(() => {
                    vi.setSystemTime(Date.now() + 10_000);
                    const over = hanging;
                    hanging = [];
                    over.forEach(end => end());
                }, 0);
            });
        const fetched = vi
            .spyOn(globalThis, 'fetch')
            .mockImplementation(url =>
                String(url).startsWith(FCM) ? hang() : Promise.resolve(new Response(null, { status: 201 })),
            );
        const askedOf = (address: string) =>
            fetched.mock.calls.filter(([url]) => String(url).startsWith(address)).length;
        crowd(400, FCM, [at(1)]);
        crowd(1, APPLE, [at(1)]);
        await sendDueReminders(env, at(1));
        expect(askedOf(APPLE)).toBe(1);
        expect(askedOf(FCM)).toBeLessThan(40);
        // Put back for the next run, each of them, behind whoever was due before.
        expect(rows()).toHaveLength(400);
        expect(rows().every(r => r.next_at === at(2) && r.times[0] === at(1))).toBe(true);
        fetched.mockClear();
        fetched.mockImplementation(async () => new Response(null, { status: 201 }));
        await sendDueReminders(env, at(2));
        expect(askedOf(FCM)).toBe(400);
        expect(rows()).toEqual([]);
    });

    it('is not kept from a push service by a few bad addresses on it', async () => {
        const fetched = push(url => (url.includes('bad') ? 500 : 201));
        crowd(150, `${FCM}-bad`, [at(1), at(2)]);
        crowd(10, `${FCM}-good`, [at(1)]);
        await sendDueReminders(env, at(1));
        expect(fetched.mock.calls.filter(([url]) => String(url).includes('good'))).toHaveLength(10);
    });

    it('stops before the next run starts, and leaves that one the rest', async () => {
        const reminded: string[] = [];
        vi.spyOn(globalThis, 'fetch').mockImplementation(async url => {
            reminded.push(String(url));
            vi.setSystemTime(Date.now() + 30_000);
            return new Response(null, { status: 201 });
        });
        crowd(250, FCM, [at(1)]);
        await sendDueReminders(env, at(1));
        expect(reminded.length).toBeGreaterThan(5);
        expect(reminded.length).toBeLessThan(20);
        expect(rows()).toHaveLength(250 - reminded.length);
        vi.mocked(globalThis.fetch).mockImplementation(async url => {
            reminded.push(String(url));
            return new Response(null, { status: 201 });
        });
        await sendDueReminders(env, at(2));
        expect(reminded).toHaveLength(250);
        expect(new Set(reminded).size).toBe(250);
    });

    it('says in the log how many came too late to send', async () => {
        const fetched = push(201);
        crowd(3, FCM, [at(1), at(30)]);
        crowd(2, APPLE, [at(1)]);
        db.prepare('INSERT INTO reminder_devices VALUES (?, ?, ?, ?)').run('x', 'cut short', '[]', at(1));
        await sendDueReminders(env, at(14));
        expect(fetched).not.toHaveBeenCalled();
        expect(console.error).toHaveBeenCalledWith('5 reminders were over an hour late and were not sent');
        expect(rows().map(r => r.times)).toEqual([[at(30)], [at(30)], [at(30)]]);
    });

    it('does not send twice when two runs overlap', async () => {
        const fetched = push(201);
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1), at(5)] });
        await Promise.all([sendDueReminders(env, at(1)), sendDueReminders(env, at(1))]);
        expect(fetched).toHaveBeenCalledTimes(1);
    });

    it('deletes the row after its last time, and when the subscription is gone', async () => {
        push(201);
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1)] });
        await sendDueReminders(env, at(1));
        expect(rows()).toEqual([]);
        vi.mocked(globalThis.fetch).mockRestore();
        push(410);
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1), at(5)] });
        await sendDueReminders(env, at(1));
        expect(rows()).toEqual([]);
    });

    it('tries again after a passing failure, for an hour and no longer', async () => {
        const fetched = push(new TypeError('network'));
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1), at(50)] });
        await call('PUT', { key: KEY_B, endpoint: APPLE, times: [at(1)] });
        await sendDueReminders(env, at(1));
        expect(rows()).toMatchObject([
            { endpoint: FCM, times: [at(1), at(50)], next_at: at(2) },
            { endpoint: APPLE, times: [at(1)], next_at: at(2) },
        ]);
        await sendDueReminders(env, at(2));
        expect(fetched).toHaveBeenCalledTimes(4);
        await sendDueReminders(env, at(20));
        expect(fetched).toHaveBeenCalledTimes(4);
        expect(rows()).toMatchObject([{ endpoint: FCM, times: [at(50)] }]);
    });

    it('tries again when told to wait, and not when refused', async () => {
        for (const [status, times] of [
            [406, [at(1), at(5)]],
            [429, [at(1), at(5)]],
            [500, [at(1), at(5)]],
            [403, [at(5)]],
        ] as const) {
            push(status);
            await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1), at(5)] });
            await sendDueReminders(env, at(1));
            expect(
                rows().map(r => r.times),
                String(status),
            ).toEqual([times]);
            vi.mocked(globalThis.fetch).mockRestore();
        }
    });

    it('gives a list sent while a push is under way the last word', async () => {
        for (const [status, times] of [
            [503, [at(1), at(5)]],
            [410, [at(1), at(5)]],
            [201, [at(1)]],
        ] as const) {
            vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
                await call('PUT', { key: KEY_A, endpoint: APPLE, times: [at(9)] });
                return new Response(null, { status });
            });
            await call('PUT', { key: KEY_A, endpoint: FCM, times });
            await sendDueReminders(env, at(1));
            expect(rows(), String(status)).toMatchObject([{ endpoint: APPLE, times: [at(9)], next_at: at(9) }]);
            vi.mocked(globalThis.fetch).mockRestore();
        }
    });

    it('lets a device that switched off during a failed push stay off', async () => {
        vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
            await call('DELETE', { key: KEY_A });
            return new Response(null, { status: 503 });
        });
        for (const times of [[at(1), at(5)], [at(1)]]) {
            await call('PUT', { key: KEY_A, endpoint: FCM, times });
            await sendDueReminders(env, at(1));
            expect(rows()).toEqual([]);
        }
    });

    it('clears a row left empty by a run that was cut short', async () => {
        const fetched = push(201);
        db.prepare('INSERT INTO reminder_devices VALUES (?, ?, ?, ?)').run('x', FCM, '[]', at(1));
        await sendDueReminders(env, at(2));
        expect(rows()).toEqual([]);
        expect(fetched).not.toHaveBeenCalled();
    });

    it('deletes a row after its last time even when its keys were taken away', async () => {
        crowd(1, FCM, [at(1), at(3)]);
        crowd(1, APPLE, [at(1), at(9)]);
        db.prepare('INSERT INTO reminder_devices VALUES (?, ?, ?, ?)').run('x', 'cut short', '[]', at(1));
        delete env.VAPID_PUBLIC_KEY;
        delete env.VAPID_PRIVATE_KEY;
        await sendDueReminders(env, at(2));
        expect(rows()).toHaveLength(2);
        await sendDueReminders(env, at(3));
        expect(rows()).toMatchObject([{ endpoint: `${APPLE}0`, times: [at(1), at(9)] }]);
        await sendDueReminders(env, at(9));
        expect(rows()).toEqual([]);
        // Never having had any is not a mistake to report.
        expect(console.error).not.toHaveBeenCalled();
    });

    it('runs on its own trigger, apart from the housekeeping', async () => {
        const fetched = push(201);
        await call('PUT', { key: KEY_A, endpoint: FCM, times: [at(1)] });
        vi.setSystemTime(at(1) * 1000);
        const run = async (cron: string) => {
            const waiting: Promise<unknown>[] = [];
            await worker.scheduled({ cron } as Parameters<typeof worker.scheduled>[0], env, {
                waitUntil: (p: Promise<unknown>) => waiting.push(p),
            } as unknown as Parameters<typeof worker.scheduled>[2]);
            await Promise.all(waiting);
        };
        await run('17 */6 * * *');
        expect(fetched).not.toHaveBeenCalled();
        await run(REMINDER_CRON);
        expect(fetched).toHaveBeenCalledTimes(1);
        const { readFileSync } = await import('node:fs');
        const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
        expect(/^crons = (.+)$/m.exec(toml)![1]).toContain(`"${REMINDER_CRON}"`);
    });
});
