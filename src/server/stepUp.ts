import bcrypt from 'bcryptjs';
import { jwtVerify } from 'jose';
import { consumeTOTP, verifyAndConsumeBackupCode } from './totp';
import { consumeWebAuthnChallenge } from './webauthnChallenges';
import { verifyPasskeyAssertion } from './webauthn';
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
 *
 * The factor can be a TOTP code, a backup code, or a fresh assertion from one
 * of the account's own passkeys (`passkey_assertion`, from
 * /api/user/passkey/step-up-options). Without the last, an account whose only
 * factor is a passkey had to spend a one-time backup code on every change.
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
    const assertion = body?.passkey_assertion;
    if (!totpCode && !backupCode && !assertion) return 'required';

    if (!totpCode && !backupCode) {
        return (await verifyStepUpPasskey(env, userId, jwtSecret, assertion)) ? 'ok' : 'invalid';
    }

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

/**
 * A passkey assertion made for this user's step-up challenge. The challenge
 * token is signed with the user's id and purpose, the credential must be one
 * of this user's passkeys, and the challenge row is spent on success so the
 * assertion cannot be replayed.
 */
async function verifyStepUpPasskey(env: Env, userId: string, jwtSecret: string, raw: unknown): Promise<boolean> {
    if (!raw || typeof raw !== 'object') return false;
    const { challengeToken, credential } = raw as { challengeToken?: unknown; credential?: any };
    if (typeof challengeToken !== 'string' || !credential || typeof credential.id !== 'string') return false;
    const response = credential.response;
    if (
        !response ||
        typeof response.clientDataJSON !== 'string' ||
        typeof response.authenticatorData !== 'string' ||
        typeof response.signature !== 'string'
    ) {
        return false;
    }

    let payload: Record<string, unknown>;
    try {
        ({ payload } = await jwtVerify(challengeToken, new TextEncoder().encode(jwtSecret), {
            algorithms: ['HS256'],
        }));
    } catch {
        return false;
    }
    if (payload.purpose !== 'passkey-step-up' || payload.uid !== userId) return false;
    const challenge = typeof payload.challenge === 'string' ? payload.challenge : '';
    const origin = typeof payload.origin === 'string' ? payload.origin : '';
    if (!challenge || !origin) return false;
    let rpId: string;
    try {
        rpId = new URL(origin).hostname;
    } catch {
        return false;
    }

    const row = (await env.DB.prepare(
        'SELECT id, public_key_x, public_key_y, counter FROM passkeys WHERE credential_id = ? AND user_id = ?',
    )
        .bind(credential.id, userId)
        .first()) as { id: string; public_key_x: string; public_key_y: string; counter: number } | null;
    if (!row) return false;

    let newCounter: number;
    try {
        newCounter = await verifyPasskeyAssertion(
            response.clientDataJSON,
            response.authenticatorData,
            response.signature,
            row.public_key_x,
            row.public_key_y,
            row.counter,
            origin,
            rpId,
            challenge,
        );
    } catch {
        return false;
    }
    if (!(await consumeWebAuthnChallenge(env, challenge, 'passkey-step-up'))) return false;
    await env.DB.prepare('UPDATE passkeys SET counter = ? WHERE id = ?').bind(newCounter, row.id).run();
    return true;
}
