// Lipid / hepatic steatosis slow variable.
import type { SimulationResult } from '../types';
import { trailingMeans } from '../shared/math';

// --- Lipid / hepatic steatosis slow variable (A5) ---
export interface LipidParams {
    kIn: number; // baseline LDL production (mg/dL per day)
    kOut: number; // clearance (per day)
    beta: number; // E2 sensitivity
}
export const DEFAULT_LIPID_PARAMS: LipidParams = {
    kIn: 2.0,
    kOut: 0.02,
    beta: 0.3,
};

export function lipidCurve(
    sim: SimulationResult,
    params: LipidParams = DEFAULT_LIPID_PARAMS,
    windowH: number = 180 * 24,
    scalePgMl: number = 200,
): number[] {
    const n = sim.timeH.length;
    const out: number[] = new Array(n);
    const avg = trailingMeans(sim.timeH, sim.concPGmL_E2, windowH);
    let ldl = 100;
    for (let i = 0; i < n; i++) {
        if (i > 0) {
            const exposure = Math.max(0, Math.min(1, avg[i] / scalePgMl));
            const dtDays = (sim.timeH[i] - sim.timeH[i - 1]) / 24;
            const dldl = params.kIn * (1 + params.beta * exposure) - params.kOut * ldl;
            ldl = ldl + dldl * dtDays;
            if (!Number.isFinite(ldl) || ldl < 0) ldl = Math.max(0, ldl);
        }
        out[i] = ldl;
    }
    return out;
}
