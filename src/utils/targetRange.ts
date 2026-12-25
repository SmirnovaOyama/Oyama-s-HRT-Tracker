import { convertToNgDl, convertToPgMl, E2_PK_UNIT_FACTORS } from '../domain';
import { clinicalUnit } from './clinicalUnit';

/**
 * The target range the Overview, its chart and the forecast draw, one per
 * hormone. The limits are kept in the unit the model works in (pg/mL for
 * estradiol, ng/dL for testosterone) at full precision, and `unit` is only how
 * they are written on the settings page, so switching units never moves them.
 */
export type TargetHormone = 'E2' | 'T';
export type TargetUnit = 'pg/ml' | 'pmol/l' | 'ng/dl' | 'nmol/l';

export interface TargetRange {
    on: boolean;
    low: number;
    high: number;
    unit: TargetUnit;
}

export type TargetRanges = Record<TargetHormone, TargetRange>;

/** The limits alone, as the charts take them; null where no range is drawn. */
export type TargetBand = { low: number; high: number } | null;

export const TARGET_STORAGE_KEY = 'hrt-target-ranges';

export const TARGET_UNITS: Record<TargetHormone, readonly [TargetUnit, TargetUnit]> = {
    E2: ['pg/ml', 'pmol/l'],
    T: ['ng/dl', 'nmol/l'],
};

/** What a limit may be, in the model's unit: the ends of the Overview's scale. */
export const TARGET_BOUNDS: Record<TargetHormone, readonly [number, number]> = {
    E2: [10, 1000],
    T: [30, 3000],
};

export const DEFAULT_TARGET_RANGES: TargetRanges = {
    E2: { on: true, low: 100, high: 200, unit: 'pg/ml' },
    T: { on: true, low: 300, high: 1000, unit: 'ng/dl' },
};

export const toModelUnit = (value: number, unit: TargetUnit): number =>
    unit === 'pg/ml' || unit === 'pmol/l' ? convertToPgMl(value, unit) : convertToNgDl(value, unit);

const fromModelUnit = (value: number, unit: TargetUnit): number =>
    unit === 'pmol/l'
        ? value * E2_PK_UNIT_FACTORS.pgMlToPmolL
        : unit === 'nmol/l'
          ? value * E2_PK_UNIT_FACTORS.tNgDlToNmolL
          : value;

/** A limit as written in `unit`: one decimal at most, and none that says nothing. */
export const formatLimit = (value: number, unit: TargetUnit): string =>
    String(Number(fromModelUnit(value, unit).toFixed(1)));

export const formatRange = ({ low, high, unit }: Omit<TargetRange, 'on'>): string =>
    `${formatLimit(low, unit)}–${formatLimit(high, unit)} ${clinicalUnit(unit)}`;

const preset = (low: number, high: number, unit: TargetUnit): TargetRange => ({
    on: true,
    low: toModelUnit(low, unit),
    high: toModelUnit(high, unit),
    unit,
});

/**
 * Ranges to start from. The Australian ones: estradiol 250–600 pmol/L is the
 * 2019 position statement (doi.org/10.5694/mja2.50259); its upper end of up to
 * 1000, and testosterone at about 10–30 nmol/L, are Nolan and Predny, AJGP
 * 2026;55(10):691–694. That article gives 10–30 for transdermal testosterone;
 * for testosterone undecanoate injections both give a trough of 10–15.
 */
export const TARGET_PRESETS: Record<TargetHormone, readonly { source: 'default' | 'au'; range: TargetRange }[]> = {
    E2: [
        { source: 'default', range: DEFAULT_TARGET_RANGES.E2 },
        { source: 'au', range: preset(250, 600, 'pmol/l') },
        { source: 'au', range: preset(250, 1000, 'pmol/l') },
    ],
    T: [
        { source: 'default', range: DEFAULT_TARGET_RANGES.T },
        { source: 'au', range: preset(10, 30, 'nmol/l') },
    ],
};

export const sameLimits = (a: { low: number; high: number }, b: { low: number; high: number }): boolean =>
    Math.abs(a.low - b.low) < 1e-6 && Math.abs(a.high - b.high) < 1e-6;

/** The limit to correct first, or null when the two make a usable range. */
export const unusableLimit = (hormone: TargetHormone, low: number, high: number): 'low' | 'high' | null => {
    const [min, max] = TARGET_BOUNDS[hormone];
    // The ends are written to one decimal, so typed back in the other unit they
    // land up to a rounding away: 30 ng/dL reads as 1 nmol/L, which is 28.8.
    const slack = 1.05;
    const onScale = (v: number) => v >= min / slack && v <= max * slack;
    if (!onScale(low)) return 'low';
    if (!onScale(high)) return 'high';
    return low < high ? null : 'low';
};

export const isValidLimits = (hormone: TargetHormone, low: number, high: number): boolean =>
    unusableLimit(hormone, low, high) === null;

const isTargetRange = (hormone: TargetHormone, value: unknown): value is TargetRange => {
    if (!value || typeof value !== 'object') return false;
    const r = value as Record<string, unknown>;
    return (
        typeof r.on === 'boolean' &&
        typeof r.low === 'number' &&
        typeof r.high === 'number' &&
        isValidLimits(hormone, r.low, r.high) &&
        TARGET_UNITS[hormone].includes(r.unit as TargetUnit)
    );
};

/** The ranges with only their own fields, or null when any part is not a usable range. */
export const parseTargetRanges = (value: unknown): TargetRanges | null => {
    if (!value || typeof value !== 'object') return null;
    const { E2, T } = value as Record<string, unknown>;
    if (!isTargetRange('E2', E2) || !isTargetRange('T', T)) return null;
    const pick = ({ on, low, high, unit }: TargetRange): TargetRange => ({ on, low, high, unit });
    return { E2: pick(E2), T: pick(T) };
};

/** What is stored, or null when nothing (or nothing readable) is. */
export const readTargetRanges = (storage: Pick<Storage, 'getItem'>): TargetRanges | null => {
    const raw = storage.getItem(TARGET_STORAGE_KEY);
    if (raw === null) return null;
    try {
        return parseTargetRanges(JSON.parse(raw));
    } catch {
        return null;
    }
};

export const bandOf = (range: TargetRange): TargetBand => (range.on ? { low: range.low, high: range.high } : null);

export type TargetStatus = 'reference' | 'off' | 'below' | 'in' | 'above';

/**
 * How a level is described. The default range keeps the app's own reference
 * labels; a range someone chose is the only thing their level is held against,
 * and with the range off nothing is said.
 */
export const targetStatus = (hormone: TargetHormone, level: number, range: TargetRange): TargetStatus => {
    if (!range.on) return 'off';
    if (sameLimits(range, DEFAULT_TARGET_RANGES[hormone])) return 'reference';
    if (level < range.low) return 'below';
    return level > range.high ? 'above' : 'in';
};
