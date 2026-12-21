import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { adminCredentialBinding } from '../src/server/loginDevice';

const root = join(__dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('security review follow-ups', () => {
    it('binds an admin token to the password that minted it', async () => {
        const first = await adminCredentialBinding('jwt-secret', 'operator-password');
        expect(first).toHaveLength(32);
        expect(await adminCredentialBinding('jwt-secret', 'operator-password')).toBe(first);
        expect(await adminCredentialBinding('jwt-secret', 'changed-password')).not.toBe(first);
        expect(await adminCredentialBinding('other-secret', 'operator-password')).not.toBe(first);
    });

    it('checks the admin password binding on every admin request', () => {
        const auth = read('src/server/routes/auth.ts');
        const worker = read('src/server/worker.ts');

        expect(auth).toContain('apw: await adminCredentialBinding');
        expect(worker).toContain("payload.role === 'admin'");
        expect(worker).toContain('adminCredentialBinding');
        expect(worker).toContain('timingSafeEqual');
        // Rotating JWT_SECRET must also take effect on a warm isolate.
        expect(worker).toContain('cachedJWTSecretSource');
    });

    it('requires a second factor for passkey sign-in when TOTP is enabled', () => {
        const auth = read('src/server/routes/auth.ts');
        const start = auth.indexOf("url.pathname === '/api/auth/passkey-verify'");
        expect(start).toBeGreaterThan(-1);
        // passkey-verify is the last public auth route in this file.
        const passkeyVerify = auth.slice(start);

        expect(passkeyVerify).toContain('TWO_FACTOR_REQUIRED');
        expect(passkeyVerify).toContain('userRow.totp_secret');
        expect(passkeyVerify).toContain('consumeTOTP');
        expect(passkeyVerify).toContain('verifyAndConsumeBackupCode');
        // The challenge row is deleted on first use. It must be consumed only
        // after the second factor succeeds, or the TOTP retry cannot reuse
        // the same challenge token.
        expect(passkeyVerify.indexOf('consumeWebAuthnChallenge')).toBeGreaterThan(
            passkeyVerify.indexOf('TWO_FACTOR_REQUIRED'),
        );
    });

    it('sends the second factor with the passkey retry', () => {
        const service = read('src/services/auth.ts');
        const account = read('src/pages/Account.tsx');
        const start = service.indexOf('async passkeyAuthVerify');
        expect(start).toBeGreaterThan(-1);
        const verify = service.slice(start, start + 1500);

        expect(verify).toContain('totp_code');
        expect(verify).toContain('backup_code');
        expect(verify).toContain('TWO_FACTOR_REQUIRED');
        expect(account).toContain('pendingPasskeyRef');
    });

    it('returns the same empty avatar response for known and unknown users', () => {
        const publicRoutes = read('src/server/routes/public.ts');
        const start = publicRoutes.indexOf("url.pathname.startsWith('/api/user/avatar/')");
        const end = publicRoutes.indexOf('// F2F CLI token exchange', start);
        expect(start).toBeGreaterThan(-1);
        expect(end).toBeGreaterThan(start);
        const avatarRoute = publicRoutes.slice(start, end);

        expect(avatarRoute).toContain('emptyAvatar');
        expect(avatarRoute).toContain('status: 204');
        expect(avatarRoute).not.toContain('genericNotFound');
    });

    it('lets the desktop shell load remote avatars and run Vite in development', () => {
        const config = JSON.parse(read('src-tauri/tauri.conf.json'));
        const csp: string = config.app.security.csp;
        const imgSrc = csp
            .split(';')
            .map((directive: string) => directive.trim())
            .find((directive: string) => directive.startsWith('img-src'));
        expect(imgSrc).toContain('https:');

        const devCsp: string = config.app.security.devCsp;
        expect(typeof devCsp).toBe('string');
        expect(devCsp).toContain("script-src 'self' 'unsafe-inline'");
        expect(devCsp).toContain('ws://localhost:*');
        expect(csp).toContain("script-src 'self'");
        expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    });

    it('resets and reloads the password-prompt factors instead of flashing a code field', () => {
        const prompt = read('src/components/PasswordPrompt.tsx');

        expect(prompt).toContain('setFactors(null)');
        expect(prompt).toContain('setFactorsChecked(false)');
        expect(prompt).toContain('setFactors({ totp: true, passkey: false })');
        expect(prompt).toContain('factorsLoading');
        expect(prompt).toContain('passkeyError ?? error');
        expect(prompt).not.toContain('shownError = error ?? passkeyError');
    });

    it('reveals the second-factor field when password change needs step-up', () => {
        const page = read('src/pages/ChangePassword.tsx');
        const start = page.indexOf('} catch (e: any) {');
        const catchBlock = page.slice(start, page.indexOf('} finally {', start));

        expect(start).toBeGreaterThan(-1);
        expect(catchBlock).toContain('setStepUp(true)');
        expect(catchBlock).toContain("errCode === 'STEP_UP_REQUIRED'");
    });
});
