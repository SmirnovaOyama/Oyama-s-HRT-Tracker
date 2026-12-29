import { describe, expect, it } from 'vitest';
import { DONATION_MONERO_ADDRESS } from '../src/shared/donation';
import { groupMoneroAddress, moneroQrValue } from '../src/utils/donationAddress';

const ADDRESS = `4${'A'.repeat(94)}`;

describe('donation address display', () => {
    it('keeps the first and last four characters out of the middle groups', () => {
        const grouped = groupMoneroAddress(ADDRESS);

        expect(grouped.lead).toBe('4AAA');
        expect(grouped.tail).toBe('AAAA');
        expect(grouped.middle.join('')).toBe(ADDRESS.slice(4, -4));
        expect(grouped.middle.every(group => group.length <= 4)).toBe(true);
    });

    it('shows a short address once instead of overlapping it with itself', () => {
        expect(groupMoneroAddress('4abc')).toEqual({ lead: '4abc', middle: [], tail: '' });
    });

    it('builds a wallet-scannable Monero URI', () => {
        expect(moneroQrValue(ADDRESS)).toBe(`monero:${ADDRESS}`);
    });

    it('groups and encodes the canonical support address', () => {
        const grouped = groupMoneroAddress(DONATION_MONERO_ADDRESS);

        expect(grouped.lead).toBe(DONATION_MONERO_ADDRESS.slice(0, 4));
        expect(grouped.middle.length).toBeGreaterThan(0);
        expect(grouped.middle.join('')).toBe(DONATION_MONERO_ADDRESS.slice(4, -4));
        expect(grouped.tail).toBe(DONATION_MONERO_ADDRESS.slice(-4));
        expect(moneroQrValue(DONATION_MONERO_ADDRESS).startsWith('monero:868Nd')).toBe(true);
    });
});
