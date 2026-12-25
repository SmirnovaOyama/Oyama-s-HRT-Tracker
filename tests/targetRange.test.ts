import { describe, expect, it } from 'vitest';
import { TRANSLATIONS } from '../src/i18n/translations';
import {
    DEFAULT_TARGET_RANGES,
    TARGET_PRESETS,
    TARGET_STORAGE_KEY,
    bandOf,
    formatLimit,
    formatRange,
    isValidLimits,
    parseTargetRanges,
    readTargetRanges,
    targetStatus,
    toModelUnit,
    unusableLimit,
} from '../src/utils/targetRange';
import { MemoryStorage } from './memoryStorage';

const [appE2, auE2] = TARGET_PRESETS.E2.map(p => p.range);
const auT = TARGET_PRESETS.T[1].range;

describe('target range', () => {
    it('converts the Australian presets to the units the charts use', () => {
        expect(auE2.low).toBeCloseTo(68.1, 1);
        expect(auE2.high).toBeCloseTo(163.4, 1);
        expect(auT.low).toBeCloseTo(288.4, 1);
        expect(auT.high).toBeCloseTo(865.3, 1);
    });

    it('writes a limit back as it was typed, in either unit', () => {
        for (const v of [250, 367, 600, 734.2]) expect(formatLimit(toModelUnit(v, 'pmol/l'), 'pmol/l')).toBe(String(v));
        for (const v of [10, 15.5, 30]) expect(formatLimit(toModelUnit(v, 'nmol/l'), 'nmol/l')).toBe(String(v));
        expect(formatRange(auE2)).toBe('250–600 pmol/L');
        expect(formatRange({ ...auE2, unit: 'pg/ml' })).toBe('68.1–163.4 pg/mL');
    });

    it('calls 80 pg/mL on target for a 250–600 pmol/L range, where the default does not', () => {
        expect(targetStatus('E2', 80, auE2)).toBe('in');
        expect(targetStatus('E2', 60, auE2)).toBe('below');
        expect(targetStatus('E2', 180, auE2)).toBe('above');
        expect(targetStatus('E2', 80, appE2)).toBe('reference');
        // The default stays the default whichever unit it is read in.
        expect(targetStatus('E2', 80, { ...appE2, unit: 'pmol/l' })).toBe('reference');
    });

    it('says and draws nothing when switched off', () => {
        const off = { ...auE2, on: false };
        expect(targetStatus('E2', 80, off)).toBe('off');
        expect(bandOf(off)).toBeNull();
        expect(bandOf(auE2)).toEqual({ low: auE2.low, high: auE2.high });
    });

    it('turns down limits that are missing, reversed or off the scale', () => {
        expect(isValidLimits('E2', 68, 163)).toBe(true);
        expect(isValidLimits('E2', 200, 100)).toBe(false);
        expect(isValidLimits('E2', 100, 100)).toBe(false);
        expect(isValidLimits('E2', NaN, 100)).toBe(false);
        expect(isValidLimits('E2', 0, 100)).toBe(false);
        expect(isValidLimits('T', 300, 30000)).toBe(false);
        // The ends as the page writes them in the other unit.
        for (const [h, unit, lo, hi] of [
            ['E2', 'pmol/l', 10, 1000],
            ['T', 'nmol/l', 30, 3000],
        ] as const) {
            const typed = (v: number) => toModelUnit(Number(formatLimit(v, unit)), unit);
            expect(isValidLimits(h, typed(lo), typed(hi))).toBe(true);
        }
    });

    it('names the limit to correct first', () => {
        expect(unusableLimit('E2', 68, 163)).toBeNull();
        expect(unusableLimit('E2', NaN, 100)).toBe('low');
        expect(unusableLimit('E2', 100, NaN)).toBe('high');
        expect(unusableLimit('E2', 5, 2000)).toBe('low');
        expect(unusableLimit('E2', 100, 2000)).toBe('high');
        expect(unusableLimit('E2', 100, 5)).toBe('high');
        // Each usable alone, the wrong way round.
        expect(unusableLimit('E2', 200, 100)).toBe('low');
    });

    it('reads back what was stored and falls back on anything unreadable', () => {
        const storage = new MemoryStorage();
        expect(readTargetRanges(storage)).toBeNull();
        const mine = { ...DEFAULT_TARGET_RANGES, E2: auE2 };
        storage.setItem(TARGET_STORAGE_KEY, JSON.stringify(mine));
        expect(readTargetRanges(storage)).toEqual(mine);
        storage.setItem(TARGET_STORAGE_KEY, '{broken');
        expect(readTargetRanges(storage)).toBeNull();
        expect(parseTargetRanges({ ...mine, T: { ...mine.T, unit: 'pg/ml' } })).toBeNull();
        expect(parseTargetRanges({ ...mine, E2: { ...mine.E2, low: null } })).toBeNull();
    });

    it('has its copy in every language', () => {
        const en = TRANSLATIONS.en as Record<string, string>;
        const keys = Object.keys(en).filter(k => k.startsWith('target.') || k.startsWith('status.level.target_'));
        expect(keys.length).toBeGreaterThan(10);
        for (const [lang, pack] of Object.entries(TRANSLATIONS)) {
            for (const k of keys) {
                const own = (pack as Record<string, string>)[k];
                expect(own, `${lang} ${k}`).toBeTruthy();
                if (lang !== 'en') expect(own, `${lang} ${k}`).not.toBe(en[k]);
            }
            expect((pack as Record<string, string>)['target.error']).toContain('{range}');
        }
    });

    // Held against the level at every moment, 250–600 pmol/L calls the days
    // after an injection too high, though the statement means the trough.
    it('says in every language that 250–600 pmol/L is meant for the trough', () => {
        const trough: Record<keyof typeof TRANSLATIONS, string> = {
            zh: '下次用药前的谷值',
            'zh-TW': '下次用藥前的谷值',
            yue: '下次用藥之前嘅谷值',
            en: 'measured at the trough, just before the next dose',
            ja: '次回投与直前のトラフ値',
            ko: '다음 투여 직전의 최저치',
            tr: 'bir sonraki dozdan hemen önceki dip düzey',
            ru: 'минимальный уровень, непосредственно перед следующей дозой',
            uk: 'мінімальний рівень, безпосередньо перед наступною дозою',
        };
        for (const [lang, words] of Object.entries(trough)) {
            const note = (TRANSLATIONS[lang as keyof typeof TRANSLATIONS] as Record<string, string>)[
                'target.sources_e2'
            ];
            // With the first figure, not with the one after it, which has another source.
            expect(note.split('1000')[0], lang).toContain(words);
        }
        expect(Object.keys(trough).sort()).toEqual(Object.keys(TRANSLATIONS).sort());
    });
});
