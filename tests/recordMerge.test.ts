import { describe, expect, it } from 'vitest';
import { mergeRecordsForPersist, readMergeAndWriteRecords } from '../src/utils/recordMerge';

class MemoryStorage {
    private data = new Map<string, string>();
    getItem(key: string): string | null {
        return this.data.get(key) ?? null;
    }
    setItem(key: string, value: string): void {
        this.data.set(key, value);
    }
}

interface Row {
    id: string;
    value?: string;
    updatedAt?: number;
}

describe('mergeRecordsForPersist', () => {
    it('keeps a record written by another tab', () => {
        const result = mergeRecordsForPersist<Row>([{ id: 'b', value: 'B' }], [{ id: 'a', value: 'A' }]);

        expect(result.records.map(r => r.id)).toEqual(['b', 'a']);
        expect(result.changed).toBe(true);
    });

    it('prefers the newer record when ids collide', () => {
        const result = mergeRecordsForPersist<Row>(
            [{ id: 'x', value: 'old', updatedAt: 10 }],
            [{ id: 'x', value: 'new', updatedAt: 20 }],
        );

        expect(result.records).toEqual([{ id: 'x', value: 'new', updatedAt: 20 }]);
        expect(result.changed).toBe(true);
    });

    it('drops a record deleted in this tab', () => {
        const result = mergeRecordsForPersist<Row>([], [{ id: 'x', value: 'stale' }], new Set(['x']));

        expect(result.records).toEqual([]);
        expect(result.changed).toBe(false);
    });

    it('deduplicates ids already present in the current array', () => {
        const result = mergeRecordsForPersist<Row>(
            [
                { id: 'x', value: 'first', updatedAt: 1 },
                { id: 'x', value: 'second', updatedAt: 2 },
            ],
            [],
        );

        expect(result.records).toHaveLength(1);
        expect(result.records[0].value).toBe('second');
        expect(result.changed).toBe(true);
    });

    it('reports no change when storage already matches state', () => {
        const current = [{ id: 'x', value: 'same', updatedAt: 1 }];
        const result = mergeRecordsForPersist<Row>(current, [{ id: 'x', value: 'same', updatedAt: 1 }]);

        expect(result.records).toBe(current);
        expect(result.changed).toBe(false);
    });

    it('writes the merged array back to storage', () => {
        const storage = new MemoryStorage();
        storage.setItem('events', JSON.stringify([{ id: 'a', value: 'A' }]));

        const result = readMergeAndWriteRecords<Row>(storage, 'events', [{ id: 'b', value: 'B' }]);

        expect(result?.changed).toBe(true);
        expect(JSON.parse(storage.getItem('events') ?? '[]').map((r: Row) => r.id)).toEqual(['b', 'a']);
    });

    it('does not overwrite unreadable storage', () => {
        const storage = new MemoryStorage();
        storage.setItem('events', '{not json');

        const result = readMergeAndWriteRecords<Row>(storage, 'events', [{ id: 'b', value: 'B' }]);

        expect(result).toBeNull();
        expect(storage.getItem('events')).toBe('{not json');
    });
});
