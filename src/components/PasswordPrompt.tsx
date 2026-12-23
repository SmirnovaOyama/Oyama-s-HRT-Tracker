import { useState, useEffect, useId } from 'react';
import { useTranslation } from '../contexts/LanguageContext';
import { PromptPlace, useInlineHost } from '../contexts/DialogContext';
import { useEscape } from '../hooks/useEscape';
import { authService, type PasskeyStepUp } from '../services/auth';

interface PasswordPromptProps {
    isOpen: boolean;
    onClose: () => void;
    /** `passkeyAssertion` is set when the second factor was a passkey. */
    onConfirm: (pw: string, code: string, passkeyAssertion?: PasskeyStepUp) => void;
    title?: string;
    description?: string;
    error?: string | null;
    loading?: boolean;
    /** Mask the input as a password field (defaults to the legacy visible text). */
    masked?: boolean;
    /** Ask for the current TOTP or backup code alongside the password. */
    secondFactor?: boolean;
    /** Permit an empty code for accounts without a second factor. */
    secondFactorOptional?: boolean;
    /** The session, so an account with a passkey can confirm with it on OK
     *  instead of being asked for a code it may not have. */
    token?: string | null;
    /** What the password is for (a backup, a passkey), when one page asks for
     *  several: a new one moves the line under the row pressed for it. */
    anchorKey?: string | number;
}

/**
 * Asks for a password as a line in the page, right under what needed it (an
 * encrypted file being imported, a cloud backup being opened, a security
 * change), the same way the app's other prompts do. There is no dialog.
 */
const PasswordPrompt = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    error,
    loading,
    masked,
    secondFactor,
    secondFactorOptional,
    token,
    anchorKey,
}: PasswordPromptProps) => {
    const { t } = useTranslation();
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');
    const [factors, setFactors] = useState<{ totp: boolean; passkey: boolean } | null>(null);
    const [factorsChecked, setFactorsChecked] = useState(false);
    const [useCode, setUseCode] = useState(false);
    const [proving, setProving] = useState(false);
    const [passkeyError, setPasskeyError] = useState<string | null>(null);
    const host = useInlineHost(isOpen, anchorKey);
    const id = useId();

    useEscape(onClose, isOpen);

    useEffect(() => {
        setPassword('');
        setCode('');
        setUseCode(false);
        setPasskeyError(null);
        setFactors(null);
        setFactorsChecked(false);
    }, [isOpen]);

    // Which factors the account has decides between the passkey and a code.
    useEffect(() => {
        if (!isOpen || !secondFactor || !token) return;
        let cancelled = false;
        authService
            .get2FAStatus(token)
            .then(s => {
                if (cancelled) return;
                setFactors({
                    totp: Boolean(s.totp),
                    passkey: Boolean(s.passkey) && typeof window !== 'undefined' && !!window.PublicKeyCredential,
                });
                setFactorsChecked(true);
            })
            .catch(() => {
                if (cancelled) return;
                // Surface the generic code field if the status probe fails.
                setFactors({ totp: true, passkey: false });
                setFactorsChecked(true);
            });
        return () => {
            cancelled = true;
        };
    }, [isOpen, secondFactor, token]);

    if (!isOpen) return null;

    const factorsLoading = !!secondFactor && !!token && !factorsChecked;
    const passkeyMode = !!secondFactor && !!token && !!factors?.passkey && !useCode;
    const showCode = !!secondFactor && !passkeyMode && !factorsLoading;
    // A passkey-only account has backup codes but no authenticator.
    const backupOnly = !!factors && !factors.totp;
    const codeNeeded = showCode && !secondFactorOptional;
    const busy = loading || proving || factorsLoading;

    const confirm = async () => {
        setPasskeyError(null);
        if (!passkeyMode) {
            onConfirm(password, code);
            return;
        }
        setProving(true);
        try {
            const assertion = await authService.passkeyStepUp(token!);
            // Dismissing the passkey sheet is a change of mind, not an error.
            if (assertion) onConfirm(password, '', assertion);
        } catch (e: any) {
            setPasskeyError(e?.message || t('auth.passkey_failed'));
        } finally {
            setProving(false);
        }
    };
    const shownError = passkeyError ?? error;

    const line = (
        <form
            className="inline-prompt m-appear"
            aria-labelledby={`${id}-title`}
            onSubmit={e => {
                e.preventDefault();
                if (password && (!codeNeeded || code) && !busy) void confirm();
            }}
        >
            <div className="inline-prompt-text basis-full">
                <p id={`${id}-title`} className="inline-prompt-title">
                    {title ?? t('import.password_title')}
                </p>
                <p className="inline-prompt-message">{description ?? t('import.password_desc')}</p>
                <input
                    type={masked ? 'password' : 'text'}
                    value={password}
                    onChange={e => {
                        setPassword(e.target.value);
                        setPasskeyError(null);
                    }}
                    className="input-base mt-2"
                    placeholder={t('auth.password')}
                    aria-label={t('auth.password')}
                    aria-invalid={shownError ? true : undefined}
                    aria-describedby={shownError ? `${id}-error` : undefined}
                    autoComplete="current-password"
                    autoFocus
                />
                {passkeyMode && (
                    <>
                        <p className="mt-2 text-xs text-[var(--text-muted)]">{t('account.step_up_passkey_hint')}</p>
                        <button
                            type="button"
                            onClick={() => {
                                setUseCode(true);
                                setPasskeyError(null);
                            }}
                            className="mt-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)] underline underline-offset-2"
                        >
                            {t(backupOnly ? 'account.step_up_use_backup' : 'account.step_up_use_code')}
                        </button>
                    </>
                )}
                {showCode && (
                    <>
                        <input
                            type="text"
                            value={code}
                            onChange={e => {
                                setCode(e.target.value);
                                setPasskeyError(null);
                            }}
                            className="input-base mt-2"
                            placeholder={t(backupOnly ? 'account.step_up_backup_placeholder' : 'auth.totp_placeholder')}
                            aria-label={t(backupOnly ? 'account.step_up_backup_placeholder' : 'account.2fa_code')}
                            inputMode="text"
                            autoComplete="one-time-code"
                        />
                        <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                            {t(backupOnly ? 'account.step_up_backup_hint' : 'account.step_up_hint')}
                        </p>
                        {factors?.passkey && token && (
                            <button
                                type="button"
                                onClick={() => {
                                    setUseCode(false);
                                    setCode('');
                                    setPasskeyError(null);
                                }}
                                className="mt-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)] underline underline-offset-2"
                            >
                                {t('account.step_up_use_passkey')}
                            </button>
                        )}
                    </>
                )}
                {shownError && (
                    <p id={`${id}-error`} className="field-hint is-error">
                        {shownError}
                    </p>
                )}
            </div>
            <div className="inline-prompt-actions">
                <button type="button" onClick={onClose} className="btn-secondary btn-sm">
                    {t('btn.cancel')}
                </button>
                <button
                    type="submit"
                    disabled={!password || (codeNeeded && !code) || busy}
                    className="btn-primary btn-sm"
                >
                    {t('btn.ok')}
                </button>
            </div>
        </form>
    );

    return <PromptPlace host={host}>{line}</PromptPlace>;
};

export default PasswordPrompt;
