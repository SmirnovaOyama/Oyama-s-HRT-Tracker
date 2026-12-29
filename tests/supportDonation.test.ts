import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
    DONATION_MONERO_ADDRESS,
    DONATION_SPLIT,
    parseSupportInvoiceInput,
    TROCADOR_NETWORKS,
} from '../src/shared/donation';
import { validateMoneroAddress } from '../src/server/donation';

describe('support donation contract', () => {
    it('fixes the canonical XMR address and funding split', () => {
        expect(DONATION_MONERO_ADDRESS).toBe(
            '868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ',
        );
        expect(validateMoneroAddress(DONATION_MONERO_ADDRESS)).toBe(true);
        expect(DONATION_SPLIT).toEqual({ fantuanmtf: 40, sweetSophia: 40, project: 20 });
        expect(Object.values(DONATION_SPLIT).reduce((a, b) => a + b, 0)).toBe(100);
        expect(TROCADOR_NETWORKS).toEqual(['Mainnet', 'ERC20', 'TRC20', 'BEP20']);
    });

    it('normalizes and validates invoice inputs', () => {
        expect(parseSupportInvoiceInput(' BTC ', 'Mainnet')).toEqual({ ticker: 'btc', network: 'Mainnet' });
        expect(parseSupportInvoiceInput(' usdt ', ' TRC20 ')).toEqual({ ticker: 'usdt', network: 'TRC20' });
        expect(parseSupportInvoiceInput('', 'Mainnet')).toBeNull();
        expect(parseSupportInvoiceInput('   ', 'Mainnet')).toBeNull();
        expect(parseSupportInvoiceInput('xmr', 'Mainnet')).toBeNull();
        expect(parseSupportInvoiceInput(' XMR ', 'Mainnet')).toBeNull();
        expect(parseSupportInvoiceInput('btc', 'Mainnet<script>')).toBeNull();
        expect(parseSupportInvoiceInput('btc', '')).toBeNull();
        expect(parseSupportInvoiceInput('a'.repeat(13), 'Mainnet')).toBeNull();
        expect(parseSupportInvoiceInput('a', 'Mainnet')).toBeNull();
        expect(parseSupportInvoiceInput('btc!', 'Mainnet')).toBeNull();
    });

    it('drops vote and address tables while keeping donation trades', () => {
        const sql = readFileSync('migrations/0022_drop_vote_and_donation_addresses.sql', 'utf8');
        expect(sql).toMatch(/DROP TABLE IF EXISTS community_vote_ballots/i);
        expect(sql).toMatch(/DROP TABLE IF EXISTS donation_addresses/i);
        expect(sql).not.toMatch(/DROP TABLE IF EXISTS donation_trades/i);
    });

    it('removes the retired admin donation panel and endpoints', () => {
        expect(existsSync('src/pages/admin/DonationPanel.tsx')).toBe(false);

        const publicRoutes = readFileSync('src/server/routes/public.ts', 'utf8');
        expect(publicRoutes).not.toMatch(/['"]\/api\/donation['"]/);
        expect(publicRoutes).not.toMatch(/getStored|readDonationPayout|handleDonationPublic/);

        const adminRoutes = readFileSync('src/server/routes/admin.ts', 'utf8');
        expect(adminRoutes).not.toMatch(/['"]\/api\/admin\/donation['"]/);
        expect(adminRoutes).not.toMatch(/parseDonationDraft|ensureDonationSchema|donation_addresses/);
    });
});
