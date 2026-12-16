/**
 * Records persisted as one JSON array per key are shared by every tab and
 * desktop instance. A tab that loaded an older array must not overwrite a
 * record another tab appended in the meantime, so read-merge-write is done on
 * every persist.
 *
 * Tombstones win: an id deleted on this device (or reported by another tab)
 * is dropped even when the stored array still contains it. For the same id,
 * the record with the newer `updatedAt` wins; a tie keeps the in-memory object
 * so a clean mount does not churn React state.
 */

export interface MergeableRecord {
    id: string;
    updatedAt?: number;
}

export interface RecordMergeResult<T> {
    records: T[];
    changed: boolean;
}

const updatedAt = (record: MergeableRecord): number =>
    typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt) ? record.updatedAt : 0;

const newer = <T extends MergeableRecord>(current: T, stored: T): T =>
    updatedAt(stored) > updatedAt(current) ? stored : current;

export interface RecordStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}

export const mergeRecordsForPersist = <T extends MergeableRecord>(
    current: readonly T[],
    stored: readonly T[],
    deletedIds: ReadonlySet<string> = new Set(),
): RecordMergeResult<T> => {
    const merged = new Map<string, T>();

    for (const record of current) {
        if (!record?.id || deletedIds.has(record.id)) continue;
        const existing = merged.get(record.id);
        merged.set(record.id, existing ? newer(record, existing) : record);
    }

    for (const record of stored) {
        if (!record?.id || deletedIds.has(record.id)) continue;
        const existing = merged.get(record.id);
        merged.set(record.id, existing ? newer(existing, record) : record);
    }

    const records = [...merged.values()];
    const changed = records.length !== current.length || records.some((record, index) => record !== current[index]);

    return changed ? { records, changed } : { records: current as T[], changed: false };
};

export const readMergeAndWriteRecords = <T extends MergeableRecord>(
    storage: RecordStorage,
    key: string,
    current: readonly T[],
    deletedIds: ReadonlySet<string> = new Set(),
): RecordMergeResult<T> | null => {
    const raw = storage.getItem(key);
    if (raw === null) {
        storage.setItem(key, JSON.stringify(current));
        return null;
    }

    let stored: unknown;
    try {
        stored = JSON.parse(raw);
    } catch {
        return null;
    }
    if (!Array.isArray(stored)) return null;

    const merged = mergeRecordsForPersist(current, stored as T[], deletedIds);
    const storageChanged =
        merged.records.length !== stored.length || merged.records.some((record, index) => record !== stored[index]);
    if (storageChanged) storage.setItem(key, JSON.stringify(merged.records));

    return merged;
};
