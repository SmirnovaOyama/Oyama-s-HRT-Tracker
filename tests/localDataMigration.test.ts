import { describe, expect, it } from 'vitest';
import { DEFAULT_PK_PARAMS, Ester, Route } from '../src/domain';
import { modeKeyFor, nsFor } from '../src/utils/backupState';
import {
    buildSyncStateFromStorage,
    mergeLocalDataIntoAccount,
    summarizeLocalData,
} from '../src/utils/localDataMigration';
import { MemoryStorage } from './memoryStorage';

const LOCAL = 'local';
const ACCOUNT = '42';

const event = (id: string, timeH = 500000, doseMG = 2) => ({
    id,
    route: Route.sublingual,
    timeH,
    doseMG,
    ester: Ester.E2,
    extras: {},
    updatedAt: 100,
});

const lab = (id: string, timeH = 500001) => ({
    id,
    timeH,
    concValue: 200,
    unit: 'pg/ml',
    updatedAt: 100,
});

const template = (id: string) => ({
    id,
    name: 'Template',
    route: Route.sublingual,
    ester: Ester.E2,
    doseMG: 2,
    extras: {},
    createdAt: 1,
    updatedAt: 100,
});

const planItem = (id: string, doseMG = 2) => ({
    id,
    route: Route.sublingual,
    ester: Ester.E2,
    doseMG,
    extras: {},
    everyDays: 1,
    timesPerDay: 1,
});

const quickDose = (id: string, value = 2) => ({
    id,
    route: Route.sublingual,
    ester: Ester.E2,
    value,
    createdAt: 1,
});

const supply = (id: string, count = 2) => ({
    id,
    route: Route.injection,
    ester: Ester.E2,
    pack: { kind: 'vial', ml: 5, mgPerMl: 40 },
    count,
    startedAt: 1,
});

const setEvents = (storage: MemoryStorage, owner: string, mode: 'transfem' | 'transmasc', events: unknown[]) =>
    storage.setItem(modeKeyFor(owner, mode, 'events'), JSON.stringify(events));

const setTombstones = (
    storage: MemoryStorage,
    owner: string,
    mode: 'transfem' | 'transmasc',
    events: Record<string, number>,
) =>
    storage.setItem(
        modeKeyFor(owner, mode, 'deletions'),
        JSON.stringify({ events, labResults: {}, doseTemplates: {} }),
    );

describe('summarizeLocalData', () => {
    it('counts both modes, local-only records and shared values', () => {
        const storage = new MemoryStorage();
        setEvents(storage, LOCAL, 'transfem', [event('e1'), event('e2')]);
        setEvents(storage, LOCAL, 'transmasc', [event('m1')]);
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'lab-results'), JSON.stringify([lab('l1')]));
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'dose-templates'), JSON.stringify([template('t1')]));
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'quick-doses'), JSON.stringify([quickDose('q1')]));
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'supplies'), JSON.stringify([supply('s1')]));
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'plan'), JSON.stringify([planItem('p1')]));
        storage.setItem(nsFor(LOCAL, 'weight'), '64');
        storage.setItem(nsFor(LOCAL, 'weight-at'), '123');
        storage.setItem(nsFor(LOCAL, 'birth-year'), '1995');
        storage.setItem(nsFor(LOCAL, 'birth-year-at'), '123');
        storage.setItem(nsFor(LOCAL, 'pk-params'), JSON.stringify(DEFAULT_PK_PARAMS));
        storage.setItem(nsFor(LOCAL, 'pk-params-at'), '123');
        storage.setItem(nsFor(LOCAL, 'cal-method'), 'ekf');

        const summary = summarizeLocalData(storage);
        expect(summary.events).toBe(3);
        expect(summary.labResults).toBe(1);
        expect(summary.doseTemplates).toBe(1);
        expect(summary.quickDoses).toBe(1);
        expect(summary.supplies).toBe(1);
        expect(summary.plan).toBe(1);
        expect(summary.hasWeight).toBe(true);
        expect(summary.hasBirthYear).toBe(true);
        expect(summary.hasPkParams).toBe(true);
        expect(summary.hasModelSettings).toBe(true);
        expect(summary.totalItems).toBe(12);
        expect(summary.hasAnything).toBe(true);
        expect(summary.firstEventAt).toBe(500000 * 3600000);
    });

    it('does not count the default 70 kg as a signed-out record', () => {
        const storage = new MemoryStorage();
        storage.setItem(nsFor(LOCAL, 'weight'), '70');
        expect(summarizeLocalData(storage).hasAnything).toBe(false);
    });
});

describe('buildSyncStateFromStorage', () => {
    it('preserves an explicit null birth year and PK overrides', () => {
        const storage = new MemoryStorage();
        storage.setItem(nsFor(ACCOUNT, 'birth-year'), 'null');
        storage.setItem(nsFor(ACCOUNT, 'birth-year-at'), '123');
        storage.setItem(nsFor(ACCOUNT, 'pk-params'), 'null');
        storage.setItem(nsFor(ACCOUNT, 'pk-params-at'), '123');

        const state = buildSyncStateFromStorage(storage, ACCOUNT);
        expect(state.birthYear).toBeNull();
        expect(state.birthYearUpdatedAt).toBe(123);
        expect(state.pkParams).toBeNull();
        expect(state.pkParamsUpdatedAt).toBe(123);
    });
});

describe('mergeLocalDataIntoAccount', () => {
    it('unions records, keeps the account version of a duplicate, and keeps the signed-out copy', () => {
        const storage = new MemoryStorage();
        setEvents(storage, LOCAL, 'transfem', [event('e1'), event('same', 500002, 2), event('tomb')]);
        setEvents(storage, LOCAL, 'transmasc', [event('m1')]);
        setEvents(storage, ACCOUNT, 'transfem', [event('a1'), event('same', 500003, 5)]);
        setTombstones(storage, ACCOUNT, 'transfem', { tomb: Date.now() - 1000 });
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'lab-results'), JSON.stringify([lab('l1')]));
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'dose-templates'), JSON.stringify([template('t1')]));
        const localBefore = new Map([...storage.map].filter(([key]) => !key.startsWith('hrt-u')));

        const result = mergeLocalDataIntoAccount(storage, ACCOUNT, 'transfem');
        expect(result).not.toBeNull();
        expect(result?.totalAdded).toBe(4);

        const accountEvents = JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transfem', 'events')) ?? '[]');
        expect(accountEvents.map((e: { id: string }) => e.id).sort()).toEqual(['a1', 'e1', 'same']);
        expect(accountEvents.find((e: { id: string }) => e.id === 'same').doseMG).toBe(5);
        const transmascEvents = JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transmasc', 'events')) ?? '[]');
        expect(transmascEvents.map((e: { id: string }) => e.id)).toEqual(['m1']);
        expect(JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transfem', 'lab-results')) ?? '[]')).toHaveLength(1);
        expect(JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transfem', 'dose-templates')) ?? '[]')).toHaveLength(1);

        // The signed-out namespace is evidence, not a migration source to empty.
        for (const [key, value] of localBefore) {
            expect(storage.getItem(key)).toBe(value);
        }
    });

    it('does not import signed-out tombstones and respects account tombstones', () => {
        const storage = new MemoryStorage();
        const stamp = Date.now() - 1000;
        setEvents(storage, LOCAL, 'transfem', [event('e1'), event('deleted-locally')]);
        setTombstones(storage, LOCAL, 'transfem', { 'deleted-locally': stamp });
        setEvents(storage, ACCOUNT, 'transfem', [event('a1')]);
        setTombstones(storage, ACCOUNT, 'transfem', { e1: stamp });

        const result = mergeLocalDataIntoAccount(storage, ACCOUNT, 'transfem');
        expect(result?.totalAdded).toBe(0);
        expect(JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transfem', 'events')) ?? '[]')).toHaveLength(1);
        const deletions = JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transfem', 'deletions')) ?? '{}');
        expect(deletions.events).toHaveProperty('e1');
        expect(deletions.events).not.toHaveProperty('deleted-locally');
    });

    it('imports plans and local-only quick doses and supplies', () => {
        const storage = new MemoryStorage();
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'plan'), JSON.stringify([planItem('p1')]));
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'plan-at'), '123');
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'quick-doses'), JSON.stringify([quickDose('q1')]));
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'supplies'), JSON.stringify([supply('s1')]));

        const result = mergeLocalDataIntoAccount(storage, ACCOUNT, 'transfem');
        expect(result?.added.plan).toBe(1);
        expect(result?.added.quickDoses).toBe(1);
        expect(result?.added.supplies).toBe(1);
        expect(result?.quickDoses.map(q => q.id)).toEqual(['q1']);
        expect(result?.supplies.map(s => s.id)).toEqual(['s1']);
        expect(JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transfem', 'plan')) ?? '[]')).toHaveLength(1);
        expect(JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transfem', 'quick-doses')) ?? '[]')).toHaveLength(1);
        expect(JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transfem', 'supplies')) ?? '[]')).toHaveLength(1);
    });

    it('counts a signed-out plan that belongs to the inactive mode', () => {
        const storage = new MemoryStorage();
        storage.setItem(modeKeyFor(LOCAL, 'transmasc', 'plan'), JSON.stringify([planItem('m1')]));
        storage.setItem(modeKeyFor(LOCAL, 'transmasc', 'plan-at'), '123');

        const result = mergeLocalDataIntoAccount(storage, ACCOUNT, 'transfem');

        expect(result?.added.plan).toBe(1);
        expect(result?.totalAdded).toBe(1);
        expect(JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transmasc', 'plan')) ?? '[]')).toHaveLength(1);
    });

    it('does not overwrite a plan or quick dose the account already has', () => {
        const storage = new MemoryStorage();
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'plan'), JSON.stringify([planItem('local-plan', 2)]));
        storage.setItem(modeKeyFor(ACCOUNT, 'transfem', 'plan'), JSON.stringify([planItem('account-plan', 5)]));
        storage.setItem(modeKeyFor(LOCAL, 'transfem', 'quick-doses'), JSON.stringify([quickDose('same', 2)]));
        storage.setItem(modeKeyFor(ACCOUNT, 'transfem', 'quick-doses'), JSON.stringify([quickDose('same', 5)]));

        const result = mergeLocalDataIntoAccount(storage, ACCOUNT, 'transfem');
        expect(result?.added.plan).toBe(0);
        expect(result?.quickDoses.find(q => q.id === 'same')?.value).toBe(5);
        expect(JSON.parse(storage.getItem(modeKeyFor(ACCOUNT, 'transfem', 'plan')) ?? '[]')[0].id).toBe('account-plan');
    });

    it('imports weight, birth year, PK overrides and model settings only when the account has none', () => {
        const storage = new MemoryStorage();
        storage.setItem(nsFor(LOCAL, 'weight'), '64');
        storage.setItem(nsFor(LOCAL, 'weight-at'), '123');
        storage.setItem(nsFor(LOCAL, 'birth-year'), '1995');
        storage.setItem(nsFor(LOCAL, 'birth-year-at'), '123');
        storage.setItem(nsFor(LOCAL, 'pk-params'), JSON.stringify({ ...DEFAULT_PK_PARAMS, e2_kClear: 0.42 }));
        storage.setItem(nsFor(LOCAL, 'pk-params-at'), '123');
        storage.setItem(nsFor(LOCAL, 'cal-method'), 'ekf');
        storage.setItem(nsFor(LOCAL, 'cal-history-mode'), 'forward');
        storage.setItem(nsFor(LOCAL, 'age-beta'), 'true');
        storage.setItem(nsFor(LOCAL, 'model-settings-at'), '123');

        // The fresh account's default 70 kg is not a choice and must lose.
        storage.setItem(nsFor(ACCOUNT, 'weight'), '70');

        const result = mergeLocalDataIntoAccount(storage, ACCOUNT, 'transfem');
        expect(result?.added.weight).toBe(true);
        expect(result?.added.birthYear).toBe(true);
        expect(result?.added.pkParams).toBe(true);
        expect(result?.added.modelSettings).toBe(true);
        expect(storage.getItem(nsFor(ACCOUNT, 'weight'))).toBe('64');
        expect(storage.getItem(nsFor(ACCOUNT, 'birth-year'))).toBe('1995');
        expect(JSON.parse(storage.getItem(nsFor(ACCOUNT, 'pk-params')) ?? '{}').e2_kClear).toBe(0.42);
        expect(storage.getItem(nsFor(ACCOUNT, 'cal-method'))).toBe('ekf');
    });

    it('leaves an account choice alone', () => {
        const storage = new MemoryStorage();
        storage.setItem(nsFor(LOCAL, 'weight'), '64');
        storage.setItem(nsFor(LOCAL, 'weight-at'), '123');
        storage.setItem(nsFor(ACCOUNT, 'weight'), '80');
        storage.setItem(nsFor(ACCOUNT, 'weight-at'), '456');
        storage.setItem(nsFor(ACCOUNT, 'birth-year'), '1990');
        storage.setItem(nsFor(ACCOUNT, 'birth-year-at'), '456');

        const result = mergeLocalDataIntoAccount(storage, ACCOUNT, 'transfem');
        expect(result?.added.weight).toBe(false);
        expect(result?.added.birthYear).toBe(false);
        expect(storage.getItem(nsFor(ACCOUNT, 'weight'))).toBe('80');
        expect(storage.getItem(nsFor(ACCOUNT, 'birth-year'))).toBe('1990');
    });

    it('returns null when there is nothing signed out to import', () => {
        const storage = new MemoryStorage();
        expect(mergeLocalDataIntoAccount(storage, ACCOUNT, 'transfem')).toBeNull();
    });
});
