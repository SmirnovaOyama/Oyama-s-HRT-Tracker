import React, { useMemo } from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import { SettingsListItem, settingsSection } from '../components/SettingsListItem';
import { Alert, Download } from '../components/icons';
import { useTranslation } from '../contexts/LanguageContext';
import {
    buildStorageDiagnosticsExport,
    collectStorageDiagnostics,
    type AccountStorageSummary,
} from '../utils/storageDiagnostics';

interface StorageDiagnosticsProps {
    user: { id?: string } | null;
    onBack: () => void;
}

const sectionLabel = 'text-xs font-semibold mb-2 block text-[var(--text-muted)]';
const emptyNote = 'py-4 text-xs leading-relaxed text-[var(--text-muted)]';

/* A count is a fact, not an action, so its row carries no icon and no
   chevron: a label and its number, as the value rows in Settings read. A
   zero is muted so the rows that hold something stand out. */
const CountRow: React.FC<{ label: string; value: number }> = ({ label, value }) => (
    <div className="flex min-h-12 w-full items-center justify-between gap-4 py-3">
        <span className="text-sm text-[var(--text)]">{label}</span>
        <span
            className={`shrink-0 text-sm tabular-nums ${value > 0 ? 'text-[var(--text)]' : 'text-[var(--text-muted)]'}`}
        >
            {value}
        </span>
    </div>
);

/* The id is shortened, and set in mono so its two ends are easy to compare
   with another device's. */
const shortOwner = (owner: string) => (owner.length > 12 ? `${owner.slice(0, 4)}…${owner.slice(-4)}` : owner);

const AccountRows: React.FC<{ account: AccountStorageSummary }> = ({ account }) => {
    const { t } = useTranslation();
    return (
        <>
            <div className="flex min-h-12 w-full items-center gap-2 py-3">
                <span className="text-sm font-medium text-[var(--text)]">{t('diagnostics.account_label')}</span>
                <span className="font-mono text-xs text-[var(--text-muted)]">{shortOwner(account.owner)}</span>
            </div>
            <CountRow label={t('diagnostics.events')} value={account.events} />
            <CountRow label={t('diagnostics.lab_results')} value={account.labResults} />
            <CountRow label={t('diagnostics.dose_templates')} value={account.doseTemplates} />
            <CountRow label={t('diagnostics.plan')} value={account.plan} />
            <CountRow label={t('diagnostics.keys')} value={account.keyCount} />
        </>
    );
};

const StorageDiagnostics: React.FC<StorageDiagnosticsProps> = ({ user, onBack }) => {
    const { t } = useTranslation();
    const userId = user?.id ?? null;
    const diagnostics = useMemo(() => collectStorageDiagnostics(localStorage, userId), [userId]);

    const download = () => {
        const json = buildStorageDiagnosticsExport(localStorage, userId, {
            origin: window.location.origin,
            userAgent: navigator.userAgent,
        });
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `hrt-storage-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    const local = diagnostics.local;

    return (
        <div className="relative space-y-4 md:pb-32">
            <PageHeader onBack={onBack} title={t('diagnostics.title')} />

            <div className={`${PAGE_COLUMN} space-y-6`}>
                <div className="flex gap-3 rounded-[var(--radius-lg)] border-(length:--hairline) border-[var(--border)] p-4">
                    <Alert size={18} className="mt-0.5 shrink-0 text-[var(--warning)]" aria-hidden="true" />
                    <p className="text-xs leading-relaxed text-[var(--text-muted)]">{t('diagnostics.warning')}</p>
                </div>

                <section>
                    <span className={sectionLabel}>{t('diagnostics.local_title')}</span>
                    <div className={settingsSection}>
                        {local.hasAnything ? (
                            <>
                                <CountRow label={t('diagnostics.events')} value={local.events} />
                                <CountRow label={t('diagnostics.lab_results')} value={local.labResults} />
                                <CountRow label={t('diagnostics.dose_templates')} value={local.doseTemplates} />
                                <CountRow label={t('diagnostics.plan')} value={local.plan} />
                                <CountRow label={t('diagnostics.quick_doses')} value={local.quickDoses} />
                                <CountRow label={t('diagnostics.supplies')} value={local.supplies} />
                                <CountRow label={t('diagnostics.total_items')} value={local.totalItems} />
                            </>
                        ) : (
                            <p className={emptyNote}>{t('diagnostics.empty')}</p>
                        )}
                    </div>
                </section>

                <section>
                    <span className={sectionLabel}>{t('diagnostics.current_account_title')}</span>
                    <div className={settingsSection}>
                        {diagnostics.currentAccount ? (
                            <AccountRows account={diagnostics.currentAccount} />
                        ) : (
                            <p className={emptyNote}>{t('diagnostics.no_current_account')}</p>
                        )}
                    </div>
                </section>

                <section>
                    <span className={sectionLabel}>{t('diagnostics.other_accounts_title')}</span>
                    {diagnostics.otherAccounts.length > 0 ? (
                        <div className="space-y-4">
                            {diagnostics.otherAccounts.map(account => (
                                <div key={account.owner} className={settingsSection}>
                                    <AccountRows account={account} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className={emptyNote}>{t('diagnostics.no_other_accounts')}</p>
                    )}
                </section>

                <section>
                    <div className={settingsSection}>
                        <SettingsListItem
                            icon={Download}
                            title={t('diagnostics.export_title')}
                            description={t('diagnostics.export_desc')}
                            onClick={download}
                            showChevron={false}
                        />
                    </div>
                </section>
            </div>
        </div>
    );
};

export default StorageDiagnostics;
