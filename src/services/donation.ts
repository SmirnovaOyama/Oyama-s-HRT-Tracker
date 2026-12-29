import { apiEndpoint, apiErrorFrom, apiFetch } from './apiClient';

export interface DonationInvoice {
    id: string;
    url: string;
}

export const donationService = {
    /**
     * Create an indirect Trocador invoice. The payout address stays on the
     * server; the response is only the checkout id and URL.
     */
    async createInvoice(ticker: string, network: string): Promise<DonationInvoice> {
        const res = await apiFetch(apiEndpoint('/api/donation/invoice'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticker, network }),
        });
        if (!res.ok) throw await apiErrorFrom(res);
        const body = (await res.json()) as { invoice: DonationInvoice };
        return body.invoice;
    },
};
