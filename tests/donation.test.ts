import { describe, expect, it } from 'vitest';
import { DONATION_MONERO_ADDRESS } from '../src/shared/donation';
import { upsertDonationTrade, validateMoneroAddress, type DonationEnv } from '../src/server/donation';
import type { TrocadorTrade } from '../src/server/trocador';

class FakeStatement {
    private params: unknown[] = [];

    constructor(
        private readonly db: FakeDonationDb,
        private readonly sql: string,
    ) {}

    bind(...params: unknown[]): FakeStatement {
        this.params = params;
        return this;
    }

    async run(): Promise<{ success: true; meta: { changes: number } }> {
        this.db.statements.push(this.sql);
        if (/CREATE TABLE IF NOT EXISTS donation_trades\b/i.test(this.sql)) {
            this.db.tradesReady = true;
            return { success: true, meta: { changes: 0 } };
        }
        if (/CREATE INDEX IF NOT EXISTS idx_donation_trades_created_at ON donation_trades\b/i.test(this.sql)) {
            this.db.indexReady = true;
            return { success: true, meta: { changes: 0 } };
        }
        if (/INSERT INTO donation_trades\b/i.test(this.sql)) {
            this.db.trades.push(this.params);
            return { success: true, meta: { changes: 1 } };
        }
        throw new Error(`Unsupported write in test fake: ${this.sql}`);
    }
}

class FakeDonationDb {
    tradesReady = false;
    indexReady = false;
    trades: unknown[][] = [];
    statements: string[] = [];

    prepare(sql: string): FakeStatement {
        return new FakeStatement(this, sql);
    }
}

const env = (db: FakeDonationDb): DonationEnv => ({ DB: db as unknown as D1Database });

describe('validateMoneroAddress', () => {
    it('accepts the canonical mainnet address, including surrounding whitespace', () => {
        expect(validateMoneroAddress(DONATION_MONERO_ADDRESS)).toBe(true);
        expect(validateMoneroAddress(` ${DONATION_MONERO_ADDRESS} `)).toBe(true);
    });

    it('rejects a Monero address with a broken checksum', () => {
        const broken = `${DONATION_MONERO_ADDRESS.slice(0, -1)}K`;
        expect(validateMoneroAddress(broken)).toBe(false);
    });

    it('rejects a non-base58 value', () => {
        expect(validateMoneroAddress('not-a-monero-address')).toBe(false);
        expect(validateMoneroAddress(`8${'0'.repeat(94)}`)).toBe(false);
    });

    it('rejects an address of the wrong length', () => {
        expect(validateMoneroAddress(DONATION_MONERO_ADDRESS.slice(0, -1))).toBe(false);
        expect(validateMoneroAddress(`${DONATION_MONERO_ADDRESS}1`)).toBe(false);
        expect(validateMoneroAddress('')).toBe(false);
    });
});

describe('upsertDonationTrade', () => {
    it('creates only the trades table and index, then upserts the trade', async () => {
        const db = new FakeDonationDb();
        const trade: TrocadorTrade = {
            id: 'CRHYXLH5Zr',
            status: 'finished',
            tickerFrom: 'btc',
            networkFrom: 'Mainnet',
            amountFrom: '0.01',
            amountTo: '1.25',
        };
        const payload = { ID: trade.id, status: 'Finished', note: 'x'.repeat(9_000) };

        await upsertDonationTrade(env(db), trade, payload);

        expect(db.tradesReady).toBe(true);
        expect(db.indexReady).toBe(true);
        expect(db.statements.some(sql => /donation_addresses/i.test(sql))).toBe(false);
        expect(db.trades).toHaveLength(1);
        const [id, status, tickerFrom, networkFrom, amountFrom, amountTo, serialized] = db.trades[0];
        expect([id, status, tickerFrom, networkFrom, amountFrom, amountTo]).toEqual([
            'CRHYXLH5Zr',
            'finished',
            'btc',
            'Mainnet',
            '0.01',
            '1.25',
        ]);
        expect(typeof serialized).toBe('string');
        expect((serialized as string).length).toBe(8_000);
        expect(serialized as string).toMatch(/^\{"ID":"CRHYXLH5Zr"/);
    });

    it('reuses the cached trades schema for later webhook updates', async () => {
        const db = new FakeDonationDb();
        const trade: TrocadorTrade = {
            id: 'CRHYXLH5Zr',
            status: 'finished',
            tickerFrom: null,
            networkFrom: null,
            amountFrom: null,
            amountTo: null,
        };

        const sharedEnv = env(db);
        await upsertDonationTrade(sharedEnv, trade, { ID: trade.id });
        await upsertDonationTrade(sharedEnv, { ...trade, status: 'confirmed' }, { ID: trade.id, status: 'Confirmed' });

        expect(db.trades).toHaveLength(2);
        expect(db.statements.filter(sql => /CREATE TABLE/i.test(sql))).toHaveLength(1);
        expect(db.statements.filter(sql => /CREATE INDEX/i.test(sql))).toHaveLength(1);
        expect(db.statements.every(sql => /donation_trades/i.test(sql))).toBe(true);
    });

    it('stores an empty payload when serialization fails', async () => {
        const db = new FakeDonationDb();
        const trade: TrocadorTrade = {
            id: 'CRHYXLH5Zr',
            status: 'finished',
            tickerFrom: null,
            networkFrom: null,
            amountFrom: null,
            amountTo: null,
        };
        const circular: { self?: unknown } = {};
        circular.self = circular;

        await upsertDonationTrade(env(db), trade, circular);

        expect(db.trades).toHaveLength(1);
        expect(db.trades[0][6]).toBe('');
    });
});
