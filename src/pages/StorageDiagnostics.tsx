import React, { useMemo } from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import { SettingsListItem, settingsSection } from '../components/SettingsListItem';
import { Alert, Database, Download } from '../components/icons';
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

const countClass = 'text-xs tabular-nums text-[var(--text-muted)] shrink-0';
const sectionLabel = 'text-xs font-semibold mb-2 block text-[var(--text-muted)]';

const CountRow: React.FC<{ label: string; value: number }> = ({ label, value }) => (
    <SettingsListItem
        icon={Database}
        title={label}
        trailing={<span className={countClass}>{value}</span>}
        showChevron={false}
    />
);

const AccountSummaryRow: React.FC<{ account: AccountStorageSummary }> = ({ account }) => {
    const { t } = useTranslation();
    const owner = account.owner.length > 12 ? `${account.owner.slice(0, 4)}…${account.owner.slice(-4)}` : account.owner;
    const counts = [
        `${account.events} ${t('diagnostics.events')}`,
        `${account.labResults} ${t('diagnostics.lab_results')}`,
        `${account.doseTemplates} ${t('diagnostics.dose_templates')}`,
        `${account.plan} ${t('diagnostics.plan')}`,
    ].join(' · ');
    return (
        <SettingsListItem
            icon={Database}
            title={`${t('diagnostics.account_label')} ${owner}`}
            description={`${account.keyCount} ${t('diagnostics.keys')} · ${counts}`}
            showChevron={false}
        />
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
                            <p className="py-4 text-xs leading-relaxed text-[var(--text-muted)]">
                                {t('diagnostics.empty')}
                            </p>
                        )}
                    </div>
                </section>

                <section>
                    <span className={sectionLabel}>{t('diagnostics.current_account_title')}</span>
                    <div className={settingsSection}>
                        {diagnostics.currentAccount ? (
                            <AccountSummaryRow account={diagnostics.currentAccount} />
                        ) : (
                            <p className="py-4 text-xs leading-relaxed text-[var(--text-muted)]">
                                {t('diagnostics.no_current_account')}
                            </p>
                        )}
                    </div>
                </section>

                <section>
                    <span className={sectionLabel}>{t('diagnostics.other_accounts_title')}</span>
                    <div className={settingsSection}>
                        {diagnostics.otherAccounts.length > 0 ? (
                            diagnostics.otherAccounts.map(account => (
                                <AccountSummaryRow key={account.owner} account={account} />
                            ))
                        ) : (
                            <p className="py-4 text-xs leading-relaxed text-[var(--text-muted)]">
                                {t('diagnostics.no_other_accounts')}
                            </p>
                        )}
                    </div>
                </section>

                <section>
                    <div className={settingsSection}>
                        <SettingsListItem
                            icon={Download}
                            title={t('diagnostics.export_title')}
                            description={t('diagnostics.export_desc')}
                            onClick={download}
                            showChevron={false}
                            trailing={
                                <span className="shrink-0 text-xs font-medium text-[var(--accent-ink)]">
                                    {t('diagnostics.export_btn')}
                                </span>
                            }
                        />
                    </div>
                </section>
            </div>
        </div>
    );
};

export default StorageDiagnostics;
