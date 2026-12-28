/**
 * Import (replace/merge) reconciliation, independent of React and the DOM.
 *
 * These are the same decisions `useAppData` used to make inline: which records
 * an import speaks about, which records it replaces, how a flat v1 payload is
 * routed between the two HRT modes, and which ids a merge already has. Storage
 * and the current active-mode arrays are injected so tests can drive the real
 * code with an in-memory store.
 *
 * No transaction is claimed: writes still happen one key at a time, exactly as
 * before. This module changes where the logic lives, not what it does.
 */
import {
    BODY_WEIGHT_KG_MAX,
    BODY_WEIGHT_KG_MIN,
    DoseEvent,
    EVENT_TIME_H_MAX,
    EVENT_TIME_H_MIN,
    Ester,
    LabResult,
    PKCustomParams,
    Route,
    isDrugCode,
    isT_LabUnit,
    sanitizeCustomName,
    isPlausibleBirthYear,
    isModeSharedDrug,
    isTransmascOnlyDrug,
    sanitizePKParams,
} from '../domain';
import {
    DoseTemplate,
    MAX_IMPORT_ENTRIES,
    ModelSettings,
    StorageLike,
    loadJSONFromStorage,
    modeKeyFor,
    nsFor,
    readModelSettingsFromStorage,
    readPlanFromStorage,
    readPlanStamp,
    readTombstonesFromStorage,
    sanitizeImportedEvents,
    sanitizeImportedLabResults,
    sanitizeImportedTemplates,
    sanitizeModelSettings,
    writeTombstonesToStorage,
} from './backupState';
import { MODE_KEYS, ModeKey, RecordKind } from './syncMerge';
import { readMergeAndWriteRecords } from './recordMerge';
import { PlanItem, normalizePlanItem } from './plan';

/** Whether a v1 flat record belongs in `activeMode`. Shared drugs stay put. */
const v1EsterBelongsInMode = (ester: Ester, activeMode: ModeKey): boolean => {
    if (isModeSharedDrug(ester)) return true;
    return isTransmascOnlyDrug(ester) ? activeMode === 'transmasc' : activeMode === 'transfem';
};

export interface ImportActiveRecords {
    events: DoseEvent[];
    labResults: LabResult[];
    doseTemplates: DoseTemplate[];
    weight: number;
    birthYear: number | null;
}

export interface ImportStorageContext {
    storage: StorageLike;
    owner: string;
    mode: ModeKey;
    active: ImportActiveRecords;
}

export interface ProcessImportedDataResult {
    /** Replacement for the active mode's records; undefined = not mentioned. */
    events?: DoseEvent[];
    labResults?: LabResult[];
    doseTemplates?: DoseTemplate[];
    weight?: number;
    birthYear?: number | null;
    plan?: PlanItem[];
    pkParams?: PKCustomParams | null;
    modelSettings?: ModelSettings;
}

export interface MergeImportedDataResult {
    /** New records only; the caller appends them to the active state. */
    events: DoseEvent[];
    labResults: LabResult[];
    doseTemplates: DoseTemplate[];
    weight?: number;
    birthYear?: number | null;
    plan?: PlanItem[];
    pkParams?: PKCustomParams | null;
    modelSettings?: ModelSettings;
    mergedCount: number;
}

const otherModeFor = (mode: ModeKey): ModeKey => (mode === 'transmasc' ? 'transfem' : 'transmasc');

const VALID_LAB_UNITS = new Set(['pg/ml', 'pmol/l', 'ng/dl', 'nmol/l']);

const finiteNumber = (raw: unknown): number | null => {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
    if (typeof raw === 'string' && raw.trim()) {
        const value = Number(raw);
        return Number.isFinite(value) ? value : null;
    }
    return null;
};

const assertRecordId = (item: any, kind: string, seen: Set<string>, label: string): void => {
    if (!item || typeof item !== 'object') throw new Error(`Invalid ${kind} record in ${label}`);
    if (typeof item.id !== 'string' || !item.id.trim()) throw new Error(`Missing id in ${kind} (${label})`);
    if (seen.has(item.id)) throw new Error(`Duplicate id in ${kind}: ${item.id}`);
    seen.add(item.id);
};

const validateEvents = (raw: unknown[], label: string): void => {
    if (raw.length > MAX_IMPORT_ENTRIES) throw new Error('Too many entries');
    const seen = new Set<string>();
    for (const item of raw as any[]) {
        assertRecordId(item, 'events', seen, label);
        if (!Object.values(Route).includes(item.route)) throw new Error(`Invalid event route in ${label}`);
        const time = finiteNumber(item.timeH);
        if (time === null || time < EVENT_TIME_H_MIN || time > EVENT_TIME_H_MAX)
            throw new Error(`Invalid event time in ${label}`);
        const dose = finiteNumber(item.doseMG);
        if (dose === null || dose < 0) throw new Error(`Invalid event dose in ${label}`);
        if (!isDrugCode(item.ester)) throw new Error(`Invalid event ester in ${label}`);
        if (item.ester === Ester.CUSTOM && !sanitizeCustomName(item.customName))
            throw new Error(`Custom medication name missing in ${label}`);
    }
};

const validateLabs = (raw: unknown[], label: string): void => {
    if (raw.length > MAX_IMPORT_ENTRIES) throw new Error('Too many entries');
    const seen = new Set<string>();
    for (const item of raw as any[]) {
        assertRecordId(item, 'lab results', seen, label);
        const time = finiteNumber(item.timeH);
        if (time === null || time < EVENT_TIME_H_MIN || time > EVENT_TIME_H_MAX)
            throw new Error(`Invalid lab time in ${label}`);
        if (finiteNumber(item.concValue) === null) throw new Error(`Invalid lab value in ${label}`);
        if (typeof item.unit !== 'string' || !VALID_LAB_UNITS.has(item.unit))
            throw new Error(`Invalid lab unit in ${label}: ${String(item.unit)}`);
    }
};

const validateTemplates = (raw: unknown[], label: string): void => {
    if (raw.length > MAX_IMPORT_ENTRIES) throw new Error('Too many entries');
    const seen = new Set<string>();
    for (const item of raw as any[]) {
        assertRecordId(item, 'dose templates', seen, label);
        if (!Object.values(Route).includes(item.route)) throw new Error(`Invalid template route in ${label}`);
        if (!isDrugCode(item.ester)) throw new Error(`Invalid template ester in ${label}`);
        if (item.ester === Ester.CUSTOM && !sanitizeCustomName(item.customName))
            throw new Error(`Custom medication name missing in ${label}`);
        const dose = finiteNumber(item.doseMG);
        if (dose === null || dose < 0) throw new Error(`Invalid template dose in ${label}`);
        if (item.createdAt !== undefined && finiteNumber(item.createdAt) === null)
            throw new Error(`Invalid template createdAt in ${label}`);
    }
};

const stampOf = (raw: unknown): number => {
    const value = finiteNumber(raw);
    return value !== null && value > 0 ? value : 0;
};

/** A plan is a record array too: same id, route, ester and dose checks before any write. */
const normalizeImportedPlan = (raw: unknown[], label: string): PlanItem[] => {
    if (raw.length > MAX_IMPORT_ENTRIES) throw new Error('Too many entries');
    const seen = new Set<string>();
    return raw.map(item => {
        if (!item || typeof item !== 'object') throw new Error(`Invalid plan item in ${label}`);
        const id = (item as any).id;
        if (typeof id !== 'string' || !id.trim()) throw new Error(`Missing id in plan (${label})`);
        if (seen.has(id)) throw new Error(`Duplicate id in plan: ${id}`);
        seen.add(id);
        const normalized = normalizePlanItem(item);
        if (!normalized) throw new Error(`Invalid plan item in ${label}`);
        return normalized;
    });
};

const requireModelSettings = (raw: unknown, label: string): ModelSettings => {
    const value = sanitizeModelSettings(raw);
    if (!value) throw new Error(`Invalid model settings in ${label}`);
    return value;
};

const requirePkParams = (raw: unknown, label: string): PKCustomParams | null => {
    if (raw === null) return null;
    const value = sanitizePKParams(raw);
    if (!value) throw new Error(`Invalid PK parameters in ${label}`);
    return value;
};

/** Reject a payload before any write, so silent sanitising cannot rewrite meaning. */
const validateImportedPayload = (parsed: any): void => {
    if (Array.isArray(parsed)) {
        validateEvents(parsed, 'events');
        return;
    }
    if (!parsed || typeof parsed !== 'object') return;

    const version = parsed.meta?.version;
    if (version !== undefined && version !== null && version !== 1 && version !== 2)
        throw new Error(`Unsupported backup version: ${String(version)}`);

    if (parsed.modes && typeof parsed.modes === 'object') {
        for (const mode of MODE_KEYS) {
            const block = parsed.modes[mode];
            if (!block || typeof block !== 'object') continue;
            if (Array.isArray(block.events)) validateEvents(block.events, `${mode} events`);
            if (Array.isArray(block.labResults)) validateLabs(block.labResults, `${mode} lab results`);
            if (Array.isArray(block.doseTemplates)) validateTemplates(block.doseTemplates, `${mode} dose templates`);
            if (block.plan !== undefined) {
                if (!Array.isArray(block.plan)) throw new Error(`Invalid plan in ${mode}`);
                normalizeImportedPlan(block.plan, `${mode} plan`);
            }
        }
        if (parsed.plan !== undefined) {
            if (!Array.isArray(parsed.plan)) throw new Error('Invalid plan');
            normalizeImportedPlan(parsed.plan, 'plan');
        }
        if (parsed.modelSettings !== undefined) requireModelSettings(parsed.modelSettings, 'model settings');
        if (parsed.pkParams !== undefined) requirePkParams(parsed.pkParams, 'PK parameters');
        return;
    }

    if (Array.isArray(parsed.events)) validateEvents(parsed.events, 'events');
    if (Array.isArray(parsed.labResults)) validateLabs(parsed.labResults, 'lab results');
    if (Array.isArray(parsed.doseTemplates)) validateTemplates(parsed.doseTemplates, 'dose templates');
    if (parsed.plan !== undefined) {
        if (!Array.isArray(parsed.plan)) throw new Error('Invalid plan');
        normalizeImportedPlan(parsed.plan, 'plan');
    }
    if (parsed.modelSettings !== undefined) requireModelSettings(parsed.modelSettings, 'model settings');
    if (parsed.pkParams !== undefined) requirePkParams(parsed.pkParams, 'PK parameters');
};

/**
 * Writes are buffered and committed together. If any underlying write fails,
 * every key already touched is restored to its pre-import value.
 */
class BufferedStorage implements StorageLike {
    private readonly pending = new Map<string, string | null>();

    constructor(private readonly base: StorageLike) {}

    getItem(key: string): string | null {
        const value = this.pending.get(key);
        return value === undefined ? this.base.getItem(key) : value;
    }

    setItem(key: string, value: string): void {
        this.pending.set(key, value);
    }

    removeItem(key: string): void {
        this.pending.set(key, null);
    }

    commit(): void {
        const applied: { key: string; before: string | null }[] = [];
        try {
            for (const [key, value] of this.pending) {
                const before = this.base.getItem(key);
                applied.push({ key, before });
                if (value === null) this.base.removeItem(key);
                else this.base.setItem(key, value);
            }
        } catch (error) {
            for (const { key, before } of applied.reverse()) {
                try {
                    if (before === null) this.base.removeItem(key);
                    else this.base.setItem(key, before);
                } catch {
                    // Best effort: keep the original failure as the signal.
                }
            }
            throw error;
        }
    }
}

/** Mirrors the hook's historical `forgetDeletions`, with storage injected. */
const forgetTombstones = (
    storage: StorageLike,
    owner: string,
    mode: ModeKey,
    kind: RecordKind,
    ids: string[],
    now: number,
): void => {
    if (!ids.length) return;
    const current = readTombstonesFromStorage(storage, owner, mode);
    let touched = false;
    for (const id of ids) {
        if (current[kind][id] !== undefined) {
            delete current[kind][id];
            touched = true;
        }
    }
    if (touched) writeTombstonesToStorage(storage, owner, mode, current, now);
};

/** Mirrors the hook's historical `recordDeletions`, with storage injected. */
const recordTombstones = (
    storage: StorageLike,
    owner: string,
    mode: ModeKey,
    kind: RecordKind,
    ids: string[],
    now: number,
): void => {
    if (!ids.length) return;
    const current = readTombstonesFromStorage(storage, owner, mode);
    for (const id of ids) if (id) current[kind][id] = now;
    writeTombstonesToStorage(storage, owner, mode, current, now);
};

/**
 * A replacement payload states the whole set for a kind: ids it leaves out are
 * deletions, and ids it brings back lose any tombstone that would delete them
 * again on the next sync. Same rule the hook applied inline.
 */
export const reconcileReplacementInStorage = (
    storage: StorageLike,
    owner: string,
    mode: ModeKey,
    kind: RecordKind,
    before: { id: string }[],
    after: { id: string }[],
    now = Date.now(),
): void => {
    const keep = new Set(after.map(record => record.id));
    const gone = before.map(record => record.id).filter(id => id && !keep.has(id));
    forgetTombstones(storage, owner, mode, kind, [...keep], now);
    recordTombstones(storage, owner, mode, kind, gone, now);
};

const clampImportedWeight = (raw: unknown): number | undefined => {
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return undefined;
    return Math.min(BODY_WEIGHT_KG_MAX, Math.max(BODY_WEIGHT_KG_MIN, raw));
};

const readRecords = <T>(storage: StorageLike, owner: string, mode: ModeKey, suffix: string): T[] =>
    loadJSONFromStorage<T[]>(storage, modeKeyFor(owner, mode, suffix), []);

const writePlan = (
    storage: StorageLike,
    owner: string,
    mode: ModeKey,
    plan: PlanItem[],
    at: number,
    now: number,
): void => {
    storage.setItem(modeKeyFor(owner, mode, 'plan'), JSON.stringify(plan));
    storage.setItem(modeKeyFor(owner, mode, 'plan-at'), String(at || now));
    if (mode === 'transfem') storage.removeItem(nsFor(owner, 'cpa-plan'));
};

const writeModelSettings = (
    storage: StorageLike,
    owner: string,
    value: ModelSettings,
    at: number,
    now: number,
): void => {
    storage.setItem(nsFor(owner, 'cal-method'), value.calibrationMethod);
    storage.setItem(nsFor(owner, 'cal-history-mode'), value.calibrationHistoryMode);
    storage.setItem(nsFor(owner, 'age-beta'), String(value.ageBeta));
    storage.setItem(nsFor(owner, 'model-settings-at'), String(at || now));
};

const writePkParams = (
    storage: StorageLike,
    owner: string,
    value: PKCustomParams | null,
    at: number,
    now: number,
): void => {
    if (value) storage.setItem(nsFor(owner, 'pk-params'), JSON.stringify(value));
    else storage.removeItem(nsFor(owner, 'pk-params'));
    storage.setItem(nsFor(owner, 'pk-params-at'), String(at || now));
};

const writeWeight = (storage: StorageLike, owner: string, value: number, at: number, now: number): void => {
    storage.setItem(nsFor(owner, 'weight'), String(value));
    storage.setItem(nsFor(owner, 'weight-at'), String(at || now));
};

const writeBirthYear = (storage: StorageLike, owner: string, value: number | null, at: number, now: number): void => {
    if (value !== null) storage.setItem(nsFor(owner, 'birth-year'), String(value));
    else storage.removeItem(nsFor(owner, 'birth-year'));
    storage.setItem(nsFor(owner, 'birth-year-at'), String(at || now));
};

/** Adopt an incoming plan only when it is the newer statement, or local has none. */
const mergePlan = (
    storage: StorageLike,
    owner: string,
    mode: ModeKey,
    plan: PlanItem[],
    at: number,
    now: number,
): boolean => {
    const localAt = readPlanStamp(storage, owner, mode);
    const localPlan = readPlanFromStorage(storage, owner, mode) ?? [];
    const shouldApply = at > localAt || (localAt === 0 && localPlan.length === 0 && plan.length > 0);
    if (!shouldApply) return false;
    writePlan(storage, owner, mode, plan, at, now);
    return true;
};

const mergeModelSettings = (
    storage: StorageLike,
    owner: string,
    value: ModelSettings,
    at: number,
    now: number,
): boolean => {
    const local = readModelSettingsFromStorage(storage, owner);
    if (local && at <= local.at) return false;
    writeModelSettings(storage, owner, value, at, now);
    return true;
};

const mergePkParams = (
    storage: StorageLike,
    owner: string,
    value: PKCustomParams | null,
    at: number,
    now: number,
): boolean => {
    const localRaw = storage.getItem(nsFor(owner, 'pk-params'));
    const localAt = stampOf(storage.getItem(nsFor(owner, 'pk-params-at')));
    if ((localRaw !== null || localAt > 0) && at <= localAt) return false;
    writePkParams(storage, owner, value, at, now);
    return true;
};

const mergeWeight = (
    storage: StorageLike,
    owner: string,
    value: number,
    at: number,
    fallback: number,
    now: number,
): boolean => {
    const localRaw = storage.getItem(nsFor(owner, 'weight'));
    const localAt = stampOf(storage.getItem(nsFor(owner, 'weight-at')));
    const localValue = localRaw !== null ? Number(localRaw) : fallback;
    const shouldApply = localRaw === null || at > localAt || (at === localAt && value > localValue);
    if (!shouldApply) return false;
    writeWeight(storage, owner, value, at, now);
    return true;
};

const mergeBirthYear = (
    storage: StorageLike,
    owner: string,
    value: number | null,
    at: number,
    now: number,
): boolean => {
    const localRaw = storage.getItem(nsFor(owner, 'birth-year'));
    const localAt = stampOf(storage.getItem(nsFor(owner, 'birth-year-at')));
    const localExists = localRaw !== null || localAt > 0;
    if (localExists && at <= localAt) return false;
    writeBirthYear(storage, owner, value, at, now);
    return true;
};

const appendOtherModeRecords = (
    storage: StorageLike,
    owner: string,
    mode: ModeKey,
    kind: RecordKind,
    suffix: string,
    incoming: { id: string }[],
    now: number,
): number => {
    const existing = readRecords<{ id: string }>(storage, owner, mode, suffix);
    const existingIds = new Set(existing.map(record => record.id));
    const newOnes = incoming.filter(record => !existingIds.has(record.id));
    // An explicit import is the user asking for these records back, so any
    // tombstone standing in the way goes.
    forgetTombstones(
        storage,
        owner,
        mode,
        kind,
        incoming.map(record => record.id),
        now,
    );
    if (newOnes.length) {
        storage.setItem(modeKeyFor(owner, mode, suffix), JSON.stringify([...existing, ...newOnes]));
    }
    return newOnes.length;
};

/**
 * Replace-style import. Performs every storage write the hook used to perform,
 * except the weight/PK writes owned by React setters, and returns the active
 * mode's replacement arrays for the caller to install in state.
 *
 * With `check`, sanitisation and the "anything valid?" test still run, but no
 * storage or tombstone write happens.
 */
export function processImportedDataToStorage(
    parsed: any,
    context: ImportStorageContext,
    { check = false, now }: { check?: boolean; now?: number } = {},
): ProcessImportedDataResult {
    validateImportedPayload(parsed);
    const { storage: baseStorage, owner, mode, active } = context;
    const storage = new BufferedStorage(baseStorage);
    // Only the injected clock is fixed; otherwise each write is stamped when
    // it happens, as the inline code did.
    const clock = () => now ?? Date.now();
    const otherMode = otherModeFor(mode);
    // Writes to the other mode's storage, held back until the payload has
    // passed the "anything valid?" test, so a check (or a payload that fails
    // it) leaves storage as it was.
    const otherModeWrites: (() => void)[] = [];
    let newEvents: DoseEvent[] = [];
    let newWeight: number | undefined = undefined;
    let newBirthYear: number | null | undefined = undefined;
    let newLabs: LabResult[] = [];
    let newTemplates: DoseTemplate[] = [];
    let newPlan: PlanItem[] | undefined = undefined;
    let newPlanAt = 0;
    let newPkParams: PKCustomParams | null | undefined = undefined;
    let newModelSettings: ModelSettings | undefined = undefined;
    let pkMentioned = false;
    let importedOtherMode = false;
    // Which kinds the payload actually speaks about, tracked one by one. A
    // present-but-empty array still means "none"; only an absent key is
    // silence.
    const replaced = { events: false, labResults: false, doseTemplates: false, plan: false };

    // New multi-mode payload: { modes: { transfem: {...}, transmasc: {...} } }
    if (parsed && typeof parsed === 'object' && parsed.modes && typeof parsed.modes === 'object') {
        const modesBlock = parsed.modes as Record<string, any>;
        for (const m of MODE_KEYS) {
            const block = modesBlock[m];
            if (!block || typeof block !== 'object') continue;
            const evs = Array.isArray(block.events) ? sanitizeImportedEvents(block.events) : [];
            const ls = Array.isArray(block.labResults) ? sanitizeImportedLabResults(block.labResults) : [];
            const tmps = Array.isArray(block.doseTemplates) ? sanitizeImportedTemplates(block.doseTemplates) : [];

            // A present array with entries that fail sanitization is not the
            // same as an explicitly empty array. Treating a dropped record as
            // empty would tombstone existing records for that category, so
            // refuse the whole import before anything is written.
            if (
                (Array.isArray(block.events) && block.events.length !== evs.length) ||
                (Array.isArray(block.labResults) && block.labResults.length !== ls.length) ||
                (Array.isArray(block.doseTemplates) && block.doseTemplates.length !== tmps.length)
            ) {
                throw new Error('No valid entries');
            }

            if (m === mode) {
                if (Array.isArray(block.events)) {
                    newEvents = evs;
                    replaced.events = true;
                }
                if (Array.isArray(block.labResults)) {
                    newLabs = ls;
                    replaced.labResults = true;
                }
                if (Array.isArray(block.doseTemplates)) {
                    newTemplates = tmps;
                    replaced.doseTemplates = true;
                }
                if (Array.isArray(block.plan)) {
                    newPlan = normalizeImportedPlan(block.plan, `${m} plan`);
                    newPlanAt = stampOf(block.planUpdatedAt);
                    replaced.plan = true;
                }
            } else {
                // Write the other mode's data straight to storage.
                if (Array.isArray(block.events)) {
                    otherModeWrites.push(() => {
                        reconcileReplacementInStorage(
                            storage,
                            owner,
                            m,
                            'events',
                            readRecords<DoseEvent>(storage, owner, m, 'events'),
                            evs,
                            clock(),
                        );
                        storage.setItem(modeKeyFor(owner, m, 'events'), JSON.stringify(evs));
                    });
                    importedOtherMode = true;
                }
                if (Array.isArray(block.labResults)) {
                    otherModeWrites.push(() => {
                        reconcileReplacementInStorage(
                            storage,
                            owner,
                            m,
                            'labResults',
                            readRecords<LabResult>(storage, owner, m, 'lab-results'),
                            ls,
                            clock(),
                        );
                        storage.setItem(modeKeyFor(owner, m, 'lab-results'), JSON.stringify(ls));
                    });
                    importedOtherMode = true;
                }
                if (Array.isArray(block.doseTemplates)) {
                    otherModeWrites.push(() => {
                        reconcileReplacementInStorage(
                            storage,
                            owner,
                            m,
                            'doseTemplates',
                            readRecords<DoseTemplate>(storage, owner, m, 'dose-templates'),
                            tmps,
                            clock(),
                        );
                        storage.setItem(modeKeyFor(owner, m, 'dose-templates'), JSON.stringify(tmps));
                    });
                    importedOtherMode = true;
                }
                if (Array.isArray(block.plan)) {
                    const plan = normalizeImportedPlan(block.plan, `${m} plan`);
                    const at = stampOf(block.planUpdatedAt);
                    otherModeWrites.push(() => writePlan(storage, owner, m, plan, at, clock()));
                    importedOtherMode = true;
                }
            }
        }
        newWeight = clampImportedWeight(parsed.weight);
        if (isPlausibleBirthYear(parsed.birthYear)) newBirthYear = parsed.birthYear;
        else if (parsed.birthYear === null) newBirthYear = null;
        if ('pkParams' in parsed) {
            pkMentioned = true;
            newPkParams = requirePkParams(parsed.pkParams, 'PK parameters');
        }
        if (parsed.modelSettings !== undefined) {
            newModelSettings = requireModelSettings(parsed.modelSettings, 'model settings');
        }
        if (parsed.plan !== undefined && !replaced.plan) {
            newPlan = normalizeImportedPlan(parsed.plan, 'plan');
            newPlanAt = stampOf(parsed.planUpdatedAt);
            replaced.plan = true;
        }
    } else if (Array.isArray(parsed)) {
        newEvents = sanitizeImportedEvents(parsed);
        if (newEvents.length !== parsed.length) throw new Error('No valid entries');
        replaced.events = true;
    } else if (typeof parsed === 'object' && parsed !== null) {
        if (Array.isArray(parsed.events)) {
            newEvents = sanitizeImportedEvents(parsed.events);
            if (newEvents.length !== parsed.events.length) throw new Error('No valid entries');
            replaced.events = true;
        }
        newWeight = clampImportedWeight(parsed.weight);
        if (isPlausibleBirthYear(parsed.birthYear)) newBirthYear = parsed.birthYear;
        else if (parsed.birthYear === null) newBirthYear = null;
        if (Array.isArray(parsed.labResults)) {
            newLabs = sanitizeImportedLabResults(parsed.labResults);
            if (newLabs.length !== parsed.labResults.length) throw new Error('No valid entries');
            replaced.labResults = true;
        }
        if (Array.isArray(parsed.doseTemplates)) {
            newTemplates = sanitizeImportedTemplates(parsed.doseTemplates);
            if (newTemplates.length !== parsed.doseTemplates.length) throw new Error('No valid entries');
            replaced.doseTemplates = true;
        }
        if (parsed.plan !== undefined) {
            newPlan = normalizeImportedPlan(parsed.plan, 'plan');
            newPlanAt = stampOf(parsed.planUpdatedAt);
            replaced.plan = true;
        }
        if ('pkParams' in parsed) {
            pkMentioned = true;
            newPkParams = requirePkParams(parsed.pkParams, 'PK parameters');
        }
        if (parsed.modelSettings !== undefined) {
            newModelSettings = requireModelSettings(parsed.modelSettings, 'model settings');
        }
    }

    // v1 flat-format safety: if the payload contains items that belong to the
    // *other* HRT mode (T esters / T-unit labs), siphon them into that mode's
    // storage so they don't silently corrupt the active record.
    if (!('modes' in (parsed || {}))) {
        const eventBelongs = (e: DoseEvent) => v1EsterBelongsInMode(e.ester, mode);
        const keepEvs: DoseEvent[] = [];
        const otherEvs: DoseEvent[] = [];
        for (const e of newEvents) (eventBelongs(e) ? keepEvs : otherEvs).push(e);
        if (otherEvs.length) {
            otherModeWrites.push(() => {
                const existing = readRecords<DoseEvent>(storage, owner, otherMode, 'events');
                const existingIds = new Set(existing.map(x => x.id));
                forgetTombstones(
                    storage,
                    owner,
                    otherMode,
                    'events',
                    otherEvs.map(e => e.id),
                    clock(),
                );
                storage.setItem(
                    modeKeyFor(owner, otherMode, 'events'),
                    JSON.stringify([...existing, ...otherEvs.filter(e => !existingIds.has(e.id))]),
                );
            });
            importedOtherMode = true;
            newEvents = keepEvs;
            // A v1 file is single-mode. If every event in it belongs to the
            // other mode, this file says nothing about the active mode's
            // events; do not turn the empty remainder into a delete-all.
            if (!keepEvs.length) replaced.events = false;
        }
        const labBelongs = (l: LabResult) => (mode === 'transmasc' ? isT_LabUnit(l.unit) : !isT_LabUnit(l.unit));
        const keepLs: LabResult[] = [];
        const otherLs: LabResult[] = [];
        for (const l of newLabs) (labBelongs(l) ? keepLs : otherLs).push(l);
        if (otherLs.length) {
            otherModeWrites.push(() => {
                const existing = readRecords<LabResult>(storage, owner, otherMode, 'lab-results');
                const existingIds = new Set(existing.map(l => l.id));
                forgetTombstones(
                    storage,
                    owner,
                    otherMode,
                    'labResults',
                    otherLs.map(l => l.id),
                    clock(),
                );
                storage.setItem(
                    modeKeyFor(owner, otherMode, 'lab-results'),
                    JSON.stringify([...existing, ...otherLs.filter(l => !existingIds.has(l.id))]),
                );
            });
            importedOtherMode = true;
            newLabs = keepLs;
            // Same rule for v1 labs: T-unit records routed elsewhere must not
            // wipe the active mode's E2 lab history.
            if (!keepLs.length) replaced.labResults = false;
        }
    }

    if (
        !importedOtherMode &&
        !newEvents.length &&
        newWeight === undefined &&
        newBirthYear === undefined &&
        !newLabs.length &&
        !newTemplates.length &&
        !replaced.plan &&
        !pkMentioned &&
        newModelSettings === undefined
    )
        throw new Error('No valid entries');
    if (check) return {};

    otherModeWrites.forEach(write => write());

    const result: ProcessImportedDataResult = {};
    // A replace-import states the whole set for each kind it mentions, so
    // anything it drops is a deletion. Recording it is what stops the next
    // sync from pulling the dropped records straight back out of the cloud.
    if (replaced.events) {
        reconcileReplacementInStorage(storage, owner, mode, 'events', active.events, newEvents, clock());
        storage.setItem(modeKeyFor(owner, mode, 'events'), JSON.stringify(newEvents));
        result.events = newEvents;
    }
    if (replaced.labResults) {
        reconcileReplacementInStorage(storage, owner, mode, 'labResults', active.labResults, newLabs, clock());
        storage.setItem(modeKeyFor(owner, mode, 'lab-results'), JSON.stringify(newLabs));
        result.labResults = newLabs;
    }
    if (replaced.doseTemplates) {
        reconcileReplacementInStorage(
            storage,
            owner,
            mode,
            'doseTemplates',
            active.doseTemplates,
            newTemplates,
            clock(),
        );
        storage.setItem(modeKeyFor(owner, mode, 'dose-templates'), JSON.stringify(newTemplates));
        result.doseTemplates = newTemplates;
    }
    if (replaced.plan) {
        const plan = newPlan ?? [];
        writePlan(storage, owner, mode, plan, newPlanAt, clock());
        result.plan = plan;
    }
    if (newWeight !== undefined) {
        const at = stampOf(parsed.weightUpdatedAt);
        writeWeight(storage, owner, newWeight, at, clock());
        result.weight = newWeight;
    }
    if (newBirthYear !== undefined) {
        const at = stampOf(parsed.birthYearUpdatedAt);
        writeBirthYear(storage, owner, newBirthYear, at, clock());
        result.birthYear = newBirthYear;
    }
    if (pkMentioned) {
        const at = stampOf(parsed.pkParamsUpdatedAt);
        writePkParams(storage, owner, newPkParams ?? null, at, clock());
        result.pkParams = newPkParams ?? null;
    }
    if (newModelSettings !== undefined) {
        const at = stampOf(parsed.modelSettingsUpdatedAt);
        writeModelSettings(storage, owner, newModelSettings, at, clock());
        result.modelSettings = newModelSettings;
    }
    storage.commit();
    return result;
}

/**
 * Merge-style import. Unions by id and never replaces an existing record. The
 * other mode is written through storage; the active mode's new records are
 * returned for the caller to append to React state, matching the hook's
 * original split.
 */
export function mergeImportedDataToStorage(
    parsed: any,
    context: ImportStorageContext,
    { now }: { now?: number } = {},
): MergeImportedDataResult {
    validateImportedPayload(parsed);
    const { storage: baseStorage, owner, mode, active } = context;
    const storage = new BufferedStorage(baseStorage);
    const clock = () => now ?? Date.now();
    const otherMode = otherModeFor(mode);
    let incomingEvents: DoseEvent[] = [];
    let incomingWeight: number | undefined = undefined;
    let incomingBirthYear: number | null | undefined = undefined;
    let incomingLabs: LabResult[] = [];
    let incomingTemplates: DoseTemplate[] = [];
    let incomingPlan: PlanItem[] | undefined = undefined;
    let incomingPlanAt = 0;
    let incomingPkParams: PKCustomParams | null | undefined = undefined;
    let incomingModelSettings: ModelSettings | undefined = undefined;
    let pkMentioned = false;
    let birthYearMentioned = false;
    let mergedOther = 0;

    if (parsed && typeof parsed === 'object' && parsed.modes && typeof parsed.modes === 'object') {
        const modesBlock = parsed.modes as Record<string, any>;
        for (const m of MODE_KEYS) {
            const block = modesBlock[m];
            if (!block || typeof block !== 'object') continue;
            const evs = Array.isArray(block.events) ? sanitizeImportedEvents(block.events) : [];
            const ls = Array.isArray(block.labResults) ? sanitizeImportedLabResults(block.labResults) : [];
            const tmps = Array.isArray(block.doseTemplates) ? sanitizeImportedTemplates(block.doseTemplates) : [];
            if (m === mode) {
                incomingEvents = evs;
                incomingLabs = ls;
                incomingTemplates = tmps;
                if (Array.isArray(block.plan)) {
                    incomingPlan = normalizeImportedPlan(block.plan, `${m} plan`);
                    incomingPlanAt = stampOf(block.planUpdatedAt);
                }
            } else {
                // Merge into the other mode's storage directly. The historical
                // order was: compute all three id sets, clear all three kinds'
                // tombstones, then write the kinds that gained records.
                const existingEvs = readRecords<DoseEvent>(storage, owner, m, 'events');
                const existingLs = readRecords<LabResult>(storage, owner, m, 'lab-results');
                const existingTmps = readRecords<DoseTemplate>(storage, owner, m, 'dose-templates');
                const evIds = new Set(existingEvs.map(e => e.id));
                const lsIds = new Set(existingLs.map(l => l.id));
                const tmpIds = new Set(existingTmps.map(tm => tm.id));
                const newEvs = evs.filter(e => !evIds.has(e.id));
                const newLs = ls.filter(l => !lsIds.has(l.id));
                const newTmps = tmps.filter(tm => !tmpIds.has(tm.id));
                // An explicit merge is the user asking for these records
                // back, so any tombstone standing in the way goes.
                forgetTombstones(
                    storage,
                    owner,
                    m,
                    'events',
                    evs.map(e => e.id),
                    clock(),
                );
                forgetTombstones(
                    storage,
                    owner,
                    m,
                    'labResults',
                    ls.map(l => l.id),
                    clock(),
                );
                forgetTombstones(
                    storage,
                    owner,
                    m,
                    'doseTemplates',
                    tmps.map(tm => tm.id),
                    clock(),
                );
                if (newEvs.length)
                    storage.setItem(modeKeyFor(owner, m, 'events'), JSON.stringify([...existingEvs, ...newEvs]));
                if (newLs.length)
                    storage.setItem(modeKeyFor(owner, m, 'lab-results'), JSON.stringify([...existingLs, ...newLs]));
                if (newTmps.length)
                    storage.setItem(
                        modeKeyFor(owner, m, 'dose-templates'),
                        JSON.stringify([...existingTmps, ...newTmps]),
                    );
                if (Array.isArray(block.plan)) {
                    const plan = normalizeImportedPlan(block.plan, `${m} plan`);
                    const at = stampOf(block.planUpdatedAt);
                    mergePlan(storage, owner, m, plan, at, clock());
                }
                // Templates are restored, but historically were not counted in
                // the merge total. Preserve that reporting behavior.
                mergedOther += newEvs.length + newLs.length;
            }
        }
        // No finite/upper-bound checks here: the historical merge path accepted
        // any positive numeric weight. Preserved deliberately.
        if (typeof parsed.weight === 'number' && parsed.weight > 0) incomingWeight = parsed.weight;
        if ('birthYear' in parsed) {
            birthYearMentioned = true;
            if (isPlausibleBirthYear(parsed.birthYear)) incomingBirthYear = parsed.birthYear;
            else if (parsed.birthYear === null) incomingBirthYear = null;
        }
        if ('pkParams' in parsed) {
            pkMentioned = true;
            incomingPkParams = requirePkParams(parsed.pkParams, 'PK parameters');
        }
        if (parsed.modelSettings !== undefined) {
            incomingModelSettings = requireModelSettings(parsed.modelSettings, 'model settings');
        }
        if (parsed.plan !== undefined && incomingPlan === undefined) {
            incomingPlan = normalizeImportedPlan(parsed.plan, 'plan');
            incomingPlanAt = stampOf(parsed.planUpdatedAt);
        }
    } else if (Array.isArray(parsed)) {
        incomingEvents = sanitizeImportedEvents(parsed);
    } else if (typeof parsed === 'object' && parsed !== null) {
        if (Array.isArray(parsed.events)) incomingEvents = sanitizeImportedEvents(parsed.events);
        if (typeof parsed.weight === 'number' && parsed.weight > 0) incomingWeight = parsed.weight;
        if ('birthYear' in parsed) {
            birthYearMentioned = true;
            if (isPlausibleBirthYear(parsed.birthYear)) incomingBirthYear = parsed.birthYear;
            else if (parsed.birthYear === null) incomingBirthYear = null;
        }
        if (Array.isArray(parsed.labResults)) incomingLabs = sanitizeImportedLabResults(parsed.labResults);
        if (Array.isArray(parsed.doseTemplates)) incomingTemplates = sanitizeImportedTemplates(parsed.doseTemplates);
        if (parsed.plan !== undefined) {
            incomingPlan = normalizeImportedPlan(parsed.plan, 'plan');
            incomingPlanAt = stampOf(parsed.planUpdatedAt);
        }
        if ('pkParams' in parsed) {
            pkMentioned = true;
            incomingPkParams = requirePkParams(parsed.pkParams, 'PK parameters');
        }
        if (parsed.modelSettings !== undefined) {
            incomingModelSettings = requireModelSettings(parsed.modelSettings, 'model settings');
        }
    }

    // v1 flat-format safety (merge): siphon wrong-mode events *and labs* into
    // the other mode's store so a transfem backup merged from transmasc mode
    // doesn't contaminate the transmasc record.
    if (!('modes' in (parsed || {}))) {
        const eventBelongs = (e: DoseEvent) => v1EsterBelongsInMode(e.ester, mode);
        const keepEvs: DoseEvent[] = [];
        const otherEvs: DoseEvent[] = [];
        for (const e of incomingEvents) (eventBelongs(e) ? keepEvs : otherEvs).push(e);
        if (otherEvs.length) {
            mergedOther += appendOtherModeRecords(storage, owner, otherMode, 'events', 'events', otherEvs, clock());
            incomingEvents = keepEvs;
        }
        const labBelongs = (l: LabResult) => (mode === 'transmasc' ? isT_LabUnit(l.unit) : !isT_LabUnit(l.unit));
        const keepLs: LabResult[] = [];
        const otherLs: LabResult[] = [];
        for (const l of incomingLabs) (labBelongs(l) ? keepLs : otherLs).push(l);
        if (otherLs.length) {
            mergedOther += appendOtherModeRecords(
                storage,
                owner,
                otherMode,
                'labResults',
                'lab-results',
                otherLs,
                clock(),
            );
            incomingLabs = keepLs;
        }
    }

    if (
        !mergedOther &&
        !incomingEvents.length &&
        incomingWeight === undefined &&
        !birthYearMentioned &&
        !incomingLabs.length &&
        !incomingTemplates.length &&
        incomingPlan === undefined &&
        !pkMentioned &&
        incomingModelSettings === undefined
    )
        throw new Error('No valid entries');

    const result: MergeImportedDataResult = {
        events: [],
        labResults: [],
        doseTemplates: [],
        mergedCount: mergedOther,
    };

    if (incomingEvents.length > 0) {
        const existingIds = new Set(active.events.map(e => e.id));
        const newOnes = incomingEvents.filter(e => !existingIds.has(e.id));
        result.mergedCount += newOnes.length;
        forgetTombstones(
            storage,
            owner,
            mode,
            'events',
            incomingEvents.map(e => e.id),
            clock(),
        );
        result.events = newOnes;
    }

    const weightAt = stampOf(parsed.weightUpdatedAt);
    if (incomingWeight !== undefined && mergeWeight(storage, owner, incomingWeight, weightAt, active.weight, clock())) {
        result.weight = incomingWeight;
    }
    if (
        birthYearMentioned &&
        incomingBirthYear !== undefined &&
        mergeBirthYear(storage, owner, incomingBirthYear, stampOf(parsed.birthYearUpdatedAt), clock())
    ) {
        result.birthYear = incomingBirthYear;
    }
    if (pkMentioned && incomingPkParams !== undefined) {
        if (mergePkParams(storage, owner, incomingPkParams, stampOf(parsed.pkParamsUpdatedAt), clock())) {
            result.pkParams = incomingPkParams;
        }
    }
    if (incomingModelSettings !== undefined) {
        if (
            mergeModelSettings(storage, owner, incomingModelSettings, stampOf(parsed.modelSettingsUpdatedAt), clock())
        ) {
            result.modelSettings = incomingModelSettings;
        }
    }
    if (incomingPlan !== undefined) {
        if (mergePlan(storage, owner, mode, incomingPlan, incomingPlanAt, clock())) {
            result.plan = incomingPlan;
        }
    }

    if (incomingLabs.length > 0) {
        const existingIds = new Set(active.labResults.map(r => r.id));
        const newOnes = incomingLabs.filter(r => !existingIds.has(r.id));
        result.mergedCount += newOnes.length;
        forgetTombstones(
            storage,
            owner,
            mode,
            'labResults',
            incomingLabs.map(r => r.id),
            clock(),
        );
        result.labResults = newOnes;
    }

    if (incomingTemplates.length > 0) {
        const existingIds = new Set(active.doseTemplates.map(t => t.id));
        const newOnes = incomingTemplates.filter(t => !existingIds.has(t.id));
        result.mergedCount += newOnes.length;
        forgetTombstones(
            storage,
            owner,
            mode,
            'doseTemplates',
            incomingTemplates.map(t => t.id),
            clock(),
        );
        result.doseTemplates = newOnes;
    }

    // Persist the active mode inside the same transaction too. React still
    // receives the new records above and will reconcile its state afterwards;
    // writing here means a quota failure cannot leave the other mode or the
    // tombstones committed without the records they describe.
    const tombstones = readTombstonesFromStorage(storage, owner, mode);
    if (incomingEvents.length > 0) {
        readMergeAndWriteRecords(
            storage,
            modeKeyFor(owner, mode, 'events'),
            [...active.events, ...result.events],
            new Set(Object.keys(tombstones.events)),
        );
    }
    if (incomingLabs.length > 0) {
        readMergeAndWriteRecords(
            storage,
            modeKeyFor(owner, mode, 'lab-results'),
            [...active.labResults, ...result.labResults],
            new Set(Object.keys(tombstones.labResults)),
        );
    }
    if (incomingTemplates.length > 0) {
        readMergeAndWriteRecords(
            storage,
            modeKeyFor(owner, mode, 'dose-templates'),
            [...active.doseTemplates, ...result.doseTemplates],
            new Set(Object.keys(tombstones.doseTemplates)),
        );
    }

    storage.commit();
    return result;
}
