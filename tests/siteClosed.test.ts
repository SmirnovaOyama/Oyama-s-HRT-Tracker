import { describe, expect, it } from 'vitest';
import worker from '../src/server/worker';
import type { Env } from '../src/server/worker';
import { deriveCloudKey, encryptCloudPayload } from '../src/domain';
import { isOpenWhileClosed, isSiteClosed } from '../src/shared/siteClosed';
import { inspectCompleteBackupBundle } from '../src/utils/backupBundle';
import { modeKeyFor } from '../src/utils/backupState';
import { buildClosedSiteBackup, countRecords, openCloudCopy } from '../src/utils/closedSiteBackup';
import { normalizeSyncState } from '../src/utils/syncMerge';
import { MemoryStorage } from './memoryStorage';

const dose = (id: string, updatedAt = 1000) => ({
    id,
    route: 'oral',
    timeH: 480000,
    doseMG: 2,
    ester: 'E2',
    extras: {},
    updatedAt,
});
const lab = (id: string) => ({ id, timeH: 480001, concValue: 150, unit: 'pg/ml', updatedAt: 1000 });

describe('which hosts close', () => {
    it('closes the hosted site and its previews', () => {
        for (const host of [
            'hrt.mahiro.uk',
            'hrt-tracker.oyamasmirnona.workers.dev',
            'cf247278-hrt-tracker.oyamasmirnona.workers.dev',
        ]) {
            expect(isSiteClosed(host, true)).toBe(true);
            expect(isSiteClosed(host, false)).toBe(false);
        }
    });

    it('leaves self-hosted copies, the desktop app and development alone', () => {
        for (const host of ['localhost', '127.0.0.1', 'tauri.localhost', 'hrt.example.org', 'hrt.mahiro.uk.evil.org']) {
            expect(isSiteClosed(host, true)).toBe(false);
        }
    });
});

describe('what the API still answers', () => {
    it('answers signing in, signing out and reading backups', () => {
        expect(isOpenWhileClosed('POST', '/api/login')).toBe(true);
        expect(isOpenWhileClosed('POST', '/api/auth/passkey-verify')).toBe(true);
        expect(isOpenWhileClosed('GET', '/api/content')).toBe(true);
        expect(isOpenWhileClosed('GET', '/api/content/abc')).toBe(true);
        expect(isOpenWhileClosed('DELETE', '/api/user/sessions/abc')).toBe(true);
    });

    it('refuses everything that writes records or opens a feature', () => {
        for (const [method, path] of [
            ['POST', '/api/content'],
            ['DELETE', '/api/content/abc'],
            ['POST', '/api/register'],
            ['POST', '/api/shares/access'],
            ['DELETE', '/api/user/me'],
            ['DELETE', '/api/user/sessions'],
            ['GET', '/api/admin/users'],
            ['POST', '/api/tool/v1/login'],
        ]) {
            expect(isOpenWhileClosed(method, path), `${method} ${path}`).toBe(false);
        }
    });

    it.runIf(isSiteClosed('hrt.mahiro.uk'))('is refused by the Worker before the database is touched', async () => {
        const ctx = { waitUntil: () => {} } as unknown as Parameters<typeof worker.fetch>[2];
        const response = await worker.fetch(
            new Request('https://hrt.mahiro.uk/api/content', { method: 'POST', body: '{}' }),
            {} as Env,
            ctx,
        );
        expect(response.status).toBe(410);
        expect(await response.json()).toMatchObject({ code: 'SITE_CLOSED' });
    });
});

describe('the download', () => {
    const owner = '42';
    const filled = () => {
        const storage = new MemoryStorage();
        storage.setItem(modeKeyFor(owner, 'transfem', 'events'), JSON.stringify([dose('here')]));
        storage.setItem(modeKeyFor(owner, 'transmasc', 'lab-results'), JSON.stringify([lab('other-mode')]));
        storage.setItem(
            modeKeyFor(owner, 'transfem', 'quick-doses'),
            JSON.stringify([{ id: 'q', route: 'oral', ester: 'E2', value: 1, createdAt: 1 }]),
        );
        return storage;
    };
    const cloud = normalizeSyncState({
        mode: 'transfem',
        modes: {
            transfem: { events: [dose('here'), dose('cloud-only')], labResults: [lab('cloud-lab')], doseTemplates: [] },
            transmasc: { events: [], labResults: [], doseTemplates: [] },
        },
    });

    it('holds both modes and the lists kept only on this device', () => {
        const report = buildClosedSiteBackup(filled(), owner, 'transfem', null);
        expect(countRecords(report)).toEqual({ doses: 1, labs: 1 });
        expect(report.bundle.modes.transfem.quickDoses).toHaveLength(1);
        expect(report.invalidRecords).toBe(0);
    });

    it('adds what only the cloud backup has, and changes nothing in storage', () => {
        const storage = filled();
        const before = storage.snapshot();
        const report = buildClosedSiteBackup(storage, owner, 'transfem', cloud);
        expect(report.bundle.modes.transfem.events?.map(e => e.id).sort()).toEqual(['cloud-only', 'here']);
        expect(countRecords(report)).toEqual({ doses: 2, labs: 2 });
        expect(report.bundle.modes.transfem.quickDoses).toHaveLength(1);
        expect(storage.snapshot()).toBe(before);
    });

    it('is a file the importer accepts', () => {
        const storage = new MemoryStorage();
        const { bundle } = buildClosedSiteBackup(filled(), owner, 'transfem', cloud);
        const empty = {
            events: [],
            labResults: [],
            doseTemplates: [],
            quickDoses: [],
            supplies: [],
            plan: [],
            weight: 70,
            pkParams: null,
            birthYear: null,
            ageBeta: false,
            calibrationMethod: 'mipd' as const,
            calibrationHistoryMode: 'retrospective' as const,
        };
        const preview = inspectCompleteBackupBundle(JSON.parse(JSON.stringify(bundle)), {
            storage,
            owner,
            mode: 'transfem',
            active: empty,
        });
        expect(preview.ok).toBe(true);
        expect(preview.issues).toEqual([]);
        expect(preview.counts.transfem.events).toBe(2);
    });

    it('opens a locked backup with the right password only', async () => {
        const key = await deriveCloudKey('correct horse battery', owner);
        const raw = await encryptCloudPayload(JSON.stringify({ events: [dose('sealed')] }), key);
        expect(await openCloudCopy(raw, 'wrong', owner)).toBeNull();
        const state = await openCloudCopy(JSON.stringify(raw), 'correct horse battery', owner);
        expect(state?.modes.transfem.events.map(e => e.id)).toEqual(['sealed']);
    });
});
