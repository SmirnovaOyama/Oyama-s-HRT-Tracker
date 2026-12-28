import { describe, expect, it } from 'vitest';
import {
    CUSTOM_NAME_MAX,
    Ester,
    Route,
    isDrugCode,
    isEstradiolEster,
    isModeSharedDrug,
    isModeledAdjunct,
    isTestosteroneEster,
    isTransmascOnlyDrug,
    isUnmodelledDrug,
    runSimulation,
    sanitizeCustomName,
} from '../src/domain';
import { draftToItem, freshDraft, itemToDraft, matchesItem, planEvent, regimensFromPlan } from '../src/utils/plan';
import { detectRegimens, hormoneOf, normalizeSupply, regimenMatches, dosesAhead } from '../src/utils/regimen';
import { sanitizeShareSnapshot } from '../src/shared/shareSnapshotSchema';
import { buildSharedDosageSnapshot } from '../src/services/shareSnapshot';
import {
    buildExportPayloadFromStorage,
    modeKeyFor,
    sanitizeImportedEvents,
    sanitizeImportedTemplates,
} from '../src/utils/backupState';
import { processImportedDataToStorage, type ImportActiveRecords } from '../src/utils/backupImport';
import { MemoryStorage } from './memoryStorage';
import { BW, NOW_H, dose } from './helpers';

describe('custom medication identity and classification', () => {
    it('cleans and caps a custom name, and keeps drug codes bounded', () => {
        expect(sanitizeCustomName('  My\u0000   Med  ')).toBe('My Med');
        expect(sanitizeCustomName('   ')).toBeUndefined();
        expect(sanitizeCustomName(42)).toBeUndefined();
        const long = 'x'.repeat(CUSTOM_NAME_MAX + 20);
        expect(sanitizeCustomName(long)).toHaveLength(CUSTOM_NAME_MAX);

        expect(isDrugCode('CUSTOM')).toBe(true);
        expect(isDrugCode('bad name!')).toBe(false);
        expect(isDrugCode(12)).toBe(false);
    });

    it('separates modeled adjuncts, unmodelled drugs, and explicit mode families', () => {
        for (const ester of [Ester.CPA, Ester.BICA, Ester.SPIRO, Ester.P4, Ester.LEUP, Ester.TRIP]) {
            expect(isModeledAdjunct(ester)).toBe(true);
            expect(isUnmodelledDrug(ester)).toBe(false);
            expect(isEstradiolEster(ester)).toBe(false);
            expect(isTestosteroneEster(ester)).toBe(false);
        }
        for (const ester of [Ester.MPA, Ester.RLX, Ester.CUSTOM]) {
            expect(isModeledAdjunct(ester)).toBe(false);
            expect(isUnmodelledDrug(ester)).toBe(true);
        }
        expect(isTransmascOnlyDrug(Ester.ANA)).toBe(true);
        expect(isTransmascOnlyDrug(Ester.LET)).toBe(true);
        expect(isTransmascOnlyDrug(Ester.EXE)).toBe(true);
        expect(isTransmascOnlyDrug(Ester.CUSTOM)).toBe(false);
        for (const ester of [Ester.LEUP, Ester.TRIP, Ester.CUSTOM]) {
            expect(isModeSharedDrug(ester)).toBe(true);
        }
        expect(hormoneOf(Ester.CUSTOM)).toBe('other');
        expect(hormoneOf(Ester.ANA)).toBe('AA');
        expect(hormoneOf(Ester.P4)).toBe('AA');
        expect(hormoneOf(Ester.E2)).toBe('E2');
        expect(hormoneOf(Ester.TE)).toBe('T');
        expect(hormoneOf(Ester.RLX)).toBe('SERM');
    });
});

describe('custom medication in plans and regimens', () => {
    it('round-trips a sanitized custom name through plan drafts and events', () => {
        const draft = freshDraft(Route.oral, Ester.CUSTOM, '  My   Med  ');
        expect(draft.dose).toBe('1');
        const item = draftToItem(draft, 'custom-1')!;
        expect(item.customName).toBe('My Med');
        expect(itemToDraft(item).customName).toBe('My Med');
        expect(draftToItem(freshDraft(Route.oral, Ester.CUSTOM, '   '), 'bad')).toBeNull();

        const event = planEvent(item, 'evt-1', 1_700_000_000_000);
        expect(event.customName).toBe('My Med');
        expect(matchesItem(item, event)).toBe(true);
        expect(matchesItem(item, { ...event, customName: 'Other' })).toBe(false);
        const sameOtherCase: typeof event = { ...event, customName: '  my med ' };
        expect(matchesItem(item, sameOtherCase)).toBe(true);
    });

    it('keeps custom medications distinct by name in detected regimens and supplies', () => {
        const t0 = NOW_H - 3 * 24;
        const events = Array.from({ length: 3 }, (_, i) => ({
            ...dose(Route.oral, Ester.CUSTOM, 5, t0 + i * 24),
            customName: i === 1 ? '  my med ' : 'My Med',
        }));
        const other = Array.from({ length: 3 }, (_, i) => ({
            ...dose(Route.oral, Ester.CUSTOM, 5, t0 + i * 24),
            customName: 'Another med',
        }));
        const regimens = detectRegimens([...events, ...other], NOW_H);
        expect(regimens).toHaveLength(2);
        expect(regimens.map(r => r.customName).sort()).toEqual(['Another med', 'My Med']);
        expect(regimens.every(r => r.hormone === 'other')).toBe(true);
        const mine = regimens.find(r => r.customName === 'My Med')!;
        expect(regimenMatches(mine, { ...events[0], customName: 'my med' })).toBe(true);
        expect(regimenMatches(mine, other[0])).toBe(false);
        expect(dosesAhead([mine], NOW_H, NOW_H + 7 * 24).every(e => e.customName === 'My Med')).toBe(true);

        const supply = normalizeSupply({
            id: 's1',
            route: Route.oral,
            ester: Ester.CUSTOM,
            customName: '  My  Med  ',
            amount: 30,
        })!;
        expect(supply.customName).toBe('My Med');
        const known = normalizeSupply({
            id: 's2',
            route: Route.oral,
            ester: Ester.E2,
            customName: 'ignored',
            amount: 30,
        })!;
        expect(known.customName).toBeUndefined();
    });

    it('carries custom name and hormone family into regimens from a plan', () => {
        const item = draftToItem(freshDraft(Route.oral, Ester.CUSTOM, 'My Med'), 'p1')!;
        const events = [0, 1, 2].map(i => planEvent(item, `e${i}-${i}`, (NOW_H - 48 + i * 24) * 3_600_000));
        const regimens = regimensFromPlan([item], events, NOW_H);
        expect(regimens).toHaveLength(1);
        expect(regimens[0].customName).toBe('My Med');
        expect(regimens[0].hormone).toBe('other');
    });
});

describe('share snapshots with new drugs and custom names', () => {
    const base = (mode: 'transfem' | 'transmasc', events: unknown[]) => ({
        version: 1,
        mode,
        timezone: 'UTC',
        createdAt: 1_700_000_000_000,
        events,
        simulation: null,
    });

    it('accepts modeled adjuncts and sanitizes CUSTOM names', () => {
        const raw = base('transfem', [
            { id: 'p4', route: Route.oral, timeH: 1, doseMG: 100, ester: Ester.P4, extras: {} },
            {
                id: 'custom',
                route: Route.oral,
                timeH: 2,
                doseMG: 5,
                ester: Ester.CUSTOM,
                customName: '  My\u0000   Med  ',
                extras: {},
            },
            { id: 'e2', route: Route.oral, timeH: 3, doseMG: 2, ester: Ester.E2, customName: 'ignored', extras: {} },
        ]);
        const result = sanitizeShareSnapshot(raw);
        expect(result.error).toBeUndefined();
        expect(result.snapshot!.events.map(e => e.ester)).toEqual([Ester.P4, Ester.CUSTOM, Ester.E2]);
        expect(result.snapshot!.events[1].customName).toBe('My Med');
        expect(result.snapshot!.events[2].customName).toBeUndefined();

        const transmasc = base('transmasc', [
            { id: 'ai', route: Route.oral, timeH: 1, doseMG: 1, ester: Ester.ANA, extras: {} },
        ]);
        expect(sanitizeShareSnapshot(transmasc).error).toBeUndefined();
        expect(
            sanitizeShareSnapshot(
                base('transfem', [{ id: 'ai', route: Route.oral, timeH: 1, doseMG: 1, ester: Ester.ANA, extras: {} }]),
            ).error,
        ).toMatch(/ester is invalid/);
    });

    it('requires a readable customName and preserves optional adjunct curves', () => {
        const validEvent = {
            id: 'c',
            route: Route.oral,
            timeH: 1,
            doseMG: 5,
            ester: Ester.CUSTOM,
            customName: 'My Med',
            extras: {},
        };
        expect(sanitizeShareSnapshot(base('transfem', [{ ...validEvent, customName: '   ' }])).error).toMatch(
            /customName is required/,
        );
        expect(sanitizeShareSnapshot(base('transfem', [{ ...validEvent, customName: undefined }])).error).toMatch(
            /customName is required/,
        );

        const events = [
            { ...dose(Route.oral, Ester.P4, 100, NOW_H - 8), customName: undefined },
            { ...dose(Route.oral, Ester.CUSTOM, 5, NOW_H - 8), id: 'c2', customName: ' My Med ' },
        ];
        const sim = runSimulation(events as any, BW)!;
        const snapshot = buildSharedDosageSnapshot({
            mode: 'transfem',
            events: events as any,
            simulation: sim,
            calibrationFn: () => 1,
        });
        expect(snapshot.events[1].customName).toBe(' My Med ');
        expect(snapshot.simulation!.adjunctConc?.[Ester.P4]?.length).toBe(snapshot.simulation!.timeH.length);
        const clean = sanitizeShareSnapshot(JSON.parse(JSON.stringify(snapshot)));
        expect(clean.error).toBeUndefined();
        expect(clean.snapshot!.simulation!.adjunctConc?.[Ester.P4]?.length).toBe(
            clean.snapshot!.simulation!.timeH.length,
        );

        const badCurve = JSON.parse(JSON.stringify(snapshot));
        badCurve.simulation.adjunctConc.CUSTOM = badCurve.simulation.adjunctConc.P4;
        expect(sanitizeShareSnapshot(badCurve).error).toMatch(/unsupported/);
    });
});

describe('backup and v1 import with new drugs and custom names', () => {
    it('sanitizes custom names in events and templates', () => {
        const [event] = sanitizeImportedEvents([
            {
                id: 'e1',
                route: Route.oral,
                timeH: 100,
                doseMG: 5,
                ester: Ester.CUSTOM,
                customName: '  My\u0000  Med  ',
                extras: {},
            },
        ]);
        expect(event.customName).toBe('My Med');
        const [template] = sanitizeImportedTemplates([
            {
                id: 't1',
                name: 'Custom',
                route: Route.oral,
                ester: Ester.CUSTOM,
                customName: ' My Med ',
                doseMG: 5,
                extras: {},
                createdAt: 1,
            },
        ]);
        expect(template.customName).toBe('My Med');
    });

    it('keeps transmasc AI and mode-shared drugs in the active mode on v1 import', () => {
        const storage = new MemoryStorage();
        const active = (): ImportActiveRecords => ({
            events: [],
            labResults: [],
            doseTemplates: [],
            weight: 70,
            birthYear: null,
        });
        const payload = {
            events: [
                { id: 'ana', route: Route.oral, timeH: 500_000, doseMG: 1, ester: Ester.ANA, extras: {} },
                {
                    id: 'leup',
                    route: Route.injection,
                    timeH: 500_000,
                    doseMG: 3.75,
                    ester: Ester.LEUP,
                    extras: {},
                },
                {
                    id: 'custom',
                    route: Route.oral,
                    timeH: 500_000,
                    doseMG: 5,
                    ester: Ester.CUSTOM,
                    customName: 'My Med',
                    extras: {},
                },
            ],
        };
        const result = processImportedDataToStorage(
            payload,
            { storage, owner: 'synthetic-user', mode: 'transmasc', active: active() },
            { now: 1_900_000_000_000 },
        );
        expect((result.events ?? []).map(e => e.id).sort()).toEqual(['ana', 'custom', 'leup']);
        expect(JSON.parse(storage.getItem(modeKeyFor('synthetic-user', 'transmasc', 'events'))!)).toHaveLength(3);
        expect(storage.getItem(modeKeyFor('synthetic-user', 'transfem', 'events'))).toBeNull();
    });

    it('exports new esters and custom names without losing them', () => {
        const storage = new MemoryStorage();
        const events = [
            {
                id: 'e1',
                route: Route.oral,
                timeH: 500_000,
                doseMG: 5,
                ester: Ester.CUSTOM,
                customName: 'My Med',
                extras: {},
            },
        ];
        const payload = buildExportPayloadFromStorage(storage, 'synthetic-user', 'transfem', {
            events,
            labResults: [],
            doseTemplates: [],
            weight: 70,
            birthYear: null,
            pkParams: null,
        });
        expect(payload.modes.transfem.events[0]).toMatchObject({ ester: Ester.CUSTOM, customName: 'My Med' });
    });
});
