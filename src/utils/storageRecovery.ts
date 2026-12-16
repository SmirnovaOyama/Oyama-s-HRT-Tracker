/**
 * Local storage can be truncated by a crash, an extension, or a quota error.
 * Reading such a value as an empty array and then persisting the default would
 * destroy the only copy of the user's health records. Keep the raw bytes under
 * a recovery key instead, and let the caller decide not to overwrite the source
 * key until the user has had a chance to export it.
 */

export const RECOVERY_SNAPSHOT_KEY = 'hrt-recovery-snapshots';

export interface RecoveryStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}

export interface SafeJSONRead<T> {
    value: T;
    corrupt: boolean;
    preserved: boolean;
}

interface RecoverySnapshot {
    raw: string;
    capturedAt: string;
}

type RecoverySnapshots = Record<string, RecoverySnapshot>;

const readSnapshots = (storage: RecoveryStorage): RecoverySnapshots => {
    const raw = storage.getItem(RECOVERY_SNAPSHOT_KEY);
    if (!raw) return {};

    try {
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        return parsed as RecoverySnapshots;
    } catch {
        return {};
    }
};

export const readJSONSafely = <T>(storage: RecoveryStorage, key: string, fallback: T): SafeJSONRead<T> => {
    const raw = storage.getItem(key);
    if (raw === null) return { value: fallback, corrupt: false, preserved: false };

    try {
        return { value: JSON.parse(raw) as T, corrupt: false, preserved: false };
    } catch {
        const snapshots = readSnapshots(storage);
        if (!snapshots[key]) {
            snapshots[key] = { raw, capturedAt: new Date().toISOString() };
        }

        try {
            storage.setItem(RECOVERY_SNAPSHOT_KEY, JSON.stringify(snapshots));
            return { value: fallback, corrupt: true, preserved: true };
        } catch {
            return { value: fallback, corrupt: true, preserved: false };
        }
    }
};
