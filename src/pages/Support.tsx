import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import { Check, Copy, External, Info } from '../components/icons';
import { useTranslation } from '../contexts/LanguageContext';
import { donationService } from '../services/donation';
import {
    DONATION_MONERO_ADDRESS,
    DONATION_SPLIT,
    TROCADOR_NETWORKS,
    parseSupportInvoiceInput,
} from '../shared/donation';
import { groupMoneroAddress, moneroQrValue } from '../utils/donationAddress';
import { fill } from '../utils/regimenText';

interface SupportProps {
    onBack: () => void;
}

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <section className="border-t-(length:--hairline) border-[var(--border)] pt-7">
        <h2 className="text-sm font-semibold text-[var(--text)]">{title}</h2>
        <div className="mt-2 space-y-2.5 text-sm leading-relaxed text-[var(--text-muted)]">{children}</div>
    </section>
);

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
    <div className={`rounded-[var(--radius-lg)] border-(length:--hairline) border-[var(--border)] p-5 ${className}`}>
        {children}
    </div>
);

type InvoiceSource = 'bitcoin' | 'custom';
type InvoiceError = 'invalid' | 'failed';

const Support: React.FC<SupportProps> = ({ onBack }) => {
    const { t } = useTranslation();
    const [copied, setCopied] = useState(false);
    const [otherTicker, setOtherTicker] = useState('');
    const [otherNetwork, setOtherNetwork] = useState('');
    const [invoiceSource, setInvoiceSource] = useState<InvoiceSource | null>(null);
    const [invoiceBusy, setInvoiceBusy] = useState(false);
    const [invoiceError, setInvoiceError] = useState<InvoiceError | null>(null);

    const grouped = groupMoneroAddress(DONATION_MONERO_ADDRESS);

    const copyAddress = async () => {
        try {
            await navigator.clipboard.writeText(DONATION_MONERO_ADDRESS);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // Selecting the text by hand still works.
        }
    };

    const startInvoice = async (ticker: string, network: string, source: InvoiceSource) => {
        const parsed = parseSupportInvoiceInput(ticker, network);
        if (!parsed) {
            setInvoiceError('invalid');
            return;
        }
        setInvoiceSource(source);
        setInvoiceBusy(true);
        setInvoiceError(null);
        try {
            const invoice = await donationService.createInvoice(parsed.ticker, parsed.network);
            const opened = window.open(invoice.url, '_blank');
            if (opened) opened.opener = null;
            else window.location.assign(invoice.url);
        } catch {
            setInvoiceError('failed');
        } finally {
            setInvoiceBusy(false);
            setInvoiceSource(null);
        }
    };

    return (
        <div className="md:pb-32">
            <PageHeader onBack={onBack} title={t('support.title')} />

            <div className={`${PAGE_COLUMN} mt-3 space-y-7`}>
                <div className="space-y-2">
                    <p className="text-sm leading-relaxed text-[var(--text)]">{t('support.intro')}</p>
                    <p className="text-sm leading-relaxed text-[var(--text-muted)]">{t('support.optional')}</p>
                </div>

                <Card className="p-5 sm:p-6">
                    <h2 className="text-sm font-semibold text-[var(--text)]">{t('support.xmr.title')}</h2>
                    <div className="mt-4 rounded-[var(--radius-lg)] border-(length:--hairline) border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:p-5">
                        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                            <div
                                aria-hidden="true"
                                className="shrink-0 rounded-[var(--radius-md)] border-(length:--hairline) border-[var(--border)] bg-white p-2.5"
                            >
                                <QRCodeSVG
                                    value={moneroQrValue(DONATION_MONERO_ADDRESS)}
                                    size={128}
                                    level="M"
                                    bgColor="#ffffff"
                                    fgColor="#1a1916"
                                />
                            </div>
                            <div className="w-full min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                                        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                                        Monero (XMR)
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => void copyAddress()}
                                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-(length:--hairline) border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)]"
                                    >
                                        {copied ? (
                                            <Check size={13} aria-hidden="true" />
                                        ) : (
                                            <Copy size={13} aria-hidden="true" />
                                        )}
                                        {copied ? t('support.xmr.copied') : t('support.xmr.copy')}
                                    </button>
                                </div>
                                <div className="mt-3 rounded-[var(--radius-md)] border-(length:--hairline) border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                                    <p className="sr-only">{DONATION_MONERO_ADDRESS}</p>
                                    <p
                                        aria-hidden="true"
                                        className="flex flex-wrap gap-x-1.5 gap-y-1 font-mono text-[11px] leading-4 break-all text-[var(--text-muted)]"
                                    >
                                        <span className="font-semibold text-[var(--text)]">{grouped.lead}</span>
                                        {grouped.middle.map((group, i) => (
                                            <span key={i}>{group}</span>
                                        ))}
                                        <span className="font-semibold text-[var(--text)]">{grouped.tail}</span>
                                    </p>
                                </div>
                                <p className="mt-3 flex gap-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                                    <Info size={13} className="mt-0.5 shrink-0" />
                                    <span>{t('support.xmr.note')}</span>
                                </p>
                            </div>
                        </div>
                    </div>
                </Card>

                <Card className="p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-[var(--text)]">{t('support.trocador.title')}</h2>
                            <p className="mt-1 max-w-[60ch] text-xs leading-relaxed text-[var(--text-muted)]">
                                {t('support.trocador.description')}
                            </p>
                        </div>
                        <span className="shrink-0 rounded-full border-(length:--hairline) border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--text-muted)]">
                            Trocador
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => void startInvoice('btc', 'Mainnet', 'bitcoin')}
                        disabled={invoiceBusy}
                        aria-busy={invoiceSource === 'bitcoin'}
                        className="mt-3 flex w-full items-center gap-3 rounded-[var(--radius-md)] border-(length:--hairline) border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-left transition-colors hover:bg-[var(--surface-hover)] active:scale-[0.995] disabled:opacity-45"
                    >
                        <span
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-subtle)] text-base font-semibold text-[var(--accent-ink)]"
                        >
                            ₿
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium text-[var(--text)]">
                                {invoiceSource === 'bitcoin'
                                    ? t('support.trocador.submitting')
                                    : t('support.trocador.bitcoin')}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
                                Mainnet · Trocador
                            </span>
                        </span>
                        <External size={15} className="shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    </button>
                    <form
                        className="mt-4 border-t-(length:--hairline) border-[var(--border)] pt-4"
                        onSubmit={event => {
                            event.preventDefault();
                            if (!otherTicker.trim() || !otherNetwork.trim() || invoiceBusy) return;
                            void startInvoice(otherTicker.trim(), otherNetwork.trim(), 'custom');
                        }}
                    >
                        <h3 className="text-sm font-medium text-[var(--text)]">{t('support.trocador.custom')}</h3>
                        <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
                            <label className="block min-w-0">
                                <span className="field-label">{t('support.trocador.ticker')}</span>
                                <input
                                    value={otherTicker}
                                    onChange={event => setOtherTicker(event.target.value)}
                                    placeholder="eth, usdt"
                                    autoComplete="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    maxLength={12}
                                    className="input-base"
                                />
                            </label>
                            <label className="block min-w-0">
                                <span className="field-label">{t('support.trocador.network')}</span>
                                <input
                                    value={otherNetwork}
                                    onChange={event => setOtherNetwork(event.target.value)}
                                    placeholder="Mainnet, TRC20"
                                    autoComplete="off"
                                    spellCheck={false}
                                    maxLength={32}
                                    list="donation-networks"
                                    className="input-base"
                                />
                            </label>
                            <datalist id="donation-networks">
                                {TROCADOR_NETWORKS.map(network => (
                                    <option key={network} value={network} />
                                ))}
                            </datalist>
                        </div>
                        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
                            <button
                                type="submit"
                                disabled={invoiceBusy || !otherTicker.trim() || !otherNetwork.trim()}
                                className="btn-tonal w-full shrink-0 disabled:bg-[var(--surface-muted)] disabled:text-[var(--text-muted)] disabled:opacity-100 sm:w-auto"
                            >
                                {invoiceSource === 'custom'
                                    ? t('support.trocador.submitting')
                                    : t('support.trocador.submit')}
                                <External size={14} aria-hidden="true" />
                            </button>
                        </div>
                    </form>
                    {invoiceError && (
                        <p className="mt-3 text-xs text-[var(--danger)]" role="alert">
                            {invoiceError === 'invalid' ? t('support.trocador.invalid') : t('support.trocador.error')}
                        </p>
                    )}
                    <div className="mt-5 border-t-(length:--hairline) border-[var(--border)] pt-4">
                        <p className="flex gap-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                            <Info size={13} className="mt-0.5 shrink-0" />
                            <span>{t('support.trocador.note')}</span>
                        </p>
                    </div>
                </Card>

                <Section title={t('support.costs.title')}>
                    <p>{t('support.costs.vps')}</p>
                    <p>{t('support.costs.domain')}</p>
                    <p>{t('support.costs.cloudflare')}</p>
                    <p>{t('support.costs.development')}</p>
                </Section>

                <Section title={t('support.split.title')}>
                    <div className="rounded-[var(--radius-md)] bg-[var(--surface-muted)] p-4">
                        <p className="text-sm text-[var(--text)]">
                            {fill(t('support.split.fantuanmtf'), { percent: DONATION_SPLIT.fantuanmtf })}
                        </p>
                        <p className="mt-1.5 text-sm text-[var(--text)]">
                            {fill(t('support.split.sophia'), { percent: DONATION_SPLIT.sweetSophia })}
                        </p>
                        <p className="mt-1.5 text-sm text-[var(--text)]">
                            {fill(t('support.split.project'), { percent: DONATION_SPLIT.project })}
                        </p>
                    </div>
                    <p className="text-xs leading-relaxed">{t('support.split.notice')}</p>
                </Section>

                <div className="border-t-(length:--hairline) border-[var(--border)] pt-5">
                    <a
                        href="https://github.com/fantuanmtf/Transgender-HRT-Tracker/blob/main/docs/DONATE.md"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[var(--accent-ink)] underline"
                    >
                        DONATE.md
                        <External size={12} aria-hidden="true" />
                    </a>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{t('support.footer')}</p>
                </div>
            </div>
        </div>
    );
};

export default Support;
