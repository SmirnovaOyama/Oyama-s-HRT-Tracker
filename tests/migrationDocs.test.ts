import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const guides = ['docs/MIGRATION.md', 'docs/MIGRATION.zh-CN.md', 'wiki/Migration.md'];

describe('backup format migration docs', () => {
    it('warn that new backups need the new format and name the incompatible clients', () => {
        for (const path of guides) {
            const text = readFileSync(path, 'utf8');
            expect(text, path).toContain('transgender-hrt-complete-backup');
            expect(text, path).toContain('oyama-hrt-complete-backup');
            expect(text, path).toContain('hrt-cold');
            expect(text, path).toContain('hrt-tool');
            expect(text, path).toContain('1.6.0');
        }
    });

    it('records the backup format compatibility boundary in the test vectors', () => {
        const vectors = readFileSync('docs/backup-schema-audit/BACKUP_TEST_VECTORS.md', 'utf8');
        const row = vectors.split('\n').find(line => line.startsWith('| BTV-20 '));
        expect(row).toBeDefined();
        expect(row).toContain('transgender-hrt-complete-backup');
        expect(row).toContain('oyama-hrt-complete-backup');
        expect(row).toContain('hrt-tool');
        expect(row).toContain('1.6.0');
    });

    it('does not tell users to clone a release tag that the renamed repository lacks', () => {
        for (const path of ['wiki/Deployment-Docker.md', 'wiki/Deployment-VPS.md', 'wiki/Local-Tool.md']) {
            const text = readFileSync(path, 'utf8');
            expect(text, path).not.toContain('--branch v1.6.0');
            expect(text, path).toContain('no published release tag');
            expect(text, path).toContain('Transgender-HRT-Tracker.git');
        }
    });
});
