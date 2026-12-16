import { EVENT_TIME_H_MAX, EVENT_TIME_H_MIN, isDrugCode } from '../../domain/constants';
import { Route } from '../../domain/types';
import type { RecordKind } from './types';

// The rows the import sanitisers keep. They live here, next to the merge, so the
// merge can tell whether a record will survive being written to storage; the
// sanitisers in backupState use the same checks, so the two cannot drift apart.

const isRoute = (v: unknown): boolean => Object.values(Route).includes(v as Route);

export function isApplicableEvent(item: any): boolean {
    if (!item || typeof item !== 'object') return false;
    if (!isRoute(item.route)) return false;
    // Out-of-range timestamps are dropped rather than clamped: moving a record
    // to a date the user never chose is worse than losing it.
    const timeH = Number(item.timeH);
    return Number.isFinite(timeH) && timeH >= EVENT_TIME_H_MIN && timeH <= EVENT_TIME_H_MAX;
}

export function isApplicableLabResult(item: any): boolean {
    if (!item || typeof item !== 'object') return false;
    return Number.isFinite(Number(item.timeH)) && Number.isFinite(Number(item.concValue));
}

export function isApplicableTemplate(item: any): boolean {
    if (!item || typeof item !== 'object') return false;
    if (!isRoute(item.route) || !isDrugCode(item.ester)) return false;
    const doseMG = Number(item.doseMG);
    return Number.isFinite(doseMG) && doseMG >= 0;
}

export function isApplicableRecord(kind: RecordKind, item: any): boolean {
    switch (kind) {
        case 'events':
            return isApplicableEvent(item);
        case 'labResults':
            return isApplicableLabResult(item);
        case 'doseTemplates':
            return isApplicableTemplate(item);
    }
}
