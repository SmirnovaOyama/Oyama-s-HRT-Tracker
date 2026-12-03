import { describe, expect, it } from 'vitest';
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
});
