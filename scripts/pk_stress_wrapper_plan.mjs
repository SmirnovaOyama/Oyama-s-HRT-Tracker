import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

export const CANONICAL_STRESS_OUT = 'docs/validation/pk-stress-results.json';
export const CANONICAL_STRESS_REPORT = 'docs/validation/pk-stress-report.md';
export const CANONICAL_STRESS_PLOTS = 'docs/validation/plots';

const DEFAULT_RUNS_PER_ROUND = 5000;
const DEFAULT_ROUNDS = 10;
const DEFAULT_MASTER_SEED = 20261215;
const DEFAULT_MODES = ['transfem_pk', 'transmasc_pk', 'pd_feedback', 'boundary_extremes'];

const takeValue = (args, index) => {
    const value = args[index];
    if (value === undefined || value.startsWith('--')) throw new Error(`missing value for ${args[index - 1]}`);
    return value;
};

const isInside = (base, target) => {
    const rel = relative(base, target);
    return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel));
};

export function planStressInvocation(argv, root) {
    const runnerArgs = [];
    const pythonExtraArgs = [];
    let outPath = CANONICAL_STRESS_OUT;
    let outExplicit = false;
    let reportPath = null;
    let plotsDir = null;
    let smokeFlag = false;
    let runsPerRound = DEFAULT_RUNS_PER_ROUND;
    let rounds = DEFAULT_ROUNDS;
    let masterSeed = DEFAULT_MASTER_SEED;
    let modes = [...DEFAULT_MODES];

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--out') {
            const value = takeValue(argv, ++i);
            outPath = value;
            runnerArgs.push('--out', value);
            outExplicit = true;
        } else if (arg === '--runs') {
            const value = takeValue(argv, ++i);
            runnerArgs.push(arg, value);
            runsPerRound = Number(value);
        } else if (arg === '--rounds') {
            const value = takeValue(argv, ++i);
            runnerArgs.push(arg, value);
            rounds = Number(value);
        } else if (arg === '--mode') {
            const value = takeValue(argv, ++i);
            runnerArgs.push(arg, value);
            const raw = value
                .split(',')
                .map(s => s.trim())
                .filter(Boolean);
            if (raw.length === 1 && raw[0] === 'all') {
                modes = [...DEFAULT_MODES];
            } else {
                const parsed = [];
                for (const name of raw) {
                    if (!parsed.includes(name)) parsed.push(name);
                }
                modes = parsed;
            }
        } else if (arg === '--seed') {
            const value = takeValue(argv, ++i);
            runnerArgs.push(arg, value);
            masterSeed = Number(value);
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
            smokeFlag = true;
        } else {
            runnerArgs.push(arg);
        }
    }

    const protocolDefault =
        !smokeFlag &&
        runsPerRound === DEFAULT_RUNS_PER_ROUND &&
        rounds === DEFAULT_ROUNDS &&
        masterSeed === DEFAULT_MASTER_SEED &&
        modes.length === DEFAULT_MODES.length &&
        modes.every((mode, index) => mode === DEFAULT_MODES[index]);

    const canonicalOutAbs = resolve(root, CANONICAL_STRESS_OUT);
    const canonicalReportAbs = resolve(root, CANONICAL_STRESS_REPORT);
    const canonicalPlotsAbs = resolve(root, CANONICAL_STRESS_PLOTS);
    const validationDirAbs = resolve(root, 'docs/validation');
    const outAbs = resolve(root, outPath);
    const outIsCanonical = outAbs === canonicalOutAbs;
    const canonicalRun = protocolDefault && outIsCanonical;

    if (canonicalRun) {
        if (reportPath !== null && resolve(root, reportPath) !== canonicalReportAbs) {
            throw new Error(
                'canonical full stress runs must use docs/validation/pk-stress-report.md for --report ' +
                    '(or omit it); choose a non-canonical --out for isolated runs',
            );
        }
        if (plotsDir !== null && resolve(root, plotsDir) !== canonicalPlotsAbs) {
            throw new Error(
                'canonical full stress runs must use docs/validation/plots for --plots-dir ' +
                    '(or omit it); choose a non-canonical --out for isolated runs',
            );
        }
        return {
            runnerArgs,
            pythonExtraArgs,
            outPath,
            reportPath,
            plotsDir,
            smoke: false,
            isolatedRun: false,
            protocolDefault: true,
        };
    }

    if (!outExplicit) {
        throw new Error(
            `custom stress runs (--runs, --rounds, --mode, --seed, --smoke) require an explicit --out path, ` +
                'e.g. --out .pk-stress-tmp/smoke.json',
        );
    }

    const rejectInsideValidation = (flag, path) => {
        if (isInside(validationDirAbs, resolve(root, path))) {
            throw new Error(
                `isolated/custom stress runs must write ${flag} outside docs/validation/ ` +
                    '(use .pk-stress-tmp/ or a temporary directory)',
            );
        }
    };
    rejectInsideValidation('--out', outPath);
    if (reportPath !== null) rejectInsideValidation('--report', reportPath);
    if (plotsDir !== null) rejectInsideValidation('--plots-dir', plotsDir);

    let effectiveReport = reportPath;
    if (effectiveReport === null) {
        const base = outPath.endsWith('.json') ? outPath.slice(0, -'.json'.length) : outPath;
        effectiveReport = `${base}.report.md`;
    }
    let effectivePlots = plotsDir;
    if (effectivePlots === null) {
        const reportDir = dirname(effectiveReport);
        effectivePlots = join(reportDir, 'plots');
    }
    rejectInsideValidation('--report', effectiveReport);
    rejectInsideValidation('--plots-dir', effectivePlots);

    return {
        runnerArgs,
        pythonExtraArgs,
        outPath,
        reportPath: effectiveReport,
        plotsDir: effectivePlots,
        smoke: !protocolDefault,
        isolatedRun: true,
        protocolDefault,
    };
}
