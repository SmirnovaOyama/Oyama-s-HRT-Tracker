import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildTauriArgs, buildTauriOverride, mergeCspConnectSrc, normalizeApiOrigin } from '../scripts/tauri.mjs';

const config = JSON.parse(readFileSync('src-tauri/tauri.conf.json', 'utf8')) as {
    app: { security: { csp: string; devCsp: string } };
};

describe('desktop API origin CSP', () => {
    it('normalizes a configured HTTP(S) origin', () => {
        expect(normalizeApiOrigin(undefined)).toBeNull();
        expect(normalizeApiOrigin('   ')).toBeNull();
        expect(normalizeApiOrigin('https://hrt.example.com/')).toBe('https://hrt.example.com');
        expect(normalizeApiOrigin('http://127.0.0.1:8787')).toBe('http://127.0.0.1:8787');
    });

    it('rejects values that are not a bare HTTP(S) origin', () => {
        for (const raw of [
            'hrt.example.com',
            'ftp://hrt.example.com',
            'https://user:pass@hrt.example.com',
            'https://hrt.example.com/api',
            'https://hrt.example.com?x=1',
            'https://hrt.example.com#x',
        ]) {
            expect(() => normalizeApiOrigin(raw), raw).toThrow(/VITE_API_ORIGIN/);
        }
    });

    it('appends the origin to connect-src without duplicating an existing source', () => {
        expect(
            mergeCspConnectSrc("default-src 'self'; connect-src 'self' http://localhost:*;", 'https://hrt.example.com'),
        ).toBe("default-src 'self'; connect-src 'self' http://localhost:* https://hrt.example.com;");
        expect(
            mergeCspConnectSrc(
                "default-src 'self'; connect-src 'self' https://hrt.example.com;",
                'https://hrt.example.com',
            ),
        ).toBe("default-src 'self'; connect-src 'self' https://hrt.example.com;");
    });

    it('adds the origin to both production and development desktop CSPs', () => {
        const override = buildTauriOverride(config, 'https://hrt.example.com/');
        expect(override).not.toBeNull();
        expect(override?.app.security.csp).toContain(
            "connect-src 'self' http://127.0.0.1:* http://localhost:* https://hrt.example.com;",
        );
        expect(override?.app.security.devCsp).toContain(
            "connect-src 'self' http://127.0.0.1:* http://localhost:* ws://127.0.0.1:* ws://localhost:* https://hrt.example.com;",
        );
        expect(override?.app.security.csp.match(/https:\/\/hrt\.example\.com/g)).toHaveLength(1);
        expect(buildTauriOverride(config, '')).toBeNull();
    });

    it('passes the generated override to tauri build and dev', () => {
        const args = buildTauriArgs(
            'build',
            ['--target', 'universal-apple-darwin'],
            { VITE_API_ORIGIN: 'https://hrt.example.com' },
            config,
        );
        expect(args.slice(0, 3)).toEqual([
            'build',
            '--config',
            JSON.stringify(buildTauriOverride(config, 'https://hrt.example.com')),
        ]);
        expect(args.slice(3)).toEqual(['--target', 'universal-apple-darwin']);
        expect(buildTauriArgs('dev', [], {}, config)).toEqual(['dev']);
    });

    it('routes package desktop scripts through the CSP wrapper', () => {
        const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
        expect(pkg.scripts['tauri:dev']).toBe('node scripts/tauri.mjs dev');
        expect(pkg.scripts['tauri:build']).toBe('node scripts/tauri.mjs build');
    });
});
