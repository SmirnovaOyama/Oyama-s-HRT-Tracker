import { spawnSync } from 'node:child_process';
import {
    chmodSync,
    copyFileSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// The container's start script, run for real as far as dose reminders go:
// Wrangler, the clock's `sleep` and the runs of the timer are stand-ins.
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const keysScript = join(root, 'scripts/reminder-keys.mjs');

let app: string;
let keyFile: string;

const command = (path: string, body: string) => {
    writeFileSync(path, `#!/bin/sh\n${body}\n`);
    chmodSync(path, 0o755);
};

beforeEach(() => {
    app = mkdtempSync(join(tmpdir(), 'hrt-entrypoint-'));
    keyFile = join(app, 'data/reminders/vapid-keys');
    for (const dir of ['bin', 'docker', 'scripts', 'node_modules/.bin']) mkdirSync(join(app, dir), { recursive: true });
    copyFileSync(join(root, 'docker/entrypoint.sh'), join(app, 'docker/entrypoint.sh'));
    copyFileSync(keysScript, join(app, 'scripts/reminder-keys.mjs'));
    writeFileSync(join(app, 'docker/reconcile.mjs'), '');
    // The server "runs" until the timer has been stopped.
    command(
        join(app, 'node_modules/.bin/wrangler'),
        `[ "$1" = dev ] || exit 0
echo started >> started
[ "\${REMINDERS_ENABLED:-0}" = 1 ] || exit 0
i=0; while [ ! -e stopped ] && [ $i -lt 200 ]; do i=$((i + 1)); /bin/sleep 0.05; done`,
    );
    // Every wait is over at once, and the one after $ROUNDS ends the timer.
    command(
        join(app, 'bin/sleep'),
        `echo "$1" >> waits
[ "$(wc -l < waits)" -gt "\${ROUNDS:-0}" ] || exit 0
kill -9 $PPID; touch stopped`,
    );
    // Runs of the timer are noted and not made. The first is killed, as for lack of memory.
    command(
        join(app, 'bin/node'),
        `[ "$1" = -e ] || exec "${process.execPath}" "$@"
echo "$3" >> runs
[ "$(wc -l < runs)" -gt 1 ] || kill -9 $$`,
    );
});
afterEach(() => {
    rmSync(app, { recursive: true, force: true });
});

const start = (env: Record<string, string> = {}) => {
    for (const file of ['started', 'stopped', 'waits', 'runs', '.dev.vars']) rmSync(join(app, file), { force: true });
    const result = spawnSync('sh', ['docker/entrypoint.sh'], {
        cwd: app,
        encoding: 'utf8',
        timeout: 14_000,
        env: {
            PATH: `${join(app, 'bin')}:/usr/bin:/bin`,
            JWT_SECRET: 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8S9t0U1v2W3x4Y5z6',
            PERSIST_DIR: join(app, 'data'),
            ...env,
        },
    });
    return { status: result.status, stderr: result.stderr, started: existsSync(join(app, 'started')) };
};
const lines = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n') : []);
/** What the worker gets to see. */
const given = (name: string) =>
    lines(join(app, '.dev.vars'))
        .find(line => line.startsWith(`${name}=`))
        ?.slice(name.length + 2, -1);
const newPair = () => {
    const made = spawnSync(process.execPath, [keysScript], { encoding: 'utf8' }).stdout;
    return {
        VAPID_PUBLIC_KEY: /^VAPID_PUBLIC_KEY=(\S{87})$/m.exec(made)![1],
        VAPID_PRIVATE_KEY: /^VAPID_PRIVATE_KEY=(\S{43})$/m.exec(made)![1],
    };
};
const on = { REMINDERS_ENABLED: '1' };

describe('push keys of the container', () => {
    it('are made once, kept, and handed to the worker', () => {
        expect(start(on)).toMatchObject({ status: 0, started: true });
        const made = given('VAPID_PUBLIC_KEY');
        expect(readFileSync(keyFile, 'utf8')).toContain(`VAPID_PUBLIC_KEY=${made}\n`);
        expect(statSync(keyFile).mode & 0o777).toBe(0o600);
        expect(start(on)).toMatchObject({ status: 0, started: true });
        expect(given('VAPID_PUBLIC_KEY')).toBe(made);
    });

    it('are made again when a write that failed left the file empty', () => {
        mkdirSync(join(app, 'data/reminders'), { recursive: true });
        writeFileSync(keyFile, '');
        expect(start(on)).toMatchObject({ status: 0, started: true });
        expect(given('VAPID_PRIVATE_KEY')).toMatch(/^[\w-]{43}$/);
    });

    it('are not started with when the file is damaged, which is said and left alone', () => {
        start(on);
        const damaged = readFileSync(keyFile, 'utf8').slice(0, 60);
        writeFileSync(keyFile, damaged);
        const result = start(on);
        expect(result).toMatchObject({ status: 1, started: false });
        expect(result.stderr).toContain(keyFile);
        expect(readFileSync(keyFile, 'utf8')).toBe(damaged);
    });

    it('may be the operator\u2019s own', () => {
        const own = newPair();
        // As from a file with Windows line ends.
        expect(start({ ...on, ...own, VAPID_PRIVATE_KEY: `${own.VAPID_PRIVATE_KEY}\r` })).toMatchObject({ status: 0 });
        expect(given('VAPID_PUBLIC_KEY')).toBe(own.VAPID_PUBLIC_KEY);
        expect(given('VAPID_PRIVATE_KEY')).toBe(own.VAPID_PRIVATE_KEY);
        expect(existsSync(keyFile)).toBe(false);
    });

    it.each([
        [
            'in quotation marks',
            () => {
                const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = newPair();
                return { VAPID_PUBLIC_KEY: `"${VAPID_PUBLIC_KEY}"`, VAPID_PRIVATE_KEY: `"${VAPID_PRIVATE_KEY}"` };
            },
        ],
        ['from two pairs', () => ({ ...newPair(), VAPID_PRIVATE_KEY: newPair().VAPID_PRIVATE_KEY })],
        ['with the private one missing', () => ({ ...newPair(), VAPID_PRIVATE_KEY: '' })],
        ['with the public one missing', () => ({ ...newPair(), VAPID_PUBLIC_KEY: '' })],
    ])('stop the start with a message when they come %s', (_, keys) => {
        const own = keys();
        const result = start({ ...on, ...own });
        expect(result).toMatchObject({ status: 1, started: false });
        expect(result.stderr).toContain('VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are not a pair');
        for (const key of Object.values(own)) if (key) expect(result.stderr).not.toContain(key);
    });

    it('are left alone where reminders are off', () => {
        expect(start({ VAPID_PUBLIC_KEY: '"x"' })).toMatchObject({ status: 0, started: true });
        expect(given('VAPID_PUBLIC_KEY')).toBeUndefined();
        expect(existsSync(keyFile)).toBe(false);
        expect(lines(join(app, 'waits'))).toEqual([]);
    });
});

describe('the reminder timer of the container', () => {
    it('goes on after a run that was killed', () => {
        const result = start({ ...on, PORT: '9001', ROUNDS: '3' });
        expect(result).toMatchObject({ status: 0, started: true });
        expect(lines(join(app, 'runs'))).toEqual(['9001', '9001', '9001']);
        expect(result.stderr).toContain('Reminder run failed');
        // To the next five minutes on the clock.
        for (const wait of lines(join(app, 'waits'))) {
            expect(Number(wait)).toBeGreaterThan(0);
            expect(Number(wait)).toBeLessThanOrEqual(300);
        }
    });
});

describe('reminder-keys.mjs', () => {
    it('does not write over a pair that is there', () => {
        const file = join(app, 'keys');
        const write = () => spawnSync(process.execPath, [keysScript, file], { encoding: 'utf8' });
        expect(write().status).toBe(0);
        const first = readFileSync(file, 'utf8');
        expect(write()).toMatchObject({ status: 1, stderr: expect.stringContaining('already holds') });
        expect(readFileSync(file, 'utf8')).toBe(first);
    });
});
