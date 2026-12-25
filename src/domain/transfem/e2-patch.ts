import { Ester, Route } from '../types';
import type { PkRouteModule } from '../shared/module';
import { getToE2Factor } from '../constants';
import { e2Clearance, zeroPKParams } from '../shared/params';
import { wearPKParams } from '../shared/patch';
import { buildWearAmount } from '../shared/amounts';

// Absorption rate for a patch logged by reservoir dose alone, with no labelled
// µg/day release rate to drive a zero-order input.
const E2_PATCH_FALLBACK_K1 = 0.0075;

export const e2PatchModule: PkRouteModule = {
    routes: [Route.patchApply, Route.patchRemove],
    esters: [Ester.E2, Ester.EB, Ester.EV, Ester.EC, Ester.EN, Ester.EU],
    bioavailability(route, ester) {
        return route === Route.patchApply ? getToE2Factor(ester) : 0;
    },
    resolveParams(event, birthYear, bodyWeightKG) {
        const k3 = e2Clearance(event, birthYear, bodyWeightKG);
        if (event.route === Route.patchRemove) return zeroPKParams(k3);
        return wearPKParams(event.extras ?? {}, k3, getToE2Factor(event.ester), E2_PATCH_FALLBACK_K1);
    },
    buildAmount(event, allEvents, params) {
        if (event.route === Route.patchRemove) return { amount: () => 0, swallowed: () => 0 };
        return buildWearAmount(event, allEvents, params);
    },
};
