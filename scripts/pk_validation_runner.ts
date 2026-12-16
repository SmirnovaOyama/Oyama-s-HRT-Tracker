/**
 * Deterministic literature-validation runner for the current TS PK/PD model.
 *
 * Reads a curated target dataset (docs/validation/pkpd-targets.json), evaluates
 * the model at frozen default parameters and a frozen evaluation clock, and
 * emits predictions JSON. No calibration or parameter overrides are applied.
 *
 * Run through scripts/run_pk_validation.mjs (which bundles this TS file with
 * esbuild and invokes the Python cross-language validator afterwards).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
    Ester,
    ExtraKey,
    Route,
    freeTestosteroneNgDl,
    interpolateConcentration_CPA,
    interpolateConcentration_E2,
    interpolateConcentration_SHBG,
    interpolateConcentration_T,
    runSimulation,
} from '../src/domain/index';
import type { DoseEvent, SimulationResult } from '../src/domain/index';
import { pelletReleaseRateUGPerDay } from '../src/domain/shared/pellet';

const DEFAULT_DATASET = 'docs/validation/pkpd-targets.json';
const DEFAULT_OUT = 'docs/validation/predictions.json';

type RouteName = 'oral' | 'sublingual' | 'injection' | 'patchApply' | 'gel' | 'nasal' | 'sc' | 'pellet';
type EsterName = 'E2' | 'EB' | 'EV' | 'EC' | 'EN' | 'EU' | 'CPA' | 'T' | 'TC' | 'TE' | 'TU';
type Analyte = 'E2' | 'T' | 'CPA';

interface RegimenSpec {
    route: RouteName;
    ester: EsterName;
    doseMG: number;
    everyH?: number;
    count?: number;
    lastDoseOffsetH?: number;
    extras?: Record<string, number>;
}

interface MetricSpec {
    anchor?: 'lastDose' | 'now' | 'firstDose';
    fromH?: number;
    toH?: number;
    stepH?: number;
    atH?: number;
    fitFromH?: number;
    fitToH?: number;
}

interface MetricRule {
    regimen: RegimenSpec;
    drug: Analyte;
    metric: string;
    metricSpec?: MetricSpec;
}

interface FreeTInputs {
    totalTNgDl: number;
    shbgNmolL: number;
    albuminGDl: number;
}

interface SlopePoint {
    doseMG: number;
    regimen: RegimenSpec;
}

interface TargetSpec extends Partial<MetricRule> {
    id: string;
    category: string;
    route: string;
    drug: Analyte;
    metric: string;
    metricSpec?: MetricSpec;
    regimen?: RegimenSpec;
    numerator?: MetricRule;
    denominator?: MetricRule;
    points?: SlopePoint[];
    innerMetric?: { metric: string; metricSpec?: MetricSpec };
    inputs?: FreeTInputs;
    doseMG?: number;
    unit: string;
    bodyWeightKg: number;
    weightBasis: string;
    acceptanceFactor: number;
    sourceId: string;
    knownGap?: string;
    notes?: string;
    observed: {
        value: number;
        unit: string;
        dispersion?: string;
        reported?: Record<string, unknown>;
        notes?: string;
    };
}

interface Dataset {
    schemaVersion: number;
    frozenModelCommit: string;
    frozenDate: string;
    evaluationNowH: number;
    evaluationNowIso: string;
    referenceWeightKg: number;
    weightPolicy: string;
    sources: Record<string, { pmid: string; verifiedVia: string; [key: string]: unknown }>;
    knownGaps: Array<{ id: string; severity: string; status: string; description: string; source?: string }>;
    targets: TargetSpec[];
}

interface Prediction {
    id: string;
    category: string;
    route: string;
    sourceId: string;
    pmid: string;
    metric: string;
    unit: string;
    observed: number;
    value: number;
    valueAt70Kg: number;
    bodyWeightKgUsed: number;
    weightBasis: string;
    acceptanceFactor: number;
    knownGap: string | null;
    details: Record<string, unknown>;
}

const ROUTE: Record<RouteName, Route> = {
    oral: Route.oral,
    sublingual: Route.sublingual,
    injection: Route.injection,
    patchApply: Route.patchApply,
    gel: Route.gel,
    nasal: Route.nasal,
    sc: Route.sc,
    pellet: Route.pellet,
};

const ESTER: Record<EsterName, Ester> = {
    E2: Ester.E2,
    EB: Ester.EB,
    EV: Ester.EV,
    EC: Ester.EC,
    EN: Ester.EN,
    EU: Ester.EU,
    CPA: Ester.CPA,
    T: Ester.T,
    TC: Ester.TC,
    TE: Ester.TE,
    TU: Ester.TU,
};

const EXTRA: Record<string, ExtraKey> = {
    concentrationMGmL: ExtraKey.concentrationMGmL,
    areaCM2: ExtraKey.areaCM2,
    releaseRateUGPerDay: ExtraKey.releaseRateUGPerDay,
    sublingualTheta: ExtraKey.sublingualTheta,
    sublingualTier: ExtraKey.sublingualTier,
    gelSite: ExtraKey.gelSite,
    patchWearH: ExtraKey.patchWearH,
};

function assertFiniteNumber(value: unknown, label: string): asserts value is number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new Error(`${label} is not a finite number: ${String(value)}`);
    }
}

export async function runValidation(
    datasetPath = DEFAULT_DATASET,
    outPath = DEFAULT_OUT,
): Promise<{ dataset: Dataset; predictions: Prediction[] }> {
    const dataset = JSON.parse(readFileSync(resolve(datasetPath), 'utf8')) as Dataset;
    assertFiniteNumber(dataset.evaluationNowH, 'dataset.evaluationNowH');
    const NOW_H = dataset.evaluationNowH;

    // Freeze the simulation clock so runSimulation's internal Date.now() end
    // date and grid are deterministic across machines and invocations.
    const originalNow = Date.now;
    Date.now = () => NOW_H * 60 * 60 * 1000;
    try {
        const simCache = new Map<string, SimulationResult>();
        const ruleCache = new Map<string, number>();

        const buildDoses = (regimen: RegimenSpec, prefix: string): DoseEvent[] => {
            const count = Math.max(1, Math.round(regimen.count ?? 1));
            const everyH = regimen.everyH ?? 0;
            const lastTime = NOW_H + (regimen.lastDoseOffsetH ?? 0);
            const route = ROUTE[regimen.route];
            const ester = ESTER[regimen.ester];
            if (!route || !ester) throw new Error(`${prefix}: unknown route/ester ${regimen.route}/${regimen.ester}`);
            assertFiniteNumber(regimen.doseMG, `${prefix}.doseMG`);
            if (regimen.doseMG < 0) throw new Error(`${prefix}: negative doseMG`);
            const extras: Partial<Record<ExtraKey, number>> = {};
            for (const [key, value] of Object.entries(regimen.extras ?? {})) {
                const mapped = EXTRA[key];
                if (!mapped) throw new Error(`${prefix}: unknown extra key ${key}`);
                assertFiniteNumber(value, `${prefix}.extras.${key}`);
                extras[mapped] = value;
            }
            return Array.from({ length: count }, (_, i) => ({
                id: `${prefix}-${i}`,
                route,
                ester,
                doseMG: regimen.doseMG,
                timeH: lastTime - (count - 1 - i) * everyH,
                extras,
            }));
        };

        const simulate = (regimen: RegimenSpec, bodyWeightKg: number, dynamicShbg = false, prefix = 'rule') => {
            const doses = buildDoses(regimen, prefix);
            const key = JSON.stringify({
                doses,
                bodyWeightKg,
                dynamicShbg,
            });
            const cached = simCache.get(key);
            if (cached) return cached;
            const options = dynamicShbg ? { dynamicShbg: true } : {};
            const sim = runSimulation(doses, bodyWeightKg, null, options);
            if (!sim || !sim.timeH.length) throw new Error(`${prefix}: runSimulation returned null/empty`);
            simCache.set(key, sim);
            return sim;
        };

        const readerFor = (drug: Analyte, sim: SimulationResult) => {
            if (drug === 'E2') return (t: number) => interpolateConcentration_E2(sim, t);
            if (drug === 'T') return (t: number) => interpolateConcentration_T(sim, t);
            if (drug === 'CPA') return (t: number) => interpolateConcentration_CPA(sim, t);
            throw new Error(`unknown analyte ${String(drug)}`);
        };

        const anchorTime = (sim: SimulationResult, regimen: RegimenSpec, anchor: string) => {
            if (anchor === 'now') return NOW_H;
            const doses = buildDoses(regimen, 'anchor');
            if (anchor === 'firstDose') return doses[0].timeH;
            return doses[doses.length - 1].timeH;
        };

        const sampleWindow = (
            read: (t: number) => number | null,
            fromH: number,
            toH: number,
            stepH: number,
            label: string,
        ) => {
            if (!(stepH > 0)) throw new Error(`${label}: stepH must be > 0`);
            if (!(toH >= fromH)) throw new Error(`${label}: toH < fromH`);
            const points: Array<{ t: number; c: number }> = [];
            const steps = Math.max(1, Math.ceil((toH - fromH) / stepH));
            for (let i = 0; i <= steps; i++) {
                const t = i === steps ? toH : fromH + i * stepH;
                const c = read(t);
                assertFiniteNumber(c, `${label}: concentration at t=${t}`);
                points.push({ t, c });
            }
            let cmax = -Infinity;
            let cmin = Infinity;
            let tmax = fromH;
            let auc = 0;
            for (let i = 0; i < points.length; i++) {
                const p = points[i];
                if (p.c > cmax) {
                    cmax = p.c;
                    tmax = p.t;
                }
                if (p.c < cmin) cmin = p.c;
                if (i > 0) {
                    const prev = points[i - 1];
                    auc += 0.5 * (p.c + prev.c) * (p.t - prev.t);
                }
            }
            const span = toH - fromH;
            const cavg = span > 0 ? auc / span : points[0].c;
            return { cmax, cmin, tmax, auc, cavg, points };
        };

        const evalRule = (rule: MetricRule, weightKg: number, prefix: string): number => {
            const cacheKey = JSON.stringify({ rule, weightKg });
            const cached = ruleCache.get(cacheKey);
            if (cached !== undefined) return cached;
            const sim = simulate(rule.regimen, weightKg, false, prefix);
            const read = readerFor(rule.drug, sim);
            const spec = rule.metricSpec ?? {};
            const anchor = spec.anchor ?? 'lastDose';
            const aT = anchorTime(sim, rule.regimen, anchor);
            const fromH = spec.fromH ?? 0;
            const toH = spec.toH ?? 0;
            let value: number;
            if (rule.metric === 'cmax' || rule.metric === 'cmin' || rule.metric === 'cavg' || rule.metric === 'auc') {
                if (spec.toH === undefined) throw new Error(`${prefix}: ${rule.metric} requires metricSpec.toH`);
                const stepH = spec.stepH ?? 0.25;
                const sampled = sampleWindow(read, aT + fromH, aT + toH, stepH, prefix);
                if (rule.metric === 'cmax') value = sampled.cmax;
                else if (rule.metric === 'cmin') value = sampled.cmin;
                else if (rule.metric === 'cavg') value = sampled.cavg;
                else value = sampled.auc;
            } else if (rule.metric === 'tmax') {
                if (spec.toH === undefined) throw new Error(`${prefix}: tmax requires metricSpec.toH`);
                const stepH = spec.stepH ?? 0.05;
                const sampled = sampleWindow(read, aT + fromH, aT + toH, stepH, prefix);
                value = sampled.tmax - aT;
            } else if (rule.metric === 'conc_at_h') {
                if (spec.atH === undefined) throw new Error(`${prefix}: conc_at_h requires metricSpec.atH`);
                const c = read(aT + spec.atH);
                assertFiniteNumber(c, `${prefix}: response at t`);
                value = c;
            } else if (rule.metric === 'half_life') {
                if (spec.fitToH === undefined) throw new Error(`${prefix}: half_life requires fitToH`);
                const fitFrom = spec.fitFromH ?? 0;
                const fitTo = spec.fitToH;
                const step = spec.stepH ?? 1;
                const pts: Array<{ t: number; ln: number }> = [];
                const steps = Math.max(2, Math.ceil((fitTo - fitFrom) / step));
                for (let i = 0; i <= steps; i++) {
                    const rel = i === steps ? fitTo : fitFrom + i * step;
                    const c = read(aT + rel);
                    assertFiniteNumber(c, `${prefix}: fit concentration at +${rel}h`);
                    if (!(c > 0)) throw new Error(`${prefix}: non-positive concentration in half-life fit at +${rel}h`);
                    pts.push({ t: rel, ln: Math.log(c) });
                }
                const n = pts.length;
                const mt = pts.reduce((s, p) => s + p.t, 0) / n;
                const my = pts.reduce((s, p) => s + p.ln, 0) / n;
                let num = 0;
                let den = 0;
                for (const p of pts) {
                    num += (p.t - mt) * (p.ln - my);
                    den += (p.t - mt) ** 2;
                }
                const slope = num / den;
                if (!(slope < 0)) throw new Error(`${prefix}: half-life regression slope is not negative (${slope})`);
                value = -Math.LN2 / slope;
            } else {
                throw new Error(`${prefix}: unsupported metric ${rule.metric}`);
            }
            assertFiniteNumber(value, `${prefix}: metric value`);
            ruleCache.set(cacheKey, value);
            return value;
        };

        const interpArray = (timeH: number[], values: number[], t: number) => {
            if (!timeH.length || !values.length) throw new Error('empty PD curve');
            if (t <= timeH[0]) return values[0];
            if (t >= timeH[timeH.length - 1]) return values[values.length - 1];
            let lo = 0;
            let hi = timeH.length - 1;
            while (hi - lo > 1) {
                const mid = (lo + hi) >> 1;
                if (timeH[mid] <= t) lo = mid;
                else hi = mid;
            }
            const f = (t - timeH[lo]) / (timeH[hi] - timeH[lo]);
            return values[lo] + (values[hi] - values[lo]) * f;
        };

        const evaluateTarget = (
            target: TargetSpec,
            weightOverride?: number,
        ): { value: number; bodyWeightKgUsed: number; details: Record<string, unknown> } => {
            const weightKg = weightOverride ?? target.bodyWeightKg;
            const prefix = target.id;
            if (target.metric === 'ratio') {
                if (!target.numerator || !target.denominator)
                    throw new Error(`${prefix}: ratio needs numerator and denominator`);
                const n = evalRule(target.numerator, weightKg, `${prefix}.numerator`);
                const d = evalRule(target.denominator, weightKg, `${prefix}.denominator`);
                if (!(d > 0)) throw new Error(`${prefix}: ratio denominator is not positive (${d})`);
                return {
                    value: n / d,
                    bodyWeightKgUsed: weightKg,
                    details: { numerator: n, denominator: d },
                };
            }
            if (target.metric === 'dose_slope') {
                if (!target.points || target.points.length !== 2 || !target.innerMetric) {
                    throw new Error(`${prefix}: dose_slope needs exactly two points and innerMetric`);
                }
                const [p1, p2] = target.points;
                const rule1: MetricRule = {
                    regimen: { ...p1.regimen, doseMG: p1.doseMG },
                    drug: target.drug,
                    metric: target.innerMetric.metric,
                    metricSpec: target.innerMetric.metricSpec,
                };
                const rule2: MetricRule = {
                    regimen: { ...p2.regimen, doseMG: p2.doseMG },
                    drug: target.drug,
                    metric: target.innerMetric.metric,
                    metricSpec: target.innerMetric.metricSpec,
                };
                const v1 = evalRule(rule1, weightKg, `${prefix}.p1`);
                const v2 = evalRule(rule2, weightKg, `${prefix}.p2`);
                if (p2.doseMG === p1.doseMG) throw new Error(`${prefix}: dose_slope points have equal dose`);
                return {
                    value: (v2 - v1) / (p2.doseMG - p1.doseMG),
                    bodyWeightKgUsed: weightKg,
                    details: { first: v1, second: v2, dose1: p1.doseMG, dose2: p2.doseMG },
                };
            }
            if (target.metric === 'pd_free_t') {
                if (!target.inputs) throw new Error(`${prefix}: pd_free_t requires inputs`);
                const { totalTNgDl, shbgNmolL, albuminGDl } = target.inputs;
                assertFiniteNumber(totalTNgDl, `${prefix}.inputs.totalTNgDl`);
                assertFiniteNumber(shbgNmolL, `${prefix}.inputs.shbgNmolL`);
                assertFiniteNumber(albuminGDl, `${prefix}.inputs.albuminGDl`);
                const value = freeTestosteroneNgDl(totalTNgDl, shbgNmolL, albuminGDl);
                return {
                    value,
                    bodyWeightKgUsed: weightKg,
                    details: { component: 'freeTestosteroneNgDl', inputs: target.inputs },
                };
            }
            if (target.metric === 'pellet_release_rate') {
                if (target.doseMG === undefined) throw new Error(`${prefix}: pellet_release_rate requires doseMG`);
                assertFiniteNumber(target.doseMG, `${prefix}.doseMG`);
                const value = pelletReleaseRateUGPerDay(target.doseMG);
                return {
                    value,
                    bodyWeightKgUsed: weightKg,
                    details: { component: 'pelletReleaseRateUGPerDay', doseMG: target.doseMG },
                };
            }
            if (target.metric === 'pd_shbg_fold') {
                if (!target.regimen) throw new Error(`${prefix}: pd_shbg_fold requires regimen`);
                const sim = simulate(target.regimen, weightKg, true, prefix);
                if (!sim.shbgNM || !sim.shbgNM.length) throw new Error(`${prefix}: shbgNM missing`);
                const baseline = sim.shbgNM[0];
                const final = interpolateConcentration_SHBG(sim, NOW_H);
                assertFiniteNumber(final, `${prefix}: SHBG at now`);
                if (!(baseline > 0)) throw new Error(`${prefix}: bad SHBG baseline`);
                return {
                    value: final / baseline,
                    bodyWeightKgUsed: weightKg,
                    details: { shbgBaseline: baseline, shbgFinal: final, atNowH: NOW_H },
                };
            }
            if (target.metric === 'pd_hct_delta') {
                if (!target.regimen) throw new Error(`${prefix}: pd_hct_delta requires regimen`);
                const sim = simulate(target.regimen, weightKg, false, prefix);
                if (!sim.hct || !sim.hct.length) throw new Error(`${prefix}: hct missing (no T exposure?)`);
                const baseline = sim.hct[0];
                const final = interpArray(sim.timeH, sim.hct, NOW_H);
                return {
                    value: final - baseline,
                    bodyWeightKgUsed: weightKg,
                    details: { hctBaseline: baseline, hctFinal: final, atNowH: NOW_H },
                };
            }
            if (!target.regimen) throw new Error(`${prefix}: missing regimen`);
            const rule: MetricRule = {
                regimen: target.regimen,
                drug: target.drug,
                metric: target.metric,
                metricSpec: target.metricSpec,
            };
            const value = evalRule(rule, weightKg, prefix);
            return { value, bodyWeightKgUsed: weightKg, details: {} };
        };

        const predictions: Prediction[] = dataset.targets.map(target => {
            const source = dataset.sources[target.sourceId];
            if (!source) throw new Error(`target ${target.id}: missing source ${target.sourceId}`);
            const evalResult = evaluateTarget(target);
            const at70 =
                target.metric === 'pd_free_t' || target.metric === 'pellet_release_rate'
                    ? evalResult.value
                    : evaluateTarget(target, dataset.referenceWeightKg).value;
            return {
                id: target.id,
                category: target.category,
                route: target.route,
                sourceId: target.sourceId,
                pmid: source.pmid,
                metric: target.metric,
                unit: target.unit,
                observed: target.observed.value,
                value: evalResult.value,
                valueAt70Kg: at70,
                bodyWeightKgUsed: evalResult.bodyWeightKgUsed,
                weightBasis: target.weightBasis,
                acceptanceFactor: target.acceptanceFactor,
                knownGap: target.knownGap ?? null,
                details: evalResult.details,
            };
        });

        const output = {
            schemaVersion: 1,
            dataset: datasetPath,
            frozenModelCommit: dataset.frozenModelCommit,
            frozenDate: dataset.frozenDate,
            evaluationNowH: dataset.evaluationNowH,
            evaluationNowIso: dataset.evaluationNowIso,
            referenceWeightKg: dataset.referenceWeightKg,
            weightPolicy: dataset.weightPolicy,
            parameters: 'DEFAULT_PK_PARAMS (no overrides, no calibration)',
            predictions,
        };
        mkdirSync(dirname(resolve(outPath)), { recursive: true });
        writeFileSync(resolve(outPath), `${JSON.stringify(output, null, 2)}\n`, 'utf8');
        return { dataset, predictions };
    } finally {
        Date.now = originalNow;
    }
}

function parseArgs() {
    const args = process.argv.slice(2);
    let dataset = DEFAULT_DATASET;
    let out = DEFAULT_OUT;
    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--dataset') dataset = args[++i];
        else if (args[i] === '--out') out = args[++i];
        else throw new Error(`unknown argument: ${args[i]}`);
    }
    return { dataset, out };
}

const invokedDirectly =
    process.argv[1]?.endsWith('pk_validation_runner.ts') ||
    process.argv[1]?.endsWith('pk_validation_runner.bundle.mjs') ||
    process.argv[1]?.endsWith('pk_validation_runner.mjs');
if (invokedDirectly) {
    const { dataset, out } = parseArgs();
    runValidation(dataset, out)
        .then(({ predictions }) => {
            console.log(`PK/PD validation runner wrote ${predictions.length} predictions to ${out}`);
        })
        .catch(err => {
            console.error(err);
            process.exit(1);
        });
}
