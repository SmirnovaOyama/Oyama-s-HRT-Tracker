/**
 * The download offered now that the hosted site is closed: the same
 * complete backup file Settings exports, built straight from storage because
 * the app's data layer is not running, with the account's cloud backup merged
 * in. Nothing here writes to the browser's storage or to the cloud.
 */
import { deriveCloudKey, normalizeCalibrationMethod, sanitizePKParams, isPlausibleBirthYear } from '../domain';
import type { DoseEvent, LabResult } from '../domain';
import { cloudService } from '../services/cloud';
import { readBackupEnvelope } from '../shared/backupEnvelope';
import {
    buildCompleteBackupBundleReportFromStorage,
    type CompleteBackupActive,
    type CompleteBackupExportReport,
} from './backupBundle';
import {
    applySyncedStateToStorage,
    buildExportPayloadFromStorage,
    loadJSONFromStorage,
    modeKeyFor,
    nsFor,
    readModelSettingsFromStorage,
    readPlanFromStorage,
    type DoseTemplate,
    type QuickDose,
    type StorageLike,
} from './backupState';
import { getCloudKey, readCloudBackupWithKey } from './cloudBackup';
import { normalizeSupply, type Supply } from './regimen';
import { MODE_KEYS, mergeSyncStates, normalizeSyncState, type ModeKey, type SyncState } from './syncMerge';

/** Reads through to `base` and keeps every write to itself. */
const scratchOver = (base: StorageLike): StorageLike => {
    const written = new Map<string, string | null>();
    return {
        getItem: key => (written.has(key) ? written.get(key)! : base.getItem(key)),
        setItem: (key, value) => void written.set(key, value),
        removeItem: key => void written.set(key, null),
    };
};

/** One mode's stored data in the shape the app holds it in memory (hooks/useAppData.ts). */
const readActive = (storage: StorageLike, owner: string, mode: ModeKey): CompleteBackupActive => {
    const list = <T>(suffix: string): T[] => {
        const raw = loadJSONFromStorage<unknown>(storage, modeKeyFor(owner, mode, suffix), []);
        return Array.isArray(raw) ? (raw as T[]) : [];
    };
    const birthYear = Number(storage.getItem(nsFor(owner, 'birth-year')));
    const model = readModelSettingsFromStorage(storage, owner)?.value;
    return {
        events: list<DoseEvent>('events'),
        labResults: list<LabResult>('lab-results'),
        doseTemplates: list<DoseTemplate>('dose-templates'),
        quickDoses: list<QuickDose>('quick-doses'),
        // Whatever can't be read is kept, so the export report counts it as left out.
        supplies: list<unknown>('supplies').map(item => (normalizeSupply(item) ?? item) as Supply),
        plan: readPlanFromStorage(storage, owner, mode) ?? [],
        weight: Number(storage.getItem(nsFor(owner, 'weight'))) || 70,
        pkParams: sanitizePKParams(loadJSONFromStorage<unknown>(storage, nsFor(owner, 'pk-params'), null)),
        birthYear: isPlausibleBirthYear(birthYear) ? birthYear : null,
        ageBeta: model?.ageBeta ?? false,
        calibrationMethod: model?.calibrationMethod ?? normalizeCalibrationMethod(null),
        calibrationHistoryMode: model?.calibrationHistoryMode ?? 'retrospective',
    };
};

/** Throws when the bundle can't be built, as the Settings export does. */
export function buildClosedSiteBackup(
    base: StorageLike,
    owner: string,
    mode: ModeKey,
    cloud: SyncState | null,
): CompleteBackupExportReport {
    const storage = scratchOver(base);
    if (cloud) {
        const active = readActive(storage, owner, mode);
        const local = normalizeSyncState(buildExportPayloadFromStorage(storage, owner, mode, active));
        applySyncedStateToStorage(storage, owner, mode, mergeSyncStates(local, cloud).merged);
    }
    return buildCompleteBackupBundleReportFromStorage(storage, owner, mode, readActive(storage, owner, mode));
}

export const countRecords = ({ bundle }: CompleteBackupExportReport): { doses: number; labs: number } => {
    let doses = 0;
    let labs = 0;
    for (const mode of MODE_KEYS) {
        doses += bundle.modes[mode].events?.length ?? 0;
        labs += bundle.modes[mode].labResults?.length ?? 0;
    }
    return { doses, labs };
};

export type CloudCopy =
    | { status: 'ok'; state: SyncState }
    /** The account has no cloud backup. */
    | { status: 'empty' }
    /** Encrypted under a key this device doesn't have; `raw` is what a password is tried on. */
    | { status: 'locked'; raw: unknown }
    | { status: 'unreadable' };

/** As far as sync looks for a readable revision (hooks/useCloudSync.ts). */
const MAX_BACKUP_PROBES = 3;

/** The account's newest cloud backup. Throws when the server can't be reached. */
export async function readCloudCopy(token: string): Promise<CloudCopy> {
    const metas = [...(await cloudService.listMeta(token))].sort((a, b) => b.created_at - a.created_at);
    if (metas.length === 0) return { status: 'empty' };
    for (const meta of metas.slice(0, MAX_BACKUP_PROBES)) {
        const { data } = await cloudService.loadOne(token, meta.id);
        const read = await readCloudBackupWithKey(data, getCloudKey());
        if (read.status === 'ok') return { status: 'ok', state: normalizeSyncState(read.data) };
        if (read.status === 'locked') return { status: 'locked', raw: data };
        if (read.status === 'unsupported') break;
    }
    return { status: 'unreadable' };
}

/**
 * Open a locked copy with a password, or null when it isn't the right one.
 * The key is not kept: it may belong to an old password, and sync would then
 * encrypt with it if the site opened again.
 */
export async function openCloudCopy(raw: unknown, password: string, userId: string): Promise<SyncState | null> {
    let envelope: unknown;
    try {
        envelope = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch {
        return null;
    }
    const info = readBackupEnvelope(envelope);
    if (info.kind !== 'encrypted') return null;
    const key = await deriveCloudKey(password, userId, info.iterations);
    const read = await readCloudBackupWithKey(envelope, key);
    return read.status === 'ok' ? normalizeSyncState(read.data) : null;
}
