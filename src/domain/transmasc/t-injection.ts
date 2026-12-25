import { Ester, Route } from '../types';
import type { DoseEvent, PKParams } from '../types';
import type { PkRouteModule } from '../shared/module';
import { DEFAULT_PK_PARAMS, T_DepotPK, T_EsterPK, getToE2Factor } from '../constants';
import { _activePKParams } from '../shared/activeParams';
import { tClearance, zeroPKParams } from '../shared/params';
import { buildTwoPartAmount } from '../shared/amounts';

export function _getTInjFF(ester: Ester): number {
    const p = _activePKParams;
    if (ester === Ester.TC) return p.t_ff_TC;
    if (ester === Ester.TE) return p.t_ff_TE;
    if (ester === Ester.TU) return p.t_ff_TU;
    return DEFAULT_PK_PARAMS.t_ff_TE;
}

/** Nothing of an unesterified dose reaches the depot model. */
export function _tDepotBioavailability(ester: Ester): number {
    return ester === Ester.T ? 0 : _getTInjFF(ester) * getToE2Factor(ester);
}

/**
 * The two-library depot parameters of an injected testosterone ester.
 *
 * `k1Factor` scales both absorption rates: 1 for an intramuscular shot, 0.5
 * for the subcutaneous route (t-sc.ts), which is this same model with halved
 * absorption (docs/todo/day/010-phase1.2-1.4-formulations.md). Both routes
 * share the depot clearance, see tClearance.
 */
export function _tDepotParams(
    event: DoseEvent,
    birthYear: number | null,
    bodyWeightKG: number,
    k1Factor: number,
): PKParams {
    const k3 = tClearance(event, birthYear, bodyWeightKG);
    if (event.ester === Ester.T) return zeroPKParams(k3);

    const Frac_fast = T_DepotPK.Frac_fast[event.ester] ?? 0.35;
    const k1_fast = (T_DepotPK.k1_fast[event.ester] ?? 0.025) * k1Factor;
    const k1_slow = (T_DepotPK.k1_slow[event.ester] ?? 0.005) * k1Factor;
    const k2 = T_EsterPK.k2[event.ester] ?? 0.2;
    const F = _tDepotBioavailability(event.ester);
    return { Frac_fast, k1_fast, k1_slow, k2, k3, F, rateMGh: 0, F_fast: F, F_slow: F };
}

export const tInjectionModule: PkRouteModule = {
    routes: [Route.injection],
    esters: [Ester.T, Ester.TC, Ester.TE, Ester.TU],
    bioavailability(_route, ester) {
        return _tDepotBioavailability(ester);
    },
    resolveParams(event, birthYear, bodyWeightKG) {
        return _tDepotParams(event, birthYear, bodyWeightKG, 1);
    },
    buildAmount(event, _allEvents, params) {
        return buildTwoPartAmount(event, params);
    },
};
