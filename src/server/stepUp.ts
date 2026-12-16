import bcrypt from 'bcryptjs';
import { consumeTOTP, verifyAndConsumeBackupCode } from './totp';
import type { Env } from './env';

const DUMMY_PASSWORD_HASH = '$2a$10$CCCCCCCCCCCCCCCCCCCCC.O0D3I6./CCCCCCCCCCCCCCCCCCCCCCC';

/**
 * Recent-authentication check for security-sensitive account changes.
 *
 * A password is not enough to replace the factors that protect an account:
 * otherwise a stolen session and password can enrol an attacker-controlled
 * passkey or rotate the recovery codes and keep the account after the victim
 * signs out every session. Accounts with no second factor keep the older
 * password-only behavior until they add one.
 */
export type StepUpState = 'ok' | 'required' | 'invalid';

export async function checkStepUp(
    env: Env,
    userId: string,
    jwtSecret: string,
    body: Record<string, unknown> | null | undefined,
): Promise<StepUpState> {
    const user = (await env.DB.prepare('SELECT totp_secret FROM users WHERE id = ?').bind(userId).first()) as {
        totp_secret?: string | null;
    } | null;
    const passkeys = (await env.DB.prepare('SELECT COUNT(*) AS n FROM passkeys WHERE user_id = ?')
        .bind(userId)
        .first()) as { n?: number } | null;
    const backupCodes = (await env.DB.prepare(
        'SELECT COUNT(*) AS n FROM backup_codes WHERE user_id = ? AND used_at IS NULL',
    )
        .bind(userId)
        .first()) as { n?: number } | null;

    const hasSecondFactor =
        Boolean(user?.totp_secret) || Number(passkeys?.n ?? 0) > 0 || Number(backupCodes?.n ?? 0) > 0;
    if (!hasSecondFactor) return 'ok';

    const totpCode = typeof body?.totp_code === 'string' ? body.totp_code : '';
    const backupCode = typeof body?.backup_code === 'string' ? body.backup_code : '';
    if (!totpCode && !backupCode) return 'required';

    if (backupCode) {
        return (await verifyAndConsumeBackupCode(env, userId, backupCode, jwtSecret)) ? 'ok' : 'invalid';
    }
    if (!user?.totp_secret) return 'invalid';
    return (await consumeTOTP(env, userId, user.totp_secret, totpCode)) ? 'ok' : 'invalid';
}

/**
 * Password + second factor for a standalone security action, where the route
 * did not already verify a password. `checkStepUp` stays password-free because
 * password-change and passkey routes check it themselves.
 */
export async function checkReauth(
    env: Env,
    userId: string,
    jwtSecret: string,
    body: Record<string, unknown> | null | undefined,
): Promise<StepUpState> {
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!password) return 'required';
    const row = (await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(userId).first()) as {
        password_hash?: string | null;
    } | null;
    const passwordOk = await bcrypt.compare(password, row?.password_hash || DUMMY_PASSWORD_HASH);
    if (!passwordOk) return 'invalid';
    return checkStepUp(env, userId, jwtSecret, body);
}
