import { Ester, Route } from '../types';
import type { PkRouteModule } from './module';
import { buildTwoPartAmount } from './amounts';

/**
 * Depot GnRH agonist PK for leuprorelin and triptorelin.
 *
 * A small immediate-release burst produces the early transient rise; the rest
 * is a slow first-order depot over the labeled dosing interval. Elimination is
 * fast (t1/2 ~3 h), so the sustained levels are release-rate limited. Deposit
 * half-life follows the common depot strengths:
 *   <=7.5 mg: 28-day depot; 10-29 mg: 84-day depot; >=30 mg: 168-day depot.
 * The burst is capped so high-strength depots do not create a large artificial
 * spike. This is a simplified concentration model, not an LH/FSH suppression
 * model (see features/gnrh.ts for the separate suppression curve).
 * Sources: Lupron Depot label and PMID 3083092; Trelstar label and PMID 9701702.
 */
export interface GnrhDepotPK {
    F: number;
    /** Absolute fraction of the dose in the immediate burst. */
    burstFraction: number;
    burstKa: number;
    eliminationHalfLifeH: number;
    releaseHalfLifeDays: number;
    ke: number;
    releaseKe: number;
}

export function gnrhDepotPK(_ester: Ester, doseMG: number): GnrhDepotPK {
    const releaseHalfLifeDays = doseMG >= 30 ? 168 : doseMG >= 10 ? 84 : 28;
    const burstFraction = Math.min(0.05, 0.15 / Math.max(doseMG, 1e-9));
    return {
        F: 0.85,
        burstFraction,
        burstKa: 0.7,
        eliminationHalfLifeH: 3,
        releaseHalfLifeDays,
        ke: Math.LN2 / 3,
        releaseKe: Math.LN2 / (releaseHalfLifeDays * 24),
    };
}

export const gnrhInjectionModule: PkRouteModule = {
    routes: [Route.injection],
    esters: [Ester.LEUP, Ester.TRIP],
    bioavailability() {
        return 0.85;
    },
    resolveParams(event) {
        const cfg = gnrhDepotPK(event.ester, event.doseMG);
        return {
            // Both depot parts are multiplied by F in buildTwoPartAmount, so
            // split the absolute burst fraction by F to get the absorbed burst.
            Frac_fast: cfg.burstFraction / cfg.F,
            k1_fast: cfg.burstKa,
            k1_slow: cfg.releaseKe,
            k2: 0,
            k3: cfg.ke,
            F: cfg.F,
            rateMGh: 0,
            F_fast: cfg.F,
            F_slow: cfg.F,
        };
    },
    buildAmount(event, _allEvents, params) {
        return buildTwoPartAmount(event, params);
    },
};
