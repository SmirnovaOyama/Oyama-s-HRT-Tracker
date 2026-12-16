import { describe, expect, it } from 'vitest';
import { RECOVERY_SNAPSHOT_KEY, readJSONSafely } from '../src/utils/storageRecovery';

class MemoryStorage {
    private readonly values = new Map<string, string>();
    failWrites = false;

    getItem(key: string): string | null {
        return this.values.get(key) ?? null;
    }

    setItem(key: string, value: string): void {
        if (this.failWrites) throw new Error('quota exceeded');
        this.values.set(key, value);
    }
}

const corrupt = '{not valid json';

describe('readJSONSafely', () => {
    it('returns parsed JSON without writing a recovery snapshot', () => {
        const storage = new MemoryStorage();
        storage.setItem('hrt-u1-events', '[{"id":"one"}]');

        const result = readJSONSafely(storage, 'hrt-u1-events', []);

        expect(result).toEqual({ value: [{ id: 'one' }], corrupt: false, preserved: false });
        expect(storage.getItem(RECOVERY_SNAPSHOT_KEY)).toBeNull();
    });

    it('preserves corrupt raw JSON before returning the fallback', () => {
        const storage = new MemoryStorage();
        storage.setItem('hrt-u1-events', corrupt);

        const result = readJSONSafely(storage, 'hrt-u1-events', []);

        expect(result).toEqual({ value: [], corrupt: true, preserved: true });
        const snapshots = JSON.parse(storage.getItem(RECOVERY_SNAPSHOT_KEY) ?? '{}');
        expect(snapshots['hrt-u1-events'].raw).toBe(corrupt);
        expect(typeof snapshots['hrt-u1-events'].capturedAt).toBe('string');
    });

    it('keeps snapshots for every corrupt key', () => {
        const storage = new MemoryStorage();
        storage.setItem('hrt-u1-events', corrupt);
        storage.setItem('hrt-u1-plan', '[broken');

        readJSONSafely(storage, 'hrt-u1-events', []);
        readJSONSafely(storage, 'hrt-u1-plan', []);

        const snapshots = JSON.parse(storage.getItem(RECOVERY_SNAPSHOT_KEY) ?? '{}');
        expect(snapshots['hrt-u1-events'].raw).toBe(corrupt);
        expect(snapshots['hrt-u1-plan'].raw).toBe('[broken');
    });

    it('reports failure without overwriting the corrupt value when the snapshot cannot be saved', () => {
        const storage = new MemoryStorage();
        storage.setItem('hrt-u1-events', corrupt);
        storage.failWrites = true;

        const result = readJSONSafely(storage, 'hrt-u1-events', []);

        expect(result).toEqual({ value: [], corrupt: true, preserved: false });
        expect(storage.getItem('hrt-u1-events')).toBe(corrupt);
        expect(storage.getItem(RECOVERY_SNAPSHOT_KEY)).toBeNull();
    });
});
