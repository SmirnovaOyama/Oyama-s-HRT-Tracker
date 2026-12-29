import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { TRANSLATIONS } from '../src/i18n/translations';

// A language pack may start from another one with a spread, but a spread
// further down overwrites every key written above it. That is how the Turkish
// strings added in 1.5.1, the F2F how-to among them, reached readers in English.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const localeDir = resolve(root, 'src/i18n/locales');
const localeSources = readdirSync(localeDir)
    .filter(file => file.endsWith('.ts') && file !== 'index.ts')
    .sort()
    .map(file => ({ file, lines: readFileSync(resolve(localeDir, file), 'utf8').split('\n') }));

describe('language packs', () => {
    it('spread a base pack only before their own strings', () => {
        const late = localeSources.flatMap(({ file, lines }) =>
            lines.flatMap((line, i) => {
                if (!/^\s*\.\.\./.test(line)) return [];
                let before = i - 1;
                while (before >= 0 && lines[before].trim() === '') before--;
                return lines[before].trimEnd().endsWith('{') ? [] : [`${file}:${i + 1}: ${line.trim()}`];
            }),
        );
        expect(late).toEqual([]);
    });

    it('keep the Turkish strings written for the F2F how-to', () => {
        const tr = TRANSLATIONS.tr as Record<string, string>;
        const en = TRANSLATIONS.en as Record<string, string>;
        expect(tr['f2f.guide']).toBe('Nasıl kullanılır');
        for (const key of ['f2f.step_export_desc', 'f2f.step_import_hint', 'f2f.step_encrypt_hint']) {
            expect(tr[key]).not.toBe(en[key]);
        }
    });
});

describe('loading copy', () => {
    const locales = ['en', 'zh', 'zh-TW', 'yue', 'ja', 'ko', 'tr', 'ru', 'uk'] as const;

    for (const lang of locales) {
        it(`${lang} has a loading label`, () => {
            const pack = TRANSLATIONS[lang] as Record<string, string>;
            expect(pack['common.loading']).toBeTruthy();
        });
    }
});

describe('canonical project name copy', () => {
    const locales = ['en', 'zh', 'zh-TW', 'yue', 'ja', 'ko', 'tr', 'ru', 'uk'] as const;

    for (const lang of locales) {
        it(`${lang} uses the new brand and a generic host placeholder`, () => {
            const pack = TRANSLATIONS[lang] as Record<string, string>;
            expect(pack['drawer.model_confirm']).toContain('{host}');
            expect(pack['drawer.model_confirm']).not.toContain('mahiro.uk');
            expect(pack['plan.calendar_note']).toContain('Transgender HRT Tracker');
            expect(pack['disclaimer.text.intro']).toContain('Transgender HRT Tracker');
        });
    }
});

describe('age model copy', () => {
    const locales = ['en', 'zh', 'zh-TW', 'yue', 'ja', 'ko', 'tr', 'ru', 'uk'] as const;

    for (const lang of locales) {
        it(`${lang} has age band and warning copy`, () => {
            const pack = TRANSLATIONS[lang] as Record<string, string>;
            expect(pack['age.band']).toContain('{range}');
            expect(pack['age.warning.minor']).toBeTruthy();
            expect(pack['age.warning.prepubertal']).toBeTruthy();
            if (lang === 'en') {
                expect(pack['age.warning.prepubertal']).toContain('not a dosing recommendation');
            }
            expect(pack['age.warning.extrapolated']).toBeTruthy();
            expect(pack['age.explain']).toContain('{ref}');
        });
    }
});

describe('Support page translations', () => {
    const supportKeys = [
        'support.title',
        'support.intro',
        'support.optional',
        'support.costs.title',
        'support.costs.vps',
        'support.costs.domain',
        'support.costs.cloudflare',
        'support.costs.development',
        'support.split.title',
        'support.split.fantuanmtf',
        'support.split.sophia',
        'support.split.project',
        'support.split.notice',
        'support.xmr.title',
        'support.xmr.copy',
        'support.xmr.copied',
        'support.xmr.note',
        'support.trocador.title',
        'support.trocador.description',
        'support.trocador.bitcoin',
        'support.trocador.custom',
        'support.trocador.ticker',
        'support.trocador.network',
        'support.trocador.submit',
        'support.trocador.submitting',
        'support.trocador.invalid',
        'support.trocador.error',
        'support.trocador.note',
        'support.footer',
        'settings.support.value',
    ];
    const oldAddresses = [
        '83cW4PFAGbjT1RiP1q5HG2gcKWqZXG4DRGcyXvPDBzUmVxMi6LgXZGjZn8hLp6CT6hCzysxyiS6H9Ss8JqQGqmKE9neYCm9',
        '83SY3c9josvFA3CUQJpfUpe3KWkjxYUJT9EoWPwEGmUe4fmR5Yy7gvafGu73TBP21ajQ7XCNMHi9F8FVmcwvLBJDG7N8xkq',
        '86556jrJs9JVCV3j1VGpw8HdkMdd4q2JFN7pTaASh7z2NYRCLeRRDjxWtAoyZhyNqVEvNicjHte4AdPCbKtMARZtKJzbSER',
    ];

    for (const lang of ['en', 'zh', 'zh-TW', 'ru', 'uk'] as const) {
        it(`${lang} has the support keys and no vote or old support state keys`, () => {
            const pack = TRANSLATIONS[lang] as Record<string, string>;
            for (const key of supportKeys) expect(pack[key], key).toBeTruthy();
            expect(Object.keys(pack).filter(key => key.startsWith('vote.'))).toEqual([]);
            expect(pack['settings.community']).toBeUndefined();
            expect(pack['settings.support.value_open']).toBeUndefined();
            expect(pack['settings.support.value_closed']).toBeUndefined();
            for (const [key, value] of Object.entries(pack)) {
                for (const address of oldAddresses) expect(value, key).not.toContain(address);
                expect(value, key).not.toContain('30/30/40');
            }
        });
    }
});

describe('Russian and Ukrainian', () => {
    const en = TRANSLATIONS.en as Record<string, string>;
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

    for (const lang of ['ru', 'uk'] as const) {
        const pack = TRANSLATIONS[lang] as Record<string, string>;

        it(`${lang} has every English key and no others`, () => {
            expect(Object.keys(en).filter(k => !(k in pack))).toEqual([]);
            expect(Object.keys(pack).filter(k => !(k in en))).toEqual([]);
        });

        it(`${lang} keeps each string's placeholders`, () => {
            const off = Object.keys(en).filter(k => placeholders(en[k]).join() !== placeholders(pack[k] ?? '').join());
            expect(off).toEqual([]);
        });
    }
});
