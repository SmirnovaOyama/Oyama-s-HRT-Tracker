#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planStressInvocation } from './pk_stress_wrapper_plan.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const run = (command, args) => {
    const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
    if (result.error) {
        console.error(`Failed to start ${command}: ${result.error.message}`);
        return 1;
    }
    return result.status ?? 1;
};

let tempDir = null;
let exitCode = 0;

try {
    const plan = planStressInvocation(process.argv.slice(2), root);
    const esbuild = join(root, 'node_modules', '.bin', 'esbuild');
    if (!existsSync(esbuild)) {
        console.error('esbuild not found at node_modules/.bin/esbuild; run npm ci first.');
        exitCode = 1;
    } else {
        tempDir = mkdtempSync(join(tmpdir(), 'pk-stress-'));
        const bundlePath = join(tempDir, 'pk_stress_runner.mjs');
        const bundleStatus = run(esbuild, [
            'scripts/pk_stress_runner.ts',
            '--bundle',
            '--platform=node',
            '--format=esm',
            `--outfile=${bundlePath}`,
        ]);
        if (bundleStatus !== 0) {
            exitCode = bundleStatus;
        } else {
            const runnerStatus = run(process.execPath, [bundlePath, ...plan.runnerArgs]);
            if (runnerStatus !== 0) {
                exitCode = runnerStatus;
            } else {
                const python = process.env.PYTHON || 'python3';
                const pythonArgs = ['scripts/pk_stress_analysis.py', '--stress', plan.outPath];
                if (plan.smoke) pythonArgs.push('--smoke');
                if (plan.reportPath) pythonArgs.push('--report', plan.reportPath);
                if (plan.plotsDir) pythonArgs.push('--plots-dir', plan.plotsDir);
                pythonArgs.push(...plan.pythonExtraArgs);
                exitCode = run(python, pythonArgs);
            }
        }
    }
} catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    exitCode = 1;
} finally {
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
    process.exitCode = exitCode;
}
