import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const oldAddresses = [
    '83cW4PFAGbjT1RiP1q5HG2gcKWqZXG4DRGcyXvPDBzUmVxMi6LgXZGjZn8hLp6CT6hCzysxyiS6H9Ss8JqQGqmKE9neYCm9',
    '83SY3c9josvFA3CUQJpfUpe3KWkjxYUJT9EoWPwEGmUe4fmR5Yy7gvafGu73TBP21ajQ7XCNMHi9F8FVmcwvLBJDG7N8xkq',
    '86556jrJs9JVCV3j1VGpw8HdkMdd4q2JFN7pTaASh7z2NYRCLeRRDjxWtAoyZhyNqVEvNicjHte4AdPCbKtMARZtKJzbSER',
    '86fnX9pg9VqD5SjJNDjbxKemf5wEvHz7mDojKztJyov8PVKCGVeC7QKijLQrb9QT7KabaXhXFn3HoPbDvWAk6dYrUBgB9p5',
    'bc1qdgfj0rm0tguna4nk36lxmeq45h59hscusrthk2',
];
const activeDocs = [
    'README.md',
    'docs/README.zh-CN.md',
    'docs/DONATE.md',
    'docs/DONATE.zh-CN.md',
    'docs/MIGRATION.md',
    'docs/MIGRATION.zh-CN.md',
    'wiki/Migration.md',
    'wiki/_Footer.md',
    'wiki/Home.md',
    'wiki/_Sidebar.md',
    'wiki/Architecture.md',
    'wiki/Developers.md',
    'wiki/Usage.md',
    'wiki/Deployment-Cloudflare.md',
    'wiki/Deployment-VPS.md',
    'docs/AI-GUIDE.md',
];

describe('support documentation cleanup', () => {
    it('removes the old vote doc and old references from active docs', () => {
        expect(existsSync('docs/community-vote.md')).toBe(false);
        for (const file of activeDocs) {
            const text = readFileSync(file, 'utf8');
            for (const address of oldAddresses) expect(text, file).not.toContain(address);
            expect(text, file).not.toMatch(/\/api\/vote|\/api\/admin\/donation|30\/30\/40|30%\/30%\/40%/);
        }
        expect(readFileSync('docs/DONATE.md', 'utf8')).toContain(
            '868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ',
        );
        expect(readFileSync('docs/AI-GUIDE.md', 'utf8')).toMatch(/0022|23/);
        expect(readFileSync('docs/CHANGELOG.md', 'utf8')).toMatch(/Unreleased/);
    });
});
