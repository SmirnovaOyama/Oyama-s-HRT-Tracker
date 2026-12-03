import { MODE_SUFFIXES, SHARED_SUFFIXES, type StorageLike } from './backupState';
import { buildSyncStateFromStorage, summarizeLocalData, type LocalDataSummary } from './localDataMigration';
import { MODE_KEYS } from './sync/types';
import { RECOVERY_SNAPSHOT_KEY } from './storageRecovery';

/** Storage surfaces that can enumerate their own keys, as `localStorage` can. */
export interface EnumerableStorage extends StorageLike {
    readonly length: number;
    key(index: number): string | null;
}

/** One account namespace as seen from this device. */
export interface AccountStorageSummary {
    owner: string;
    keyCount: number;
    events: number;
    labResults: number;
    doseTemplates: number;
    plan: number;
}

/** A read-only snapshot of the health data this browser profile holds. */
export interface StorageDiagnostics {
    generatedAt: string;
    local: LocalDataSummary;
    currentAccount: AccountStorageSummary | null;
    otherAccounts: AccountStorageSummary[];
    keys: string[];
}

/**
 * The health-data suffixes. App preferences such as `hrt-lang` and encryption
 * material are deliberately not part of this namespace.
 */
const HEALTH_SUFFIXES: readonly string[] = [...MODE_SUFFIXES, ...SHARED_SUFFIXES, 'cpa-plan', 'recovery-snapshots'];

/** Account namespaces also carry the one-time local-import prompt marker. */
const ACCOUNT_SUFFIXES: readonly string[] = [...HEALTH_SUFFIXES, 'local-import-prompted'];

const ACCOUNT_PREFIX = 'hrt-u';

const ownerFromAccountKey = (key: string): string | null => {
    if (!key.startsWith(ACCOUNT_PREFIX)) return null;
    const rest = key.slice(ACCOUNT_PREFIX.length);
    for (const suffix of ACCOUNT_SUFFIXES) {
        for (const modePrefix of ['masc-', '']) {
            const tail = `-${modePrefix}${suffix}`;
            if (!rest.endsWith(tail)) continue;
            const owner = rest.slice(0, -tail.length);
            return owner.length > 0 ? owner : null;
        }
    }
    return null;
};

const isLocalHealthKey = (key: string): boolean => {
    if (!key.startsWith('hrt-') || key.startsWith(ACCOUNT_PREFIX)) return false;
    const rest = key.slice('hrt-'.length);
    return HEALTH_SUFFIXES.some(suffix => rest === suffix || rest === `masc-${suffix}`);
};

const isHealthKey = (key: string): boolean => isLocalHealthKey(key) || ownerFromAccountKey(key) !== null;

/** A raw key belongs to the export only when it is signed-out data or this account's. */
const isInExportScope = (key: string, currentUserId: string | null): boolean => {
    if (isLocalHealthKey(key)) return true;
    const owner = ownerFromAccountKey(key);
    return owner !== null && owner === currentUserId;
};

/**
 * The recovery snapshot is one local key holding raw values for several
 * account namespaces. Filter its map with the same scope rule, so exporting
 * for B cannot carry A's corrupt raw JSON.
 */
const filterRecoverySnapshot = (raw: string | null, currentUserId: string | null): string | null => {
    if (raw === null) return null;
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return JSON.stringify({});
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return JSON.stringify({});
    return JSON.stringify(
        Object.fromEntries(
            Object.entries(parsed as Record<string, unknown>).filter(([key]) => isInExportScope(key, currentUserId)),
        ),
    );
};

/** Every health-data key in this browser profile, sorted for stable output. */
export const listHrtKeys = (storage: EnumerableStorage): string[] => {
    const keys: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (key !== null && isHealthKey(key)) keys.push(key);
    }
    return keys.sort((a, b) => a.localeCompare(b));
};

const summarizeAccount = (storage: StorageLike, owner: string, keys: string[]): AccountStorageSummary => {
    const state = buildSyncStateFromStorage(storage, owner);
    let events = 0;
    let labResults = 0;
    let doseTemplates = 0;
    let plan = 0;
    for (const mode of MODE_KEYS) {
        const block = state.modes[mode];
        events += block.events.length;
        labResults += block.labResults.length;
        doseTemplates += block.doseTemplates.length;
        plan += block.plan?.length ?? 0;
    }
    return { owner, keyCount: keys.length, events, labResults, doseTemplates, plan };
};

/**
 * Read the signed-out namespace and every recognized account namespace. This
 * never writes to storage, so it is safe to open while a person is trying to
 * recover records.
 */
export const collectStorageDiagnostics = (
    storage: EnumerableStorage,
    currentUserId?: string | null,
): StorageDiagnostics => {
    const keys = listHrtKeys(storage);
    const accountKeys = new Map<string, string[]>();
    for (const key of keys) {
        const owner = ownerFromAccountKey(key);
        if (owner === null) continue;
        const existing = accountKeys.get(owner);
        if (existing) existing.push(key);
        else accountKeys.set(owner, [key]);
    }

    const accounts = [...accountKeys.entries()]
        .map(([owner, ownerKeys]) => summarizeAccount(storage, owner, ownerKeys))
        .sort((a, b) => a.owner.localeCompare(b.owner));

    const currentAccount = currentUserId ? (accounts.find(account => account.owner === currentUserId) ?? null) : null;

    return {
        generatedAt: new Date().toISOString(),
        local: summarizeLocalData(storage),
        currentAccount,
        otherAccounts: accounts.filter(account => account.owner !== currentUserId),
        keys,
    };
};

export interface StorageDiagnosticsExportMeta {
    origin: string;
    userAgent: string;
}

/**
 * Build the downloadable JSON. Only health keys are included, and the values
 * stay as they are in localStorage: this is a recovery snapshot, not a
 * re-encrypted backup.
 */
export const buildStorageDiagnosticsExport = (
    storage: EnumerableStorage,
    currentUserId: string | null,
    meta: StorageDiagnosticsExportMeta,
): string => {
    const diagnostics = collectStorageDiagnostics(storage, currentUserId);
    const keys = diagnostics.keys.filter(key => isInExportScope(key, currentUserId));
    const entries = keys.map(key => ({
        key,
        value:
            key === RECOVERY_SNAPSHOT_KEY
                ? filterRecoverySnapshot(storage.getItem(key), currentUserId)
                : storage.getItem(key),
    }));
    return JSON.stringify(
        {
            meta: {
                kind: 'hrt-storage-diagnostics',
                version: 1,
                generatedAt: diagnostics.generatedAt,
                origin: meta.origin,
                userAgent: meta.userAgent,
                currentUserId,
            },
            // Counts for other namespaces are deliberately left out of the
            // downloadable file; the in-app view still shows them.
            diagnostics: { ...diagnostics, keys, otherAccounts: [] },
            entries,
        },
        null,
        2,
    );
};
