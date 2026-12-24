// VTE / coagulation risk flag.
import type { SimulationResult } from '../types';
import { trailingMeans } from '../shared/math';

// --- VTE / coagulation risk flag (A8) ---
export interface VTEParams {
    beta0: number;
    beta1: number;
    beta2: number;
}
export const DEFAULT_VTE_PARAMS: VTEParams = {
    beta0: -3.0,
    beta1: 0.02,
    beta2: 0.1,
};

export function logistic(x: number): number {
    if (x >= 0) {
        const z = Math.exp(-x);
        return 1 / (1 + z);
    }
    const z = Math.exp(x);
    return z / (1 + z);
}

export function vteRiskCurve(
    sim: SimulationResult,
    params: VTEParams = DEFAULT_VTE_PARAMS,
    windowH: number = 90 * 24,
    _scalePgMl: number = 200,
    covariates: number = 0,
): number[] {
    const out: number[] = new Array(sim.timeH.length);
    const avg = trailingMeans(sim.timeH, sim.concPGmL_E2, windowH);
    for (let i = 0; i < out.length; i++) {
        const x = params.beta0 + params.beta1 * avg[i] + params.beta2 * covariates;
        out[i] = logistic(x);
    }
    return out;
}
