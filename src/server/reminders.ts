// Dose reminders by Web Push. A device that switches them on sends its push
// address and the times to be reminded at, under a random key of its own, and
// nothing else: no account, and no word of what the reminders are for. The
// push carries no payload either: the push service learns when something was
// sent and by which site, but not what it says; the service worker
// (public/reminders-sw.js) words the notification from text kept on the device.
import { importJWK, jwtVerify, SignJWT } from 'jose';
import type { Env } from './env';
import type { RequestContext } from './worker';
import { getClientIP, readSmallJsonBody } from './requestInput';
import { checkRateLimit } from './rateLimit';
import { json, nowSeconds, sha256Hex } from './workerUtil';
import { MAX_REMINDER_TIMES, REMINDER_KEY_BYTES, REMINDER_REACH_S, REMINDER_STEP_S } from '../shared/reminderPolicy';

/** The trigger in wrangler.toml that sends reminders; any other runs the housekeeping. */
export const REMINDER_CRON = '*/5 * * * *';

/** Sending is anonymous, so the table has a ceiling instead of a per-account quota. */
const MAX_DEVICES = 50_000;
/** Devices handled at a time; a run goes on until none are due, or until it has taken RUN_MS. */
const BATCH = 200;
const RUN_MS = 4 * 60_000;
/** As many requests as a Worker keeps open at once; more would spend their time limit queuing. */
const CONCURRENCY = 6;
/** A reminder later than this is not sent: by then it would mislead more than help. */
const STALE_S = 60 * 60;
/** How long the push service keeps trying a device that is switched off or offline. */
const PUSH_TTL_S = 60 * 60;
const PUSH_TIMEOUT_MS = 10_000;

/**
 * The push services browsers use. The server posts to an address a stranger
 * gives it, so it must be one of these and never an address of their choosing.
 */
const MICROSOFT = /^[a-z0-9.-]+\.notify\.windows\.com$/;
const PUSH_HOSTS = [
    /^fcm\.googleapis\.com$/,
    // Chromium itself, and Chrome before it is released.
    /^jmt17\.google\.com$/,
    /^[a-z0-9.-]+\.push\.services\.mozilla\.com$/,
    /^[a-z0-9.-]+\.push\.apple\.com$/,
    MICROSOFT,
];

/**
 * A push address as it is stored, or null when it is not a push service's.
 * Each has one spelling here, since one device under many names would be
 * reminded once for each: no fragment, no escapes in the path, and no query
 * except Microsoft's token, escaped the way Microsoft does.
 */
export function pushEndpoint(value: unknown): string | null {
    if (typeof value !== 'string' || value.length > 1024) return null;
    try {
        const url = new URL(value);
        if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
        if (url.hash || url.pathname.includes('%')) return null;
        if (!PUSH_HOSTS.some(host => host.test(url.hostname))) return null;
        const address = url.origin + url.pathname;
        if (!url.search) return address;
        const token = MICROSOFT.test(url.hostname) ? /^\?token=([^&]+)$/.exec(url.search)?.[1] : undefined;
        if (!token) return null;
        const escaped = encodeURIComponent(decodeURIComponent(token)).replace(/%../g, e => e.toLowerCase());
        return `${address}?token=${escaped}`;
    } catch {
        return null;
    }
}

const B64URL = /^[A-Za-z0-9_-]+$/;
const bytesOf = (b64url: string): Uint8Array =>
    Uint8Array.from(atob(b64url.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const b64urlOf = (bytes: Uint8Array): string =>
    btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

interface PushIdentity {
    publicKey: string;
    signingKey: Awaited<ReturnType<typeof importJWK>>;
}

async function importIdentity(publicKey: string, privateKey: string): Promise<PushIdentity | null> {
    if (!B64URL.test(publicKey) || !B64URL.test(privateKey)) return null;
    try {
        const point = bytesOf(publicKey);
        if (point.length !== 65 || point[0] !== 4) return null;
        const jwk = { kty: 'EC', crv: 'P-256', x: b64urlOf(point.slice(1, 33)), y: b64urlOf(point.slice(33)) };
        const signingKey = await importJWK({ ...jwk, d: privateKey }, 'ES256');
        // Halves of two different pairs import on some platforms, and then every push is refused.
        const probe = await new SignJWT().setProtectedHeader({ alg: 'ES256' }).sign(signingKey);
        await jwtVerify(probe, await importJWK(jwk, 'ES256'));
        return { publicKey, signingKey };
    } catch {
        return null;
    }
}

let lastIdentity: { from: string; identity: PushIdentity | null } | null = null;

/** The server's push identity, or null when the operator has not set up one that works. */
async function pushIdentity(env: Env): Promise<PushIdentity | null> {
    const publicKey = env.VAPID_PUBLIC_KEY?.trim() ?? '';
    const privateKey = env.VAPID_PRIVATE_KEY?.trim() ?? '';
    if (!publicKey && !privateKey) return null;
    const from = `${publicKey} ${privateKey}`;
    if (lastIdentity?.from === from) return lastIdentity.identity;
    const identity = await importIdentity(publicKey, privateKey);
    if (!identity) {
        console.error(
            'VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are not a pair, so reminders stay off. ' +
                'Set both from the same run of `npm run reminders:keys`, without quotation marks.',
        );
    }
    lastIdentity = { from, identity };
    return identity;
}

/**
 * Who a push service can contact about this sender (RFC 8292 wants a mailto:
 * or https: address). Unless the operator names one it says nothing, because
 * every push carries it: this project's address, or the site's, would tell the
 * push service what kind of app the reminders are from.
 */
const NO_CONTACT = 'mailto:reminders@example.com';
const vapidSubject = (env: Env): string => {
    const subject = env.VAPID_SUBJECT?.trim() ?? '';
    return /^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/.test(subject) ? subject : NO_CONTACT;
};

/** Times as they are stored: whole steps, in order, once each. Null when any is out of bounds. */
export function parseTimes(value: unknown, now: number): number[] | null {
    if (!Array.isArray(value) || value.length > MAX_REMINDER_TIMES) return null;
    const out = new Set<number>();
    for (const t of value) {
        if (!Number.isSafeInteger(t) || t % REMINDER_STEP_S !== 0) return null;
        // A day over, for a device whose clock runs ahead.
        if (t > now + REMINDER_REACH_S + 86_400) return null;
        // One that came due while the request was on its way is simply over.
        if (t > now) out.add(t);
    }
    return [...out].sort((a, b) => a - b);
}

const isDeviceKey = (value: unknown): value is string => {
    if (typeof value !== 'string' || value.length > 64 || !B64URL.test(value)) return false;
    try {
        return bytesOf(value).length === REMINDER_KEY_BYTES;
    } catch {
        return false;
    }
};

/**
 * GET    /api/reminders  the key a browser subscribes with, or null: not set up here.
 * PUT    /api/reminders  { key, endpoint, times } replaces what the device sent before.
 * DELETE /api/reminders  { key } forgets the device.
 */
export async function handleReminders(ctx: RequestContext): Promise<Response | null> {
    const { request, env, url, jsonError, withSecurityHeaders } = ctx;
    if (url.pathname !== '/api/reminders') return null;

    const identity = await pushIdentity(env);
    if (request.method === 'GET') return withSecurityHeaders(json({ publicKey: identity?.publicKey ?? null }));
    if (request.method !== 'PUT' && request.method !== 'DELETE') return null;

    const clientIP = getClientIP(request, env);
    const from = clientIP ?? 'global-noip';
    const tooMany = () =>
        jsonError('RATE_LIMITED', 'Too many requests. Please try again later.', 429, { 'Retry-After': '60' });
    if (!(await checkRateLimit(env, `reminders:${from}`, clientIP ? 30 : 300))) return tooMany();

    const body = await readSmallJsonBody(request);
    if (!body.ok) {
        return body.tooLarge
            ? jsonError('TOO_LARGE', 'Request body is too large', 413)
            : jsonError('INVALID_REQUEST', 'Invalid JSON', 400);
    }
    if (!isDeviceKey(body.value.key)) return jsonError('INVALID_REQUEST', 'Invalid device key', 400);
    const id = await sha256Hex(body.value.key);
    const forget = () => env.DB.prepare('DELETE FROM reminder_devices WHERE id = ?').bind(id).run();

    // Works with the keys gone too, so a device can always take its times back.
    if (request.method === 'DELETE') {
        await forget();
        return withSecurityHeaders(json({ ok: true }));
    }

    if (!identity) return jsonError('NOT_CONFIGURED', 'Reminders are not set up on this server', 503);
    const endpoint = pushEndpoint(body.value.endpoint);
    if (!endpoint) return jsonError('INVALID_REQUEST', 'Unknown push service', 400);
    const times = parseTimes(body.value.times, nowSeconds());
    if (!times) return jsonError('INVALID_REQUEST', 'Invalid times', 400);
    if (times.length === 0) {
        await forget();
        return withSecurityHeaders(json({ ok: true }));
    }

    const known = await env.DB.prepare('SELECT 1 AS n FROM reminder_devices WHERE id = ?').bind(id).first();
    if (!known) {
        // A new device is a new row, and nothing else keeps one caller from filling the table.
        if (!(await checkRateLimit(env, `reminders-new:${from}`, clientIP ? 10 : 60))) return tooMany();
        const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM reminder_devices').first<{ n: number }>();
        if ((row?.n ?? 0) >= MAX_DEVICES) return jsonError('UNAVAILABLE', 'Reminders are full', 503);
    }
    await env.DB.batch([
        // A browser that lost its key (site data cleared) keeps its address: the
        // old row would go on reminding it of a plan that is no longer there.
        env.DB.prepare('DELETE FROM reminder_devices WHERE endpoint = ? AND id != ?').bind(endpoint, id),
        env.DB.prepare(
            `INSERT INTO reminder_devices (id, endpoint, times, next_at) VALUES (?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET endpoint = excluded.endpoint, times = excluded.times, next_at = excluded.next_at`,
        ).bind(id, endpoint, JSON.stringify(times), times[0]),
    ]);
    return withSecurityHeaders(json({ ok: true }));
}

type PushResult = 'sent' | 'gone' | 'retry' | 'refused';

async function push(endpoint: string, authorization: string): Promise<PushResult> {
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { Authorization: authorization, TTL: String(PUSH_TTL_S), Urgency: 'high' },
            redirect: 'manual',
            signal: AbortSignal.timeout(PUSH_TIMEOUT_MS),
        });
        await response.body?.cancel();
        if (response.ok) return 'sent';
        if (response.status === 404 || response.status === 410) return 'gone';
        // Microsoft's service says 406 where the others say 429: too many for now.
        return [406, 429].includes(response.status) || response.status >= 500 ? 'retry' : 'refused';
    } catch {
        return 'retry';
    }
}

/**
 * Send everything that has come due. Each row is moved on to its next time
 * before its push goes out, on the condition that nobody has moved it since,
 * so two runs that overlap never remind twice; a push that failed for the
 * moment is put back for the next run, until it is stale.
 */
export async function sendDueReminders(env: Env, now = nowSeconds()): Promise<void> {
    const identity = await pushIdentity(env);
    if (!identity) {
        // Nothing can be sent, but a row still goes once its last time has passed.
        await env.DB.prepare(
            `DELETE FROM reminder_devices
             WHERE next_at <= ?1 AND COALESCE(json_extract(times, '$[#-1]'), 0) <= ?1`,
        )
            .bind(now)
            .run();
        return;
    }

    const deadline = Date.now() + RUN_MS;
    const nextRun = (Math.floor(now / REMINDER_STEP_S) + 1) * REMINDER_STEP_S;
    const tally: Record<PushResult | 'late', number> = { sent: 0, gone: 0, retry: 0, refused: 0, late: 0 };
    const lost = new Map<string, number>();
    // One signature per push service covers every device on it.
    const signed = new Map<string, Promise<string>>();
    const sign = async (audience: string) => {
        const token = await new SignJWT({ sub: vapidSubject(env) })
            .setProtectedHeader({ alg: 'ES256', typ: 'JWT' })
            .setAudience(audience)
            .setExpirationTime(now + 12 * 60 * 60)
            .sign(identity.signingKey);
        return `vapid t=${token}, k=${identity.publicKey}`;
    };
    const remind = async (endpoint: string): Promise<PushResult> => {
        const { origin } = new URL(endpoint);
        // A service that is down may cost the others no more than one connection
        // kept for it all run long. Measured in time and not in failures, or a
        // handful of bad addresses would be enough to shut a service out.
        if ((lost.get(origin) ?? 0) > RUN_MS || Date.now() > deadline) return 'retry';
        const authorization = signed.get(origin) ?? sign(origin);
        signed.set(origin, authorization);
        const header = await authorization;
        const started = Date.now();
        const result = await push(endpoint, header);
        if (result === 'retry') lost.set(origin, (lost.get(origin) ?? 0) + Date.now() - started);
        return result;
    };

    while (await sendBatch(env, now, nextRun, remind, tally)) {
        if (Date.now() > deadline) break;
    }
    // Counts only: an address in a log would outlive the row it was deleted from.
    if (tally.refused > 0) console.error(`Push services refused ${tally.refused} reminders; check the VAPID keys`);
    if (tally.late > 0) console.error(`${tally.late} reminders were over an hour late and were not sent`);
}

/** Send the first of what is due. True when there may be more. */
async function sendBatch(
    env: Env,
    now: number,
    nextRun: number,
    remind: (endpoint: string) => Promise<PushResult>,
    tally: Record<PushResult | 'late', number>,
): Promise<boolean> {
    interface Row {
        id: string;
        endpoint: string;
        times: string;
    }
    const due =
        (
            await env.DB.prepare(
                'SELECT id, endpoint, times FROM reminder_devices WHERE next_at <= ? ORDER BY next_at LIMIT ?',
            )
                .bind(now, BATCH)
                .all<Row>()
        ).results ?? [];
    if (due.length === 0) return false;

    const claims = due.map(row => {
        const all = JSON.parse(row.times) as number[];
        const left = all.filter(t => t > now);
        // Nothing left: the row waits, empty, for its last push to go out.
        return { row, left, stored: JSON.stringify(left), latest: Math.max(...all.filter(t => t <= now)) };
    });
    const moved = await env.DB.batch(
        claims.map(({ row, left, stored }) =>
            env.DB.prepare('UPDATE reminder_devices SET times = ?, next_at = ? WHERE id = ? AND times = ?').bind(
                stored,
                left[0] ?? now + STALE_S,
                row.id,
                row.times,
            ),
        ),
    );
    const claimed = claims.filter((_, i) => (moved[i]?.meta?.changes ?? 0) > 0);

    type Claim = (typeof claims)[number];
    // Every change below is only over the row as this run left it: a device that
    // sent a new list, or switched off, in the meantime has the last word.
    const drop = (c: Claim) =>
        env.DB.prepare('DELETE FROM reminder_devices WHERE id = ? AND times = ?').bind(c.row.id, c.stored);
    // Due again on the next run and not at its old time, or the rows of a
    // service that is down would stay the oldest and fill every batch.
    const putBack = (c: Claim) =>
        env.DB.prepare('UPDATE reminder_devices SET times = ?, next_at = ? WHERE id = ? AND times = ?').bind(
            JSON.stringify([c.latest, ...c.left]),
            nextRun,
            c.row.id,
            c.stored,
        );

    const inTime = claimed.filter(c => now - c.latest <= STALE_S);
    const late = claimed.filter(c => now - c.latest > STALE_S);
    tally.late += late.filter(c => c.latest > -Infinity).length;
    const after = late.filter(c => c.left.length === 0).map(drop);
    const sendNext = async () => {
        for (let c = inTime.shift(); c; c = inTime.shift()) {
            const result = await remind(c.row.endpoint);
            tally[result] += 1;
            if (result === 'retry') after.push(putBack(c));
            else if (result === 'gone' || c.left.length === 0) after.push(drop(c));
        }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, sendNext));
    if (after.length > 0) await env.DB.batch(after);
    // A batch that another run took whole would only come up again.
    return due.length === BATCH && claimed.length > 0;
}
