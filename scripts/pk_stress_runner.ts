/**
 * Deterministic PK/PD stress-test runner for the current TS model.
 *
 * Default protocol: 5,000 seeded runs per round x 10 rounds = 50,000 runs for
 * each of four modes (transfem_pk, transmasc_pk, pd_feedback, boundary_extremes),
 * for 200,000 total model evaluations. No model parameters, constants or
 * behaviour are modified; every run uses the frozen default model at the
 * frozen evaluation clock (NOW_H = 499260 h, 2026-12-15T12:00:00Z).
 *
 * Seeded PRNG: xmur3-derived per-mode/per-round seeds -> mulberry32. Outputs
 * contain no timestamps or Math.random-derived values (runtime measurements are
 * the only machine-dependent fields).
 *
 * Run through scripts/run_pk_stress.mjs (bundles this file with esbuild,
 * invokes it, then runs the Python analyzer/plotter).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import {
    BODY_WEIGHT_KG_MAX,
    BODY_WEIGHT_KG_MIN,
    DOSE_MG_MAX,
    Ester,
    EVENT_TIME_H_MAX,
    EVENT_TIME_H_MIN,
    ExtraKey,
    Route,
    amenorrheaHazard,
    bioavailableTestosteroneNgDl,
    bodyCompStep,
    freeTestosteroneNgDl,
    hctStep,
    interpolateConcentration_CPA,
    interpolateConcentration_E2,
    interpolateConcentration_E2_bioavailable,
    interpolateConcentration_E2_free,
    interpolateConcentration_E2_free_dynamic,
    interpolateConcentration_SHBG,
    interpolateConcentration_T,
    interpolateConcentration_T_free,
    runSimulation,
} from '../src/domain/index';
import type { DoseEvent, SimulationResult } from '../src/domain/index';

export const STRESS_TOOL_NAME = 'pk_stress_runner';
export const STRESS_TOOL_VERSION = '1.0.0';
export const STRESS_SCHEMA_VERSION = 1;
export const STRESS_DATE = '2026-12-15';
export const DEFAULT_MASTER_SEED = 20261215;
export const DEFAULT_ROUNDS = 10;
export const DEFAULT_RUNS_PER_ROUND = 5000;
export const DEFAULT_OUT = 'docs/validation/pk-stress-results.json';
export const EVALUATION_NOW_H = 499260;
export const EVALUATION_NOW_ISO = '2026-12-15T12:00:00Z';
export const FROZEN_MODEL_COMMIT = 'c0a9669';
export const BASE_COMMIT = '527820f';
export const BASE_BRANCH = 'feat/pk-stress-test';

export const STRESS_MODES = ['transfem_pk', 'transmasc_pk', 'pd_feedback', 'boundary_extremes'] as const;
export type StressMode = (typeof STRESS_MODES)[number];

const MAX_FAILURE_SAMPLES_PER_MODE = 10;
const MAX_FAILURE_SAMPLES_TOTAL = 20;

const E2_ESTERS: readonly Ester[] = [Ester.E2, Ester.EB, Ester.EV, Ester.EC, Ester.EN, Ester.EU];
const T_ESTERS: readonly Ester[] = [Ester.T, Ester.TC, Ester.TE, Ester.TU];
const T_DEPOT_ESTERS: readonly Ester[] = [Ester.TC, Ester.TE, Ester.TU];
const E2_ROUTES: readonly Route[] = [Route.oral, Route.sublingual, Route.injection, Route.gel, Route.patchApply];

const EPS = 1e-9;
const MAX_CONCENTRATION = 1e12;
const MAX_AUC = 1e15;
const MIN_GRID_POINTS = 2000;
const MAX_GRID_POINTS = 100000;

// -----------------------------------------------------------------------------
// Deterministic PRNG (no Math.random / no current time)
// -----------------------------------------------------------------------------

/** xmur3-style 32-bit string hash, used to derive per-mode/per-round seeds. */
function hashSeed(input: string): number {
    let h = 1779033703 ^ input.length;
    for (let i = 0; i < input.length; i++) {
        h = Math.imul(h ^ input.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
}

/** Deterministic per-mode/per-round seed from the master seed. */
export function deriveRoundSeed(masterSeed: number, mode: StressMode, round: number): number {
    return hashSeed(`${masterSeed}|${mode}|${round}`) >>> 0;
}

/** Deterministic mulberry32 PRNG. */
export class SeededRng {
    private state: number;

    constructor(seed: number) {
        this.state = seed >>> 0;
    }

    next(): number {
        this.state = (this.state + 0x6d2b79f5) >>> 0;
        let t = this.state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    uniform(min: number, max: number): number {
        return min + (max - min) * this.next();
    }

    logUniform(min: number, max: number): number {
        return Math.exp(this.uniform(Math.log(min), Math.log(max)));
    }

    int(min: number, max: number): number {
        return min + Math.floor(this.next() * (max - min + 1));
    }

    pick<T>(values: readonly T[]): T {
        return values[Math.min(values.length - 1, Math.floor(this.next() * values.length))];
    }

    chance(probability: number): boolean {
        return this.next() < probability;
    }
}

// -----------------------------------------------------------------------------
// Case model and input validation
// -----------------------------------------------------------------------------

type StressOptions = Record<string, unknown>;

interface PdProbe {
    totalTNgDl: number;
    albuminGDl: number;
    hctBaseline: number;
    hctDtH: number;
    bodyCompM: number;
    bodyCompF: number;
    bodyCompExposure: number;
    bodyCompDtDays: number;
    amenorrheaE2PgMl: number;
}

interface StressCase {
    label: string;
    events: DoseEvent[];
    bodyWeightKg: number;
    birthYear: number | null;
    options: StressOptions;
    pdProbe?: PdProbe;
}

class StressValidationError extends Error {
    readonly check: string;

    constructor(check: string, message: string) {
        super(message);
        this.name = 'StressValidationError';
        this.check = check;
    }
}

function fail(check: string, message: string): never {
    throw new StressValidationError(check, message);
}

const SUPPORTED_PAIRS = new Set<string>();
for (const route of E2_ROUTES) {
    for (const ester of E2_ESTERS) SUPPORTED_PAIRS.add(`${route}:${ester}`);
}
SUPPORTED_PAIRS.add(`${Route.oral}:${Ester.CPA}`);
for (const route of [Route.injection, Route.sc]) {
    for (const ester of T_DEPOT_ESTERS) SUPPORTED_PAIRS.add(`${route}:${ester}`);
}
for (const route of [Route.gel, Route.patchApply, Route.pellet]) {
    for (const ester of T_ESTERS) SUPPORTED_PAIRS.add(`${route}:${ester}`);
}
SUPPORTED_PAIRS.add(`${Route.nasal}:${Ester.T}`);
SUPPORTED_PAIRS.add(`${Route.oral}:${Ester.TU}`);
for (const ester of [...E2_ESTERS, ...T_ESTERS]) {
    SUPPORTED_PAIRS.add(`${Route.patchRemove}:${ester}`);
}

const VALID_EXTRA_KEYS = new Set<string>(Object.values(ExtraKey));

function assertFiniteInRange(value: unknown, min: number, max: number, label: string): asserts value is number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
        fail('invalid_generated_input', `${label} must be finite in [${min}, ${max}], got ${String(value)}`);
    }
}

/** Validate that generated cases stay inside the app/model sanitizer bounds. */
export function validateCaseInputs(c: StressCase): void {
    if (!Array.isArray(c.events) || c.events.length === 0) {
        fail('invalid_generated_input', 'case events must be a non-empty array');
    }
    if (c.events.length > 200) {
        fail('invalid_generated_input', `case has too many events: ${c.events.length}`);
    }
    assertFiniteInRange(c.bodyWeightKg, BODY_WEIGHT_KG_MIN, BODY_WEIGHT_KG_MAX, 'bodyWeightKg');
    if (c.birthYear !== null && (!Number.isInteger(c.birthYear) || c.birthYear < 1900 || c.birthYear > 2026)) {
        fail('invalid_generated_input', `birthYear out of valid range: ${String(c.birthYear)}`);
    }
    if (!c.options || typeof c.options !== 'object' || Array.isArray(c.options)) {
        fail('invalid_generated_input', 'options must be an object');
    }
    for (const [key, value] of Object.entries(c.options)) {
        if (key === 'dynamicShbg') {
            if (typeof value !== 'boolean') fail('invalid_generated_input', 'dynamicShbg must be boolean');
        } else if (key === 'testosteroneBaselineNgDl') {
            assertFiniteInRange(value, 0, 100000, `options.${key}`);
        } else if (key === 'antiandrogen') {
            if (typeof value !== 'boolean') fail('invalid_generated_input', 'antiandrogen must be boolean');
        } else {
            fail('invalid_generated_input', `unknown option key ${key}`);
        }
    }
    const ids = new Set<string>();
    for (let i = 0; i < c.events.length; i++) {
        const e = c.events[i];
        if (!e || typeof e !== 'object') fail('invalid_generated_input', `event ${i} is not an object`);
        if (typeof e.id !== 'string' || e.id.length === 0) fail('invalid_generated_input', `event ${i} missing id`);
        if (ids.has(e.id)) fail('invalid_generated_input', `duplicate event id ${e.id}`);
        ids.add(e.id);
        if (!Object.values(Route).includes(e.route)) {
            fail('invalid_generated_input', `event ${i} invalid route ${String(e.route)}`);
        }
        if (!Object.values(Ester).includes(e.ester)) {
            fail('invalid_generated_input', `event ${i} invalid ester ${String(e.ester)}`);
        }
        assertFiniteInRange(e.timeH, EVENT_TIME_H_MIN, EVENT_TIME_H_MAX, `event[${i}].timeH`);
        assertFiniteInRange(e.doseMG, 0, DOSE_MG_MAX, `event[${i}].doseMG`);
        if (!SUPPORTED_PAIRS.has(`${e.route}:${e.ester}`)) {
            fail('invalid_generated_input', `unsupported route/ester combination ${e.route}/${e.ester}`);
        }
        if (!e.extras || typeof e.extras !== 'object' || Array.isArray(e.extras)) {
            fail('invalid_generated_input', `event[${i}].extras must be an object`);
        }
        for (const [key, value] of Object.entries(e.extras)) {
            if (!VALID_EXTRA_KEYS.has(key)) fail('invalid_generated_input', `unknown extra key ${key}`);
            if (typeof value !== 'number' || !Number.isFinite(value)) {
                fail('invalid_generated_input', `extra ${key} must be a finite number`);
            }
            if (key === ExtraKey.gelSite && (!Number.isInteger(value) || value < 0 || value > 2)) {
                fail('invalid_generated_input', `gelSite out of range: ${value}`);
            } else if (key === ExtraKey.sublingualTier && (!Number.isInteger(value) || value < 0 || value > 3)) {
                fail('invalid_generated_input', `sublingualTier out of range: ${value}`);
            } else if (key === ExtraKey.sublingualTheta && (value < 0 || value > 1)) {
                fail('invalid_generated_input', `sublingualTheta out of range: ${value}`);
            } else if (key === ExtraKey.releaseRateUGPerDay && (value < 0 || value > 1_000_000)) {
                fail('invalid_generated_input', `releaseRateUGPerDay out of range: ${value}`);
            } else if (key === ExtraKey.patchWearH && (value < 1 || value > 1_500_000)) {
                fail('invalid_generated_input', `patchWearH out of range: ${value}`);
            } else if ((key === ExtraKey.concentrationMGmL || key === ExtraKey.areaCM2) && value < 0) {
                fail('invalid_generated_input', `${key} must be non-negative: ${value}`);
            }
        }
    }
    if (c.pdProbe) {
        const p = c.pdProbe;
        assertFiniteInRange(p.totalTNgDl, 0, 100000, 'pdProbe.totalTNgDl');
        assertFiniteInRange(p.albuminGDl, 0.1, 10, 'pdProbe.albuminGDl');
        assertFiniteInRange(p.hctBaseline, 0.05, 1, 'pdProbe.hctBaseline');
        assertFiniteInRange(p.hctDtH, 0, 168, 'pdProbe.hctDtH');
        assertFiniteInRange(p.bodyCompM, 0, 100, 'pdProbe.bodyCompM');
        assertFiniteInRange(p.bodyCompF, 0, 100, 'pdProbe.bodyCompF');
        assertFiniteInRange(p.bodyCompExposure, 0, 1, 'pdProbe.bodyCompExposure');
        assertFiniteInRange(p.bodyCompDtDays, 0, 365, 'pdProbe.bodyCompDtDays');
        assertFiniteInRange(p.amenorrheaE2PgMl, 0, 100000, 'pdProbe.amenorrheaE2PgMl');
    }
}

// -----------------------------------------------------------------------------
// Simulation checks
// -----------------------------------------------------------------------------

const REQUIRED_ARRAY_KEYS = [
    'timeH',
    'concPGmL',
    'concPGmL_E2',
    'concPGmL_CPA',
    'concPGmL_BICA',
    'concNGdL_T',
    'concNGdL_T_free',
    'concPGmL_E2_free',
    'concPGmL_E2_bioavailable',
    'muscleM',
    'bodyCompM',
    'visceralFat',
    'bodyCompFVisc',
    'ldl',
    'lipidLDL',
    'vteRisk',
] as const;

const CONCENTRATION_KEYS = new Set([
    'concPGmL',
    'concPGmL_E2',
    'concPGmL_CPA',
    'concPGmL_BICA',
    'concNGdL_T',
    'concNGdL_T_free',
    'concNGdL_T_bioavailable',
    'concPGmL_E2_free',
    'concPGmL_E2_bioavailable',
    'concPGmL_E2_free_dynamic',
    'concPGmL_E2_freeDynamic',
    'concPGmL_E2_swallowed',
]);

function approxLe(a: number, b: number, rel = 1e-9, abs = 1e-9): boolean {
    return a <= b + abs + Math.abs(b) * rel;
}

function checkCurveRelationships(sim: SimulationResult): void {
    const n = sim.timeH.length;
    const e2 = sim.concPGmL_E2;
    const e2Free = sim.concPGmL_E2_free;
    const e2Bio = sim.concPGmL_E2_bioavailable;
    const e2Dyn = sim.concPGmL_E2_free_dynamic;
    const e2DynAlias = sim.concPGmL_E2_freeDynamic;
    const e2Swallowed = sim.concPGmL_E2_swallowed;
    const t = sim.concNGdL_T;
    const freeT = sim.concNGdL_T_free;
    const bioT = sim.concNGdL_T_bioavailable;
    const shbg = sim.shbgNM;
    const shbgAlias = sim.shbgNmolL;
    const shbgAlias2 = sim.concNM_SHBG;
    const amenorrhea = sim.amenorrheaProb;
    const rHPG = sim.rHPG;
    const vte = sim.vteRisk;
    const hct = sim.hct;
    const muscle = sim.muscleM!;
    const bodyM = sim.bodyCompM!;
    const visc = sim.visceralFat!;
    const bodyF = sim.bodyCompFVisc!;
    const tMuscle = sim.tMuscle;
    const tVisc = sim.tVisceralFat;
    const ldl = sim.ldl;
    const lipidLDL = sim.lipidLDL;
    const dynamicAliasSame = e2Dyn === e2DynAlias;
    const shbgAliasesSame = shbg === shbgAlias && shbg === shbgAlias2;
    for (let i = 0; i < n; i++) {
        const e2i = e2[i];
        const e2Tol = 1e-9 + Math.abs(e2i) * 1e-9;
        if (e2Free && e2Free[i] > e2i + e2Tol) {
            fail('free_e2_exceeds_total', `free E2 ${e2Free[i]} > total E2 ${e2i} at index ${i}`);
        }
        if (e2Bio && e2Bio[i] > e2i + e2Tol) {
            fail('bioavailable_e2_exceeds_total', `bioavailable E2 ${e2Bio[i]} > total E2 ${e2i} at index ${i}`);
        }
        if (e2Dyn && e2Dyn[i] > e2i + e2Tol) {
            fail('dynamic_free_e2_exceeds_total', `dynamic free E2 ${e2Dyn[i]} > total E2 ${e2i} at index ${i}`);
        }
        if (e2Swallowed && e2Swallowed[i] > e2i + e2Tol) {
            fail('swallowed_e2_exceeds_total', `swallowed E2 ${e2Swallowed[i]} > total E2 ${e2i} at index ${i}`);
        }
        if (!dynamicAliasSame && e2Dyn && e2DynAlias) {
            if (Math.abs(e2DynAlias[i] - e2Dyn[i]) > EPS) {
                fail('dynamic_free_alias_mismatch', `dynamic free E2 aliases differ at index ${i}`);
            }
        }
        const ti = t[i];
        const tTol = 1e-9 + Math.abs(ti) * 1e-9;
        const freeTi = freeT ? freeT[i] : 0;
        if (freeT && freeTi > ti + tTol) {
            fail('free_t_exceeds_total', `free T ${freeTi} > total T ${ti} at index ${i}`);
        }
        if (bioT) {
            if (bioT[i] > ti + tTol) {
                fail('bioavailable_t_exceeds_total', `bioavailable T ${bioT[i]} > total T ${ti} at index ${i}`);
            }
            if (bioT[i] + EPS < freeTi) {
                fail('bioavailable_t_below_free', `bioavailable T ${bioT[i]} < free T ${freeTi} at index ${i}`);
            }
        }
        if (!shbgAliasesSame && shbg && shbgAlias && shbgAlias2) {
            const s = shbg[i];
            if (Math.abs(shbgAlias[i] - s) > EPS || Math.abs(shbgAlias2[i] - s) > EPS) {
                fail('shbg_alias_mismatch', `SHBG aliases differ at index ${i}`);
            }
        }
        const s = shbg ? shbg[i] : 0;
        if (shbg && (s < 0.001 || s > 1000)) {
            fail('shbg_bounds', `SHBG ${s} outside [0.001,1000] at index ${i}`);
        }
        if (amenorrhea) {
            const p = amenorrhea[i];
            if (p < 0 || p > 1 + EPS) fail('amenorrhea_prob_bounds', `amenorrheaProb ${p} outside [0,1] at index ${i}`);
        }
        if (rHPG) {
            const p = rHPG[i];
            if (p < 0 || p > 1 + EPS) fail('hpg_bounds', `rHPG ${p} outside [0,1] at index ${i}`);
        }
        if (vte) {
            const p = vte[i];
            if (p < 0 || p > 1 + EPS) fail('vte_bounds', `vteRisk ${p} outside [0,1] at index ${i}`);
        }
        if (hct) {
            const h = hct[i];
            if (h < 0.2 || h > 0.7) fail('hct_bounds', `hct ${h} outside physical [0.2,0.7] at index ${i}`);
        }
        const m = muscle[i];
        const bm = bodyM[i];
        const vf = visc[i];
        const bf = bodyF[i];
        if (m < 0 || m > 10 || bm < 0 || bm > 10 || vf < 0 || vf > 10 || bf < 0 || bf > 10) {
            fail('body_comp_bounds', `body composition value outside [0,10] at index ${i}`);
        }
        if (tMuscle && (tMuscle[i] < 0 || tMuscle[i] > 10)) {
            fail('t_muscle_bounds', `tMuscle ${tMuscle[i]} outside [0,10] at index ${i}`);
        }
        if (tVisc && (tVisc[i] < 0 || tVisc[i] > 10)) {
            fail('t_visceral_fat_bounds', `tVisceralFat ${tVisc[i]} outside [0,10] at index ${i}`);
        }
        if (ldl && (ldl[i] < 0 || ldl[i] > 1000)) {
            fail('ldl_bounds', `ldl ${ldl[i]} outside [0,1000] at index ${i}`);
        }
        if (lipidLDL && (lipidLDL[i] < 0 || lipidLDL[i] > 1000)) {
            fail('lipid_ldl_bounds', `lipidLDL ${lipidLDL[i]} outside [0,1000] at index ${i}`);
        }
    }
}

function assertValidSimulation(c: StressCase, sim: SimulationResult | null): asserts sim is SimulationResult {
    if (!sim) fail('null_simulation', 'runSimulation returned null for a valid case');
    const record = sim as unknown as Record<string, unknown>;
    for (const key of REQUIRED_ARRAY_KEYS) {
        if (!Array.isArray(record[key])) fail('missing_output_array', `required output array ${key} is missing`);
    }
    if (!Array.isArray(sim.timeH)) fail('missing_time_grid', 'timeH is missing');
    const n = sim.timeH.length;
    const maxTimePoints = MAX_GRID_POINTS + 32 + c.events.length * 16;
    if (n < MIN_GRID_POINTS || n > maxTimePoints) {
        fail('time_grid_length', `timeH length ${n} outside [${MIN_GRID_POINTS},${maxTimePoints}]`);
    }
    for (let i = 0; i < n; i++) {
        const t = sim.timeH[i];
        if (!Number.isFinite(t)) fail('nonfinite_time', `timeH[${i}] is not finite: ${t}`);
        if (i > 0 && !(t > sim.timeH[i - 1])) {
            fail(
                'time_grid_not_increasing',
                `timeH not strictly increasing at index ${i}: ${sim.timeH[i - 1]} -> ${t}`,
            );
        }
    }
    const sortedEvents = [...c.events].sort((a, b) => a.timeH - b.timeH);
    const expectedFirst = sortedEvents[0].timeH - 24;
    const expectedEnd = Math.max(sortedEvents[sortedEvents.length - 1].timeH + 24 * 14, EVALUATION_NOW_H + 24);
    if (Math.abs(sim.timeH[0] - expectedFirst) > 1e-6) {
        fail('time_grid_start', `timeH[0]=${sim.timeH[0]} expected ${expectedFirst}`);
    }
    if (Math.abs(sim.timeH[n - 1] - expectedEnd) > 1e-6) {
        fail('time_grid_end', `timeH[end]=${sim.timeH[n - 1]} expected ${expectedEnd}`);
    }
    for (const key of Object.keys(record)) {
        const value = record[key];
        if (!Array.isArray(value)) continue;
        if (value.length !== n) {
            fail('output_length_mismatch', `${key} length ${value.length} != timeH length ${n}`);
        }
        if (key === 'timeH') continue;
        const isConcentration = CONCENTRATION_KEYS.has(key);
        for (let i = 0; i < n; i++) {
            const x = value[i];
            if (typeof x !== 'number' || !Number.isFinite(x)) {
                fail('nonfinite_output', `${key}[${i}] is not finite: ${String(x)}`);
            }
            if (x < -EPS) fail('negative_output', `${key}[${i}] is negative: ${x}`);
            if (isConcentration && x > MAX_CONCENTRATION) {
                fail('concentration_upper_bound', `${key}[${i}] exceeds ${MAX_CONCENTRATION}: ${x}`);
            }
        }
    }
    if (!Number.isFinite(sim.auc) || sim.auc < -EPS || sim.auc > MAX_AUC) {
        fail('auc_bounds', `auc is invalid: ${sim.auc}`);
    }
    checkCurveRelationships(sim);
}

function sampleInterpolationTimes(c: StressCase, sim: SimulationResult): number[] {
    const t0 = sim.timeH[0];
    const t1 = sim.timeH[sim.timeH.length - 1];
    const span = t1 - t0;
    const times = [t0, t0 + span * 0.25, t0 + span * 0.5, t0 + span * 0.75, t1, EVALUATION_NOW_H];
    const eventLimit = Math.min(c.events.length, 8);
    for (let i = 0; i < eventLimit; i++) times.push(c.events[i].timeH);
    return times;
}

type Interpolator = (sim: SimulationResult, hour: number) => number | null;

function checkInterpolator(
    label: string,
    fn: Interpolator,
    sim: SimulationResult,
    times: number[],
    check: string,
): void {
    for (const t of times) {
        const value = fn(sim, t);
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            fail(check, `${label} interpolated value at ${t}h is not finite: ${String(value)}`);
        }
        if (value < -EPS) fail(check, `${label} interpolated value at ${t}h is negative: ${value}`);
        if (value > MAX_CONCENTRATION) {
            fail(check, `${label} interpolated value at ${t}h exceeds sanity bound: ${value}`);
        }
    }
}

function assertInterpolations(c: StressCase, sim: SimulationResult): void {
    const times = sampleInterpolationTimes(c, sim);
    const required: Array<[string, Interpolator, string]> = [
        ['E2', interpolateConcentration_E2, 'interp_e2'],
        ['CPA', interpolateConcentration_CPA, 'interp_cpa'],
        ['T', interpolateConcentration_T, 'interp_t'],
        ['free T', interpolateConcentration_T_free, 'interp_free_t'],
        ['free E2', interpolateConcentration_E2_free, 'interp_free_e2'],
        ['bioavailable E2', interpolateConcentration_E2_bioavailable, 'interp_bioavailable_e2'],
    ];
    for (const [label, fn, check] of required) checkInterpolator(label, fn, sim, times, check);
    if (sim.shbgNM) {
        checkInterpolator('SHBG', interpolateConcentration_SHBG, sim, times, 'interp_shbg');
    }
    if (sim.concPGmL_E2_free_dynamic || sim.concPGmL_E2_freeDynamic) {
        checkInterpolator(
            'dynamic free E2',
            interpolateConcentration_E2_free_dynamic,
            sim,
            times,
            'interp_dynamic_free_e2',
        );
    }
}

function assertDynamicShbgChecks(c: StressCase, sim: SimulationResult): void {
    if (!sim.shbgNM || !sim.concPGmL_E2_free_dynamic || !sim.concPGmL_E2_freeDynamic) {
        fail('dynamic_shbg_missing', 'dynamic SHBG arrays are missing');
    }
    if (!sim.concPGmL_E2_swallowed) {
        fail('swallowed_e2_missing', 'concPGmL_E2_swallowed missing when dynamicShbg requested');
    }
    const e2Events = c.events.filter(
        e => e.route !== Route.patchRemove && !T_ESTERS.includes(e.ester) && e.ester !== Ester.CPA,
    );
    const onlyOral = e2Events.length > 0 && e2Events.every(e => e.route === Route.oral);
    const onlyInjection = e2Events.length > 0 && e2Events.every(e => e.route === Route.injection);
    const maxShbg = onlyInjection ? 120 + 1e-6 : 160 + 1e-6;
    for (let i = 0; i < sim.timeH.length; i++) {
        const s = sim.shbgNM[i];
        if (s < 40 - 1e-6 || s > maxShbg) {
            fail('dynamic_shbg_bounds', `SHBG ${s} outside [40,${maxShbg}] at index ${i}`);
        }
        if (onlyOral) {
            const diff = Math.abs(sim.concPGmL_E2_swallowed[i] - sim.concPGmL_E2[i]);
            const tol = 1e-7 * Math.max(1, sim.concPGmL_E2[i]);
            if (diff > tol) {
                fail(
                    'oral_swallowed_wiring',
                    `oral swallowed E2 ${sim.concPGmL_E2_swallowed[i]} != total E2 ${sim.concPGmL_E2[i]} at index ${i}`,
                );
            }
        } else if (onlyInjection) {
            if (Math.abs(sim.concPGmL_E2_swallowed[i]) > 1e-9) {
                fail(
                    'injection_swallowed_wiring',
                    `injection swallowed E2 should be 0, got ${sim.concPGmL_E2_swallowed[i]} at index ${i}`,
                );
            }
        }
    }
    if (onlyOral && e2Events.some(e => e.doseMG > 0)) {
        const maxSwallowed = Math.max(...sim.concPGmL_E2_swallowed);
        if (!(maxSwallowed > 0)) {
            fail('oral_swallowed_zero', 'oral dynamic SHBG swallowed E2 is identically zero for positive dose');
        }
    }
}

function assertPdFeatureChecks(c: StressCase, sim: SimulationResult): void {
    if (!c.pdProbe) return;
    const p = c.pdProbe;
    const shbgNow = interpolateConcentration_SHBG(sim, EVALUATION_NOW_H);
    if (typeof shbgNow !== 'number' || !Number.isFinite(shbgNow) || shbgNow <= 0) {
        fail('pd_shbg_now', `SHBG at now is invalid: ${String(shbgNow)}`);
    }
    const freeT = freeTestosteroneNgDl(p.totalTNgDl, shbgNow, p.albuminGDl);
    const bioT = bioavailableTestosteroneNgDl(p.totalTNgDl, shbgNow, p.albuminGDl);
    if (!Number.isFinite(freeT) || freeT < 0 || !approxLe(freeT, p.totalTNgDl, 1e-7, 1e-9)) {
        fail('pd_free_t_bounds', `free T out of bounds: total=${p.totalTNgDl} free=${freeT}`);
    }
    if (!Number.isFinite(bioT) || bioT < 0 || !approxLe(bioT, p.totalTNgDl, 1e-7, 1e-9) || bioT + EPS < freeT) {
        fail('pd_bioavailable_t_bounds', `bioavailable T out of bounds: total=${p.totalTNgDl} bio=${bioT}`);
    }
    const hctNext = hctStep(p.hctBaseline, freeT, p.hctDtH);
    if (!Number.isFinite(hctNext) || hctNext < 0.2 || hctNext > 0.7) {
        fail('pd_hct_step_bounds', `hctStep result out of bounds: ${hctNext}`);
    }
    let h = p.hctBaseline;
    for (let i = 0; i < 30; i++) {
        h = hctStep(h, freeT, 24);
        if (!Number.isFinite(h) || h < 0.2 || h > 0.7) {
            fail('pd_hct_curve_bounds', `multi-day hctStep result out of bounds: ${h}`);
        }
    }
    const bc = bodyCompStep(p.bodyCompM, p.bodyCompF, p.bodyCompExposure, p.bodyCompDtDays);
    if (
        !Number.isFinite(bc.m) ||
        !Number.isFinite(bc.fVisc) ||
        bc.m < 0 ||
        bc.m > 10 ||
        bc.fVisc < 0 ||
        bc.fVisc > 10
    ) {
        fail('pd_bodycomp_step_bounds', `bodyCompStep result out of bounds: m=${bc.m} f=${bc.fVisc}`);
    }
    const haz = amenorrheaHazard(p.totalTNgDl, p.amenorrheaE2PgMl);
    if (!Number.isFinite(haz) || haz < 0 || haz > 0.05) {
        fail('pd_amenorrhea_bounds', `amenorrheaHazard out of bounds: ${haz}`);
    }
    if (sim.hct) {
        for (let i = 1; i < sim.hct.length; i++) {
            if (!Number.isFinite(sim.hct[i]) || sim.hct[i] < 0.2 || sim.hct[i] > 0.7) {
                fail('sim_hct_bounds', `simulation hct out of bounds at index ${i}: ${sim.hct[i]}`);
            }
        }
    }
    if (sim.amenorrheaProb) {
        for (let i = 0; i < sim.amenorrheaProb.length; i++) {
            const prob = sim.amenorrheaProb[i];
            if (!Number.isFinite(prob) || prob < 0 || prob > 1 + EPS) {
                fail('sim_amenorrhea_bounds', `amenorrheaProb out of bounds at index ${i}: ${prob}`);
            }
            if (i > 0 && prob + EPS < sim.amenorrheaProb[i - 1]) {
                fail('sim_amenorrhea_monotonic', `amenorrheaProb decreased at index ${i}`);
            }
        }
    }
}

function executeCase(c: StressCase): void {
    validateCaseInputs(c);
    const sim = runSimulation(c.events, c.bodyWeightKg, c.birthYear, c.options);
    assertValidSimulation(c, sim);
    assertInterpolations(c, sim);
    if (c.options.dynamicShbg === true) assertDynamicShbgChecks(c, sim);
    if (c.pdProbe) assertPdFeatureChecks(c, sim);
}

// -----------------------------------------------------------------------------
// Case generators
// -----------------------------------------------------------------------------

function roundTo(value: number, digits: number): number {
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
}

function pickCount(rng: SeededRng, choices: readonly number[]): number {
    return rng.pick(choices);
}

function makeEvents(
    prefix: string,
    route: Route,
    ester: Ester,
    doseMG: number,
    count: number,
    everyH: number,
    lastTimeH: number,
    extras: Partial<Record<ExtraKey, number>>,
): DoseEvent[] {
    return Array.from({ length: count }, (_, i) => ({
        id: `${prefix}-${i}`,
        route,
        ester,
        doseMG,
        timeH: lastTimeH - (count - 1 - i) * everyH,
        extras: { ...extras },
    }));
}

function randomBodyWeight(rng: SeededRng, min = 45, max = 140): number {
    return roundTo(rng.logUniform(Math.min(min, max), Math.max(min, max)), 1);
}

function e2DoseForRoute(
    rng: SeededRng,
    route: Route,
    ester: Ester,
): { doseMG: number; extras: Partial<Record<ExtraKey, number>> } {
    if (route === Route.patchApply) {
        const rate = roundTo(rng.logUniform(25, 200), 1);
        const wear = rng.pick([24, 72, 84, 168]);
        return { doseMG: 0, extras: { [ExtraKey.releaseRateUGPerDay]: rate, [ExtraKey.patchWearH]: wear } };
    }
    let doseMG: number;
    if (route === Route.oral) doseMG = rng.logUniform(0.5, 8);
    else if (route === Route.sublingual) doseMG = rng.logUniform(0.5, 8);
    else if (route === Route.injection) doseMG = rng.logUniform(1, 20);
    else doseMG = rng.logUniform(0.25, 6);
    if (ester === Ester.EU && route === Route.injection) doseMG *= 2;
    const extras: Partial<Record<ExtraKey, number>> = {};
    if (route === Route.gel) extras[ExtraKey.gelSite] = rng.pick([0, 0, 1, 1, 2]);
    if (route === Route.sublingual) {
        if (rng.chance(0.15)) extras[ExtraKey.sublingualTheta] = roundTo(rng.uniform(0, 1), 3);
        else extras[ExtraKey.sublingualTier] = rng.int(0, 3);
    }
    return { doseMG: roundTo(doseMG, 3), extras };
}

function e2IntervalAndCount(rng: SeededRng, route: Route): { everyH: number; count: number } {
    if (route === Route.injection) {
        const everyH = rng.pick([168, 336, 672, 720]);
        const count = rng.pick([1, 1, 1, 2, 2, 3]);
        return { everyH, count: everyH >= 672 ? Math.min(count, 2) : count };
    }
    if (route === Route.patchApply) {
        return { everyH: rng.pick([72, 84, 168]), count: rng.pick([1, 1, 2, 2, 3]) };
    }
    if (route === Route.gel) {
        return { everyH: rng.pick([12, 24]), count: pickCount(rng, [1, 1, 1, 1, 1, 2, 2, 2, 3, 4]) };
    }
    return { everyH: rng.pick([12, 24, 48]), count: pickCount(rng, [1, 1, 1, 1, 1, 2, 2, 2, 3, 4]) };
}

function makeE2Regimen(
    rng: SeededRng,
    prefix: string,
    route: Route,
    ester: Ester,
    forced?: { doseMG?: number; count?: number; everyH?: number; extras?: Partial<Record<ExtraKey, number>> },
): DoseEvent[] {
    const spec = e2DoseForRoute(rng, route, ester);
    const timing = e2IntervalAndCount(rng, route);
    const doseMG = forced?.doseMG ?? spec.doseMG;
    const extras = { ...spec.extras, ...(forced?.extras ?? {}) };
    const everyH = forced?.everyH ?? timing.everyH;
    const count = forced?.count ?? timing.count;
    const last = EVALUATION_NOW_H - roundTo(rng.uniform(0, 48), 2);
    return makeEvents(prefix, route, ester, doseMG, count, everyH, last, extras);
}

function makeCpaRegimen(rng: SeededRng, prefix: string): DoseEvent[] {
    const doseMG = roundTo(rng.logUniform(0.5, 100), 3);
    const everyH = rng.pick([12, 24, 48]);
    const count = pickCount(rng, [1, 1, 1, 1, 2, 2, 2, 3, 3, 4]);
    const last = EVALUATION_NOW_H - roundTo(rng.uniform(0, 48), 2);
    return makeEvents(prefix, Route.oral, Ester.CPA, doseMG, count, everyH, last, {});
}

function generateTransfemCase(rng: SeededRng, prefix: string): StressCase {
    const roll = rng.next();
    const events: DoseEvent[] = [];
    const options: StressOptions = {};
    let label: string;
    if (roll < 0.7) {
        const route = rng.pick(E2_ROUTES);
        const ester = rng.pick(E2_ESTERS);
        events.push(...makeE2Regimen(rng, `${prefix}-e2`, route, ester));
        label = `e2:${route}/${ester}`;
    } else if (roll < 0.85) {
        const ester = Ester.CPA;
        events.push(...makeCpaRegimen(rng, `${prefix}-cpa`));
        label = `cpa:${Route.oral}/${ester}`;
    } else {
        const route = rng.pick(E2_ROUTES);
        const ester = rng.pick(E2_ESTERS);
        events.push(...makeE2Regimen(rng, `${prefix}-e2`, route, ester));
        const cpa = makeCpaRegimen(rng, `${prefix}-cpa`).slice(0, rng.int(1, 3));
        events.push(...cpa);
        label = `e2+cpa:${route}/${ester}+oral/CPA`;
    }
    if (rng.chance(0.25)) {
        options.testosteroneBaselineNgDl = roundTo(rng.uniform(100, 800), 1);
        if (events.some(e => e.ester === Ester.CPA) || rng.chance(0.3)) options.antiandrogen = true;
    }
    events.sort((a, b) => a.timeH - b.timeH || a.id.localeCompare(b.id));
    return {
        label,
        events,
        bodyWeightKg: randomBodyWeight(rng, 45, 140),
        birthYear: null,
        options,
    };
}

interface TRegimenSpec {
    route: Route;
    ester: Ester;
    doseMG: number;
    count: number;
    everyH: number;
    extras: Partial<Record<ExtraKey, number>>;
}

function tRegimenSpec(rng: SeededRng, route: Route): TRegimenSpec {
    let ester: Ester;
    if (route === Route.injection || route === Route.sc) ester = rng.pick(T_DEPOT_ESTERS);
    else if (route === Route.nasal) ester = Ester.T;
    else if (route === Route.oral) ester = Ester.TU;
    else ester = rng.pick(T_ESTERS);

    let doseMG: number;
    let count: number;
    let everyH: number;
    const extras: Partial<Record<ExtraKey, number>> = {};

    switch (route) {
        case Route.injection:
        case Route.sc: {
            doseMG = ester === Ester.TU ? rng.logUniform(250, 1000) : rng.logUniform(20, 200);
            everyH = rng.pick([168, 336, 672, 720]);
            count = rng.pick([1, 1, 2, 2, 3]);
            if (everyH >= 672) count = Math.min(count, 2);
            break;
        }
        case Route.gel: {
            doseMG = rng.logUniform(10, 150);
            everyH = rng.pick([12, 24]);
            count = pickCount(rng, [1, 1, 1, 1, 1, 2, 2, 2, 3, 4]);
            extras[ExtraKey.gelSite] = rng.pick([0, 0, 1, 1, 2]);
            break;
        }
        case Route.patchApply: {
            doseMG = 0;
            everyH = rng.pick([24, 72, 84, 168]);
            count = rng.pick([1, 1, 2, 2, 3]);
            extras[ExtraKey.releaseRateUGPerDay] = roundTo(rng.logUniform(1000, 10000), 0);
            extras[ExtraKey.patchWearH] = rng.pick([24, 72, 84, 168]);
            break;
        }
        case Route.nasal: {
            doseMG = rng.logUniform(5, 33);
            everyH = rng.pick([8, 12, 24]);
            count = pickCount(rng, [1, 1, 1, 1, 2, 2, 2, 3, 4]);
            break;
        }
        case Route.pellet: {
            doseMG = rng.logUniform(50, 600);
            count = rng.pick([1, 1, 1, 1, 2]);
            everyH = count > 1 ? rng.pick([2016, 2520, 2880]) : 24;
            break;
        }
        case Route.oral: {
            doseMG = rng.logUniform(40, 400);
            everyH = rng.pick([8, 12, 24]);
            count = pickCount(rng, [1, 1, 1, 1, 2, 2, 2, 3, 4]);
            break;
        }
        default:
            throw new Error(`unsupported T route ${route}`);
    }
    return {
        route,
        ester,
        doseMG: roundTo(doseMG, 3),
        count,
        everyH,
        extras,
    };
}

function generateTransmascCase(rng: SeededRng, prefix: string): StressCase {
    const route = rng.pick([
        Route.injection,
        Route.gel,
        Route.patchApply,
        Route.nasal,
        Route.sc,
        Route.pellet,
        Route.oral,
    ]);
    const spec = tRegimenSpec(rng, route);
    const last = EVALUATION_NOW_H - roundTo(rng.uniform(0, 48), 2);
    const events = makeEvents(
        `${prefix}-t`,
        spec.route,
        spec.ester,
        spec.doseMG,
        spec.count,
        spec.everyH,
        last,
        spec.extras,
    );
    return {
        label: `t:${spec.route}/${spec.ester}`,
        events,
        bodyWeightKg: randomBodyWeight(rng, 40, 160),
        birthYear: null,
        options: {},
    };
}

function generatePdFeedbackCase(rng: SeededRng, prefix: string): StressCase {
    const route = rng.pick([Route.oral, Route.injection]);
    const ester = rng.pick(E2_ESTERS);
    const isOral = route === Route.oral;
    const doseMG = roundTo(isOral ? rng.logUniform(0.5, 8) : rng.logUniform(1, 30), 3);
    const everyH = isOral ? rng.pick([12, 24, 48]) : rng.pick([168, 336, 672, 720]);
    let count = isOral ? pickCount(rng, [1, 1, 1, 1, 2, 2, 2, 3, 3, 4]) : rng.pick([1, 1, 1, 1, 2, 2, 3]);
    if (!isOral && everyH >= 672) count = Math.min(count, 2);
    const last = EVALUATION_NOW_H - roundTo(rng.uniform(0, 48), 2);
    const events = makeEvents(`${prefix}-e2`, route, ester, doseMG, count, everyH, last, {});
    const options: StressOptions = { dynamicShbg: true };
    if (rng.chance(0.5)) {
        options.testosteroneBaselineNgDl = roundTo(rng.logUniform(100, 900), 1);
        if (rng.chance(0.3)) options.antiandrogen = true;
    }
    const pdProbe: PdProbe = {
        totalTNgDl: roundTo(rng.uniform(0, 1200), 1),
        albuminGDl: roundTo(rng.uniform(2, 6), 2),
        hctBaseline: roundTo(rng.uniform(0.35, 0.55), 3),
        hctDtH: roundTo(rng.uniform(0, 24), 2),
        bodyCompM: roundTo(rng.uniform(0, 2), 3),
        bodyCompF: roundTo(rng.uniform(0, 2), 3),
        bodyCompExposure: roundTo(rng.uniform(0, 1), 4),
        bodyCompDtDays: roundTo(rng.uniform(0, 30), 2),
        amenorrheaE2PgMl: roundTo(rng.uniform(0, 1000), 1),
    };
    return {
        label: `pd:${route}/${ester}`,
        events,
        bodyWeightKg: randomBodyWeight(rng, 40, 150),
        birthYear: null,
        options,
        pdProbe,
    };
}

function deterministicBoundaryCases(): StressCase[] {
    const cases: StressCase[] = [];
    let seq = 0;
    const nextPrefix = (tag: string) => `bd-${String(++seq).padStart(3, '0')}-${tag}`;
    const push = (
        label: string,
        route: Route,
        ester: Ester,
        doseMG: number,
        count: number,
        everyH: number,
        lastOffsetH: number,
        extras: Partial<Record<ExtraKey, number>>,
        bodyWeightKg = 70,
        options: StressOptions = {},
        overrideTimeH?: number,
    ) => {
        const last = overrideTimeH ?? EVALUATION_NOW_H + lastOffsetH;
        const events = makeEvents(nextPrefix(label), route, ester, doseMG, count, everyH, last, extras);
        cases.push({ label, events, bodyWeightKg, birthYear: null, options });
    };

    // Every supported E2 route/ester combination at low and high dose bounds.
    for (const route of E2_ROUTES) {
        for (const ester of E2_ESTERS) {
            const isPatch = route === Route.patchApply;
            if (isPatch) {
                push(`combo-low:${route}/${ester}`, route, ester, 0, 1, 168, 0, {
                    [ExtraKey.releaseRateUGPerDay]: 1,
                    [ExtraKey.patchWearH]: 1,
                });
                push(`combo-high:${route}/${ester}`, route, ester, 0, 1, 168, 0, {
                    [ExtraKey.releaseRateUGPerDay]: 10000,
                    [ExtraKey.patchWearH]: 168,
                });
            } else {
                const extras: Partial<Record<ExtraKey, number>> = {};
                if (route === Route.gel) extras[ExtraKey.gelSite] = 0;
                if (route === Route.sublingual) extras[ExtraKey.sublingualTier] = 2;
                push(`combo-low:${route}/${ester}`, route, ester, 0.001, 1, 24, 0, extras);
                push(`combo-high:${route}/${ester}`, route, ester, DOSE_MG_MAX, 1, 24, 0, extras);
            }
        }
    }
    // CPA low/high.
    push(`combo-low:oral/CPA`, Route.oral, Ester.CPA, 0.001, 1, 24, 0, {});
    push(`combo-high:oral/CPA`, Route.oral, Ester.CPA, DOSE_MG_MAX, 1, 24, 0, {});

    // Every supported T route/ester combination at low and high dose bounds.
    for (const route of [Route.gel, Route.patchApply, Route.pellet]) {
        for (const ester of T_ESTERS) {
            pushTComboEdges(cases, nextPrefix, route, ester);
        }
    }
    for (const route of [Route.injection, Route.sc]) {
        for (const ester of T_DEPOT_ESTERS) {
            pushTComboEdges(cases, nextPrefix, route, ester);
        }
    }
    pushTComboEdges(cases, nextPrefix, Route.nasal, Ester.T);
    pushTComboEdges(cases, nextPrefix, Route.oral, Ester.TU);

    // Zero-dose edges (valid lower bound).
    push('zero-dose:oral/E2', Route.oral, Ester.E2, 0, 1, 24, 0, {});
    push('zero-dose:gel/T', Route.gel, Ester.T, 0, 1, 24, 0, { [ExtraKey.gelSite]: 0 });
    push('zero-dose:oral/CPA', Route.oral, Ester.CPA, 0, 1, 24, 0, {});
    push('zero-patch:patchApply/E2', Route.patchApply, Ester.E2, 0, 1, 168, 0, {
        [ExtraKey.releaseRateUGPerDay]: 0,
        [ExtraKey.patchWearH]: 24,
    });

    // Body weight min/max boundaries.
    push('weight-min:oral/E2', Route.oral, Ester.E2, 2, 7, 24, -24, {}, BODY_WEIGHT_KG_MIN);
    push('weight-max:gel/T', Route.gel, Ester.T, 50, 7, 24, -24, { [ExtraKey.gelSite]: 0 }, BODY_WEIGHT_KG_MAX);
    push('weight-min:injection/TU', Route.injection, Ester.TU, 1000, 1, 168, 0, {}, BODY_WEIGHT_KG_MIN);
    push('weight-max:injection/TU', Route.injection, Ester.TU, 1000, 1, 168, 0, {}, BODY_WEIGHT_KG_MAX);

    // Single vs many doses and dosing schedule edges.
    push('many:oral/E2-30d', Route.oral, Ester.E2, 2, 30, 24, 0, {});
    push('many:sublingual/E2-30d', Route.sublingual, Ester.E2, 1, 30, 24, 0, {
        [ExtraKey.sublingualTier]: 2,
    });
    push('many:gel/T-30d', Route.gel, Ester.T, 50, 30, 24, 0, { [ExtraKey.gelSite]: 0 });
    push('many:injection/TE-8wk', Route.injection, Ester.TE, 75, 8, 168, 0, {});
    push('min-interval:oral/E2-0.5h', Route.oral, Ester.E2, 2, 2, 0.5, 0, {});
    push('min-interval:gel/T-0.5h', Route.gel, Ester.T, 50, 2, 0.5, 0, { [ExtraKey.gelSite]: 0 });
    push('max-clinical-interval:injection/TU-10wk', Route.injection, Ester.TU, 1000, 2, 1680, 0, {});
    push('max-plan-interval:gel/T-3650d', Route.gel, Ester.T, 50, 2, 3650 * 24, 0, {
        [ExtraKey.gelSite]: 0,
    });

    // Horizon / event-time boundaries.
    push('short-horizon:oral/E2-now', Route.oral, Ester.E2, 2, 1, 24, 0, {});
    push('long-horizon:gel/T-180d', Route.gel, Ester.T, 50, 1, 24, -180 * 24, { [ExtraKey.gelSite]: 0 });
    push('time-min:gel/T', Route.gel, Ester.T, 50, 1, 24, 0, { [ExtraKey.gelSite]: 0 }, 70, {}, EVENT_TIME_H_MIN);
    push('time-max:gel/T', Route.gel, Ester.T, 50, 1, 24, 0, { [ExtraKey.gelSite]: 0 }, 70, {}, EVENT_TIME_H_MAX);

    // Extras edges: gel sites, sublingual tiers/custom theta, patch wear/fallback, pellet wear.
    for (const site of [0, 1, 2]) {
        push(`gel-site-${site}:gel/T`, Route.gel, Ester.T, 50, 1, 24, 0, { [ExtraKey.gelSite]: site });
        push(`gel-site-${site}:gel/E2`, Route.gel, Ester.E2, 1.5, 1, 24, 0, { [ExtraKey.gelSite]: site });
    }
    for (const tier of [0, 1, 2, 3]) {
        push(`sl-tier-${tier}:sublingual/E2`, Route.sublingual, Ester.E2, 2, 1, 24, 0, {
            [ExtraKey.sublingualTier]: tier,
        });
    }
    push('sl-theta-0:sublingual/E2', Route.sublingual, Ester.E2, 2, 1, 24, 0, {
        [ExtraKey.sublingualTheta]: 0,
    });
    push('sl-theta-1:sublingual/E2', Route.sublingual, Ester.E2, 2, 1, 24, 0, {
        [ExtraKey.sublingualTheta]: 1,
    });
    push('patch-wear-1h:patchApply/E2', Route.patchApply, Ester.E2, 0, 1, 168, 0, {
        [ExtraKey.releaseRateUGPerDay]: 50,
        [ExtraKey.patchWearH]: 1,
    });
    push('patch-wear-240h:patchApply/E2', Route.patchApply, Ester.E2, 0, 1, 240, 0, {
        [ExtraKey.releaseRateUGPerDay]: 100,
        [ExtraKey.patchWearH]: 240,
    });
    push('patch-dose-fallback:patchApply/E2', Route.patchApply, Ester.E2, 2, 1, 168, 0, {
        [ExtraKey.patchWearH]: 168,
    });
    push('patch-dose-fallback:patchApply/T', Route.patchApply, Ester.T, 100, 1, 168, 0, {
        [ExtraKey.patchWearH]: 168,
    });
    push('pellet-default:pellet/T', Route.pellet, Ester.T, 200, 1, 24, 0, {});
    push('pellet-wear:pellet/T', Route.pellet, Ester.T, 200, 1, 24, 0, {
        [ExtraKey.patchWearH]: 2160,
    });

    // Explicit patch removal pairing.
    {
        const apply = makeEvents(
            `${nextPrefix('patch-remove')}-apply`,
            Route.patchApply,
            Ester.E2,
            0,
            1,
            168,
            EVALUATION_NOW_H - 100,
            {
                [ExtraKey.releaseRateUGPerDay]: 50,
                [ExtraKey.patchWearH]: 168,
            },
        );
        const remove = makeEvents(
            `${nextPrefix('patch-remove')}-remove`,
            Route.patchRemove,
            Ester.E2,
            0,
            1,
            24,
            EVALUATION_NOW_H - 50,
            {},
        );
        cases.push({
            label: 'patch-remove:patchApply+patchRemove/E2',
            events: [...apply, ...remove],
            bodyWeightKg: 70,
            birthYear: null,
            options: {},
        });
    }

    // Dynamic SHBG boundaries (oral swallowed drive and injection parenteral drive).
    cases.push({
        label: 'dynamic-shbg:oral/E2',
        events: makeEvents('bd-dyn-oral', Route.oral, Ester.E2, 2, 10, 24, EVALUATION_NOW_H - 24, {}),
        bodyWeightKg: 70,
        birthYear: null,
        options: { dynamicShbg: true },
    });
    cases.push({
        label: 'dynamic-shbg:injection/E2',
        events: makeEvents('bd-dyn-inj', Route.injection, Ester.E2, 10, 2, 168, EVALUATION_NOW_H - 24, {}),
        bodyWeightKg: 70,
        birthYear: null,
        options: { dynamicShbg: true },
    });

    return cases;
}

function pushTComboEdges(cases: StressCase[], nextPrefix: (tag: string) => string, route: Route, ester: Ester): void {
    const make = (label: string, doseMG: number, extras: Partial<Record<ExtraKey, number>>): StressCase => {
        const events = makeEvents(nextPrefix(label), route, ester, doseMG, 1, 24, EVALUATION_NOW_H, extras);
        return { label, events, bodyWeightKg: 70, birthYear: null, options: {} };
    };
    if (route === Route.patchApply) {
        cases.push(
            make(`combo-low:${route}/${ester}`, 0, {
                [ExtraKey.releaseRateUGPerDay]: 1,
                [ExtraKey.patchWearH]: 1,
            }),
        );
        cases.push(
            make(`combo-high:${route}/${ester}`, 0, {
                [ExtraKey.releaseRateUGPerDay]: 10000,
                [ExtraKey.patchWearH]: 168,
            }),
        );
        return;
    }
    const extras: Partial<Record<ExtraKey, number>> = {};
    if (route === Route.gel) extras[ExtraKey.gelSite] = 0;
    cases.push(make(`combo-low:${route}/${ester}`, 0.001, extras));
    cases.push(make(`combo-high:${route}/${ester}`, DOSE_MG_MAX, extras));
}

function generateBoundarySeededCase(rng: SeededRng, prefix: string): StressCase {
    const pickTransfemCombo = () => {
        if (rng.chance(0.08)) return { route: Route.oral, ester: Ester.CPA, kind: 'cpa' as const };
        return { route: rng.pick(E2_ROUTES), ester: rng.pick(E2_ESTERS), kind: 'e2' as const };
    };
    const pickTransmascCombo = () => {
        const route = rng.pick([
            Route.injection,
            Route.gel,
            Route.patchApply,
            Route.nasal,
            Route.sc,
            Route.pellet,
            Route.oral,
        ]);
        let ester: Ester;
        if (route === Route.injection || route === Route.sc) ester = rng.pick(T_DEPOT_ESTERS);
        else if (route === Route.nasal) ester = Ester.T;
        else if (route === Route.oral) ester = Ester.TU;
        else ester = rng.pick(T_ESTERS);
        return { route, ester, kind: 't' as const };
    };
    const pickCombo = () => (rng.chance(0.5) ? pickTransfemCombo() : pickTransmascCombo());

    const makeCaseWith = (
        combo: { route: Route; ester: Ester; kind: 'e2' | 'cpa' | 't' },
        doseMG: number,
        count: number,
        everyH: number,
        lastTimeH: number,
        extras: Partial<Record<ExtraKey, number>>,
        bodyWeightKg: number,
    ): StressCase => {
        const events = makeEvents(`${prefix}-b`, combo.route, combo.ester, doseMG, count, everyH, lastTimeH, extras);
        return {
            label: `boundary:${combo.route}/${combo.ester}`,
            events,
            bodyWeightKg,
            birthYear: null,
            options: {},
        };
    };

    const category = rng.pick([
        'low_dose',
        'low_dose',
        'high_dose',
        'high_dose',
        'min_interval',
        'min_interval',
        'max_interval',
        'max_interval',
        'many_doses',
        'many_doses',
        'extras_edge',
        'extras_edge',
        'long_horizon',
        'extreme_weight',
        'extreme_weight',
    ]);

    if (category === 'low_dose') {
        const combo = pickCombo();
        const isPatch = combo.route === Route.patchApply;
        const doseMG = rng.chance(0.2) ? 0 : roundTo(rng.uniform(0.001, 0.1), 4);
        const extras = buildBoundaryExtras(rng, combo.route, combo.ester, combo.kind);
        if (isPatch) {
            extras[ExtraKey.releaseRateUGPerDay] = roundTo(rng.uniform(0.1, 1), 2);
            extras[ExtraKey.patchWearH] = rng.pick([1, 24, 168]);
        }
        return makeCaseWith(
            combo,
            isPatch ? 0 : doseMG,
            pickCount(rng, [1, 1, 2]),
            roundTo(rng.uniform(1, 24), 2),
            EVALUATION_NOW_H - roundTo(rng.uniform(0, 24), 2),
            extras,
            roundTo(rng.uniform(BODY_WEIGHT_KG_MIN, 35), 1),
        );
    }

    if (category === 'high_dose') {
        const combo = pickCombo();
        const isPatch = combo.route === Route.patchApply;
        const doseMG = roundTo(rng.uniform(5000, DOSE_MG_MAX), 1);
        const extras = buildBoundaryExtras(rng, combo.route, combo.ester, combo.kind);
        if (isPatch) {
            extras[ExtraKey.releaseRateUGPerDay] = roundTo(rng.uniform(5000, 20000), 1);
            extras[ExtraKey.patchWearH] = rng.pick([24, 72, 168]);
        }
        return makeCaseWith(
            combo,
            isPatch ? 0 : doseMG,
            pickCount(rng, [1, 1, 2]),
            rng.pick([24, 72, 168]),
            EVALUATION_NOW_H - roundTo(rng.uniform(0, 24), 2),
            extras,
            roundTo(rng.uniform(300, BODY_WEIGHT_KG_MAX), 1),
        );
    }

    if (category === 'min_interval') {
        const combo = pickCombo();
        const isPatch = combo.route === Route.patchApply;
        const extras = buildBoundaryExtras(rng, combo.route, combo.ester, combo.kind);
        if (isPatch) {
            extras[ExtraKey.releaseRateUGPerDay] = roundTo(rng.logUniform(25, 10000), 1);
            extras[ExtraKey.patchWearH] = roundTo(rng.uniform(1, 24), 1);
        }
        const dose = isPatch
            ? 0
            : combo.ester === Ester.CPA || combo.kind === 't'
              ? roundTo(rng.logUniform(1, 200), 3)
              : roundTo(rng.logUniform(0.25, 8), 3);
        return makeCaseWith(
            combo,
            dose,
            rng.int(2, 4),
            roundTo(rng.uniform(0.5, 2), 2),
            EVALUATION_NOW_H - roundTo(rng.uniform(0, 12), 2),
            extras,
            randomBodyWeight(rng, 35, 160),
        );
    }

    if (category === 'max_interval') {
        const combo = pickTransmascCombo();
        if (combo.route === Route.patchApply) combo.route = Route.injection;
        if (combo.ester === Ester.T && (combo.route === Route.injection || combo.route === Route.sc)) {
            combo.ester = rng.pick(T_DEPOT_ESTERS);
        }
        const dose =
            combo.route === Route.nasal
                ? roundTo(rng.logUniform(5, 33), 2)
                : combo.ester === Ester.TU
                  ? roundTo(rng.logUniform(250, 1000), 2)
                  : roundTo(rng.logUniform(20, 200), 2);
        return makeCaseWith(
            combo,
            dose,
            2,
            roundTo(rng.uniform(720, 1680), 1),
            EVALUATION_NOW_H - roundTo(rng.uniform(0, 24), 2),
            {},
            randomBodyWeight(rng, 45, 140),
        );
    }

    if (category === 'many_doses') {
        const combo = pickCombo();
        const isPatch = combo.route === Route.patchApply;
        const extras = buildBoundaryExtras(rng, combo.route, combo.ester, combo.kind);
        if (isPatch) {
            extras[ExtraKey.releaseRateUGPerDay] = roundTo(rng.logUniform(25, 10000), 1);
            extras[ExtraKey.patchWearH] = rng.pick([12, 24, 72]);
        }
        const dose = isPatch
            ? 0
            : combo.ester === Ester.CPA || combo.kind === 't'
              ? roundTo(rng.logUniform(1, 200), 3)
              : roundTo(rng.logUniform(0.25, 8), 3);
        return makeCaseWith(
            combo,
            dose,
            rng.int(5, 10),
            rng.pick([12, 24]),
            EVALUATION_NOW_H - roundTo(rng.uniform(0, 24), 2),
            extras,
            randomBodyWeight(rng, 40, 150),
        );
    }

    if (category === 'extras_edge') {
        const combo = pickCombo();
        const extras = buildBoundaryExtras(rng, combo.route, combo.ester, combo.kind);
        if (combo.route === Route.patchApply) {
            extras[ExtraKey.releaseRateUGPerDay] = rng.pick([0, 1, 10000, 20000]);
            extras[ExtraKey.patchWearH] = rng.pick([1, 24, 84, 168, 240]);
        }
        if (combo.route === Route.pellet) {
            if (rng.chance(0.5)) extras[ExtraKey.patchWearH] = rng.pick([1, 24, 720, 2160, 4320]);
        }
        const dose =
            combo.route === Route.patchApply
                ? rng.chance(0.5)
                    ? 0
                    : roundTo(rng.logUniform(0.1, 100), 3)
                : combo.ester === Ester.CPA || combo.kind === 't'
                  ? roundTo(rng.logUniform(1, 500), 3)
                  : roundTo(rng.logUniform(0.1, 10), 3);
        return makeCaseWith(
            combo,
            dose,
            rng.int(1, 3),
            rng.pick([8, 12, 24, 48]),
            EVALUATION_NOW_H - roundTo(rng.uniform(0, 48), 2),
            extras,
            randomBodyWeight(rng, 40, 160),
        );
    }

    if (category === 'long_horizon') {
        const combo = pickCombo();
        const isPatch = combo.route === Route.patchApply;
        const extras = buildBoundaryExtras(rng, combo.route, combo.ester, combo.kind);
        if (isPatch) {
            extras[ExtraKey.releaseRateUGPerDay] = roundTo(rng.logUniform(25, 10000), 1);
            extras[ExtraKey.patchWearH] = rng.pick([24, 72, 168]);
        }
        const dose = isPatch
            ? 0
            : combo.ester === Ester.CPA || combo.kind === 't'
              ? roundTo(rng.logUniform(1, 100), 3)
              : roundTo(rng.logUniform(0.25, 8), 3);
        const daysAgo = roundTo(rng.uniform(20, 90), 1);
        return makeCaseWith(
            combo,
            dose,
            1,
            24,
            EVALUATION_NOW_H - daysAgo * 24,
            extras,
            randomBodyWeight(rng, 45, 140),
        );
    }

    // extreme_weight
    const combo = pickCombo();
    const isPatch = combo.route === Route.patchApply;
    const extras = buildBoundaryExtras(rng, combo.route, combo.ester, combo.kind);
    if (isPatch) {
        extras[ExtraKey.releaseRateUGPerDay] = roundTo(rng.logUniform(25, 10000), 1);
        extras[ExtraKey.patchWearH] = rng.pick([24, 72, 168]);
    }
    const dose = isPatch
        ? 0
        : combo.ester === Ester.CPA || combo.kind === 't'
          ? roundTo(rng.logUniform(1, 200), 3)
          : roundTo(rng.logUniform(0.25, 8), 3);
    const bw = rng.chance(0.5)
        ? roundTo(rng.uniform(BODY_WEIGHT_KG_MIN, BODY_WEIGHT_KG_MIN + 10), 1)
        : roundTo(rng.uniform(BODY_WEIGHT_KG_MAX - 10, BODY_WEIGHT_KG_MAX), 1);
    return makeCaseWith(
        combo,
        dose,
        rng.int(1, 3),
        rng.pick([12, 24, 48]),
        EVALUATION_NOW_H - roundTo(rng.uniform(0, 48), 2),
        extras,
        bw,
    );
}

function buildBoundaryExtras(
    rng: SeededRng,
    route: Route,
    ester: Ester,
    kind: 'e2' | 'cpa' | 't',
): Partial<Record<ExtraKey, number>> {
    const extras: Partial<Record<ExtraKey, number>> = {};
    if (route === Route.gel) {
        extras[ExtraKey.gelSite] = rng.int(0, 2);
    } else if (route === Route.sublingual) {
        if (rng.chance(0.3)) extras[ExtraKey.sublingualTheta] = rng.pick([0, 0.5, 1]);
        else extras[ExtraKey.sublingualTier] = rng.int(0, 3);
    } else if (route === Route.patchApply) {
        const maxRate = kind === 't' ? 20000 : 500;
        extras[ExtraKey.releaseRateUGPerDay] = roundTo(rng.logUniform(1, maxRate), 1);
        extras[ExtraKey.patchWearH] = rng.pick([1, 24, 72, 84, 168, 240]);
    }
    // Keep the parameters referenced so TS does not warn when ester is unused in some branches.
    void ester;
    return extras;
}

function generateDeterministicBoundaryCase(c: StressCase, prefix: string): StressCase {
    return {
        ...c,
        events: c.events.map((e, i) => ({ ...e, id: `${prefix}-${i}`, extras: { ...e.extras } })),
    };
}

// -----------------------------------------------------------------------------
// Runtime statistics and output
// -----------------------------------------------------------------------------

function percentile(sorted: number[], p: number): number {
    if (sorted.length === 0) return 0;
    const idx = (sorted.length - 1) * p;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function roundMs(value: number): number {
    const rounded = Math.round(value * 1000) / 1000;
    return Object.is(rounded, -0) ? 0 : rounded;
}

function summarizeDurations(durations: number[], totalDurationMs: number) {
    const sorted = [...durations].sort((a, b) => a - b);
    const runs = durations.length;
    const mean = runs > 0 ? durations.reduce((sum, value) => sum + value, 0) / runs : 0;
    return {
        durationMs: roundMs(totalDurationMs),
        meanMs: roundMs(mean),
        p50Ms: roundMs(percentile(sorted, 0.5)),
        p95Ms: roundMs(percentile(sorted, 0.95)),
        p99Ms: roundMs(percentile(sorted, 0.99)),
        maxMs: roundMs(sorted.length ? sorted[sorted.length - 1] : 0),
    };
}

function serializeCase(c: StressCase): Record<string, unknown> {
    return {
        label: c.label,
        bodyWeightKg: c.bodyWeightKg,
        birthYear: c.birthYear,
        options: c.options,
        events: c.events.map(e => ({
            id: e.id,
            route: e.route,
            ester: e.ester,
            doseMG: e.doseMG,
            timeH: e.timeH,
            extras: e.extras,
        })),
        ...(c.pdProbe ? { pdProbe: c.pdProbe } : {}),
    };
}

function describeError(err: unknown): string {
    if (err instanceof Error) return err.message;
    return String(err);
}

interface FailureSample {
    mode: StressMode;
    round: number;
    runIndex: number;
    seed: number;
    check: string;
    error: string;
    case: Record<string, unknown> | null;
}

export interface StressRunConfig {
    runsPerRound?: number;
    rounds?: number;
    modes?: readonly StressMode[];
    out?: string;
    masterSeed?: number;
    parallel?: number;
}

export interface StressOutput {
    schemaVersion: number;
    stressTool: { name: string; version: string };
    generatedDate: string;
    config: Record<string, unknown>;
    modelProvenance: Record<string, unknown>;
    criteria: Record<string, unknown>;
    modes: Record<string, unknown>;
    totals: Record<string, unknown>;
    runtimeSummary: Record<string, unknown>;
    failureSamples: FailureSample[];
}

export function buildCriteria(): Record<string, unknown> {
    return {
        common: [
            'runSimulation returns a non-null result and does not throw for valid inputs',
            'timeH is finite, strictly increasing, has 2,000..100,000 points, and spans firstDose-24h through max(lastDose+14d, evaluationClock+24h)',
            'all required concentration and PD arrays exist, have the same length as timeH, contain only finite values, and stay within sanity bounds',
            'concentration arrays are nonnegative within 1e-9 floating tolerance and below 1e12',
            'AUC is finite and nonnegative; free/bioavailable fractions satisfy 0 <= free <= bioavailable <= total',
            'interpolated E2, CPA, total/free/bioavailable T, free/bioavailable E2, SHBG and dynamic free E2 values at sampled times are finite and nonnegative',
            'PD outputs satisfy physical bounds: Hct 0.2..0.7, amenorrhea probability and VTE risk 0..1, HPG activity 0..1, body-composition variables 0..10, LDL 0..1000, SHBG 0.001..1000',
            'generated inputs stay inside model/app bounds: body weight 20..400 kg, dose 0..10000 mg, event time 0..1,500,000 h, supported route/ester pairs, valid extras',
            'simulation clock is frozen at NOW_H = 499260 h (2026-12-15T12:00:00Z); no Math.random or wall-clock timestamps in generated cases',
        ],
        modes: {
            transfem_pk: [
                'random valid oral/sublingual/injection/gel/patch E2 regimens across E2/EB/EV/EC/EN/EU, oral CPA, and E2+CPA combinations',
                'optional baseline-T suppression options exercise anchored endogenous T, free/bioavailable T and derived PD arrays',
                'interpolated E2/CPA and free/bioavailable T checked at dose, clock and grid sample times',
            ],
            transmasc_pk: [
                'random valid injection/gel/patch/nasal/sc/pellet/oral regimens across T/TC/TE/TU where supported',
                'interpolated total T and free/bioavailable T checked; Hct, amenorrhea, DHT and endogenous E2 arrays checked when present',
            ],
            pd_feedback: [
                'random oral or injection E2 regimens with dynamicShbg:true; swallowed E2 is positive/equal to total for oral and zero for injection, using the c0a9669 wiring',
                'SHBG stays within physical induction bounds [40, 160] nmol/L (oral) or [40, 120] nmol/L (injection), aliases agree, and dynamic free E2 stays <= total E2',
                'random baseline-T options exercise Hct/amenorrhea curves; pure free T, bioavailable T, hctStep, bodyCompStep and amenorrheaHazard probes stay finite and within physical bounds',
            ],
            boundary_extremes: [
                'deterministic edge cases cover every supported route/ester combination at low/high dose, zero dose, min/max body weight, single vs many doses, min/max dosing intervals, short/long horizons, event-time bounds, extras edges, patch removal and dynamic SHBG',
                'seeded boundary cases sample low/high doses, extreme weights, minimum/maximum intervals, many doses, extras edges and long horizons inside valid bounds',
            ],
        },
    };
}

interface RoundJobRequest {
    mode: StressMode;
    round: number;
    runsPerRound: number;
    masterSeed: number;
}

interface RoundJobResult {
    mode: StressMode;
    round: number;
    seed: number;
    runs: number;
    failures: number;
    failureRate: number;
    durationMs: number;
    durations: number[];
    failureSamples: FailureSample[];
}

interface ResolvedStressConfig {
    runsPerRound: number;
    rounds: number;
    modes: StressMode[];
    out: string;
    masterSeed: number;
    parallel?: number;
}

let deterministicBoundaryCache: StressCase[] | null = null;

function getDeterministicBoundary(): StressCase[] {
    if (!deterministicBoundaryCache) deterministicBoundaryCache = deterministicBoundaryCases();
    return deterministicBoundaryCache;
}

function runRoundJob(job: RoundJobRequest): RoundJobResult {
    const { mode, round, runsPerRound, masterSeed } = job;
    const seed = deriveRoundSeed(masterSeed, mode, round);
    const rng = new SeededRng(seed);
    const deterministicBoundary = mode === 'boundary_extremes' ? getDeterministicBoundary() : null;
    const roundDurations: number[] = [];
    const failureSamples: FailureSample[] = [];
    let roundFailures = 0;
    const roundStart = performance.now();
    for (let runIndex = 0; runIndex < runsPerRound; runIndex++) {
        const prefix = `${mode}-r${round}-u${runIndex}`;
        const runStart = performance.now();
        let stressCase: StressCase | null = null;
        try {
            if (mode === 'transfem_pk') {
                stressCase = generateTransfemCase(rng, prefix);
            } else if (mode === 'transmasc_pk') {
                stressCase = generateTransmascCase(rng, prefix);
            } else if (mode === 'pd_feedback') {
                stressCase = generatePdFeedbackCase(rng, prefix);
            } else if (runIndex < (deterministicBoundary?.length ?? 0)) {
                stressCase = generateDeterministicBoundaryCase(deterministicBoundary![runIndex], prefix);
            } else {
                stressCase = generateBoundarySeededCase(rng, prefix);
            }
            executeCase(stressCase);
        } catch (err) {
            roundFailures++;
            if (failureSamples.length < MAX_FAILURE_SAMPLES_PER_MODE) {
                const check = err instanceof StressValidationError ? err.check : 'unexpected_exception';
                failureSamples.push({
                    mode,
                    round,
                    runIndex,
                    seed,
                    check,
                    error: describeError(err),
                    case: stressCase ? serializeCase(stressCase) : null,
                });
            }
        }
        roundDurations.push(performance.now() - runStart);
    }
    const roundDuration = performance.now() - roundStart;
    return {
        mode,
        round,
        seed,
        runs: runsPerRound,
        failures: roundFailures,
        failureRate: roundFailures / runsPerRound,
        durationMs: roundDuration,
        durations: roundDurations,
        failureSamples,
    };
}

function buildStressOutput(
    config: ResolvedStressConfig,
    modes: StressMode[],
    roundResults: RoundJobResult[],
    wallDurationMs: number,
): StressOutput {
    const { runsPerRound, rounds, out: outPath, masterSeed } = config;
    const modeOrder = new Map(modes.map((mode, index) => [mode, index]));
    const orderedRounds = [...roundResults].sort(
        (a, b) => (modeOrder.get(a.mode) ?? 0) - (modeOrder.get(b.mode) ?? 0) || a.round - b.round,
    );
    const modeOutputs: Record<string, unknown> = {};
    const byModeSummary: Record<string, unknown> = {};
    let slowestRound: { mode: StressMode; round: number; durationMs: number } | null = null;
    let topDurationMs = 0;
    let topRuns = 0;
    let topFailures = 0;
    const allModeDurations: number[] = [];
    const allFailureSamples: FailureSample[] = [];

    for (const mode of modes) {
        const modeRounds = orderedRounds.filter(r => r.mode === mode);
        const durations: number[] = [];
        const modeFailureSamples: FailureSample[] = [];
        let modeRuns = 0;
        let modeFailures = 0;
        let modeDurationMs = 0;
        const roundResultsOut: Record<string, unknown>[] = [];
        for (const roundResult of modeRounds) {
            durations.push(...roundResult.durations);
            modeRuns += roundResult.runs;
            modeFailures += roundResult.failures;
            modeDurationMs += roundResult.durationMs;
            const roundStats = summarizeDurations(roundResult.durations, roundResult.durationMs);
            roundResultsOut.push({
                round: roundResult.round,
                seed: roundResult.seed,
                runs: roundResult.runs,
                failures: roundResult.failures,
                failureRate: roundResult.failureRate,
                ...roundStats,
            });
            for (const sample of roundResult.failureSamples) {
                if (modeFailureSamples.length < MAX_FAILURE_SAMPLES_PER_MODE) modeFailureSamples.push(sample);
            }
            if (!slowestRound || roundResult.durationMs > slowestRound.durationMs) {
                slowestRound = {
                    mode,
                    round: roundResult.round,
                    durationMs: roundMs(roundResult.durationMs),
                };
            }
        }
        const modeStats = summarizeDurations(durations, modeDurationMs);
        modeOutputs[mode] = {
            description: modeDescription(mode),
            rounds: roundResultsOut,
            totals: {
                runs: modeRuns,
                failures: modeFailures,
                failureRate: modeRuns > 0 ? modeFailures / modeRuns : 0,
                ...modeStats,
            },
            failureSamples: modeFailureSamples,
        };
        byModeSummary[mode] = {
            durationMs: modeStats.durationMs,
            meanMs: modeStats.meanMs,
            p50Ms: modeStats.p50Ms,
            p95Ms: modeStats.p95Ms,
            p99Ms: modeStats.p99Ms,
            maxMs: modeStats.maxMs,
        };
        topDurationMs += modeDurationMs;
        topRuns += modeRuns;
        topFailures += modeFailures;
        allModeDurations.push(...durations);
        for (const sample of modeFailureSamples) {
            if (allFailureSamples.length < MAX_FAILURE_SAMPLES_TOTAL) allFailureSamples.push(sample);
        }
    }
    const topStats = summarizeDurations(allModeDurations, topDurationMs);
    const output: StressOutput = {
        schemaVersion: STRESS_SCHEMA_VERSION,
        stressTool: { name: STRESS_TOOL_NAME, version: STRESS_TOOL_VERSION },
        generatedDate: STRESS_DATE,
        config: {
            masterSeed,
            seedAlgorithm: 'xmur3(masterSeed|mode|round)>>>0 -> mulberry32',
            rounds,
            runsPerRound,
            modes,
            frozenClock: true,
            evaluationNowH: EVALUATION_NOW_H,
            evaluationNowIso: EVALUATION_NOW_ISO,
        },
        modelProvenance: {
            frozenModelCommit: FROZEN_MODEL_COMMIT,
            modelFixCommit: FROZEN_MODEL_COMMIT,
            baseBranch: BASE_BRANCH,
            baseCommit: BASE_COMMIT,
            baseBranchInfo: `${BASE_BRANCH} at ${BASE_COMMIT} (includes model wiring fixes c0a9669 and PubMed literature-validation package)`,
            modelWiringFix: 'c0a9669 fix(pk): drive dynamic SHBG from swallowed E2 and treat SC as depot route',
            parametersPolicy:
                'Frozen DEFAULT_PK_PARAMS from src/domain/constants.ts at commit c0a9669; model behaviour, constants and parameter values unchanged; no overrides, calibration or tuning applied.',
            parameterOverrides: false,
            calibrationApplied: false,
            tuningApplied: false,
        },
        criteria: buildCriteria(),
        modes: modeOutputs,
        totals: {
            runs: topRuns,
            failures: topFailures,
            failureRate: topRuns > 0 ? topFailures / topRuns : 0,
            ...topStats,
        },
        runtimeSummary: {
            totalDurationMs: roundMs(topDurationMs),
            wallDurationMs: roundMs(wallDurationMs),
            byMode: byModeSummary,
            slowestRound,
            roundsPerMode: rounds,
            runsPerRound,
            totalRuns: topRuns,
        },
        failureSamples: allFailureSamples,
    };
    mkdirSync(dirname(resolve(outPath)), { recursive: true });
    writeFileSync(resolve(outPath), `${formatJson(output)}\n`, 'utf8');
    return output;
}

function resolveConfig(options: StressRunConfig): ResolvedStressConfig {
    const runsPerRound = options.runsPerRound ?? DEFAULT_RUNS_PER_ROUND;
    const rounds = options.rounds ?? DEFAULT_ROUNDS;
    const configuredModes = options.modes && options.modes.length ? [...options.modes] : [...STRESS_MODES];
    const modes = STRESS_MODES.filter(m => configuredModes.includes(m));
    const out = options.out ?? DEFAULT_OUT;
    const masterSeed = options.masterSeed ?? DEFAULT_MASTER_SEED;
    const config: ResolvedStressConfig = {
        runsPerRound,
        rounds,
        modes,
        out,
        masterSeed,
        ...(options.parallel !== undefined ? { parallel: options.parallel } : {}),
    };
    validateRunConfig(config);
    return config;
}

function validateRunConfig(config: ResolvedStressConfig): void {
    if (!Number.isInteger(config.runsPerRound) || config.runsPerRound <= 0) {
        throw new Error(`--runs must be a positive integer, got ${config.runsPerRound}`);
    }
    if (!Number.isInteger(config.rounds) || config.rounds <= 0) {
        throw new Error(`--rounds must be a positive integer, got ${config.rounds}`);
    }
    if (!Number.isInteger(config.masterSeed)) {
        throw new Error(`--seed must be an integer, got ${config.masterSeed}`);
    }
    if (config.parallel !== undefined && (!Number.isInteger(config.parallel) || config.parallel < 1)) {
        throw new Error(`--parallel must be a positive integer, got ${config.parallel}`);
    }
    if (!config.modes.length) throw new Error('--mode must select at least one mode');
    for (const mode of config.modes) {
        if (!STRESS_MODES.includes(mode)) throw new Error(`unknown stress mode: ${String(mode)}`);
    }
}

function jobList(config: ResolvedStressConfig): RoundJobRequest[] {
    const jobs: RoundJobRequest[] = [];
    for (const mode of config.modes) {
        for (let round = 1; round <= config.rounds; round++) {
            jobs.push({
                mode,
                round,
                runsPerRound: config.runsPerRound,
                masterSeed: config.masterSeed,
            });
        }
    }
    return jobs;
}

export function runStress(options: StressRunConfig = {}): StressOutput {
    const config = resolveConfig(options);
    const originalNow = Date.now;
    Date.now = () => EVALUATION_NOW_H * 60 * 60 * 1000;
    try {
        const wallStart = performance.now();
        const results = jobList(config).map(job => runRoundJob(job));
        const wallDurationMs = performance.now() - wallStart;
        return buildStressOutput(config, config.modes, results, wallDurationMs);
    } finally {
        Date.now = originalNow;
    }
}

function runJobInWorker(job: RoundJobRequest): Promise<RoundJobResult> {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), {
            workerData: { pkStressWorker: true, job },
        });
        let settled = false;
        worker.once('message', (message: { ok?: boolean; result?: RoundJobResult; error?: string }) => {
            if (settled) return;
            settled = true;
            if (message && message.ok && message.result) resolve(message.result);
            else reject(new Error(message?.error ?? 'stress worker returned an invalid response'));
        });
        worker.once('error', err => {
            if (settled) return;
            settled = true;
            reject(err);
        });
        worker.once('exit', code => {
            if (settled) return;
            settled = true;
            reject(new Error(`stress worker exited with code ${code} before returning a result`));
        });
    });
}

export async function runStressParallel(
    options: StressRunConfig = {},
    requestedConcurrency?: number,
): Promise<StressOutput> {
    const config = resolveConfig(options);
    const jobs = jobList(config);
    const available = typeof availableParallelism === 'function' ? availableParallelism() : 1;
    const requested = requestedConcurrency ?? config.parallel ?? available;
    const concurrency = Math.max(1, Math.min(requested, jobs.length));
    if (concurrency <= 1) return runStress(config);
    const wallStart = performance.now();
    const results: RoundJobResult[] = [];
    let nextIndex = 0;
    const consume = async (): Promise<void> => {
        for (;;) {
            const index = nextIndex++;
            if (index >= jobs.length) return;
            results.push(await runJobInWorker(jobs[index]));
        }
    };
    await Promise.all(Array.from({ length: concurrency }, () => consume()));
    const wallDurationMs = performance.now() - wallStart;
    return buildStressOutput(config, config.modes, results, wallDurationMs);
}

function modeDescription(mode: StressMode): string {
    switch (mode) {
        case 'transfem_pk':
            return 'Random valid transfeminine estradiol/CPA regimens across oral, sublingual, injection, gel and patch routes and E2/EB/EV/EC/EN/EU/CPA.';
        case 'transmasc_pk':
            return 'Random valid transmasculine testosterone regimens across injection, gel, patch, nasal, sc, pellet and oral routes and T/TC/TE/TU.';
        case 'pd_feedback':
            return 'Random oral/injection E2 regimens with dynamic SHBG wiring plus free T, Hct, body-composition, amenorrhea hazard and HPG/bounds probes.';
        case 'boundary_extremes':
            return 'Deterministic edge cases plus seeded boundary cases across valid dose/weight/time/interval/extras bounds and every supported route/ester pair.';
    }
}

/** Prettier-compatible JSON formatting: objects multiline, short primitive arrays inline. */
function formatJson(value: unknown, indent = ''): string {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) {
        if (value.length === 0) return '[]';
        const allPrimitive = value.every(
            item => item === null || ['string', 'number', 'boolean'].includes(typeof item),
        );
        if (allPrimitive) {
            const inline = `[${value.map(item => JSON.stringify(item)).join(', ')}]`;
            if (indent.length + inline.length <= 120) return inline;
        }
        const nextIndent = `${indent}  `;
        return `[\n${value.map(item => `${nextIndent}${formatJson(item, nextIndent)}`).join(',\n')}\n${indent}]`;
    }
    const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined);
    if (entries.length === 0) return '{}';
    const nextIndent = `${indent}  `;
    return `{\n${entries
        .map(([key, item]) => `${nextIndent}${JSON.stringify(key)}: ${formatJson(item, nextIndent)}`)
        .join(',\n')}\n${indent}}`;
}

export function parseArgs(argv: string[] = process.argv.slice(2)): ResolvedStressConfig {
    let runsPerRound = DEFAULT_RUNS_PER_ROUND;
    let rounds = DEFAULT_ROUNDS;
    let out = DEFAULT_OUT;
    let masterSeed = DEFAULT_MASTER_SEED;
    let selectedModes: StressMode[] = [...STRESS_MODES];
    let parallel: number | undefined;
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        const takeValue = () => {
            const value = argv[++i];
            if (value === undefined) throw new Error(`missing value for ${arg}`);
            return value;
        };
        if (arg === '--runs') {
            runsPerRound = Number(takeValue());
        } else if (arg === '--rounds') {
            rounds = Number(takeValue());
        } else if (arg === '--out') {
            out = takeValue();
        } else if (arg === '--seed') {
            masterSeed = Number(takeValue());
        } else if (arg === '--parallel') {
            parallel = Number(takeValue());
        } else if (arg === '--mode') {
            const raw = takeValue()
                .split(',')
                .map(s => s.trim())
                .filter(Boolean);
            if (raw.length === 1 && raw[0] === 'all') {
                selectedModes = [...STRESS_MODES];
            } else {
                const parsed: StressMode[] = [];
                for (const name of raw) {
                    if (!STRESS_MODES.includes(name as StressMode)) {
                        throw new Error(`unknown stress mode: ${name}`);
                    }
                    if (!parsed.includes(name as StressMode)) parsed.push(name as StressMode);
                }
                selectedModes = parsed;
            }
        } else {
            throw new Error(`unknown argument: ${arg}`);
        }
    }
    return {
        runsPerRound,
        rounds,
        modes: selectedModes,
        out,
        masterSeed,
        ...(parallel !== undefined ? { parallel } : {}),
    };
}

const invokedDirectly =
    process.argv[1]?.endsWith('pk_stress_runner.ts') ||
    process.argv[1]?.endsWith('pk_stress_runner.bundle.mjs') ||
    process.argv[1]?.endsWith('pk_stress_runner.mjs');

async function runCli(): Promise<void> {
    const config = resolveConfig(parseArgs());
    const totalRuns = config.modes.length * config.rounds * config.runsPerRound;
    const jobCount = config.modes.length * config.rounds;
    const cpuCount = typeof availableParallelism === 'function' ? availableParallelism() : 1;
    const autoParallel = totalRuns >= 20_000 && jobCount > 1;
    const concurrency = config.parallel ?? (autoParallel ? Math.min(cpuCount, jobCount) : 1);
    const output =
        concurrency > 1
            ? await runStressParallel({ ...config, parallel: concurrency }, concurrency)
            : runStress(config);
    const totals = output.totals as { runs: number; failures: number; failureRate: number; durationMs: number };
    const runtime = output.runtimeSummary as { wallDurationMs: number };
    console.log(
        `PK/PD stress runner complete: ${totals.runs} runs, ${totals.failures} failures (${(
            totals.failureRate * 100
        ).toFixed(4)}%), ${(runtime.wallDurationMs / 1000).toFixed(1)} s wall (${(totals.durationMs / 1000).toFixed(
            1,
        )} s summed round time, concurrency ${concurrency}); wrote ${config.out}`,
    );
    if (totals.failures > 0) process.exitCode = 1;
}

if (!isMainThread && (workerData as { pkStressWorker?: boolean } | null)?.pkStressWorker) {
    const job = (workerData as { job: RoundJobRequest }).job;
    const originalNow = Date.now;
    Date.now = () => EVALUATION_NOW_H * 60 * 60 * 1000;
    try {
        const result = runRoundJob(job);
        parentPort?.postMessage({ ok: true, result });
    } catch (err) {
        parentPort?.postMessage({
            ok: false,
            error: err instanceof Error ? (err.stack ?? err.message) : String(err),
        });
    } finally {
        Date.now = originalNow;
    }
} else if (invokedDirectly) {
    runCli().catch(err => {
        console.error(err);
        process.exit(1);
    });
}
