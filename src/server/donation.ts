/**
 * The Trocador trade ledger.
 *
 * The public Monero address is a compile-time constant in
 * `src/shared/donation.ts`, so there is no D1 address configuration left.
 * Only webhook trade records are stored here.
 */

import { keccak_256 } from '@noble/hashes/sha3.js';

import type { TrocadorTrade } from './trocador';

export interface DonationEnv {
    DB: D1Database;
}

const MONERO_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
// Indexed by decoded byte count; the value is the encoded block length. The
// final block can only be 2, 3, 5, 6, 7, 9, 10 or 11 characters.
const MONERO_BLOCK_SIZES = [0, 2, 3, 5, 6, 7, 9, 10, 11];
const MAINNET_PREFIXES = new Set([18, 19, 42, 43]);

function decodeMoneroBase58(value: string): Uint8Array | null {
    const bytes: number[] = [];
    for (let offset = 0; offset < value.length; offset += 11) {
        const block = value.slice(offset, offset + 11);
        const size = MONERO_BLOCK_SIZES.indexOf(block.length);
        if (size < 1) return null;

        let number = 0n;
        for (const char of block) {
            const digit = MONERO_ALPHABET.indexOf(char);
            if (digit < 0) return null;
            number = number * 58n + BigInt(digit);
        }

        const chunk = new Uint8Array(size);
        for (let i = size - 1; i >= 0; i--) {
            chunk[i] = Number(number & 0xffn);
            number >>= 8n;
        }
        if (number !== 0n) return null;
        bytes.push(...chunk);
    }
    return Uint8Array.from(bytes);
}

/**
 * Full Monero address validation: Base58, mainnet prefix and Keccak-256
 * checksum. A typo must fail here rather than become a black-hole address.
 */
export function validateMoneroAddress(address: string): boolean {
    const value = address.trim();
    if (value.length !== 95 && value.length !== 106) return false;
    const decoded = decodeMoneroBase58(value);
    if (!decoded) return false;
    if (decoded.length !== 69 && decoded.length !== 77) return false;
    if (!MAINNET_PREFIXES.has(decoded[0])) return false;

    const payload = decoded.slice(0, -4);
    const checksum = decoded.slice(-4);
    const hash = keccak_256(payload);
    for (let i = 0; i < 4; i++) {
        if (hash[i] !== checksum[i]) return false;
    }
    return true;
}

// Deploy-before-migration happens. Creating the table on first use keeps the
// webhook working until the operator runs the migration.
const schemaReady = new WeakSet<object>();

async function ensureDonationTradesSchema(env: DonationEnv): Promise<void> {
    if (schemaReady.has(env)) return;
    await env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS donation_trades (
            id TEXT PRIMARY KEY,
            status TEXT NOT NULL,
            ticker_from TEXT,
            network_from TEXT,
            amount_from TEXT,
            amount_to TEXT,
            payload TEXT,
            created_at INTEGER NOT NULL DEFAULT (unixepoch()),
            updated_at INTEGER NOT NULL DEFAULT (unixepoch())
        )`,
    ).run();
    await env.DB.prepare(
        `CREATE INDEX IF NOT EXISTS idx_donation_trades_created_at ON donation_trades(created_at)`,
    ).run();
    schemaReady.add(env);
}

/**
 * Webhook idempotency: a retried event updates the same row. The raw body is
 * kept because Trocador only retains trade data for about fourteen days.
 */
export async function upsertDonationTrade(env: DonationEnv, trade: TrocadorTrade, payload: unknown): Promise<void> {
    await ensureDonationTradesSchema(env);
    let serialized: string;
    try {
        serialized = JSON.stringify(payload).slice(0, 8_000);
    } catch {
        serialized = '';
    }
    await env.DB.prepare(
        `INSERT INTO donation_trades
            (id, status, ticker_from, network_from, amount_from, amount_to, payload, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, unixepoch())
         ON CONFLICT(id) DO UPDATE SET
            status = ?2, ticker_from = ?3, network_from = ?4,
            amount_from = ?5, amount_to = ?6, payload = ?7, updated_at = unixepoch()`,
    )
        .bind(trade.id, trade.status, trade.tickerFrom, trade.networkFrom, trade.amountFrom, trade.amountTo, serialized)
        .run();
}
