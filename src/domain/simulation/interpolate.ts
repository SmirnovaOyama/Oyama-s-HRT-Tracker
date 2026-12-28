import { Ester } from '../types';
import type { SimulationResult } from '../types';

/**
 * One of a result's curves read at `hour`, on the result's own time grid: the
 * sample itself where the hour is a grid point, a straight line between the two
 * points around it otherwise, and the nearer end held flat outside the grid.
 * Null when the result has no grid, or does not carry that curve.
 *
 * Every reader below is this function over a different curve; they used to be
 * ten copies of it. Several curves are stored under more than one name (see
 * SimulationResult and tests/simulationAliasContract.test.ts), so the choice
 * between those names stays at the call site.
 */
function readCurve(sim: SimulationResult, values: number[] | undefined, hour: number): number | null {
    if (!values || !sim.timeH.length) return null;
    if (hour <= sim.timeH[0]) return values[0];
    if (hour >= sim.timeH[sim.timeH.length - 1]) return values[values.length - 1];

    // Binary search for efficiency
    let low = 0;
    let high = sim.timeH.length - 1;

    while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        if (sim.timeH[mid] === hour) return values[mid];
        if (sim.timeH[mid] < hour) low = mid;
        else high = mid;
    }

    const t0 = sim.timeH[low];
    const t1 = sim.timeH[high];
    const c0 = values[low];
    const c1 = values[high];

    if (t1 === t0) return c0;
    const ratio = (hour - t0) / (t1 - t0);
    return c0 + (c1 - c0) * ratio;
}

export function interpolateConcentration_E2(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.concPGmL_E2, hour);
}

export function interpolateConcentration_E2_free(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.concPGmL_E2_free, hour);
}

export function interpolateConcentration_E2_bioavailable(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.concPGmL_E2_bioavailable, hour);
}

export function interpolateConcentration_SHBG(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.shbgNM || sim.shbgNmolL || sim.concNM_SHBG, hour);
}

export function interpolateConcentration_E2_free_dynamic(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.concPGmL_E2_free_dynamic || sim.concPGmL_E2_freeDynamic, hour);
}

export function interpolateConcentration_rHPG(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.rHPG, hour);
}

/**
 * The lowest cyproterone estimate (ng/mL) worth showing. Below it is the
 * washed-out tail of past doses, which never quite reaches zero: readings show
 * "--" for it and the chart leaves the curve out.
 */
export const CPA_MIN_NGML = 0.1;

export function interpolateConcentration_CPA(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.concPGmL_CPA, hour);
}

export function interpolateConcentration_T_free(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.concNGdL_T_free, hour);
}

export function interpolateConcentration_BICA(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.concPGmL_BICA, hour);
}

/** Any modeled adjunct (CPA, BICA, P4, SPIRO, AI, GnRH depot), ng/mL. */
export function interpolateConcentration_Adjunct(sim: SimulationResult, ester: Ester, hour: number): number | null {
    const curve =
        sim.adjunctConc?.[ester] ??
        (ester === Ester.CPA ? sim.concPGmL_CPA : ester === Ester.BICA ? sim.concPGmL_BICA : undefined);
    return readCurve(sim, curve, hour);
}

// Testosterone (ng/dL) interpolation
export function interpolateConcentration_T(sim: SimulationResult, hour: number): number | null {
    return readCurve(sim, sim.concNGdL_T, hour);
}
