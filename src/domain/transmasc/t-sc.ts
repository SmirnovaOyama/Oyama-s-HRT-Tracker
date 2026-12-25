import { Ester, Route } from '../types';
import type { PkRouteModule } from '../shared/module';
import { _tDepotBioavailability, _tDepotParams } from './t-injection';
import { buildTwoPartAmount } from '../shared/amounts';

/** Both absorption rates of the intramuscular depot, halved for subcutaneous. */
const SC_K1_FACTOR = 0.5;

export const tScModule: PkRouteModule = {
    routes: [Route.sc],
    esters: [Ester.T, Ester.TC, Ester.TE, Ester.TU],
    bioavailability(_route, ester) {
        return _tDepotBioavailability(ester);
    },
    resolveParams(event, birthYear, bodyWeightKG) {
        return _tDepotParams(event, birthYear, bodyWeightKG, SC_K1_FACTOR);
    },
    buildAmount(event, _allEvents, params) {
        return buildTwoPartAmount(event, params);
    },
};
