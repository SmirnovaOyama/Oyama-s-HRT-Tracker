import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageVersion = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version as string;

// CI runs `python3 scripts/set_version.py --check` before the build. The
// Tauri 2 config moved `version` from `package.version` to the top level, so
// a config-only migration can silently break the release check unless the
// script understands both layouts.
describe('version consistency', () => {
    it('set_version.py --check accepts the Tauri 2 config layout', () => {
        const output = execFileSync('python3', ['scripts/set_version.py', '--check'], {
            cwd: root,
            encoding: 'utf8',
        });
        expect(output).toContain(`all at ${packageVersion}`);
    });
});
