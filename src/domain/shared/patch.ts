import { ExtraKey, Route } from '../types';
import type { DoseEvent, PKParams } from '../types';
import { isEstradiolEster, isTestosteroneEster } from '../constants';

const PATCH_MIN_WEAR_H = 1;
const PATCH_REMOVAL_GRACE_H = 24;
// How far past its planned wear a removal can still end a patch. A twice-weekly
// 0.1 mg/day patch holds about 15.6 days of drug at its labelled rate (Vivelle-Dot
// label: 1.56 mg), and 84 h of planned wear plus this stays inside that.
const PATCH_MAX_OVERWEAR_H = 240;

const patchRemovalCache = new WeakMap<DoseEvent[], Map<DoseEvent, number>>();

function _patchHormone(e: DoseEvent): 'e2' | 't' | null {
    if (isTestosteroneEster(e.ester)) return 't';
    if (isEstradiolEster(e.ester)) return 'e2';
    return null;
}

export function _plannedWearH(e: DoseEvent): number | null {
    const planned = e.extras?.[ExtraKey.patchWearH];
    return typeof planned === 'number' && Number.isFinite(planned) && planned > 0 ? planned : null;
}

/**
 * Pair each patch application with its own removal.
 *
 * Nothing on a patchRemove event says which application it ends, so the pairing
 * is inferred: walk the removals in time order and give each one the oldest
 * patch that is plausibly still on the skin at that moment. Picking the first
 * removal *after* each application instead (what a per-event `find` does) hands
 * the same early removal to every overlapping patch, so on a staggered
 * two-patch regimen the second patch would stop delivering when the first
 * comes off.
 *
 * A patch counts as "on" for a removal when it is of the same hormone (the form
 * writes estradiol or testosterone on a removal by mode), was applied at least
 * PATCH_MIN_WEAR_H earlier, and, if it has a planned wear time, that wear ended
 * no more than PATCH_REMOVAL_GRACE_H before the removal. So:
 *   - a patch that already came off by its planned wear does not soak up a
 *     later removal of a newer patch;
 *   - a removal logged a little late still ends the old patch, not the new one
 *     put on just before it;
 *   - a removal logged at the same moment as, or minutes after, a new
 *     application (the old patch was on before the log started, or the change
 *     was entered in the other order) does not end the new patch;
 *   - a removal that fits no patch by its plan ends the newest patch of that
 *     hormone if that one is still unpaired and the removal comes no more
 *     than PATCH_MAX_OVERWEAR_H after its planned end, so the newest patch,
 *     left on past its plan and taken off later, is worn until the removal.
 *     An older patch left on while a newer one went on is not: a removal
 *     that fits the newer one by its plan ends the newer one;
 *   - any other removal that fits no patch is ignored instead of consuming
 *     the next application and shifting every later pairing by one. That
 *     includes a removal logged weeks later to close out a patch after a
 *     pause or a change of route, which must not keep it delivering through
 *     the gap.
 * Ties between patches applied at the same time are broken by their own
 * contents, the same way on both paths, and removals at the same moment by
 * hormone, so the result never depends on the order of the input array.
 *
 * Keyed on event identity rather than `id` because imported files can carry
 * duplicate ids. Memoised per event array: the caller builds one array per
 * simulation and asks once per patch event.
 */
export function patchRemovalTimes(allEvents: DoseEvent[]): Map<DoseEvent, number> {
    const cached = patchRemovalCache.get(allEvents);
    if (cached) return cached;
    const pairs = new Map<DoseEvent, number>();

    const byTimeThenContent = (a: DoseEvent, b: DoseEvent) =>
        a.timeH - b.timeH ||
        (_plannedWearH(a) ?? Infinity) - (_plannedWearH(b) ?? Infinity) ||
        a.doseMG - b.doseMG ||
        (Number(a.extras?.[ExtraKey.releaseRateUGPerDay]) || 0) -
            (Number(b.extras?.[ExtraKey.releaseRateUGPerDay]) || 0) ||
        String(a.ester).localeCompare(String(b.ester)) ||
        String(a.id).localeCompare(String(b.id));
    const applies = allEvents.filter(e => e.route === Route.patchApply).sort(byTimeThenContent);
    // A removal of either hormone goes before one that names neither, which
    // can take a patch of any hormone.
    const hormoneRank = (e: DoseEvent) => {
        const h = _patchHormone(e);
        return h === 'e2' ? 0 : h === 't' ? 1 : 2;
    };
    const removals = allEvents
        .filter(e => e.route === Route.patchRemove)
        .sort((a, b) => a.timeH - b.timeH || hormoneRank(a) - hormoneRank(b));

    let open: DoseEvent[] = []; // unpaired applications, oldest first
    let next = 0;
    for (const r of removals) {
        while (next < applies.length && applies[next].timeH <= r.timeH - PATCH_MIN_WEAR_H) open.push(applies[next++]);
        // Removals arrive in time order, so a patch whose planned wear ended
        // more than the grace period ago is never matched by plan again (only
        // by the fallback below).
        open = open.filter(a => {
            const wear = _plannedWearH(a);
            return wear === null || a.timeH + wear + PATCH_REMOVAL_GRACE_H >= r.timeH;
        });
        const hormone = _patchHormone(r);
        const idx = open.findIndex(a => hormone === null || _patchHormone(a) === hormone);
        if (idx >= 0) {
            pairs.set(open[idx], r.timeH);
            open.splice(idx, 1);
            continue;
        }
        // No patch fits by its plan. An explicit removal still ends a patch
        // worn past it (see ExtraKey.patchWearH), so it goes to the newest
        // patch of that hormone put on before it, if that one is unpaired and
        // within PATCH_MAX_OVERWEAR_H of its plan. An older patch is never
        // taken: a newer one replaced it. Patches put on at the same moment are
        // tried in the order the plan match above uses.
        const fits = (a: DoseEvent) => hormone === null || _patchHormone(a) === hormone;
        let last = next - 1;
        while (last >= 0 && !fits(applies[last])) last--;
        if (last < 0) continue;
        let first = last;
        while (first > 0 && applies[first - 1].timeH === applies[last].timeH) first--;
        for (let i = first; i <= last; i++) {
            const a = applies[i];
            if (!fits(a) || pairs.has(a)) continue;
            if (r.timeH > a.timeH + (_plannedWearH(a) ?? 0) + PATCH_MAX_OVERWEAR_H) continue;
            pairs.set(a, r.timeH);
            break;
        }
    }
    patchRemovalCache.set(allEvents, pairs);
    return pairs;
}

/**
 * How long (hours after application) a patch stays on the skin delivering drug.
 * Resolution order:
 *   1. The patchRemove event paired with this application wins (the user
 *      removed it at a known time, possibly earlier/later than planned).
 *   2. Otherwise the planned wear duration stored on the apply event is used, so
 *      a single "apply" event self-completes.
 *   3. Otherwise the patch is assumed to be worn indefinitely (legacy behaviour).
 */
export function resolvePatchWearH(event: DoseEvent, allEvents: DoseEvent[]): number {
    const removeAt = patchRemovalTimes(allEvents).get(event);
    if (removeAt !== undefined && removeAt > event.timeH) return removeAt - event.timeH;
    const planned = event.extras?.[ExtraKey.patchWearH];
    if (typeof planned === 'number' && Number.isFinite(planned) && planned > 0) return planned;
    return Number.MAX_VALUE;
}

/**
 * What a patch delivers with, for either hormone. A labelled release rate in
 * µg/day makes it a zero-order input at that rate (no absorption step); a patch
 * logged by its reservoir dose alone has no labelled rate, and falls back to
 * first-order absorption at `fallbackK1`. The rate is carried in the hormone
 * the curve counts, so it is scaled by `F` like the dose is.
 */
export function wearPKParams(
    extras: Partial<Record<ExtraKey, number>>,
    k3: number,
    F: number,
    fallbackK1: number,
): PKParams {
    const releaseRateUGPerDay = extras[ExtraKey.releaseRateUGPerDay];
    const rateMGh =
        typeof releaseRateUGPerDay === 'number' && Number.isFinite(releaseRateUGPerDay) && releaseRateUGPerDay > 0
            ? (releaseRateUGPerDay / 24 / 1000) * F
            : 0;
    return {
        Frac_fast: 1.0,
        k1_fast: rateMGh > 0 ? 0 : fallbackK1,
        k1_slow: 0,
        k2: 0,
        k3,
        F,
        rateMGh,
        F_fast: F,
        F_slow: F,
    };
}
