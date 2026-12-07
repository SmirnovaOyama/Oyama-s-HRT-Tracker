import { describe, expect, it } from 'vitest';
import { accountRecordsOnDevice, modeKeyFor, type StorageLike } from '../src/utils/backupState';

const memory = (): StorageLike => {
    const items = new Map<string, string>();
    return {
        getItem: key => items.get(key) ?? null,
        setItem: (key, value) => void items.set(key, value),
        removeItem: key => void items.delete(key),
    };
};

describe('accountRecordsOnDevice', () => {
    it('counts doses and lab results in both modes, and finds the newest change', () => {
        const storage = memory();
        storage.setItem(
            modeKeyFor('7', 'transfem', 'events'),
            JSON.stringify([{ id: 'a', updatedAt: 100 }, { id: 'b' }]),
        );
        storage.setItem(modeKeyFor('7', 'transfem', 'lab-results'), JSON.stringify([{ id: 'l', updatedAt: 300 }]));
        storage.setItem(modeKeyFor('7', 'transmasc', 'events'), JSON.stringify([{ id: 'c', updatedAt: 200 }]));
        expect(accountRecordsOnDevice(storage, '7')).toEqual({ count: 4, changedAt: 300 });
    });

    it('counts a deletion as a change', () => {
        const storage = memory();
        storage.setItem(modeKeyFor('7', 'transfem', 'events'), JSON.stringify([{ id: 'a', updatedAt: 100 }]));
        storage.setItem(
            modeKeyFor('7', 'transmasc', 'deletions'),
            JSON.stringify({ events: { gone: 500 }, labResults: {}, doseTemplates: {} }),
        );
        expect(accountRecordsOnDevice(storage, '7')).toEqual({ count: 1, changedAt: 500 });
    });

    it('reads nothing for signed-out records or for another account', () => {
        const storage = memory();
        storage.setItem(modeKeyFor('local', 'transfem', 'events'), JSON.stringify([{ id: 'a', updatedAt: 1 }]));
        storage.setItem(modeKeyFor('7', 'transfem', 'events'), JSON.stringify([{ id: 'b', updatedAt: 2 }]));
        expect(accountRecordsOnDevice(storage, 'local')).toEqual({ count: 0, changedAt: 0 });
        expect(accountRecordsOnDevice(storage, '8')).toEqual({ count: 0, changedAt: 0 });
    });

    it('treats a list that is not a list as empty', () => {
        const storage = memory();
        storage.setItem(modeKeyFor('7', 'transfem', 'events'), '{"not":"a list"}');
        expect(accountRecordsOnDevice(storage, '7')).toEqual({ count: 0, changedAt: 0 });
    });
});
