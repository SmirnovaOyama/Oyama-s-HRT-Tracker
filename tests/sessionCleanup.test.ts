import { describe, expect, it } from 'vitest';
import { modeKeyFor, nsFor, type StorageLike } from '../src/utils/backupState';
import { clearSessionStorage } from '../src/utils/sessionCleanup';

class MemoryStorage implements StorageLike {
    private readonly values = new Map<string, string>();

    getItem(key: string): string | null {
        return this.values.get(key) ?? null;
    }

    setItem(key: string, value: string): void {
        this.values.set(key, value);
    }

    removeItem(key: string): void {
        this.values.delete(key);
    }

    has(key: string): boolean {
        return this.values.has(key);
    }
}

describe('local session cleanup', () => {
    it('removes only the auth session and keeps health records on this device', () => {
        const storage = new MemoryStorage();
        const healthKeys = [
            modeKeyFor('user-1', 'transfem', 'events'),
            modeKeyFor('user-1', 'transmasc', 'plan'),
            nsFor('user-1', 'weight'),
        ];
        const otherKeys = [modeKeyFor('user-2', 'transfem', 'events'), nsFor('local', 'events')];
        for (const key of ['auth_token', 'auth_user', ...healthKeys, ...otherKeys]) {
            storage.setItem(key, 'value');
        }

        clearSessionStorage(storage);

        expect(storage.has('auth_token')).toBe(false);
        expect(storage.has('auth_user')).toBe(false);
        expect(healthKeys.every(key => storage.getItem(key) === 'value')).toBe(true);
        expect(otherKeys.every(key => storage.getItem(key) === 'value')).toBe(true);
    });
});
