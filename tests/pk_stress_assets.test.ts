import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    CANONICAL_STRESS_OUT,
    CANONICAL_STRESS_PLOTS,
    CANONICAL_STRESS_REPORT,
    planStressInvocation,
} from '../scripts/pk_stress_wrapper_plan.mjs';
import {
    DEFAULT_MASTER_SEED,
    DEFAULT_ROUNDS,
    DEFAULT_RUNS_PER_ROUND,
    STRESS_DATE,
    STRESS_MODES,
    SeededRng,
    deriveRoundSeed,
} from '../scripts/pk_stress_runner';

const ROOT = resolve(__dirname, '..');
const STRESS_JSON = resolve(ROOT, 'docs/validation/pk-stress-results.json');
const REPORT_MD = resolve(ROOT, 'docs/validation/pk-stress-report.md');
const PLOTS = ['accuracy-waterfall.svg', 'accuracy-density.svg', 'accuracy-box.svg', 'accuracy-scatter.svg'];
const RUNTIME_FIELDS = ['durationMs', 'meanMs', 'p50Ms', 'p95Ms', 'p99Ms', 'maxMs'] as const;

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown, label: string): JsonRecord {
    expect(value, `${label} should be an object`).toBeTruthy();
    expect(typeof value, `${label} should be an object`).toBe('object');
    expect(Array.isArray(value), `${label} should not be an array`).toBe(false);
    return value as JsonRecord;
}

function expectRuntime(obj: JsonRecord, label: string): void {
    for (const field of RUNTIME_FIELDS) {
        const value = obj[field];
        expect(typeof value, `${label}.${field} should be numeric`).toBe('number');
        expect(Number.isFinite(value), `${label}.${field} should be finite`).toBe(true);
        expect(value as number, `${label}.${field} should be >= 0`).toBeGreaterThanOrEqual(0);
    }
    expect(obj.p50Ms as number).toBeLessThanOrEqual((obj.p95Ms as number) + 1e-9);
    expect(obj.p95Ms as number).toBeLessThanOrEqual((obj.p99Ms as number) + 1e-9);
    expect(obj.p99Ms as number).toBeLessThanOrEqual((obj.maxMs as number) + 1e-9);
    expect(obj.meanMs as number).toBeLessThanOrEqual((obj.maxMs as number) + 1e-6);
}

describe('committed PK/PD stress artifacts', () => {
    const stress = JSON.parse(readFileSync(STRESS_JSON, 'utf8')) as JsonRecord;
    const report = readFileSync(REPORT_MD, 'utf8');

    it('records the full deterministic protocol (4 modes x 10 rounds x 5,000 = 50,000 each)', () => {
        expect(stress.schemaVersion).toBe(1);
        expect(asRecord(stress.stressTool, 'stressTool')).toEqual({
            name: 'pk_stress_runner',
            version: expect.any(String),
        });
        expect(stress.generatedDate).toBe(STRESS_DATE);
        const config = asRecord(stress.config, 'config');
        expect(config.masterSeed).toBe(DEFAULT_MASTER_SEED);
        expect(config.rounds).toBe(DEFAULT_ROUNDS);
        expect(config.runsPerRound).toBe(DEFAULT_RUNS_PER_ROUND);
        expect(config.modes).toEqual([...STRESS_MODES]);
        expect(config.frozenClock).toBe(true);
        expect(config.evaluationNowH).toBe(499260);
        expect(config.evaluationNowIso).toBe('2026-12-15T12:00:00Z');

        const modes = asRecord(stress.modes, 'modes');
        expect(Object.keys(modes)).toEqual([...STRESS_MODES]);
        const seenSeeds = new Set<number>();
        for (const mode of STRESS_MODES) {
            const modeObj = asRecord(modes[mode], `modes.${mode}`);
            expect(typeof modeObj.description).toBe('string');
            expect(modeObj.description).toBeTruthy();
            const rounds = modeObj.rounds as JsonRecord[];
            expect(Array.isArray(rounds)).toBe(true);
            expect(rounds).toHaveLength(10);
            let modeFailures = 0;
            let modeDuration = 0;
            rounds.forEach((round, idx) => {
                expect(round.round).toBe(idx + 1);
                expect(round.runs).toBe(5000);
                expect(round.failures).toBe(0);
                expect(round.failureRate).toBe(0);
                const seed = round.seed as number;
                expect(Number.isInteger(seed)).toBe(true);
                expect(seed).toBe(deriveRoundSeed(DEFAULT_MASTER_SEED, mode, idx + 1));
                expect(seenSeeds.has(seed)).toBe(false);
                seenSeeds.add(seed);
                expectRuntime(round, `modes.${mode}.rounds[${idx}]`);
                modeFailures += round.failures as number;
                modeDuration += round.durationMs as number;
            });
            const totals = asRecord(modeObj.totals, `modes.${mode}.totals`);
            expect(totals.runs).toBe(50_000);
            expect(totals.failures).toBe(0);
            expect(totals.failureRate).toBe(0);
            expectRuntime(totals, `modes.${mode}.totals`);
            expect(Math.abs((totals.durationMs as number) - modeDuration)).toBeLessThan(1);
            expect(modeFailures).toBe(0);
            const samples = modeObj.failureSamples as unknown[];
            expect(Array.isArray(samples)).toBe(true);
            expect(samples).toHaveLength(0);
        }
        expect(seenSeeds.size).toBe(40);

        const totals = asRecord(stress.totals, 'totals');
        expect(totals.runs).toBe(200_000);
        expect(totals.failures).toBe(0);
        expect(totals.failureRate).toBe(0);
        expectRuntime(totals, 'totals');
        expect(stress.failureSamples).toEqual([]);
        const runtime = asRecord(stress.runtimeSummary, 'runtimeSummary');
        expect(runtime.totalRuns).toBe(200_000);
        expect(runtime.roundsPerMode).toBe(10);
        expect(runtime.runsPerRound).toBe(5000);
        expect(typeof runtime.wallDurationMs).toBe('number');
        expect(Number.isFinite(runtime.wallDurationMs)).toBe(true);
        expect(runtime.wallDurationMs as number).toBeGreaterThanOrEqual(0);
        expect(typeof runtime.totalDurationMs).toBe('number');
        expect(Number.isFinite(runtime.totalDurationMs)).toBe(true);
        expect(asRecord(runtime.byMode, 'runtimeSummary.byMode').transfem_pk).toBeTruthy();
        const slowest = asRecord(runtime.slowestRound, 'runtimeSummary.slowestRound');
        expect(STRESS_MODES).toContain(slowest.mode);
        expect(typeof slowest.durationMs).toBe('number');
        expect(Number.isFinite(slowest.durationMs)).toBe(true);
    });

    it('uses fixed model provenance and no tuning/overrides', () => {
        const prov = asRecord(stress.modelProvenance, 'modelProvenance');
        expect(prov.frozenModelCommit).toBe('c0a9669');
        expect(prov.modelFixCommit).toBe('c0a9669');
        expect(prov.baseBranch).toBe('feat/pk-stress-test');
        expect(prov.baseCommit).toBe('527820f');
        expect(prov.parameterOverrides).toBe(false);
        expect(prov.calibrationApplied).toBe(false);
        expect(prov.tuningApplied).toBe(false);
        expect(String(prov.parametersPolicy)).toMatch(/no overrides/i);
        const criteria = asRecord(stress.criteria, 'criteria');
        expect(Array.isArray(criteria.common)).toBe(true);
        expect((criteria.common as unknown[]).length).toBeGreaterThan(0);
        const modeCriteria = asRecord(criteria.modes, 'criteria.modes');
        for (const mode of STRESS_MODES) {
            expect(Array.isArray(modeCriteria[mode])).toBe(true);
            expect((modeCriteria[mode] as unknown[]).length).toBeGreaterThan(0);
        }
    });

    it('keeps the PRNG deterministic without Math.random in the stress runner', () => {
        const source = readFileSync(resolve(ROOT, 'scripts/pk_stress_runner.ts'), 'utf8');
        expect(source).not.toMatch(/Math\.random\s*\(/);
        const a = new SeededRng(12345);
        const b = new SeededRng(12345);
        for (let i = 0; i < 8; i++) expect(a.next()).toBe(b.next());
        expect(deriveRoundSeed(DEFAULT_MASTER_SEED, 'transfem_pk', 1)).toBe(
            deriveRoundSeed(DEFAULT_MASTER_SEED, 'transfem_pk', 1),
        );
    });

    it('ships four deterministic valid SVG accuracy plots', () => {
        for (const plot of PLOTS) {
            const path = resolve(ROOT, 'docs/validation/plots', plot);
            expect(existsSync(path), `${plot} should exist`).toBe(true);
            expect(statSync(path).size).toBeGreaterThan(2000);
            const content = readFileSync(path, 'utf8');
            expect(content).toContain('<svg');
            expect(content).toContain('xmlns="http://www.w3.org/2000/svg"');
            expect(content).toContain('</svg>');
            expect(content).toContain('<title');
            expect(content).not.toContain('NaN');
        }
    });

    it('report references all four plots and the required stress/baseline numbers', () => {
        for (const plot of PLOTS) {
            expect(report).toContain(`![`);
            expect(report).toContain(`(plots/${plot})`);
        }
        expect(report).toContain('5,000 runs per round × 10 rounds = 50,000 runs per mode');
        expect(report).toContain('200,000 total runs');
        expect(report).toContain('47');
        expect(report).toContain('27/47');
        expect(report).toContain('1.4101x');
        expect(report).toContain('55.3%');
        expect(report).toContain('74.5%');
        expect(report).toContain('20 targets are outside band');
        expect(report).toContain('F11-01');
        expect(report).toContain('F11-02');
        expect(report).toContain('No stress failures occurred');
        expect(report).toContain('Generated date:** 2026-12-15');
    });
});

describe('stress runner wrapper planning', () => {
    it('classifies the full default protocol and canonical out as non-smoke canonical runs', () => {
        for (const args of [
            [],
            ['--out', CANONICAL_STRESS_OUT],
            ['--runs', '5000', '--rounds', '10', '--seed', String(DEFAULT_MASTER_SEED), '--mode', 'all'],
            ['--out', CANONICAL_STRESS_OUT, '--report', CANONICAL_STRESS_REPORT, '--plots-dir', CANONICAL_STRESS_PLOTS],
        ]) {
            const plan = planStressInvocation(args, ROOT);
            expect(plan.protocolDefault, args.join(' ')).toBe(true);
            expect(plan.isolatedRun, args.join(' ')).toBe(false);
            expect(plan.smoke, args.join(' ')).toBe(false);
            expect(resolve(ROOT, plan.outPath)).toBe(STRESS_JSON);
        }
    });

    it('isolates non-canonical full-protocol runs without smoke-mode relaxation', () => {
        const tempDir = mkdtempSync(join(tmpdir(), 'pk-stress-plan-'));
        try {
            const out = join(tempDir, 'full.json');
            const plan = planStressInvocation(['--out', out], ROOT);
            expect(plan.protocolDefault).toBe(true);
            expect(plan.isolatedRun).toBe(true);
            expect(plan.smoke).toBe(false);
            expect(plan.reportPath).toBe(join(tempDir, 'full.report.md'));
            expect(plan.plotsDir).toBe(join(tempDir, 'plots'));
        } finally {
            rmSync(tempDir, { recursive: true, force: true });
        }
    });

    it('requires custom runs to stay outside docs/validation and marks them as smoke', () => {
        const tempDir = mkdtempSync(join(tmpdir(), 'pk-stress-plan-'));
        try {
            const out = join(tempDir, 'smoke.json');
            const plan = planStressInvocation(['--runs', '1', '--mode', 'transfem_pk', '--out', out], ROOT);
            expect(plan.protocolDefault).toBe(false);
            expect(plan.isolatedRun).toBe(true);
            expect(plan.smoke).toBe(true);
            expect(plan.reportPath).toBe(join(tempDir, 'smoke.report.md'));
            expect(plan.plotsDir).toBe(join(tempDir, 'plots'));
        } finally {
            rmSync(tempDir, { recursive: true, force: true });
        }

        for (const args of [
            ['--out', 'docs/validation/other.json'],
            ['--runs', '1', '--out', CANONICAL_STRESS_OUT],
            ['--smoke', '--out', 'docs/validation/other.json'],
            ['--out', join(tmpdir(), 'ok.json'), '--report', CANONICAL_STRESS_REPORT],
            ['--out', join(tmpdir(), 'ok.json'), '--plots-dir', CANONICAL_STRESS_PLOTS],
        ]) {
            expect(() => planStressInvocation(args, ROOT), args.join(' ')).toThrow(/outside docs\/validation/);
        }
        expect(() => planStressInvocation(['--seed', '123'], ROOT)).toThrow(/require an explicit --out/);
    });
});

describe('stress runner wrapper custom-run safety', () => {
    const SCRIPT = resolve(ROOT, 'scripts/run_pk_stress.mjs');
    const CANONICAL = readFileSync(STRESS_JSON, 'utf8');
    const CANONICAL_REPORT = readFileSync(REPORT_MD, 'utf8');
    const runWrapper = (args: string[]) =>
        spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: 'utf8' });

    it('rejects custom or isolated runs that target docs/validation or omit --out', () => {
        for (const [args, message] of [
            [['--runs', '1', '--rounds', '1', '--mode', 'transfem_pk'], /require an explicit --out/],
            [['--seed', '123'], /require an explicit --out/],
            [['--smoke'], /require an explicit --out/],
            [['--out', 'docs/validation/other.json'], /outside docs\/validation/],
            [['--runs', '1', '--out', CANONICAL_STRESS_OUT], /outside docs\/validation/],
            [
                ['--out', join(tmpdir(), 'pk-stress-ok.json'), '--report', CANONICAL_STRESS_REPORT],
                /outside docs\/validation/,
            ],
        ] as const) {
            const result = runWrapper([...args]);
            expect(result.status, `${args.join(' ')} should fail`).toBe(1);
            expect(result.stderr).toMatch(message);
            expect(readFileSync(STRESS_JSON, 'utf8')).toBe(CANONICAL);
            expect(readFileSync(REPORT_MD, 'utf8')).toBe(CANONICAL_REPORT);
        }
    });

    it('supports an explicit custom output and seed without touching the committed baseline', () => {
        const tempDir = mkdtempSync(join(tmpdir(), 'pk-stress-smoke-'));
        try {
            const out = join(tempDir, 'smoke.json');
            const result = runWrapper([
                '--runs',
                '1',
                '--rounds',
                '1',
                '--mode',
                'transfem_pk',
                '--seed',
                '123',
                '--out',
                out,
            ]);
            expect(result.status, result.stderr).toBe(0);
            const smoke = JSON.parse(readFileSync(out, 'utf8')) as JsonRecord;
            const config = asRecord(smoke.config, 'config');
            expect(config.masterSeed).toBe(123);
            expect(config.rounds).toBe(1);
            expect(config.runsPerRound).toBe(1);
            expect(config.modes).toEqual(['transfem_pk']);
            expect(existsSync(join(tempDir, 'smoke.report.md'))).toBe(true);
            expect(readFileSync(STRESS_JSON, 'utf8')).toBe(CANONICAL);
            expect(readFileSync(REPORT_MD, 'utf8')).toBe(CANONICAL_REPORT);
            for (const plot of PLOTS) {
                const canonicalPlot = resolve(ROOT, 'docs/validation/plots', plot);
                expect(existsSync(join(tempDir, 'plots', plot))).toBe(true);
                expect(statSync(canonicalPlot).size).toBeGreaterThan(2000);
            }
        } finally {
            rmSync(tempDir, { recursive: true, force: true });
        }
    });
});
