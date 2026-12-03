import { describe, expect, it } from 'vitest';
import { generateShareKey, unwrapShareKey, wrapShareKey, type WrappedShareKey } from '../src/services/shareCrypto';
import { rewrapLiveShareKeys, type ShareSummary } from '../src/services/sharing';

const cloudKey = (fill: number) => btoa(String.fromCharCode(...new Uint8Array(32).fill(fill)));

const share = (id: string, wrappedKey: WrappedShareKey, expired = false): ShareSummary => ({
    id,
    createdAt: 1,
    expiresAt: null,
    passwordRequired: false,
    live: true,
    mode: 'transfem',
    updatedAt: 1,
    expired,
    encrypted: true,
    wrappedKey,
});

describe('live share key rewrap', () => {
    it('reports links this device cannot open instead of silently freezing them', async () => {
        const oldCloudKey = cloudKey(7);
        const newCloudKey = cloudKey(8);
        const wrongCloudKey = cloudKey(9);
        const key = generateShareKey();
        const wrapped = await wrapShareKey(key, 'transfem', oldCloudKey);
        const wrongWrapped = await wrapShareKey(generateShareKey(), 'transfem', wrongCloudKey);

        let replaced: { id: string; wrappedKey: WrappedShareKey }[] = [];
        const result = await rewrapLiveShareKeys('token', oldCloudKey, newCloudKey, 'password', {
            list: async () => [
                share('openable', wrapped),
                share('frozen', wrongWrapped),
                share('expired', wrapped, true),
            ],
            replaceWrappedKeys: async (_token, keys) => {
                replaced = keys;
            },
        });

        expect(result).toEqual({ rewrapped: 1, failed: 1 });
        expect(replaced.map(entry => entry.id)).toEqual(['openable']);
        expect(await unwrapShareKey(replaced[0].wrappedKey, newCloudKey)).toEqual({ key, mode: 'transfem' });
    });

    it('counts every prepared link as failed when the key update request fails', async () => {
        const oldCloudKey = cloudKey(7);
        const newCloudKey = cloudKey(8);
        const wrapped = await wrapShareKey(generateShareKey(), 'transfem', oldCloudKey);

        const result = await rewrapLiveShareKeys('token', oldCloudKey, newCloudKey, 'password', {
            list: async () => [share('one', wrapped), share('two', wrapped)],
            replaceWrappedKeys: async () => {
                throw new Error('network');
            },
        });

        expect(result).toEqual({ rewrapped: 0, failed: 2 });
    });
});
