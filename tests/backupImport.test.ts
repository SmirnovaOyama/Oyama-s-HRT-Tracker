import { describe, expect, it } from 'vitest';
import { DOSE_MG_MAX, Ester, Route, type LabResult } from '../src/domain';
import {
    mergeImportedDataToStorage,
    processImportedDataToStorage,
    type ImportActiveRecords,
    type ImportStorageContext,
} from '../src/utils/backupImport';
import { buildExportPayloadFromStorage, modeKeyFor, nsFor, readTombstonesFromStorage } from '../src/utils/backupState';
import { emptyTombstones, type ModeKey, type Tombstones } from '../src/utils/syncMerge';
import { MemoryStorage } from './memoryStorage';

/** Synthetic values only. No fixture here contains real health data or secrets. */
const OWNER = 'synthetic-user';
const NOW = 1_900_000_000_000;

const key = (mode: ModeKey, suffix: string) => modeKeyFor(OWNER, mode, suffix);

const event = (id: string, overrides: Record<string, unknown> = {}) => ({
    id,
    route: Route.sublingual,
    timeH: 500_000,
    doseMG: 2,
    ester: Ester.E2,
    extras: {},
    ...overrides,
});

const tEvent = (id: string, overrides: Record<string, unknown> = {}) =>
    event(id, { route: Route.injection, ester: Ester.TE, ...overrides });

const lab = (id: string, overrides: Record<string, unknown> = {}): LabResult =>
    ({
        id,
        timeH: 500_000,
        concValue: 120,
        unit: 'pg/ml',
        ...overrides,
    }) as LabResult;

const tLab = (id: string, overrides: Record<string, unknown> = {}) => lab(id, { unit: 'ng/dl', ...overrides });

const template = (id: string, overrides: Record<string, unknown> = {}) => ({
    id,
    name: 'Synthetic template',
    route: Route.oral,
    ester: Ester.E2,
    doseMG: 2,
    extras: {},
    createdAt: 1_000,
    ...overrides,
});

const planItem = (id: string, overrides: Record<string, unknown> = {}) => ({
    id,
    route: Route.oral,
    ester: Ester.E2,
    doseMG: 2,
    extras: {},
    everyDays: 1,
    timesPerDay: 1,
    ...overrides,
});

const active = (overrides: Partial<ImportActiveRecords> = {}): ImportActiveRecords => ({
    events: [],
    labResults: [],
    doseTemplates: [],
    weight: 70,
    birthYear: null,
    ...overrides,
});

const context = (
    storage: MemoryStorage,
    mode: ModeKey,
    records: ImportActiveRecords = active(),
): ImportStorageContext => ({ storage, owner: OWNER, mode, active: records });

const ids = (records: { id: string }[]) => records.map(record => record.id);

class FailingStorage extends MemoryStorage {
    failKey: string | null = null;

    override setItem(key: string, value: string): void {
        if (this.failKey === key) throw new Error('QuotaExceededError');
        super.setItem(key, value);
    }
}

const seedMode = (storage: MemoryStorage, mode: ModeKey, records: Record<string, unknown[]>) => {
    for (const [suffix, value] of Object.entries(records)) {
        storage.setItem(key(mode, suffix), JSON.stringify(value));
    }
};

const seedTombstones = (storage: MemoryStorage, mode: ModeKey, tombstones: Tombstones) => {
    storage.setItem(key(mode, 'deletions'), JSON.stringify(tombstones));
};

describe('production import reconciliation', () => {
    it('imports a v2 payload: replaces present kinds, preserves absent ones, and tombstones drops', () => {
        const storage = new MemoryStorage();
        seedMode(storage, 'transfem', {
            events: [event('tf-old')],
            'lab-results': [lab('tf-lab-old')],
            'dose-templates': [template('tf-tpl-old')],
        });
        seedMode(storage, 'transmasc', {
            events: [event('tm-old')],
            'lab-results': [lab('tm-lab-old')],
            'dose-templates': [template('tm-tpl-old')],
        });
        // A record the backup brings back must lose its old tombstone.
        seedTombstones(storage, 'transfem', {
            ...emptyTombstones(),
            events: { 'tf-revived': 123 },
        });

        const result = processImportedDataToStorage(
            {
                meta: { version: 2, exportedAt: '2030-01-01T00:00:00.000Z' },
                mode: 'transfem',
                weight: 500,
                modes: {
                    transfem: {
                        events: [event('tf-revived'), event('tf-new')],
                        // Present but empty: this payload says "no labs".
                        labResults: [],
                        // doseTemplates absent: this payload says nothing about templates.
                    },
                    transmasc: {
                        events: [event('tm-new')],
                        labResults: [lab('tm-lab-new')],
                        doseTemplates: [template('tm-tpl-new')],
                    },
                },
            },
            context(
                storage,
                'transfem',
                active({
                    events: [event('tf-old'), event('tf-revived')],
                    labResults: [lab('tf-lab-old')],
                    doseTemplates: [template('tf-tpl-old')],
                }),
            ),
            { now: NOW },
        );

        expect(ids(result.events!)).toEqual(['tf-revived', 'tf-new']);
        expect(result.labResults).toEqual([]);
        expect(result.doseTemplates).toBeUndefined();
        // Process import output is capped like the existing hook did.
        expect(result.weight).toBe(400);

        // Active-mode storage is part of the same transaction as the other
        // mode, so a quota failure cannot leave tombstones without records.
        expect(ids(JSON.parse(storage.getItem(key('transfem', 'events'))!))).toEqual(['tf-revived', 'tf-new']);
        expect(JSON.parse(storage.getItem(key('transfem', 'lab-results'))!)).toEqual([]);
        const tfTombstones = readTombstonesFromStorage(storage, OWNER, 'transfem');
        expect(tfTombstones.events).toEqual({ 'tf-old': NOW });
        expect(tfTombstones.events['tf-revived']).toBeUndefined();
        expect(tfTombstones.labResults).toEqual({ 'tf-lab-old': NOW });
        expect(tfTombstones.doseTemplates).toEqual({});

        // The other mode is replaced in storage immediately.
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'events'))!))).toEqual(['tm-new']);
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'lab-results'))!))).toEqual(['tm-lab-new']);
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'dose-templates'))!))).toEqual(['tm-tpl-new']);
        const tmTombstones = readTombstonesFromStorage(storage, OWNER, 'transmasc');
        expect(tmTombstones.events).toEqual({ 'tm-old': NOW });
        expect(tmTombstones.labResults).toEqual({ 'tm-lab-old': NOW });
        expect(tmTombstones.doseTemplates).toEqual({ 'tm-tpl-old': NOW });
    });

    it('imports a v1 flat object: routes T records to transmasc and keeps E2 records active', () => {
        const storage = new MemoryStorage();
        seedMode(storage, 'transmasc', {
            events: [tEvent('tm-existing')],
            'lab-results': [],
        });
        // The incoming T ids are explicitly being restored, so their tombstones go.
        seedTombstones(storage, 'transmasc', {
            ...emptyTombstones(),
            events: { 't-new': 1 },
            labResults: { 't-lab': 1 },
        });

        const result = processImportedDataToStorage(
            {
                events: [event('e2-a'), tEvent('t-new'), tEvent('tm-existing')],
                labResults: [lab('e2-lab'), tLab('t-lab')],
                doseTemplates: [template('tf-tpl-new')],
                weight: 75,
            },
            context(
                storage,
                'transfem',
                active({
                    events: [event('tf-old')],
                    labResults: [lab('tf-lab-old')],
                    doseTemplates: [template('tf-tpl-old')],
                }),
            ),
            { now: NOW },
        );

        expect(ids(result.events!)).toEqual(['e2-a']);
        expect(ids(result.labResults!)).toEqual(['e2-lab']);
        expect(ids(result.doseTemplates!)).toEqual(['tf-tpl-new']);
        expect(result.weight).toBe(75);

        // Existing T id is not duplicated; new T id is appended.
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'events'))!))).toEqual(['tm-existing', 't-new']);
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'lab-results'))!))).toEqual(['t-lab']);
        const tmTombstones = readTombstonesFromStorage(storage, OWNER, 'transmasc');
        expect(tmTombstones.events['t-new']).toBeUndefined();
        expect(tmTombstones.labResults['t-lab']).toBeUndefined();

        const tfTombstones = readTombstonesFromStorage(storage, OWNER, 'transfem');
        expect(tfTombstones.events).toEqual({ 'tf-old': NOW });
        expect(tfTombstones.labResults).toEqual({ 'tf-lab-old': NOW });
        expect(tfTombstones.doseTemplates).toEqual({ 'tf-tpl-old': NOW });
    });

    it('does not clear the active mode when a v1 file contains only other-mode records', () => {
        const storage = new MemoryStorage();

        const result = processImportedDataToStorage(
            {
                events: [tEvent('t-only')],
                labResults: [tLab('t-lab-only')],
                weight: 75,
            },
            context(
                storage,
                'transfem',
                active({
                    events: [event('tf-old')],
                    labResults: [lab('tf-lab-old')],
                }),
            ),
            { now: NOW },
        );

        // The v1 file says nothing about transfem records. It must not be
        // treated as an authoritative empty set for the active mode.
        expect(result.events).toBeUndefined();
        expect(result.labResults).toBeUndefined();
        expect(result.weight).toBe(75);
        expect(readTombstonesFromStorage(storage, OWNER, 'transfem').events).toEqual({});
        expect(readTombstonesFromStorage(storage, OWNER, 'transfem').labResults).toEqual({});

        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'events'))!))).toEqual(['t-only']);
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'lab-results'))!))).toEqual(['t-lab-only']);
    });

    it('refuses a flat v1 file whose only event is invalid', () => {
        const storage = new MemoryStorage();
        seedMode(storage, 'transfem', { events: [event('keep-me')] });

        expect(() =>
            processImportedDataToStorage(
                { events: [{ nonsense: true }], weight: 80 },
                context(storage, 'transfem', active({ events: [event('keep-me')] })),
                { now: NOW },
            ),
        ).toThrow(/Missing id|No valid entries/);

        expect(ids(JSON.parse(storage.getItem(key('transfem', 'events'))!))).toEqual(['keep-me']);
        expect(readTombstonesFromStorage(storage, OWNER, 'transfem').events).toEqual({});
    });

    it('imports a bare v1 event array', () => {
        const storage = new MemoryStorage();
        const result = processImportedDataToStorage([event('bare')], context(storage, 'transfem'), { now: NOW });
        expect(ids(result.events!)).toEqual(['bare']);
    });

    it('merges v2 by id, adds only new records, clears tombstones, and is idempotent', () => {
        const storage = new MemoryStorage();
        seedMode(storage, 'transmasc', {
            events: [tEvent('tm-old')],
            'lab-results': [tLab('tml-old')],
            'dose-templates': [template('tmt-old', { ester: Ester.TE })],
        });
        seedTombstones(storage, 'transmasc', {
            ...emptyTombstones(),
            events: { 'tm-old': 1, 'tm-new': 1 },
            labResults: { 'tml-old': 1, 'tml-new': 1 },
            doseTemplates: { 'tmt-old': 1, 'tmt-new': 1 },
        });

        const payload = {
            meta: { version: 2, exportedAt: '2030-01-01T00:00:00.000Z' },
            mode: 'transfem',
            weight: 80,
            modes: {
                transfem: {
                    events: [event('a'), event('b')],
                    labResults: [lab('l1'), lab('l2')],
                    doseTemplates: [template('t1'), template('t2')],
                },
                transmasc: {
                    events: [tEvent('tm-old'), tEvent('tm-new')],
                    labResults: [tLab('tml-old'), tLab('tml-new')],
                    doseTemplates: [template('tmt-old', { ester: Ester.TE }), template('tmt-new', { ester: Ester.TE })],
                },
            },
        };

        const firstActive = active({
            events: [event('a')],
            labResults: [lab('l1')],
            doseTemplates: [template('t1')],
            weight: 70,
        });
        const merged = mergeImportedDataToStorage(payload, context(storage, 'transfem', firstActive), { now: NOW });

        expect(ids(merged.events)).toEqual(['b']);
        expect(ids(merged.labResults)).toEqual(['l2']);
        expect(ids(merged.doseTemplates)).toEqual(['t2']);
        expect(merged.weight).toBe(80);
        // 1 other-mode event + 1 other-mode lab + 3 active records. The other
        // mode's template is restored but was historically not counted.
        expect(merged.mergedCount).toBe(5);

        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'events'))!))).toEqual(['tm-old', 'tm-new']);
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'lab-results'))!))).toEqual(['tml-old', 'tml-new']);
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'dose-templates'))!))).toEqual(['tmt-old', 'tmt-new']);
        expect(ids(JSON.parse(storage.getItem(key('transfem', 'events'))!))).toEqual(['a', 'b']);
        expect(ids(JSON.parse(storage.getItem(key('transfem', 'lab-results'))!))).toEqual(['l1', 'l2']);
        expect(ids(JSON.parse(storage.getItem(key('transfem', 'dose-templates'))!))).toEqual(['t1', 't2']);
        const tmTombstones = readTombstonesFromStorage(storage, OWNER, 'transmasc');
        expect(tmTombstones.events).toEqual({});
        expect(tmTombstones.labResults).toEqual({});
        expect(tmTombstones.doseTemplates).toEqual({});

        const afterFirst = storage.snapshot();
        const secondActive = active({
            events: [event('a'), event('b')],
            labResults: [lab('l1'), lab('l2')],
            doseTemplates: [template('t1'), template('t2')],
            weight: 80,
        });
        const mergedAgain = mergeImportedDataToStorage(payload, context(storage, 'transfem', secondActive), {
            now: NOW,
        });
        expect(mergedAgain.mergedCount).toBe(0);
        expect(mergedAgain.events).toEqual([]);
        expect(mergedAgain.labResults).toEqual([]);
        expect(mergedAgain.doseTemplates).toEqual([]);
        expect(mergedAgain.weight).toBeUndefined();
        expect(storage.snapshot()).toBe(afterFirst);
    });

    it('merges a v1 flat payload by id and routes cross-mode records', () => {
        const storage = new MemoryStorage();
        const firstActive = active({ events: [event('a')] });
        const merged = mergeImportedDataToStorage(
            {
                events: [event('a'), event('b'), tEvent('t-new')],
                labResults: [lab('e2-lab'), tLab('t-lab')],
                weight: 80,
            },
            context(storage, 'transfem', firstActive),
            { now: NOW },
        );

        expect(ids(merged.events)).toEqual(['b']);
        expect(ids(merged.labResults)).toEqual(['e2-lab']);
        expect(merged.mergedCount).toBe(4); // b + e2-lab + t-new + t-lab
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'events'))!))).toEqual(['t-new']);
        expect(ids(JSON.parse(storage.getItem(key('transmasc', 'lab-results'))!))).toEqual(['t-lab']);

        const afterFirst = storage.snapshot();
        const secondActive = active({ events: [event('a'), event('b')], labResults: [lab('e2-lab')], weight: 80 });
        const mergedAgain = mergeImportedDataToStorage(
            {
                events: [event('a'), event('b'), tEvent('t-new')],
                labResults: [lab('e2-lab'), tLab('t-lab')],
                weight: 80,
            },
            context(storage, 'transfem', secondActive),
            { now: NOW },
        );
        expect(mergedAgain.mergedCount).toBe(0);
        expect(storage.snapshot()).toBe(afterFirst);
    });

    it('rejects duplicate ids instead of importing ambiguous records', () => {
        const storage = new MemoryStorage();
        const before = storage.snapshot();
        const duplicated = event('dup');

        expect(() =>
            processImportedDataToStorage(
                { modes: { transfem: { events: [duplicated, duplicated] } } },
                context(storage, 'transfem'),
                { now: NOW },
            ),
        ).toThrow(/Duplicate id/);
        expect(storage.snapshot()).toBe(before);

        expect(() =>
            mergeImportedDataToStorage(
                { modes: { transfem: { events: [duplicated, duplicated] } } },
                context(storage, 'transfem'),
                { now: NOW },
            ),
        ).toThrow(/Duplicate id/);
        expect(storage.snapshot()).toBe(before);
    });

    it('rejects an unsupported backup version before writing', () => {
        const storage = new MemoryStorage();
        seedMode(storage, 'transfem', { events: [event('old')] });
        const before = storage.snapshot();

        expect(() =>
            processImportedDataToStorage(
                { meta: { version: 999 }, events: [event('new')] },
                context(storage, 'transfem', active({ events: [event('old')] })),
                { now: NOW },
            ),
        ).toThrow(/Unsupported backup version/);
        expect(storage.snapshot()).toBe(before);
    });

    it('rejects unknown lab units, unknown esters, and empty ids instead of coercing them', () => {
        const cases: { payload: Record<string, unknown>; error: RegExp }[] = [
            {
                payload: { modes: { transfem: { labResults: [lab('l', { unit: 'mg/dl' })] } } },
                error: /Invalid lab unit/,
            },
            {
                payload: { modes: { transfem: { events: [event('e', { ester: 'not-an-ester!' })] } } },
                error: /Invalid event ester/,
            },
            {
                payload: { modes: { transfem: { events: [event('   ')] } } },
                error: /Missing id/,
            },
        ];

        for (const { payload, error } of cases) {
            const storage = new MemoryStorage();
            const before = storage.snapshot();
            expect(() => processImportedDataToStorage(payload, context(storage, 'transfem'), { now: NOW })).toThrow(
                error,
            );
            expect(storage.snapshot()).toBe(before);
        }
    });

    it('rolls back every write when storage fails during a replace import', () => {
        const storage = new FailingStorage();
        seedMode(storage, 'transfem', { events: [event('tf-old')] });
        seedMode(storage, 'transmasc', { events: [tEvent('tm-old')] });
        seedTombstones(storage, 'transfem', { ...emptyTombstones(), events: { 'tf-old': 1 } });
        storage.failKey = key('transfem', 'events');
        const before = storage.snapshot();

        expect(() =>
            processImportedDataToStorage(
                {
                    meta: { version: 2 },
                    modes: {
                        transfem: { events: [event('tf-new')], labResults: [lab('tf-lab')] },
                        transmasc: { events: [tEvent('tm-new')] },
                    },
                },
                context(storage, 'transfem', active({ events: [event('tf-old')] })),
                { now: NOW },
            ),
        ).toThrow('QuotaExceededError');
        expect(storage.snapshot()).toBe(before);
    });

    it('rolls back every write when storage fails during a merge import', () => {
        const storage = new FailingStorage();
        seedMode(storage, 'transfem', { events: [event('tf-old')] });
        seedMode(storage, 'transmasc', { events: [tEvent('tm-old')] });
        seedTombstones(storage, 'transfem', { ...emptyTombstones(), events: { 'tf-old': 1 } });
        storage.failKey = key('transfem', 'events');
        const before = storage.snapshot();

        expect(() =>
            mergeImportedDataToStorage(
                {
                    meta: { version: 2 },
                    modes: {
                        transfem: { events: [event('tf-new')], labResults: [lab('tf-lab')] },
                        transmasc: { events: [tEvent('tm-new')] },
                    },
                },
                context(storage, 'transfem', active({ events: [event('tf-old')] })),
                { now: NOW },
            ),
        ).toThrow('QuotaExceededError');
        expect(storage.snapshot()).toBe(before);
    });

    it('rejects malformed and oversized input before any write; check mode never writes', () => {
        const storage = new MemoryStorage();
        seedMode(storage, 'transfem', { events: [event('old')] });
        seedTombstones(storage, 'transfem', { ...emptyTombstones(), events: { old: 1 } });
        const before = storage.snapshot();
        const ctx = context(storage, 'transfem', active({ events: [event('old')] }));

        expect(() => processImportedDataToStorage(null, ctx, { now: NOW })).toThrow('No valid entries');
        expect(storage.snapshot()).toBe(before);

        expect(() =>
            processImportedDataToStorage(
                { events: [{ id: 'bad', route: 'not-a-route', timeH: 1, doseMG: 1, ester: Ester.E2 }] },
                ctx,
                { now: NOW },
            ),
        ).toThrow(/Invalid event route/);
        expect(storage.snapshot()).toBe(before);

        const oversized = {
            modes: {
                transfem: { events: [event('ok')] },
                transmasc: {
                    events: Array.from({ length: 20_001 }, (_, index) => event(`x-${index}`)),
                },
            },
        };
        expect(() => processImportedDataToStorage(oversized, ctx, { now: NOW })).toThrow('Too many entries');
        expect(storage.snapshot()).toBe(before);

        // The confirmation path may validate, but must not write.
        expect(() => processImportedDataToStorage(oversized, ctx, { check: true, now: NOW })).toThrow(
            'Too many entries',
        );
        expect(
            processImportedDataToStorage(
                {
                    modes: {
                        transfem: { events: [event('new')] },
                        transmasc: { events: [tEvent('tm-new')] },
                    },
                },
                ctx,
                { check: true, now: NOW },
            ),
        ).toEqual({});
        expect(storage.snapshot()).toBe(before);
    });

    it('ignores credential fields and leaves seeded credentials untouched', () => {
        const credentials = {
            auth_token: 'synthetic-token',
            auth_user: 'synthetic-user',
            weak_password: 'synthetic-password',
            login_device_passes: 'synthetic-passes',
            enc_key: 'synthetic-key',
        };
        const storage = new MemoryStorage();
        for (const [name, value] of Object.entries(credentials)) storage.setItem(name, value);

        const result = processImportedDataToStorage(
            {
                ...credentials,
                events: [{ ...event('e1'), auth_token: 'record-level-secret' }],
                labResults: [lab('l1')],
                doseTemplates: [template('t1')],
            },
            context(storage, 'transfem'),
            { now: NOW },
        );

        expect(result.events).toHaveLength(1);
        expect(result.events![0]).not.toHaveProperty('auth_token');
        expect(result.events![0].id).toBe('e1');
        for (const [name, value] of Object.entries(credentials)) {
            expect(storage.getItem(name)).toBe(value);
        }
        const keys = [...storage.map.keys()];
        expect(keys).toEqual(expect.arrayContaining(Object.keys(credentials)));
        expect(keys.filter(name => !name.startsWith('hrt-')).sort()).toEqual(Object.keys(credentials).sort());
    });

    it('ignores unknown top-level and unknown record fields, and unknown modes', () => {
        const storage = new MemoryStorage();
        const result = processImportedDataToStorage(
            {
                meta: { version: 2, exportedAt: 'synthetic' },
                futureCriticalField: { anything: true },
                modes: {
                    transfem: { events: [{ ...event('known'), mystery: 'drop-me' }] },
                    other: { events: [event('not-a-mode')] },
                },
            },
            context(storage, 'transfem'),
            { now: NOW },
        );

        expect(ids(result.events!)).toEqual(['known']);
        expect(result.events![0]).not.toHaveProperty('mystery');
        expect(ids(JSON.parse(storage.getItem(key('transfem', 'events'))!))).toEqual(['known']);
        expect(storage.getItem('hrt-usynthetic-user-other-events')).toBeNull();
    });

    it('treats empty and missing arrays differently on replace, and as no-ops on merge', () => {
        const storage = new MemoryStorage();
        seedMode(storage, 'transfem', {
            events: [event('old-event')],
            'lab-results': [lab('old-lab')],
        });

        const replaced = processImportedDataToStorage(
            {
                modes: {
                    transfem: {
                        // Present empty: clears events.
                        events: [],
                        // labResults absent: leaves labs alone.
                    },
                },
                weight: 80,
            },
            context(storage, 'transfem', active({ events: [event('old-event')], labResults: [lab('old-lab')] })),
            { now: NOW },
        );
        expect(replaced.events).toEqual([]);
        expect(replaced.labResults).toBeUndefined();
        expect(readTombstonesFromStorage(storage, OWNER, 'transfem').events).toEqual({ 'old-event': NOW });
        expect(readTombstonesFromStorage(storage, OWNER, 'transfem').labResults).toEqual({});

        const mergeStorage = new MemoryStorage();
        seedMode(mergeStorage, 'transfem', { events: [event('old-event')] });
        const merged = mergeImportedDataToStorage(
            { modes: { transfem: { events: [] } }, weight: 80 },
            context(mergeStorage, 'transfem', active({ events: [event('old-event')] })),
            { now: NOW },
        );
        expect(merged.events).toEqual([]);
        expect(merged.mergedCount).toBe(0);
        expect(merged.weight).toBe(80);
        expect(ids(JSON.parse(mergeStorage.getItem(key('transfem', 'events'))!))).toEqual(['old-event']);
        expect(readTombstonesFromStorage(mergeStorage, OWNER, 'transfem').events).toEqual({});
    });

    it('refuses to replace the active mode when every imported record is invalid', () => {
        const storage = new MemoryStorage();
        seedMode(storage, 'transfem', {
            events: [event('keep-me')],
            'lab-results': [lab('keep-lab')],
        });

        expect(() =>
            processImportedDataToStorage(
                {
                    modes: {
                        transfem: {
                            events: [{ nonsense: true }],
                            labResults: [{ nonsense: true }],
                        },
                        // Without this, the import is empty and the existing
                        // "No valid entries" guard already refuses it.
                        transmasc: { events: [tEvent('other-mode')] },
                    },
                    weight: 80,
                },
                context(storage, 'transfem', active({ events: [event('keep-me')], labResults: [lab('keep-lab')] })),
                { now: NOW },
            ),
        ).toThrow(/Missing id|No valid entries/);

        expect(ids(JSON.parse(storage.getItem(key('transfem', 'events'))!))).toEqual(['keep-me']);
        expect(ids(JSON.parse(storage.getItem(key('transfem', 'lab-results'))!))).toEqual(['keep-lab']);
        expect(readTombstonesFromStorage(storage, OWNER, 'transfem').events).toEqual({});
    });

    it('refuses a v2 active array with any invalid record', () => {
        const storage = new MemoryStorage();
        seedMode(storage, 'transfem', { events: [event('keep-me')] });

        expect(() =>
            processImportedDataToStorage(
                {
                    modes: {
                        transfem: { events: [event('new-valid'), { nonsense: true }] },
                        transmasc: { events: [tEvent('other-mode')] },
                    },
                    weight: 80,
                },
                context(storage, 'transfem', active({ events: [event('keep-me')] })),
                { now: NOW },
            ),
        ).toThrow(/Missing id|No valid entries/);

        expect(ids(JSON.parse(storage.getItem(key('transfem', 'events'))!))).toEqual(['keep-me']);
        expect(readTombstonesFromStorage(storage, OWNER, 'transfem').events).toEqual({});
    });

    it('does not emit an out-of-range imported dose', () => {
        // Sanity check that the L2 harness is exercising the real sanitizer.
        const result = processImportedDataToStorage(
            [{ ...event('clamped'), doseMG: 999_999 }],
            context(new MemoryStorage(), 'transfem'),
        );
        expect(result.events![0].doseMG).toBe(DOSE_MG_MAX);
    });
});

describe('plan and model values in an ordinary import', () => {
    it('restores plan, model settings, and an explicit PK clear on replace', () => {
        const storage = new MemoryStorage();
        const plan = [planItem('p1'), planItem('p2', { everyDays: 3.5 })];
        const modelSettings = {
            calibrationMethod: 'ekf' as const,
            calibrationHistoryMode: 'forward' as const,
            ageBeta: true,
        };

        const result = processImportedDataToStorage(
            {
                meta: { version: 2 },
                modes: {
                    transfem: { plan, planUpdatedAt: 1_700_000_000_000 },
                    transmasc: {
                        plan: [planItem('tm-plan', { route: Route.injection, ester: Ester.TE })],
                        planUpdatedAt: 1_700_000_000_050,
                    },
                },
                pkParams: null,
                pkParamsUpdatedAt: 1_700_000_000_100,
                modelSettings,
                modelSettingsUpdatedAt: 1_700_000_000_200,
            },
            context(storage, 'transfem'),
            { now: NOW },
        );

        expect(result.plan).toEqual(plan);
        expect(JSON.parse(storage.getItem(key('transfem', 'plan'))!)).toEqual(plan);
        expect(storage.getItem(key('transfem', 'plan-at'))).toBe('1700000000000');

        expect(JSON.parse(storage.getItem(key('transmasc', 'plan'))!)).toHaveLength(1);
        expect(storage.getItem(key('transmasc', 'plan-at'))).toBe('1700000000050');

        expect(result.pkParams).toBeNull();
        expect(storage.getItem(nsFor(OWNER, 'pk-params'))).toBeNull();
        expect(storage.getItem(nsFor(OWNER, 'pk-params-at'))).toBe('1700000000100');

        expect(result.modelSettings).toEqual(modelSettings);
        expect(storage.getItem(nsFor(OWNER, 'cal-method'))).toBe('ekf');
        expect(storage.getItem(nsFor(OWNER, 'cal-history-mode'))).toBe('forward');
        expect(storage.getItem(nsFor(OWNER, 'age-beta'))).toBe('true');
        expect(storage.getItem(nsFor(OWNER, 'model-settings-at'))).toBe('1700000000200');
    });

    it('merges plans and scalars by timestamp, so a newer lower weight and PK clear win', () => {
        const storage = new MemoryStorage();
        storage.setItem(key('transfem', 'plan'), JSON.stringify([planItem('old-plan')]));
        storage.setItem(key('transfem', 'plan-at'), '1000');
        storage.setItem(nsFor(OWNER, 'weight'), '80');
        storage.setItem(nsFor(OWNER, 'weight-at'), '1000');
        storage.setItem(nsFor(OWNER, 'pk-params'), JSON.stringify({ e2_kClear: 0.3 }));
        storage.setItem(nsFor(OWNER, 'pk-params-at'), '1000');
        storage.setItem(nsFor(OWNER, 'cal-method'), 'mipd');
        storage.setItem(nsFor(OWNER, 'cal-history-mode'), 'retrospective');
        storage.setItem(nsFor(OWNER, 'age-beta'), 'false');
        storage.setItem(nsFor(OWNER, 'model-settings-at'), '1000');

        const incomingPlan = [planItem('new-plan')];
        const modelSettings = {
            calibrationMethod: 'bayes' as const,
            calibrationHistoryMode: 'retrospective' as const,
            ageBeta: true,
        };
        const result = mergeImportedDataToStorage(
            {
                modes: { transfem: { plan: incomingPlan, planUpdatedAt: 2000 } },
                weight: 70,
                weightUpdatedAt: 2000,
                pkParams: null,
                pkParamsUpdatedAt: 2000,
                modelSettings,
                modelSettingsUpdatedAt: 2000,
            },
            context(storage, 'transfem', active({ weight: 80 })),
            { now: NOW },
        );

        expect(result.plan).toEqual(incomingPlan);
        expect(result.weight).toBe(70);
        expect(result.pkParams).toBeNull();
        expect(result.modelSettings).toEqual(modelSettings);

        expect(JSON.parse(storage.getItem(key('transfem', 'plan'))!)).toEqual(incomingPlan);
        expect(storage.getItem(key('transfem', 'plan-at'))).toBe('2000');
        expect(storage.getItem(nsFor(OWNER, 'weight'))).toBe('70');
        expect(storage.getItem(nsFor(OWNER, 'weight-at'))).toBe('2000');
        expect(storage.getItem(nsFor(OWNER, 'pk-params'))).toBeNull();
        expect(storage.getItem(nsFor(OWNER, 'pk-params-at'))).toBe('2000');
        expect(storage.getItem(nsFor(OWNER, 'cal-method'))).toBe('bayes');
        expect(storage.getItem(nsFor(OWNER, 'model-settings-at'))).toBe('2000');
    });

    it('does not let an older merge overwrite a newer plan or scalar', () => {
        const storage = new MemoryStorage();
        storage.setItem(key('transfem', 'plan'), JSON.stringify([planItem('current-plan')]));
        storage.setItem(key('transfem', 'plan-at'), '2000');
        storage.setItem(nsFor(OWNER, 'weight'), '80');
        storage.setItem(nsFor(OWNER, 'weight-at'), '2000');
        storage.setItem(nsFor(OWNER, 'pk-params'), JSON.stringify({ e2_kClear: 0.3 }));
        storage.setItem(nsFor(OWNER, 'pk-params-at'), '2000');

        const result = mergeImportedDataToStorage(
            {
                modes: { transfem: { plan: [planItem('stale-plan')], planUpdatedAt: 1000 } },
                weight: 60,
                weightUpdatedAt: 1000,
                pkParams: null,
                pkParamsUpdatedAt: 1000,
            },
            context(storage, 'transfem', active({ weight: 80 })),
            { now: NOW },
        );

        expect(result.plan).toBeUndefined();
        expect(result.weight).toBeUndefined();
        expect(result.pkParams).toBeUndefined();
        expect(JSON.parse(storage.getItem(key('transfem', 'plan'))!)[0].id).toBe('current-plan');
        expect(storage.getItem(key('transfem', 'plan-at'))).toBe('2000');
        expect(storage.getItem(nsFor(OWNER, 'weight'))).toBe('80');
        expect(storage.getItem(nsFor(OWNER, 'pk-params'))).not.toBeNull();
    });
});

describe('the flat copy in a v2 export', () => {
    // A v2 export carries the active mode twice: under modes.<mode> and again
    // at the top level for readers that predate `modes`.
    const exported = () => {
        const storage = new MemoryStorage();
        const records = active({
            events: [event('ev-1'), event('ev-2')],
            labResults: [lab('lab-1')],
            doseTemplates: [template('tpl-1')],
        });
        seedMode(storage, 'transfem', {
            events: records.events,
            'lab-results': records.labResults,
            'dose-templates': records.doseTemplates,
        });
        const payload = buildExportPayloadFromStorage(storage, OWNER, 'transfem', { ...records, pkParams: null });
        return JSON.parse(JSON.stringify(payload));
    };

    it('is written alongside modes', () => {
        const payload = exported();
        expect(payload.events).toEqual(payload.modes.transfem.events);
        expect(payload.labResults).toEqual(payload.modes.transfem.labResults);
        expect(payload.doseTemplates).toEqual(payload.modes.transfem.doseTemplates);
    });

    it('is not read again when importing the file over the records', () => {
        const result = processImportedDataToStorage(exported(), context(new MemoryStorage(), 'transfem'), {
            now: NOW,
        });
        expect(ids(result.events!)).toEqual(['ev-1', 'ev-2']);
        expect(ids(result.labResults!)).toEqual(['lab-1']);
        expect(ids(result.doseTemplates!)).toEqual(['tpl-1']);
    });

    it('is not read again when merging the file, on an empty device or the same one', () => {
        const fresh = mergeImportedDataToStorage(exported(), context(new MemoryStorage(), 'transfem'), { now: NOW });
        expect(ids(fresh.events)).toEqual(['ev-1', 'ev-2']);
        expect(ids(fresh.labResults)).toEqual(['lab-1']);
        expect(ids(fresh.doseTemplates)).toEqual(['tpl-1']);

        const payload = exported();
        const same = mergeImportedDataToStorage(
            payload,
            context(
                new MemoryStorage(),
                'transfem',
                active({
                    events: payload.modes.transfem.events,
                    labResults: payload.modes.transfem.labResults,
                    doseTemplates: payload.modes.transfem.doseTemplates,
                }),
            ),
            { now: NOW },
        );
        expect(same.events).toEqual([]);
        expect(same.labResults).toEqual([]);
        expect(same.doseTemplates).toEqual([]);
    });

    it('cannot add a record of its own: only modes is read when both are present', () => {
        const payload = exported();
        payload.events.push(event('flat-only'));
        const result = processImportedDataToStorage(payload, context(new MemoryStorage(), 'transfem'), { now: NOW });
        expect(ids(result.events!)).toEqual(['ev-1', 'ev-2']);
    });
});

describe('float tails on stored doses', () => {
    it('imports 12.499934062706513 mg CPA as 12.5 and keeps an exact dose as typed', () => {
        const result = processImportedDataToStorage(
            {
                events: [
                    event('cpa', { route: Route.oral, ester: Ester.CPA, doseMG: 12.499934062706513 }),
                    event('patch', { route: Route.patchApply, doseMG: 0.0375 }),
                ],
                doseTemplates: [template('tpl', { ester: Ester.CPA, doseMG: 12.499934062706513 })],
            },
            context(new MemoryStorage(), 'transfem'),
            { now: NOW },
        );
        expect(result.events!.map(e => e.doseMG)).toEqual([12.5, 0.0375]);
        expect(result.doseTemplates![0].doseMG).toBe(12.5);
    });
});
