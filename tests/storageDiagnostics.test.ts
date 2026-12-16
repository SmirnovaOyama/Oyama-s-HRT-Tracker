import { describe, expect, it } from 'vitest';
import { Ester, Route } from '../src/domain';
import { buildStorageDiagnosticsExport, collectStorageDiagnostics } from '../src/utils/storageDiagnostics';
import { MemoryStorage } from './memoryStorage';

const event = (id: string) => ({
    id,
    route: Route.sublingual,
    timeH: 500000,
    doseMG: 2,
    ester: Ester.E2,
    extras: {},
});

const lab = (id: string) => ({
    id,
    timeH: 500001,
    concValue: 100,
    unit: 'pmol/l',
});

describe('storage diagnostics', () => {
    it('groups local and account keys without touching non-hrt keys', () => {
        const storage = new MemoryStorage();
        storage.setItem('hrt-events', JSON.stringify([event('local-1')]));
        storage.setItem('hrt-u42-events', JSON.stringify([event('acct-1')]));
        storage.setItem('hrt-u42-masc-events', JSON.stringify([event('acct-2')]));
        storage.setItem('hrt-u43-lab-results', JSON.stringify([lab('other-1')]));
        storage.setItem('token', 'secret');
        storage.setItem('hrt-lang', 'zh');
        storage.setItem('hrt-tracker-backup-codes', 'secret');

        const diagnostics = collectStorageDiagnostics(storage, '42');

        expect(diagnostics.keys).not.toContain('token');
        expect(diagnostics.keys).not.toContain('hrt-lang');
        expect(diagnostics.keys).not.toContain('hrt-tracker-backup-codes');
        expect(diagnostics.local.events).toBe(1);
        expect(diagnostics.currentAccount?.owner).toBe('42');
        expect(diagnostics.currentAccount?.events).toBe(2);
        expect(diagnostics.otherAccounts.map(account => account.owner)).toEqual(['43']);
        expect(diagnostics.otherAccounts[0].labResults).toBe(1);
    });

    it('recovers an owner id that itself contains hyphens', () => {
        const storage = new MemoryStorage();
        const owner = '123e4567-e89b-12d3-a456-426614174000';
        storage.setItem(`hrt-u${owner}-events`, JSON.stringify([event('acct-1')]));
        storage.setItem(`hrt-u${owner}-local-import-prompted`, '1');

        const diagnostics = collectStorageDiagnostics(storage, owner);

        expect(diagnostics.currentAccount?.owner).toBe(owner);
        expect(diagnostics.currentAccount?.keyCount).toBe(2);
        expect(diagnostics.currentAccount?.events).toBe(1);
        expect(diagnostics.otherAccounts).toEqual([]);
    });

    it('includes recovery snapshots so corrupt raw JSON can be exported', () => {
        const storage = new MemoryStorage();
        storage.setItem(
            'hrt-recovery-snapshots',
            JSON.stringify({ 'hrt-events': { raw: '{not valid json', capturedAt: '2026-12-03T00:00:00.000Z' } }),
        );

        const diagnostics = collectStorageDiagnostics(storage, null);
        expect(diagnostics.keys).toContain('hrt-recovery-snapshots');

        const parsed = JSON.parse(
            buildStorageDiagnosticsExport(storage, null, {
                origin: 'https://example.test',
                userAgent: 'test',
            }),
        );
        expect(parsed.entries.map((entry: { key: string }) => entry.key)).toContain('hrt-recovery-snapshots');
        expect(parsed.entries.find((entry: { key: string }) => entry.key === 'hrt-recovery-snapshots').value).toContain(
            'not valid json',
        );
    });

    it('exports only the current account and the signed-out namespace', () => {
        const storage = new MemoryStorage();
        storage.setItem('hrt-events', JSON.stringify([event('local-secret')]));
        storage.setItem('hrt-u42-events', JSON.stringify([event('current-secret')]));
        storage.setItem('hrt-u43-events', JSON.stringify([event('other-secret')]));
        storage.setItem('hrt-u43-lab-results', JSON.stringify([lab('other-lab-secret')]));

        const parsed = JSON.parse(
            buildStorageDiagnosticsExport(storage, '42', {
                origin: 'https://example.test',
                userAgent: 'test',
            }),
        );

        expect(parsed.entries.map((entry: { key: string }) => entry.key)).toEqual(['hrt-events', 'hrt-u42-events']);
        expect(parsed.diagnostics.keys).toEqual(['hrt-events', 'hrt-u42-events']);
        expect(parsed.diagnostics.otherAccounts).toEqual([]);
        expect(JSON.stringify(parsed)).not.toContain('other-secret');
        expect(JSON.stringify(parsed)).not.toContain('other-lab-secret');
        expect(JSON.stringify(parsed)).not.toContain('hrt-u43');
    });

    it('filters other accounts out of the recovery snapshot export too', () => {
        const storage = new MemoryStorage();
        storage.setItem(
            'hrt-recovery-snapshots',
            JSON.stringify({
                'hrt-events': { raw: 'local-corrupt', capturedAt: '2026-12-03T00:00:00.000Z' },
                'hrt-u42-events': { raw: 'current-corrupt', capturedAt: '2026-12-03T00:00:00.000Z' },
                'hrt-u43-events': { raw: 'other-corrupt', capturedAt: '2026-12-03T00:00:00.000Z' },
            }),
        );

        const parsed = JSON.parse(
            buildStorageDiagnosticsExport(storage, '42', {
                origin: 'https://example.test',
                userAgent: 'test',
            }),
        );
        const snapshot = parsed.entries.find((entry: { key: string }) => entry.key === 'hrt-recovery-snapshots').value;

        expect(snapshot).toContain('local-corrupt');
        expect(snapshot).toContain('current-corrupt');
        expect(snapshot).not.toContain('other-corrupt');
        expect(JSON.stringify(parsed)).not.toContain('hrt-u43-events');
    });

    it('never writes while collecting or exporting', () => {
        const storage = new MemoryStorage();
        storage.setItem('hrt-events', JSON.stringify([event('local-1')]));
        const before = storage.snapshot();

        collectStorageDiagnostics(storage, '42');
        buildStorageDiagnosticsExport(storage, '42', { origin: 'https://example.test', userAgent: 'test' });

        expect(storage.snapshot()).toBe(before);
    });

    it('exports only hrt keys and keeps the raw values', () => {
        const storage = new MemoryStorage();
        storage.setItem('hrt-events', JSON.stringify([event('local-1')]));
        storage.setItem('token', 'secret');

        const parsed = JSON.parse(
            buildStorageDiagnosticsExport(storage, null, {
                origin: 'https://example.test',
                userAgent: 'test',
            }),
        );

        expect(parsed.meta.kind).toBe('hrt-storage-diagnostics');
        expect(parsed.entries.map((entry: { key: string }) => entry.key)).toEqual(['hrt-events']);
        expect(parsed.entries[0].value).toContain('local-1');
        expect(JSON.stringify(parsed)).not.toContain('secret');
    });
});
