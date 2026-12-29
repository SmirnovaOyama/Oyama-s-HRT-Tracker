/** Canonical public Monero address used for direct and Trocador donations. */
export const DONATION_MONERO_ADDRESS =
    '868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ';

/** Current funding allocation, in percent. */
export const DONATION_SPLIT = { fantuanmtf: 40, sweetSophia: 40, project: 20 } as const;

export const TROCADOR_NETWORKS = ['Mainnet', 'ERC20', 'TRC20', 'BEP20'] as const;

const TICKER = /^[a-z0-9]{2,12}$/;
const NETWORK = /^[A-Za-z0-9][A-Za-z0-9 ._-]{1,31}$/;

export interface SupportInvoiceInput {
    ticker: string;
    network: string;
}

/**
 * Normalize and validate donor input before creating a Trocador invoice.
 * Mirrors the server's invoice request rules so bad values never hit the API.
 */
export function parseSupportInvoiceInput(ticker: string, network: string): SupportInvoiceInput | null {
    const normalizedTicker = ticker.trim().toLowerCase();
    const normalizedNetwork = network.trim();
    if (!normalizedTicker || !TICKER.test(normalizedTicker)) return null;
    if (normalizedTicker === 'xmr') return null;
    if (!normalizedNetwork || !NETWORK.test(normalizedNetwork)) return null;
    return { ticker: normalizedTicker, network: normalizedNetwork };
}
