import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');

describe('application metadata', () => {
    it('renames package metadata without bumping the version', () => {
        const pkg = JSON.parse(read('package.json')) as { name: string; version: string };
        const lock = JSON.parse(read('package-lock.json')) as {
            name: string;
            version: string;
            packages: Record<string, { name?: string; version?: string }>;
        };
        expect(pkg).toMatchObject({ name: 'transgender-hrt-tracker', version: '1.6.0' });
        expect(lock).toMatchObject({ name: 'transgender-hrt-tracker', version: '1.6.0' });
        expect(lock.packages['']).toMatchObject({ name: 'transgender-hrt-tracker', version: '1.6.0' });
    });

    it('uses the new desktop name and identifier with no expired origin', () => {
        const raw = read('src-tauri/tauri.conf.json');
        const config = JSON.parse(raw) as {
            productName: string;
            version: string;
            identifier: string;
            app: { windows: Array<{ title: string }> };
        };
        expect(config.productName).toBe('Transgender HRT Tracker');
        expect(config.version).toBe('1.6.0');
        expect(config.identifier).toBe('com.fantuanmtf.transgenderhrttracker');
        expect(config.app.windows[0]?.title).toBe('Transgender HRT Tracker');
        expect(raw).not.toContain('hrt.mahiro.uk');

        const cargo = read('src-tauri/Cargo.toml');
        expect(cargo).toContain('name = "hrt-tracker"');
        expect(cargo).toContain('description = "Transgender HRT Tracker desktop app"');
        expect(cargo).not.toContain('SmirnovaOyama');
    });

    it('uses the new name in HTML and PWA metadata without the expired host', () => {
        const html = read('index.html');
        expect(html).toContain('<title>Transgender HRT Tracker</title>');
        expect(html).not.toContain('https://hrt.mahiro.uk');
        expect(html).toContain('/og.png?v=2');

        const vite = read('vite.config.ts');
        expect(vite).toContain("name: 'Transgender HRT Tracker'");
        expect(vite).toContain("short_name: 'Transgender HRT Tracker'");
    });

    it('does not link to disabled Issues from the Credits page', () => {
        const credits = read('src/pages/Credits.tsx');
        expect(credits).not.toContain('/issues/new/choose');
        expect(credits).toContain('/pulls');
    });

    it('renames release metadata and requires an explicit desktop API origin', () => {
        const workflow = read('.github/workflows/release.yml');
        expect(workflow).toContain('/Applications/Transgender HRT Tracker.app');
        expect(workflow).toContain('Transgender HRT Tracker ${TAG#v}');
        expect(workflow).toContain('VITE_API_ORIGIN: ${{ vars.VITE_API_ORIGIN }}');
        expect(workflow).toContain('if [ -z "${VITE_API_ORIGIN:-}" ]');
        expect(workflow).not.toContain('hrt.mahiro.uk');
    });
});
