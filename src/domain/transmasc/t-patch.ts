import { Ester, Route } from '../types';
import type { PkRouteModule } from '../shared/module';
import { T_PatchPK, getToE2Factor } from '../constants';
import { tClearance, zeroPKParams } from '../shared/params';
import { wearPKParams } from '../shared/patch';
import { buildWearAmount } from '../shared/amounts';

export const tPatchModule: PkRouteModule = {
    routes: [Route.patchApply, Route.patchRemove],
    esters: [Ester.T, Ester.TC, Ester.TE, Ester.TU],
    bioavailability(route, ester) {
        return route === Route.patchApply ? T_PatchPK.F * getToE2Factor(ester) : 0;
    },
    resolveParams(event, birthYear, bodyWeightKG) {
        const k3 = tClearance(event, birthYear, bodyWeightKG);
        if (event.route === Route.patchRemove) return zeroPKParams(k3);
        const F = T_PatchPK.F * getToE2Factor(event.ester);
        return wearPKParams(event.extras ?? {}, k3, F, T_PatchPK.k1);
    },
    buildAmount(event, allEvents, params) {
        if (event.route === Route.patchRemove) return { amount: () => 0, swallowed: () => 0 };
        return buildWearAmount(event, allEvents, params);
    },
};
