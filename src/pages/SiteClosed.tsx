import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useAppPreferences } from '../app/useAppPreferences';
import everyone from '../assets/everyone.webp';
import CustomSelect from '../components/CustomSelect';
import { Busy, Cloud, CloudOff, Database, Lock, Logout } from '../components/icons';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import PageLoading from '../components/PageLoading';
import PasswordPrompt from '../components/PasswordPrompt';
import { SettingsListItem, settingsSection } from '../components/SettingsListItem';
import { BusyLabel } from '../components/StableLabel';
import UpdatePrompt from '../components/UpdatePrompt';
import { useAuth } from '../contexts/AuthContext';
import { useDialog } from '../contexts/DialogContext';
import { useHRTMode } from '../contexts/HRTModeContext';
import { useTranslation } from '../contexts/LanguageContext';
import type { Lang } from '../i18n/translations';
import { Account } from '../routes/lazyPages';
import { LOCAL_OWNER } from '../utils/backupState';
import { describeCompleteBackupExportWarning } from '../utils/backupWarnings';
import { summarizeLocalData } from '../utils/localDataMigration';
import { buildClosedSiteBackup, countRecords, openCloudCopy, readCloudCopy } from '../utils/closedSiteBackup';
import type { SyncState } from '../utils/syncMerge';

const REPO = 'https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker';

const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="h-[100dvh] w-full overflow-y-auto bg-[var(--bg)] pt-[env(safe-area-inset-top,0px)] font-sans text-[var(--text)]">
        {children}
    </div>
);

/** What a share link shows while the site is closed. */
export const ClosedShareNotice: React.FC = () => {
    const { t } = useTranslation();
    return (
        <Frame>
            <PageHeader title={t('closed.title')} />
            <p className={`${PAGE_COLUMN} mt-3 text-sm leading-relaxed`}>{t('closed.share')}</p>
        </Frame>
    );
};

/** The account's cloud backup, as far as it has got. */
type Copy =
    | { status: 'none' | 'loading' | 'empty' | 'failed' }
    | { status: 'ok'; state: SyncState }
    | { status: 'locked'; raw: unknown };

const nothing = () => {};

/**
 * The whole app while the hosted site is closed (shared/siteClosed.ts): it
 * says so, and offers everything the person has recorded as one file. Records
 * are only read here, never changed.
 */
const SiteClosed: React.FC = () => {
    const { t, lang, setLang } = useTranslation();
    const { showDialog } = useDialog();
    const { mode } = useHRTMode();
    const { user, token, logout } = useAuth();
    // Also what puts the chosen theme on the page.
    const { languageOptions } = useAppPreferences(setLang);

    const [copy, setCopy] = useState<Copy>({ status: 'none' });
    const [attempt, setAttempt] = useState(0);
    const [signingIn, setSigningIn] = useState(false);
    const [saved, setSaved] = useState(false);
    const [unlocking, setUnlocking] = useState(false);
    const [unlockBusy, setUnlockBusy] = useState(false);
    const [unlockError, setUnlockError] = useState<string | null>(null);

    const userId = user?.id ?? null;
    const owner = userId ?? LOCAL_OWNER;

    useEffect(() => {
        setSaved(false);
        setUnlocking(false);
        if (!token || !userId) {
            setCopy({ status: 'none' });
            return;
        }
        setSigningIn(false);
        let current = true;
        setCopy({ status: 'loading' });
        readCloudCopy(token).then(
            read => current && setCopy(read.status === 'unreadable' ? { status: 'failed' } : read),
            () => current && setCopy({ status: 'failed' }),
        );
        return () => {
            current = false;
        };
    }, [token, userId, attempt]);

    const cloud = copy.status === 'ok' ? copy.state : null;
    // A signed-in reader's first render still has the token without the user.
    const loading = copy.status === 'loading' || (!!token && !user);

    const counts = useMemo(() => {
        try {
            return countRecords(buildClosedSiteBackup(localStorage, owner, mode, cloud));
        } catch {
            return null;
        }
    }, [owner, mode, cloud]);
    // Signed out, `owner` is already the signed-out records.
    const signedOutItems = useMemo(() => (userId ? summarizeLocalData(localStorage).totalItems : 0), [userId]);

    const download = (from: string, state: SyncState | null) => {
        const warning = describeCompleteBackupExportWarning(t);
        showDialog(
            'confirm',
            warning.message,
            () => {
                try {
                    const report = buildClosedSiteBackup(localStorage, from, mode, state);
                    const url = URL.createObjectURL(
                        new Blob([JSON.stringify(report.bundle, null, 2)], { type: 'application/json' }),
                    );
                    const link = document.createElement('a');
                    link.href = url;
                    const day = new Date().toISOString().split('T')[0];
                    link.download = `hrt-complete-backup-${userId && from === LOCAL_OWNER ? 'signed-out-' : ''}${day}.json`;
                    link.click();
                    URL.revokeObjectURL(url);
                    setSaved(true);
                    if (report.issues.length) console.warn('Complete backup export:', report.issues);
                    if (report.invalidRecords > 0) {
                        showDialog('alert', t('export.complete_skipped').replace('{n}', String(report.invalidRecords)));
                    }
                } catch (err) {
                    console.error(err);
                    showDialog('alert', t('export.complete_failed'));
                }
            },
            { title: warning.title, confirmLabel: warning.confirmLabel },
        );
    };

    const unlock = async (password: string) => {
        if (copy.status !== 'locked' || !userId) return;
        setUnlockBusy(true);
        setUnlockError(null);
        try {
            const state = await openCloudCopy(copy.raw, password, userId);
            if (state) {
                setCopy({ status: 'ok', state });
                setUnlocking(false);
            } else {
                setUnlockError(t('account.unlock_failed'));
            }
        } catch {
            setUnlockError(t('account.unlock_failed'));
        } finally {
            setUnlockBusy(false);
        }
    };

    const accent = (label: string) => (
        <span className="shrink-0 text-xs font-medium text-[var(--accent-ink)]">{label}</span>
    );

    const accountRow = () => {
        if (loading) {
            return (
                <SettingsListItem
                    icon={<Busy size={20} className="shrink-0 animate-spin text-[var(--text-muted)]" />}
                    title={t('closed.cloud')}
                    description={t('closed.cloud_loading')}
                />
            );
        }
        if (!user) {
            return (
                <SettingsListItem
                    icon={Cloud}
                    title={t('closed.cloud')}
                    description={t('closed.cloud_sign_in')}
                    onClick={() => setSigningIn(open => !open)}
                    showChevron={false}
                    trailing={accent(signingIn ? t('btn.cancel') : t('auth.sign_in'))}
                />
            );
        }
        if (copy.status === 'locked') {
            return (
                <SettingsListItem
                    icon={Lock}
                    title={t('closed.cloud')}
                    description={t('closed.cloud_locked')}
                    onClick={() => {
                        setUnlockError(null);
                        setUnlocking(true);
                    }}
                    showChevron={false}
                    trailing={accent(t('sync.unlock_action'))}
                />
            );
        }
        if (copy.status === 'failed') {
            return (
                <SettingsListItem
                    icon={CloudOff}
                    title={t('closed.cloud')}
                    description={t('closed.cloud_failed')}
                    onClick={() => setAttempt(n => n + 1)}
                    showChevron={false}
                    trailing={accent(t('account.retry'))}
                />
            );
        }
        return (
            <SettingsListItem
                icon={Cloud}
                title={t('closed.cloud')}
                description={t(copy.status === 'ok' ? 'closed.cloud_included' : 'closed.cloud_empty')}
            />
        );
    };

    return (
        <Frame>
            <UpdatePrompt />
            <PageHeader title={t('closed.title')} />
            <div id="prompt-slot" className="relative z-30" />
            <main data-prompt-area className={`${PAGE_COLUMN} mt-3 space-y-8 pb-16`}>
                <div className="space-y-3 text-sm leading-relaxed">
                    <p>{t('closed.body')}</p>
                    <p>{t('closed.advice')}</p>
                </div>

                <div>
                    <button
                        type="button"
                        onClick={() => download(owner, cloud)}
                        disabled={loading}
                        className="btn-primary w-full"
                    >
                        <BusyLabel busy={loading}>{t('closed.download')}</BusyLabel>
                    </button>
                    {!loading && counts && (
                        <p className="field-hint">
                            {counts.doses + counts.labs === 0
                                ? t(user ? 'closed.contents_none' : 'closed.contents_none_here')
                                : t('closed.contents')
                                      .replace('{doses}', String(counts.doses))
                                      .replace('{labs}', String(counts.labs))}
                        </p>
                    )}
                    <p role="status" className="field-hint empty:hidden">
                        {saved ? t('closed.saved') : ''}
                    </p>
                </div>

                <div>
                    <div className={settingsSection}>
                        {accountRow()}
                        {signedOutItems > 0 && (
                            <SettingsListItem
                                icon={Database}
                                title={t('closed.signed_out')}
                                description={t('closed.signed_out_desc')}
                                onClick={() => download(LOCAL_OWNER, null)}
                                showChevron={false}
                                trailing={accent(t('export.complete_confirm_btn'))}
                            />
                        )}
                        {user && (
                            <SettingsListItem
                                icon={Logout}
                                title={t('account.sign_out')}
                                description={user.username}
                                onClick={() => void logout({ keepRecords: true })}
                                showChevron={false}
                            />
                        )}
                    </div>
                    {signingIn && !user && (
                        <Suspense fallback={<PageLoading />}>
                            <Account
                                signInOnly
                                t={t}
                                user={null}
                                token={null}
                                onLogout={nothing}
                                onCloudSave={nothing}
                                onCloudLoad={nothing}
                                onCloudMerge={nothing}
                                localData={{ events: [], labResults: [], doseTemplates: [], weight: 0 }}
                                localImportSummary={summarizeLocalData(localStorage)}
                                onImportLocalData={nothing}
                                onNavigate={nothing}
                                twoFAEnabled={false}
                                onTwoFAStatusChange={nothing}
                                syncStatus="off"
                                syncErrorCode={null}
                                lastSyncedAt={null}
                            />
                        </Suspense>
                    )}
                </div>

                <section>
                    <h2 className="text-sm font-medium">{t('closed.fork_title')}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">{t('closed.fork_desc')}</p>
                    <div className="mt-4 flex flex-wrap gap-3">
                        <a href={`${REPO}/fork`} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                            {t('closed.fork')}
                        </a>
                        <a
                            href={`${REPO}/blob/main/${lang === 'zh' ? 'docs/README.zh-CN.md' : 'README.md'}#cloudflare`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary"
                        >
                            {t('closed.fork_guide')}
                        </a>
                    </div>
                </section>

                <CustomSelect
                    inline
                    label={t('drawer.lang')}
                    value={lang}
                    onChange={next => setLang(next as Lang)}
                    options={languageOptions}
                />

                <figure lang="en" className="max-w-sm">
                    <img
                        src={everyone}
                        alt=""
                        width={1200}
                        height={670}
                        className="h-auto w-full rounded-[var(--radius-lg)]"
                    />
                    <figcaption className="mt-2 text-xs text-[var(--text-muted)]">
                        Maintained by everyone on this planet. The one cannot be defeated
                    </figcaption>
                </figure>
            </main>

            <PasswordPrompt
                isOpen={unlocking}
                onClose={() => setUnlocking(false)}
                onConfirm={unlock}
                title={t('account.unlock_title')}
                description={t('account.unlock_desc')}
                error={unlockError}
                loading={unlockBusy}
                masked
            />
        </Frame>
    );
};

export default SiteClosed;
