// Body-composition slow variables.
import type { SimulationResult } from '../types';
import { trailingMeans } from '../shared/math';

// --- Body composition slow variables (Phase 7.1) ---
//
// dM/dt = k_gain_M * E(avg) - k_loss_M * M
// dF_visc/dt = k_gain_F * E(avg) - k_turn_F * F_visc
// Exposure E is a 0..1 normalised drive from the 90-d rolling average.
export interface BodyCompParams {
    kGainM: number;
    kLossM: number;
    kGainF: number;
    kTurnF: number;
}

export const DEFAULT_BODY_COMP_PARAMS: BodyCompParams = {
    kGainM: 0.001,
    kLossM: 0.0005,
    kGainF: 0.0008,
    kTurnF: 0.0004,
};

export function bodyCompStep(
    m: number,
    fVisc: number,
    exposure: number, // 0..1 normalised
    dtDays: number,
    params: BodyCompParams = DEFAULT_BODY_COMP_PARAMS,
): { m: number; fVisc: number } {
    const { kGainM, kLossM, kGainF, kTurnF } = params;
    const e = Math.max(0, Math.min(1, exposure));
    const dm = kGainM * e - kLossM * m;
    const df = kGainF * e - kTurnF * fVisc;
    return { m: m + dm * dtDays, fVisc: fVisc + df * dtDays };
}

// --- Body composition curve (A4): integrate slow variables over a simulation ---
export function bodyCompCurve(
    sim: SimulationResult,
    params: BodyCompParams = DEFAULT_BODY_COMP_PARAMS,
    windowH: number = 90 * 24,
    scalePgMl: number = 200,
): { m: number[]; fVisc: number[] } {
    const n = sim.timeH.length;
    const mArr: number[] = new Array(n);
    const fArr: number[] = new Array(n);
    const avg = trailingMeans(sim.timeH, sim.concPGmL_E2, windowH);

    let m = 0;
    let f = 0;
    for (let i = 0; i < n; i++) {
        if (i > 0) {
            const exposure = Math.max(0, Math.min(1, avg[i] / scalePgMl));
            const dtDays = (sim.timeH[i] - sim.timeH[i - 1]) / 24;
            const bc = bodyCompStep(m, f, exposure, dtDays, params);
            m = bc.m;
            f = bc.fVisc;
        }
        mArr[i] = m;
        fArr[i] = f;
    }
    return { m: mArr, fVisc: fArr };
}
