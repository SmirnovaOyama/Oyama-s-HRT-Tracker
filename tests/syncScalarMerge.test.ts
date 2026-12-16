import { describe, expect, it } from 'vitest';
import { applySyncedStateToStorage, nsFor } from '../src/utils/backupState';
import { mergeSyncStates, normalizeSyncState } from '../src/utils/syncMerge';
import { MemoryStorage } from './memoryStorage';

// H-9: the untouched 70 kg default is not a measurement, and an explicit PK
// clear is a value, not a missing one.

describe('scalar sync merge', () => {
    it('keeps the cloud weight instead of the untouched 70 kg default', () => {
        const fresh = normalizeSyncState({ weight: 70 });
        const cloud = normalizeSyncState({ weight: 64 });

        expect(mergeSyncStates(fresh, cloud).merged.weight).toBe(64);
        expect(mergeSyncStates(cloud, fresh).merged.weight).toBe(64);
    });

    it('lets an explicitly cleared PK override survive an older cloud object', () => {
        const local = normalizeSyncState({ pkParams: null, pkParamsUpdatedAt: 5000 });
        const cloud = normalizeSyncState({ pkParams: { e2_kClear: 0.3 }, pkParamsUpdatedAt: 100 });

        const { merged, localChanged, remoteStale } = mergeSyncStates(local, cloud);
        expect(merged.pkParams).toBeNull();
        expect(merged.pkParamsUpdatedAt).toBe(5000);
        expect(localChanged).toBe(false);
        expect(remoteStale).toBe(true);

        const storage = new MemoryStorage();
        storage.setItem(nsFor('u1', 'pk-params'), JSON.stringify({ e2_kClear: 0.3 }));
        storage.setItem(nsFor('u1', 'pk-params-at'), '5000');
        const applied = applySyncedStateToStorage(storage, 'u1', 'transfem', merged);
        expect(applied.pkParams).toBeNull();
        expect(storage.getItem(nsFor('u1', 'pk-params'))).toBeNull();
    });

    it('does not treat a stamped 70 kg value as the default', () => {
        const local = normalizeSyncState({ weight: 70, weightUpdatedAt: 2000 });
        const cloud = normalizeSyncState({ weight: 64, weightUpdatedAt: 1000 });

        expect(mergeSyncStates(local, cloud).merged.weight).toBe(70);
    });
});
