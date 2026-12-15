#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tempDir = mkdtempSync(join(tmpdir(), 'pk-validation-'));
const bundlePath = join(tempDir, 'pk_validation_runner.mjs');

const run = (command, args) => {
    const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
    if (result.error) {
        console.error(`Failed to start ${command}: ${result.error.message}`);
        return 1;
    }
    return result.status ?? 1;
};

try {
    const esbuild = join(root, 'node_modules', '.bin', 'esbuild');
    if (!existsSync(esbuild)) {
        console.error('esbuild not found at node_modules/.bin/esbuild; run npm ci first.');
        process.exitCode = 1;
    } else {
        const bundleStatus = run(esbuild, [
            'scripts/pk_validation_runner.ts',
            '--bundle',
            '--platform=node',
            '--format=esm',
            `--outfile=${bundlePath}`,
        ]);
        if (bundleStatus !== 0) {
            process.exitCode = bundleStatus;
        } else {
            const runnerStatus = run(process.execPath, [
                bundlePath,
                '--dataset',
                'docs/validation/pkpd-targets.json',
                '--out',
                'docs/validation/predictions.json',
            ]);
            if (runnerStatus !== 0) {
                process.exitCode = runnerStatus;
            } else {
                const python = process.env.PYTHON || 'python3';
                process.exitCode = run(python, [
                    'scripts/pkpd_validation.py',
                    '--dataset',
                    'docs/validation/pkpd-targets.json',
                    '--predictions',
                    'docs/validation/predictions.json',
                    ...process.argv.slice(2),
                ]);
            }
        }
    }
} finally {
    rmSync(tempDir, { recursive: true, force: true });
}
