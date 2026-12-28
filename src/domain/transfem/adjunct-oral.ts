import { Ester, Route } from '../types';
import type { PkRouteModule } from '../shared/module';
import { buildOneCompAmount } from '../shared/amounts';

/**
 * First-order oral models for modeled transfeminine/adjunct medications.
 *
 * These are intentionally fixed (not user-overridable) research estimates,
 * built from label single-dose PK summaries and published reviews. They are
 * teaching approximations, not individual dosing guidance:
 * - Progesterone (Prometrium): micronized oral progesterone, F ~10%,
 *   Tmax 1.5-2.3 h, t1/2 ~16 h, Cmax ~17 ng/mL after 100 mg.
 * - Spironolactone: modeled as active metabolites (canrenone); single 100 mg
 *   dose peaks ~181 ng/mL near 4.3 h, terminal t1/2 ~16.5 h (PMID 4042530).
 * - Anastrozole (Arimidex): 1 mg, Tmax ~2 h, t1/2 ~40 h, F ~85%.
 * - Letrozole (Femara): 2.5 mg, Tmax ~1.5 h, t1/2 ~48 h, F ~98%;
 *   Cmax ~129 nmol/L (~36.8 ng/mL).
 * - Exemestane (Aromasin): 25 mg, Tmax ~2 h, t1/2 ~24 h, F ~42%;
 *   Cmax ~17-18 ng/mL.
 */
export interface AdjunctOralPK {
    F: number;
    ka: number;
    ke: number;
    tHalfH: number;
    tmaxH: number;
}

const ln2 = Math.LN2;

export const PROGESTERONE_ORAL: AdjunctOralPK = {
    F: 0.1,
    ka: 1.5,
    ke: ln2 / 16,
    tHalfH: 16,
    tmaxH: Math.log(1.5 / (ln2 / 16)) / (1.5 - ln2 / 16),
};

export const SPIRONOLACTONE_ORAL: AdjunctOralPK = {
    F: 1.0,
    ka: 0.7,
    ke: ln2 / 16.5,
    tHalfH: 16.5,
    tmaxH: Math.log(0.7 / (ln2 / 16.5)) / (0.7 - ln2 / 16.5),
};

export const ANASTROZOLE_ORAL: AdjunctOralPK = {
    F: 0.85,
    ka: 2.5,
    ke: ln2 / 40,
    tHalfH: 40,
    tmaxH: Math.log(2.5 / (ln2 / 40)) / (2.5 - ln2 / 40),
};

export const LETROZOLE_ORAL: AdjunctOralPK = {
    F: 0.98,
    ka: 3.72,
    ke: ln2 / 48,
    tHalfH: 48,
    tmaxH: Math.log(3.72 / (ln2 / 48)) / (3.72 - ln2 / 48),
};

export const EXEMESTANE_ORAL: AdjunctOralPK = {
    F: 0.42,
    ka: 2.17,
    ke: ln2 / 24,
    tHalfH: 24,
    tmaxH: Math.log(2.17 / (ln2 / 24)) / (2.17 - ln2 / 24),
};

export const ADJUNCT_ORAL_PK: Partial<Record<Ester, AdjunctOralPK>> = {
    [Ester.P4]: PROGESTERONE_ORAL,
    [Ester.SPIRO]: SPIRONOLACTONE_ORAL,
    [Ester.ANA]: ANASTROZOLE_ORAL,
    [Ester.LET]: LETROZOLE_ORAL,
    [Ester.EXE]: EXEMESTANE_ORAL,
};

export function adjunctOralParamsFor(ester: Ester): AdjunctOralPK | undefined {
    return ADJUNCT_ORAL_PK[ester];
}

export const adjunctOralModule: PkRouteModule = {
    routes: [Route.oral],
    esters: [Ester.P4, Ester.SPIRO, Ester.ANA, Ester.LET, Ester.EXE],
    bioavailability(_route, ester) {
        return ADJUNCT_ORAL_PK[ester]?.F ?? 0;
    },
    resolveParams(event) {
        const p = ADJUNCT_ORAL_PK[event.ester];
        if (!p) {
            return {
                Frac_fast: 0,
                k1_fast: 0,
                k1_slow: 0,
                k2: 0,
                k3: 0,
                F: 0,
                rateMGh: 0,
                F_fast: 0,
                F_slow: 0,
            };
        }
        return {
            Frac_fast: 1.0,
            k1_fast: p.ka,
            k1_slow: 0,
            k2: 0,
            k3: p.ke,
            F: p.F,
            rateMGh: 0,
            F_fast: p.F,
            F_slow: p.F,
        };
    },
    buildAmount(event, _allEvents, params) {
        return buildOneCompAmount(event, params, false);
    },
};
