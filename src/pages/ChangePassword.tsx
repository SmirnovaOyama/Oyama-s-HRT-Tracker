import React, { useState, useEffect, useId } from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import { Lock } from '../components/icons';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../contexts/LanguageContext';
import { useDialog } from '../contexts/DialogContext';
import { apiErrorCode } from '../services/apiClient';
import { authService } from '../services/auth';
import { settingsMuted } from '../components/SettingsListItem';
import { newPasswordLevel } from '../shared/passwordStrength';
import PasswordStrengthHint from '../components/PasswordStrengthHint';
import { BusyLabel } from '../components/StableLabel';

const ChangePassword: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { t } = useTranslation();
    const { showDialog } = useDialog();
    const { changePassword, token } = useAuth();
    const [current, setCurrent] = useState('');
    const [newPass, setNewPass] = useState('');
    const [confirm, setConfirm] = useState('');
    const [code, setCode] = useState('');
    // Changing a password hands out a new credential, so an account with a
    // second factor has to prove it. Accounts without one keep the old flow.
    const [stepUp, setStepUp] = useState(false);
    const [hasTotp, setHasTotp] = useState(false);
    // An account with a passkey proves it with the passkey on Save, so a
    // passkey-only account is not asked for a code it does not have. The
    // code field stays one tap away for backup codes and authenticators.
    const [hasPasskey, setHasPasskey] = useState(false);
    const [useCode, setUseCode] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const id = useId();

    useEffect(() => {
        if (!token) return;
        let cancelled = false;
        authService
            .get2FAStatus(token)
            .then(status => {
                if (cancelled) return;
                setStepUp(Boolean(status.totp || status.passkey || (status.backupCodes ?? 0) > 0));
                setHasTotp(Boolean(status.totp));
                setHasPasskey(Boolean(status.passkey) && typeof window !== 'undefined' && !!window.PublicKeyCredential);
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [token]);

    const muted = settingsMuted;
    const labelCls = `block text-xs font-medium mb-1.5 ${muted}`;

    // The server enforces the same rule; checking here keeps the feedback
    // local and worded in the reader's language.
    const level = newPasswordLevel(newPass);
    const passwordBlocked = level === 'weak' || level === 'tooLong';
    const passkeyMode = stepUp && hasPasskey && !useCode;
    const needsCode = stepUp && !passkeyMode;

    // A form, so Enter in the last field submits and password managers see
    // which field is which.
    const handleSubmit = async (ev: React.FormEvent) => {
        ev.preventDefault();
        if (!current || !newPass || !confirm || (needsCode && !code.trim())) return;
        if (newPass !== confirm) {
            setError(t('pw.mismatch'));
            return;
        }
        if (newPass.length < 8) {
            setError(t('pw.too_short'));
            return;
        }
        if (passwordBlocked) {
            setError(t(level === 'tooLong' ? 'pw.too_long' : 'pw.too_weak'));
            return;
        }

        setIsLoading(true);
        setError('');
        try {
            let result;
            if (passkeyMode) {
                const assertion = await authService.passkeyStepUp(token!);
                // Dismissing the passkey sheet is a change of mind, not an error.
                if (!assertion) return;
                result = await changePassword(current, newPass, undefined, undefined, assertion);
            } else {
                const trimmed = code.trim();
                const totpCode = /^\d{6}$/.test(trimmed) ? trimmed : undefined;
                const backupCode = trimmed && !totpCode ? trimmed : undefined;
                result = await changePassword(current, newPass, totpCode, backupCode);
            }
            onBack();
            const backupSafe =
                result.rotation === 'rotated' || result.rotation === 'empty' || result.rotation === 'unchanged';
            // The page just closing said nothing about whether it worked, nor
            // that every other device had been signed out by it. A live link
            // that could not be re-sealed needs its own warning.
            const message = result.shareRewrapFailed
                ? t('account.change_password_share_warning')
                : t(backupSafe ? 'account.change_password_done' : 'account.change_password_backup_warning');
            showDialog('alert', message, undefined, { title: t('account.change_password') });
        } catch (e: any) {
            // The worker's "Incorrect password" is English; say it in the
            // reader's language.
            const errCode = apiErrorCode(e);
            // If the status probe failed, the page did not show the second
            // factor field. The server's rejection tells us one is required.
            if (
                errCode === 'STEP_UP_REQUIRED' ||
                errCode === 'TWO_FACTOR_INVALID' ||
                errCode === 'TWO_FACTOR_REQUIRED'
            ) {
                setStepUp(true);
            }
            setError(
                errCode === 'INVALID_CREDENTIALS'
                    ? t('account.current_password_wrong')
                    : errCode === 'TWO_FACTOR_INVALID' ||
                        errCode === 'STEP_UP_REQUIRED' ||
                        errCode === 'TWO_FACTOR_REQUIRED'
                      ? t('account.2fa_verify_failed')
                      : e.message,
            );
        } finally {
            setIsLoading(false);
        }
    };

    const errorId = `${id}-error`;

    return (
        <div className="relative md:pb-32">
            <PageHeader onBack={onBack} title={t('account.change_password')} />

            <div className={`${PAGE_COLUMN} mt-4 space-y-5 [&>*]:max-w-md`}>
                <div className="flex items-start gap-3">
                    <span className="icon-line text-sm leading-relaxed">
                        <Lock size={18} className={muted} />
                    </span>
                    <p className={`text-sm leading-relaxed ${muted}`}>{t('account.change_password_desc')}</p>
                </div>

                {/* Said before the change rather than discovered after it: the
                    cloud key comes from the password, so older backups stay
                    locked to the old one (AuthContext's changePassword), and
                    the worker signs out every other session. */}
                <p className="callout">{t('account.change_password_backups_note')}</p>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <p id={errorId} role="alert" className="text-sm text-[var(--danger)]">
                            {error}
                        </p>
                    )}

                    <div className="space-y-4">
                        <div>
                            <label htmlFor={`${id}-current`} className={labelCls}>
                                {t('account.current_password')}
                            </label>
                            <input
                                id={`${id}-current`}
                                type="password"
                                value={current}
                                onChange={e => setCurrent(e.target.value)}
                                className="input-base"
                                autoComplete="current-password"
                                autoFocus
                                aria-describedby={error ? errorId : undefined}
                            />
                        </div>
                        {passkeyMode && (
                            <div>
                                <p className={`text-xs ${muted}`}>{t('account.step_up_passkey_hint')}</p>
                                <button
                                    type="button"
                                    onClick={() => setUseCode(true)}
                                    className="mt-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text)] underline underline-offset-2"
                                >
                                    {t(hasTotp ? 'account.step_up_use_code' : 'account.step_up_use_backup')}
                                </button>
                            </div>
                        )}
                        {needsCode && (
                            <div>
                                <label htmlFor={`${id}-code`} className={labelCls}>
                                    {t(hasTotp ? 'account.2fa_code' : 'account.step_up_backup_placeholder')}
                                </label>
                                <input
                                    id={`${id}-code`}
                                    type="text"
                                    value={code}
                                    onChange={e => setCode(e.target.value)}
                                    className="input-base"
                                    placeholder={t(
                                        hasTotp ? 'auth.totp_placeholder' : 'account.step_up_backup_placeholder',
                                    )}
                                    autoComplete="one-time-code"
                                />
                                <p className={`mt-1.5 text-xs ${muted}`}>
                                    {t(hasTotp ? 'account.step_up_hint' : 'account.step_up_backup_hint')}
                                </p>
                                {hasPasskey && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setUseCode(false);
                                            setCode('');
                                        }}
                                        className="mt-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)] underline underline-offset-2"
                                    >
                                        {t('account.step_up_use_passkey')}
                                    </button>
                                )}
                            </div>
                        )}
                        <div>
                            <label htmlFor={`${id}-new`} className={labelCls}>
                                {t('account.new_password')}
                            </label>
                            <input
                                id={`${id}-new`}
                                type="password"
                                value={newPass}
                                onChange={e => setNewPass(e.target.value)}
                                className="input-base"
                                autoComplete="new-password"
                                aria-describedby={[`${id}-rule`, error ? errorId : ''].filter(Boolean).join(' ')}
                            />
                            {/* The rule up front, not only as the error after Save. */}
                            <p id={`${id}-rule`} className={`mt-1.5 text-xs ${muted}`}>
                                {t('pw.too_short')}
                            </p>
                            <PasswordStrengthHint level={level} className="mt-1 empty:mt-0" />
                        </div>
                        <div>
                            <label htmlFor={`${id}-confirm`} className={labelCls}>
                                {t('account.confirm_password')}
                            </label>
                            <input
                                id={`${id}-confirm`}
                                type="password"
                                value={confirm}
                                onChange={e => setConfirm(e.target.value)}
                                className="input-base"
                                autoComplete="new-password"
                                aria-describedby={error ? errorId : undefined}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={
                            !current ||
                            !newPass ||
                            !confirm ||
                            (needsCode && !code.trim()) ||
                            isLoading ||
                            passwordBlocked
                        }
                        className="btn-primary w-full"
                    >
                        <BusyLabel busy={isLoading}>{t('btn.save')}</BusyLabel>
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ChangePassword;
