import { describe, expect, it } from 'vitest';
import { mergeSyncStates, normalizeSyncState, TOMBSTONE_TTL_MS } from '../src/utils/syncMerge';
import type { SyncState } from '../src/utils/syncMerge';

const NOW = TOMBSTONE_TTL_MS + 10_000;

const event = (id: string, updatedAt: number, overrides: Record<string, unknown> = {}) => ({
    id,
    route: 'injection',
    ester: 'EV',
    doseMG: 4,
    timeH: 100,
    extras: {},
    updatedAt,
    ...overrides,
});

const withEvent = (id: string, updatedAt: number, overrides: Record<string, unknown> = {}): SyncState =>
    normalizeSyncState({
        modes: {
            transfem: {
                events: [event(id, updatedAt, overrides)],
                labResults: [],
                doseTemplates: [],
                deletions: { events: {}, labResults: {}, doseTemplates: {} },
            },
        },
    });

const withDeletion = (id: string, at: number): SyncState =>
    normalizeSyncState({
        modes: {
            transfem: {
                events: [],
                labResults: [],
                doseTemplates: [],
                deletions: { events: { [id]: at }, labResults: {}, doseTemplates: {} },
            },
        },
    });

describe('sync tombstone merge', () => {
    it('keeps a remote record newer than a local tombstone and clears the tombstone', () => {
        const result = mergeSyncStates(withDeletion('e1', NOW - 1000), withEvent('e1', NOW - 500), NOW);
        expect(result.merged.modes.transfem.events.map(item => item.id)).toEqual(['e1']);
        expect(Object.hasOwn(result.merged.modes.transfem.deletions.events, 'e1')).toBe(false);
        expect(result.localChanged).toBe(true);
        expect(result.remoteStale).toBe(false);
    });

    it('keeps a local record newer than a remote tombstone and clears the tombstone', () => {
        const result = mergeSyncStates(withEvent('e1', NOW - 500), withDeletion('e1', NOW - 1000), NOW);
        expect(result.merged.modes.transfem.events.map(item => item.id)).toEqual(['e1']);
        expect(Object.hasOwn(result.merged.modes.transfem.deletions.events, 'e1')).toBe(false);
        expect(result.localChanged).toBe(false);
        expect(result.remoteStale).toBe(true);
    });

    it('lets a tombstone at least as new as the record win', () => {
        for (const [recordAt, tombstoneAt] of [
            [NOW - 500, NOW - 500],
            [NOW - 501, NOW - 500],
        ]) {
            for (const [local, remote] of [
                [withEvent('e1', recordAt), withDeletion('e1', tombstoneAt)],
                [withDeletion('e1', tombstoneAt), withEvent('e1', recordAt)],
            ]) {
                const result = mergeSyncStates(local, remote, NOW);
                expect(result.merged.modes.transfem.events).toEqual([]);
                expect(Object.hasOwn(result.merged.modes.transfem.deletions.events, 'e1')).toBe(true);
            }
        }
    });

    it('drops expired tombstones before deciding whether to keep an older record', () => {
        const tombstoneAt = NOW - TOMBSTONE_TTL_MS;
        const recordAt = tombstoneAt - 1;
        for (const [local, remote] of [
            [withDeletion('e1', tombstoneAt), withEvent('e1', recordAt)],
            [withEvent('e1', recordAt), withDeletion('e1', tombstoneAt)],
        ]) {
            const result = mergeSyncStates(local, remote, NOW);
            expect(result.merged.modes.transfem.events.map(item => item.id)).toEqual(['e1']);
            expect(Object.hasOwn(result.merged.modes.transfem.deletions.events, 'e1')).toBe(false);
        }
    });

    it('keeps the tombstone when the newer record would be dropped as invalid', () => {
        for (const overrides of [{ route: 'not-a-route' }, { timeH: -1 }]) {
            for (const [local, remote] of [
                [withDeletion('e1', NOW - 1000), withEvent('e1', NOW - 500, overrides)],
                [withEvent('e1', NOW - 500, overrides), withDeletion('e1', NOW - 1000)],
            ]) {
                const result = mergeSyncStates(local, remote, NOW);
                expect(result.merged.modes.transfem.events).toEqual([]);
                expect(result.merged.modes.transfem.deletions.events.e1).toBe(NOW - 1000);
            }
        }
    });

    it('keeps the tombstone when an invalid copy beats a valid one', () => {
        const local = withEvent('e1', NOW - 800);
        local.modes.transfem.deletions.events.e1 = NOW - 1000;
        const result = mergeSyncStates(local, withEvent('e1', NOW - 500, { timeH: -1 }), NOW);
        expect(result.merged.modes.transfem.events).toEqual([]);
        expect(result.merged.modes.transfem.deletions.events.e1).toBe(NOW - 1000);
    });
});
