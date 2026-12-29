import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('Support page replacement', () => {
    it('removes the vote page and prompt and adds the Support page', () => {
        expect(existsSync('src/pages/Support.tsx')).toBe(true);
        expect(existsSync('src/pages/CommunityVote.tsx')).toBe(false);
        expect(existsSync('src/components/CommunityVotePrompt.tsx')).toBe(false);
    });

    it('builds a no-login donation page with the canonical address and Trocador', () => {
        const src = readFileSync('src/pages/Support.tsx', 'utf8');
        expect(src).toContain('DONATION_MONERO_ADDRESS');
        expect(src).toContain('moneroQrValue');
        expect(src).toContain('createInvoice');
        expect(src).toContain('support.');
        expect(src).not.toMatch(/communityVote|CommunityVote|\/api\/vote|donationService\.get|signIn|requireSignIn/);
    });

    it('clears the invoice busy state after the request settles', () => {
        const src = readFileSync('src/pages/Support.tsx', 'utf8');
        const start = src.indexOf('const startInvoice = async');
        expect(start).toBeGreaterThan(-1);
        const fnEnd = src.indexOf('\n    };', start);
        expect(fnEnd).toBeGreaterThan(start);
        const fn = src.slice(start, fnEnd);
        const finallyStart = fn.indexOf('finally');
        expect(finallyStart).toBeGreaterThan(-1);
        const finallyBlock = fn.slice(finallyStart);
        expect(finallyBlock).toContain('setInvoiceBusy(false)');
        expect(finallyBlock).toContain('setInvoiceSource(null)');
    });

    it('removes vote references from app routing and adds the support view', () => {
        for (const file of [
            'src/app/AppViews.tsx',
            'src/app/useAccountFlows.ts',
            'src/hooks/useAppNavigation.ts',
            'src/pages/Home.tsx',
            'src/pages/Settings.tsx',
            'src/routes/lazyPages.ts',
            'src/components/Doodle.tsx',
        ]) {
            const src = readFileSync(file, 'utf8');
            expect(src).not.toMatch(/CommunityVote|communityVote|settings-community|openCommunityVote|voteStatusAt/);
        }
        expect(readFileSync('src/hooks/useAppNavigation.ts', 'utf8')).toContain('settings-support');
    });
});
