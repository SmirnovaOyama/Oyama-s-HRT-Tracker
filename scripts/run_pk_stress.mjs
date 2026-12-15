#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tempDir = mkdtempSync(join(tmpdir(), 'pk-stress-'));
const bundlePath = join(tempDir, 'pk_stress_runner.mjs');
const DEFAULT_OUT = 'docs/validation/pk-stress-results.json';

const run = (command, args) => {
    const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
    if (result.error) {
        console.error(`Failed to start ${command}: ${result.error.message}`);
        return 1;
    }
    return result.status ?? 1;
};

const argv = process.argv.slice(2);
const runnerArgs = [];
const pythonExtraArgs = [];
let outPath = DEFAULT_OUT;
let outExplicit = false;
let customRun = false;
let reportPath = null;
let plotsDir = null;

const takeValue = (args, index) => {
    const value = args[index];
    if (value === undefined || value.startsWith('--')) throw new Error(`missing value for ${args[index - 1]}`);
    return value;
};

try {
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--out') {
            const value = takeValue(argv, ++i);
            outPath = value;
            runnerArgs.push('--out', value);
            outExplicit = true;
            customRun = true;
        } else if (arg === '--runs' || arg === '--rounds' || arg === '--mode') {
            const value = takeValue(argv, ++i);
            runnerArgs.push(arg, value);
            customRun = true;
        } else if (arg === '--seed') {
            const value = takeValue(argv, ++i);
            runnerArgs.push(arg, value);
            customRun = true;
        } else if (arg === '--parallel') {
            const value = takeValue(argv, ++i);
            runnerArgs.push(arg, value);
        } else if (arg === '--report') {
            reportPath = takeValue(argv, ++i);
        } else if (arg === '--plots-dir') {
            plotsDir = takeValue(argv, ++i);
        } else if (arg === '--accuracy') {
            pythonExtraArgs.push(arg, takeValue(argv, ++i));
        } else if (arg === '--smoke') {
            customRun = true;
        } else {
            runnerArgs.push(arg);
        }
    }

    if (customRun && !outExplicit) {
        throw new Error(
            'custom stress runs (--runs, --rounds, --mode, --seed, --smoke) require an explicit --out path, ' +
                'e.g. --out .pk-stress-tmp/smoke.json',
        );
    }

    let effectiveReport = reportPath;
    let effectivePlots = plotsDir;
    if (customRun) {
        if (!effectiveReport) {
            const outDir = dirname(outPath);
            const base = outPath.endsWith('.json') ? outPath.slice(0, -'.json'.length) : outPath;
            const officialDir = resolve(root, 'docs/validation');
            effectiveReport =
                resolve(root, outDir) === officialDir
                    ? 'docs/validation/pk-stress-smoke-report.md'
                    : `${base}.report.md`;
        }
        if (!effectivePlots) {
            const reportDir = dirname(effectiveReport);
            effectivePlots = join(reportDir, 'plots');
        }
    }

    const esbuild = join(root, 'node_modules', '.bin', 'esbuild');
    if (!existsSync(esbuild)) {
        console.error('esbuild not found at node_modules/.bin/esbuild; run npm ci first.');
        process.exitCode = 1;
    } else {
        const bundleStatus = run(esbuild, [
            'scripts/pk_stress_runner.ts',
            '--bundle',
            '--platform=node',
            '--format=esm',
            `--outfile=${bundlePath}`,
        ]);
        if (bundleStatus !== 0) {
            process.exitCode = bundleStatus;
        } else {
            const runnerStatus = run(process.execPath, [bundlePath, ...runnerArgs]);
            if (runnerStatus !== 0) {
                process.exitCode = runnerStatus;
            } else {
                const python = process.env.PYTHON || 'python3';
                const pythonArgs = ['scripts/pk_stress_analysis.py', '--stress', outPath];
                if (customRun) pythonArgs.push('--smoke');
                if (effectiveReport) pythonArgs.push('--report', effectiveReport);
                if (effectivePlots) pythonArgs.push('--plots-dir', effectivePlots);
                pythonArgs.push(...pythonExtraArgs);
                process.exitCode = run(python, pythonArgs);
            }
        }
    }
} catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
} finally {
    rmSync(tempDir, { recursive: true, force: true });
}
