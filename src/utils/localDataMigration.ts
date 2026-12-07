import {
    AppliedSyncedState,
    QuickDose,
    StorageLike,
    applySyncedStateToStorage,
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
} from './backupState';
import { normalizeSupply, type Supply } from './regimen';
import { emptySyncState, emptyTombstones, MODE_KEYS, type ModeKey, type SyncState } from './sync/types';
import { mergeSyncStates } from './sync/merge';
import { isPlausibleBirthYear, isPlausibleBodyWeightKG, sanitizePKParams } from '../../logic';

const LOCAL_OWNER = 'local';
const DEFAULT_WEIGHT_KG = 70;

/** What a signed-out browser profile holds, in the terms the account page shows. */
export interface LocalDataSummary {
    events: number;
    labResults: number;
    doseTemplates: number;
    quickDoses: number;
    supplies: number;
    plan: number;
    /** Records plus scalar settings; what the import prompt counts. */
    totalItems: number;
    hasWeight: boolean;
    hasBirthYear: boolean;
    hasPkParams: boolean;
    hasModelSettings: boolean;
    hasAnything: boolean;
    /** Epoch ms of the earliest/latest dose, for an optional date range. */
    firstEventAt: number | null;
    lastEventAt: number | null;
}

export interface LocalImportAdded {
    events: number;
    labResults: number;
    doseTemplates: number;
    quickDoses: number;
    supplies: number;
    plan: number;
    weight: boolean;
    birthYear: boolean;
    pkParams: boolean;
    modelSettings: boolean;
}

export interface LocalImportResult {
    /** The merged state as written to the account's storage. */
    applied: AppliedSyncedState;
    /** The active mode's local-only lists, already merged into the account. */
    quickDoses: QuickDose[];
    supplies: Supply[];
    added: LocalImportAdded;
    totalAdded: number;
    summary: LocalDataSummary;
}

const safeRead = <T>(read: (raw: unknown) => T[], raw: unknown): T[] => {
    try {
        return read(raw);
    } catch {
        return [];
    }
};

const readQuickDoses = (storage: StorageLike, owner: string, mode: ModeKey): QuickDose[] => {
    const raw = loadJSONFromStorage<unknown>(storage, modeKeyFor(owner, mode, 'quick-doses'), []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(
        (item): item is QuickDose =>
            !!item &&
            typeof item === 'object' &&
            typeof (item as QuickDose).id === 'string' &&
            (item as QuickDose).id.length > 0,
    );
};

const readSupplies = (storage: StorageLike, owner: string, mode: ModeKey): Supply[] => {
    const raw = loadJSONFromStorage<unknown[]>(storage, modeKeyFor(owner, mode, 'supplies'), []);
    if (!Array.isArray(raw)) return [];
    return raw.map(normalizeSupply).filter((item): item is Supply => item !== null);
};

/** Read one owner's health data into the same shape cloud sync uses. */
export const buildSyncStateFromStorage = (storage: StorageLike, owner: string): SyncState => {
    const state = emptySyncState();

    for (const mode of MODE_KEYS) {
        const block = state.modes[mode];
        block.events = safeRead(
            sanitizeImportedEvents,
            loadJSONFromStorage<unknown>(storage, modeKeyFor(owner, mode, 'events'), []),
        );
        block.labResults = safeRead(
            sanitizeImportedLabResults,
            loadJSONFromStorage<unknown>(storage, modeKeyFor(owner, mode, 'lab-results'), []),
        );
        block.doseTemplates = safeRead(
            sanitizeImportedTemplates,
            loadJSONFromStorage<unknown>(storage, modeKeyFor(owner, mode, 'dose-templates'), []),
        );
        block.deletions = readTombstonesFromStorage(storage, owner, mode);

        const plan = readPlanFromStorage(storage, owner, mode);
        if (plan !== undefined) {
            block.plan = plan;
            block.planUpdatedAt = readPlanStamp(storage, owner, mode);
        }
    }

    const weightRaw = storage.getItem(nsFor(owner, 'weight'));
    if (weightRaw !== null) {
        const weight = Number(weightRaw);
        if (isPlausibleBodyWeightKG(weight)) {
            state.weight = weight;
            state.weightUpdatedAt = Number(storage.getItem(nsFor(owner, 'weight-at'))) || 0;
        }
    }

    const birthRaw = storage.getItem(nsFor(owner, 'birth-year'));
    const birthAt = Number(storage.getItem(nsFor(owner, 'birth-year-at'))) || 0;
    if (birthRaw !== null || birthAt > 0) {
        const birth = birthRaw === null ? null : Number(birthRaw);
        state.birthYear = birth !== null && isPlausibleBirthYear(birth) ? birth : null;
        state.birthYearUpdatedAt = birthAt || (birthRaw !== null ? 1 : 0);
    }

    const pkRaw = storage.getItem(nsFor(owner, 'pk-params'));
    const pkAt = Number(storage.getItem(nsFor(owner, 'pk-params-at'))) || 0;
    if (pkRaw !== null || pkAt > 0) {
        if (pkRaw === null) {
            state.pkParams = null;
        } else {
            try {
                state.pkParams = sanitizePKParams(JSON.parse(pkRaw));
            } catch {
                state.pkParams = null;
            }
        }
        state.pkParamsUpdatedAt = pkAt || (pkRaw !== null ? 1 : 0);
    }

    const model = readModelSettingsFromStorage(storage, owner);
    if (model) {
        state.modelSettings = model.value;
        state.modelSettingsUpdatedAt = model.at;
    }

    return state;
};

/** Count what is saved in the signed-out namespace without changing it. */
export const summarizeLocalData = (storage: StorageLike): LocalDataSummary => {
    let events = 0;
    let labResults = 0;
    let doseTemplates = 0;
    let quickDoses = 0;
    let supplies = 0;
    let plan = 0;
    let firstEventH = Infinity;
    let lastEventH = -Infinity;

    for (const mode of MODE_KEYS) {
        const modeEvents = safeRead(
            sanitizeImportedEvents,
            loadJSONFromStorage<unknown>(storage, modeKeyFor(LOCAL_OWNER, mode, 'events'), []),
        );
        events += modeEvents.length;
        for (const event of modeEvents) {
            if (Number.isFinite(event.timeH)) {
                firstEventH = Math.min(firstEventH, event.timeH);
                lastEventH = Math.max(lastEventH, event.timeH);
            }
        }
        labResults += safeRead(
            sanitizeImportedLabResults,
            loadJSONFromStorage<unknown>(storage, modeKeyFor(LOCAL_OWNER, mode, 'lab-results'), []),
        ).length;
        doseTemplates += safeRead(
            sanitizeImportedTemplates,
            loadJSONFromStorage<unknown>(storage, modeKeyFor(LOCAL_OWNER, mode, 'dose-templates'), []),
        ).length;
        quickDoses += readQuickDoses(storage, LOCAL_OWNER, mode).length;
        supplies += readSupplies(storage, LOCAL_OWNER, mode).length;
        plan += (readPlanFromStorage(storage, LOCAL_OWNER, mode) ?? []).length;
    }

    const weightRaw = storage.getItem(nsFor(LOCAL_OWNER, 'weight'));
    const weightAt = Number(storage.getItem(nsFor(LOCAL_OWNER, 'weight-at'))) || 0;
    const weight = weightRaw === null ? null : Number(weightRaw);
    const hasWeight =
        weight !== null && isPlausibleBodyWeightKG(weight) && (weightAt > 1 || weight !== DEFAULT_WEIGHT_KG);

    const birthRaw = storage.getItem(nsFor(LOCAL_OWNER, 'birth-year'));
    const birth = birthRaw === null ? null : Number(birthRaw);
    const hasBirthYear = birth !== null && isPlausibleBirthYear(birth);

    const pkRaw = storage.getItem(nsFor(LOCAL_OWNER, 'pk-params'));
    let hasPkParams = false;
    if (pkRaw !== null) {
        try {
            hasPkParams = sanitizePKParams(JSON.parse(pkRaw)) !== null;
        } catch {
            hasPkParams = false;
        }
    }

    const hasModelSettings = readModelSettingsFromStorage(storage, LOCAL_OWNER) !== undefined;

    const totalItems =
        events +
        labResults +
        doseTemplates +
        quickDoses +
        supplies +
        plan +
        Number(hasWeight) +
        Number(hasBirthYear) +
        Number(hasPkParams) +
        Number(hasModelSettings);

    return {
        events,
        labResults,
        doseTemplates,
        quickDoses,
        supplies,
        plan,
        totalItems,
        hasWeight,
        hasBirthYear,
        hasPkParams,
        hasModelSettings,
        hasAnything: totalItems > 0,
        firstEventAt: Number.isFinite(firstEventH) ? firstEventH * 3600000 : null,
        lastEventAt: Number.isFinite(lastEventH) ? lastEventH * 3600000 : null,
    };
};

const idsOf = (rows: Array<{ id?: string }>): Set<string> =>
    new Set(rows.map(row => row.id).filter((id): id is string => typeof id === 'string' && id.length > 0));

const withoutIds = <T extends { id?: string }>(rows: T[], blocked: Set<string>): T[] =>
    rows.filter(row => !row.id || !blocked.has(row.id));

const mergeById = <T extends { id: string }>(account: T[], local: T[]): { merged: T[]; added: number } => {
    const known = idsOf(account);
    const merged = [...account];
    let added = 0;
    for (const item of local) {
        if (known.has(item.id)) continue;
        known.add(item.id);
        merged.push(item);
        added++;
    }
    return { merged, added };
};

/**
 * Merge the signed-out namespace into an account without ever moving or
 * deleting the signed-out copy. This is deliberately an explicit, user-driven
 * operation: silently adopting signed-out rows into a new account would leak
 * one person's dose history to the next person on a shared device.
 *
 * The account wins every conflict. Anonymous tombstones are not imported, so a
 * deletion made while signed out cannot erase an account record with the same
 * id. Returns null when the device has nothing to offer.
 */
export const mergeLocalDataIntoAccount = (
    storage: StorageLike,
    accountOwner: string,
    activeMode: ModeKey,
): LocalImportResult | null => {
    const summary = summarizeLocalData(storage);
    if (!summary.hasAnything) return null;

    const account = buildSyncStateFromStorage(storage, accountOwner);
    const local = buildSyncStateFromStorage(storage, LOCAL_OWNER);
    const now = Date.now();

    for (const mode of MODE_KEYS) {
        const accountBlock = account.modes[mode];
        const localBlock = local.modes[mode];

        // The signed-out deletion log belongs to the signed-out profile only.
        // Drop rows it already covers before discarding the log itself: a
        // tombstoned signed-out row must not come back through the merge.
        const localDeleted = localBlock.deletions;
        localBlock.events = localBlock.events.filter(row => !localDeleted.events[row.id]);
        localBlock.labResults = localBlock.labResults.filter(row => !localDeleted.labResults[row.id]);
        localBlock.doseTemplates = localBlock.doseTemplates.filter(row => !localDeleted.doseTemplates[row.id]);
        localBlock.deletions = emptyTombstones();

        const accountEvents = idsOf(accountBlock.events);
        const accountLabs = idsOf(accountBlock.labResults);
        const accountTemplates = idsOf(accountBlock.doseTemplates);
        localBlock.events = withoutIds(localBlock.events, accountEvents);
        localBlock.labResults = withoutIds(localBlock.labResults, accountLabs);
        localBlock.doseTemplates = withoutIds(localBlock.doseTemplates, accountTemplates);

        const accountPlanDefined =
            accountBlock.plan !== undefined &&
            ((accountBlock.plan?.length ?? 0) > 0 || (accountBlock.planUpdatedAt ?? 0) > 1);
        if (accountPlanDefined || !localBlock.plan || localBlock.plan.length === 0) {
            delete localBlock.plan;
            delete localBlock.planUpdatedAt;
        } else if (!localBlock.planUpdatedAt) {
            localBlock.planUpdatedAt = now;
        }
    }

    // A default 70 kg weight written on first load is not a user choice. It
    // must not beat a signed-out weight the person actually entered.
    const accountWeightDefined =
        account.weight !== undefined && (account.weightUpdatedAt > 1 || account.weight !== DEFAULT_WEIGHT_KG);
    if (!accountWeightDefined) {
        delete account.weight;
        account.weightUpdatedAt = 0;
    }
    if (local.weight === undefined || (!(local.weightUpdatedAt > 1) && local.weight === DEFAULT_WEIGHT_KG)) {
        delete local.weight;
        local.weightUpdatedAt = 0;
    } else if (!local.weightUpdatedAt) {
        local.weightUpdatedAt = now;
    }

    const accountBirthDefined =
        account.birthYear !== undefined && (account.birthYearUpdatedAt > 1 || account.birthYear !== null);
    if (!accountBirthDefined) {
        delete account.birthYear;
        account.birthYearUpdatedAt = 0;
    }
    if (!accountBirthDefined && local.birthYear !== null && local.birthYear !== undefined) {
        if (!local.birthYearUpdatedAt) local.birthYearUpdatedAt = now;
    } else {
        delete local.birthYear;
        local.birthYearUpdatedAt = 0;
    }

    const accountHasPk = account.pkParams !== undefined && (account.pkParamsUpdatedAt > 1 || account.pkParams !== null);
    if (!accountHasPk) {
        delete account.pkParams;
        account.pkParamsUpdatedAt = 0;
    }
    if (!accountHasPk && local.pkParams !== null && local.pkParams !== undefined) {
        if (!local.pkParamsUpdatedAt) local.pkParamsUpdatedAt = now;
    } else {
        delete local.pkParams;
        local.pkParamsUpdatedAt = 0;
    }

    if (account.modelSettings !== undefined) {
        delete local.modelSettings;
        local.modelSettingsUpdatedAt = 0;
    } else if (local.modelSettings !== undefined && !local.modelSettingsUpdatedAt) {
        local.modelSettingsUpdatedAt = now;
    }

    const merged = mergeSyncStates(account, local);
    const applied = applySyncedStateToStorage(storage, accountOwner, activeMode, merged.merged);

    let quickDoseAdded = 0;
    let supplyAdded = 0;
    let activeQuickDoses: QuickDose[] = [];
    let activeSupplies: Supply[] = [];
    for (const mode of MODE_KEYS) {
        const quick = mergeById(
            readQuickDoses(storage, accountOwner, mode),
            readQuickDoses(storage, LOCAL_OWNER, mode),
        );
        const supplies = mergeById(readSupplies(storage, accountOwner, mode), readSupplies(storage, LOCAL_OWNER, mode));
        storage.setItem(modeKeyFor(accountOwner, mode, 'quick-doses'), JSON.stringify(quick.merged));
        storage.setItem(modeKeyFor(accountOwner, mode, 'supplies'), JSON.stringify(supplies.merged));
        quickDoseAdded += quick.added;
        supplyAdded += supplies.added;
        if (mode === activeMode) {
            activeQuickDoses = quick.merged;
            activeSupplies = supplies.merged;
        }
    }

    let planAdded = 0;
    for (const mode of MODE_KEYS) {
        const accountPlanItems = account.modes[mode].plan?.length ?? 0;
        const mergedPlanItems = merged.merged.modes[mode].plan?.length ?? 0;
        planAdded += Math.max(0, mergedPlanItems - accountPlanItems);
    }

    const added: LocalImportAdded = {
        events: 0,
        labResults: 0,
        doseTemplates: 0,
        quickDoses: quickDoseAdded,
        supplies: supplyAdded,
        plan: planAdded,
        weight: merged.merged.weight !== undefined && !accountWeightDefined,
        birthYear: merged.merged.birthYear != null && !accountBirthDefined,
        pkParams: merged.merged.pkParams != null && !accountHasPk,
        modelSettings: merged.merged.modelSettings !== undefined && account.modelSettings === undefined,
    };
    // Count what actually landed in the merged state (a signed-out record
    // covered by an account tombstone is not "added" any more).
    for (const mode of MODE_KEYS) {
        const kinds = ['events', 'labResults', 'doseTemplates'] as const;
        for (const kind of kinds) {
            const accountIds = idsOf(account.modes[mode][kind]);
            const localIds = idsOf(local.modes[mode][kind]);
            for (const record of merged.merged.modes[mode][kind]) {
                if (record?.id && localIds.has(record.id) && !accountIds.has(record.id)) added[kind]++;
            }
        }
    }

    const totalAdded =
        added.events +
        added.labResults +
        added.doseTemplates +
        added.plan +
        added.quickDoses +
        added.supplies +
        Number(added.weight) +
        Number(added.birthYear) +
        Number(added.pkParams) +
        Number(added.modelSettings);

    return {
        applied,
        quickDoses: activeQuickDoses,
        supplies: activeSupplies,
        added,
        totalAdded,
        summary,
    };
};
