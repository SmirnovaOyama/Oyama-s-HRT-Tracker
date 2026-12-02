import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { hrtGuideLangFor, loadHrtGuideContent } from '../src/content/hrtGuide';
import type { OpSecBlock, OpSecContent } from '../src/content/opsec';
import { GEL_PRESETS } from '../src/utils/gelUnits';

/** The languages the guide is written in, and what the others read. */
const WRITTEN = ['en', 'ru', 'zh'] as const;
const FALLBACK = [
    ['zh-TW', 'zh'],
    ['yue', 'zh'],
    ['ja', 'en'],
    ['ko', 'en'],
    ['tr', 'en'],
    ['uk', 'en'],
] as const;

/** Text in the guide's own script, and its disclaimer's key sentence. */
const SCRIPT = { en: /[a-z]/i, ru: /[а-яё]/i, zh: /[\u4e00-\u9fff]/ } as const;
const NOT_ADVICE = {
    en: /not medical advice/,
    ru: /не медицинская консультация/,
    zh: /不构成医疗建议/,
} as const;

/** Everything about a block except its words. */
const shape = (content: OpSecContent) =>
    content.sections.map(section => ({
        id: section.id,
        level: section.level,
        blocks: section.blocks.map((block: OpSecBlock) => {
            switch (block.type) {
                case 'ul':
                case 'ol':
                    return `${block.type}:${block.items.length}`;
                case 'warn':
                    return `warn:${block.kind ?? 'warning'}`;
                case 'callout':
                    return `callout:${block.kind}`;
                case 'math':
                    return `math:${block.text}:${block.caption ? 'caption' : ''}`;
                case 'mermaid':
                    return `mermaid:${block.caption ? 'caption' : ''}`;
                default:
                    return block.type;
            }
        }),
    }));

const blockStrings = (block: OpSecBlock): string[] => {
    if (block.type === 'ul' || block.type === 'ol') return block.items;
    if (block.type === 'math') return block.caption ? [block.caption] : [];
    if (block.type === 'mermaid') return block.caption ? [block.code, block.caption] : [block.code];
    return [block.text];
};

const strings = (content: OpSecContent, skipSection?: string): string[] => [
    content.title,
    content.contentsLabel,
    content.disclaimerTitle,
    ...content.disclaimer,
    content.intro,
    content.basicHeading,
    content.advancedHeading,
    content.advancedNote,
    content.extendedHeading,
    content.extendedNote,
    ...content.sections
        .filter(section => section.id !== skipSection)
        .flatMap(section => [section.title, ...section.blocks.flatMap(blockStrings)]),
];

const sectionText = (content: OpSecContent, id: string): string => {
    const section = content.sections.find(s => s.id === id);
    if (!section) throw new Error(`no section ${id}`);
    return section.blocks.flatMap(blockStrings).join('\n');
};

/** Numbers as the language writes them: a decimal comma in Russian. */
const num = (lang: string, n: number) => (lang === 'ru' ? String(n).replace('.', ',') : String(n));

describe('HRT guide', () => {
    it.each(WRITTEN)('%s opens with a disclaimer that says what the guide is not', async lang => {
        const content = await loadHrtGuideContent(lang);
        expect(content.disclaimerTitle.trim().length).toBeGreaterThan(0);
        expect(content.disclaimer.length).toBeGreaterThanOrEqual(3);
        const disclaimer = content.disclaimer.join(' ');
        expect(disclaimer).toMatch(NOT_ADVICE[lang]);
    });

    it.each(WRITTEN)('%s matches the English guide block for block', async lang => {
        const [content, en] = await Promise.all([loadHrtGuideContent(lang), loadHrtGuideContent('en')]);
        expect(shape(content)).toEqual(shape(en));
    });

    it.each(WRITTEN)('%s has no empty text, dashes or arrows', async lang => {
        const content = await loadHrtGuideContent(lang);
        for (const text of strings(content)) {
            expect(text.trim().length).toBeGreaterThan(0);
            expect(text).not.toMatch(/—|→/);
        }
    });

    it.each(['ru', 'zh'] as const)('%s is written in its own language, apart from the citations', async lang => {
        const [content, en] = await Promise.all([loadHrtGuideContent(lang), loadHrtGuideContent('en')]);
        const english = new Set(strings(en, 'sources'));
        const copied = strings(content, 'sources').filter(text => english.has(text));
        expect(copied).toEqual([]);
        for (const text of strings(content, 'sources')) expect(text).toMatch(SCRIPT[lang]);
    });

    it.each(FALLBACK)('%s reads the %s text until it is translated', async (lang, nearest) => {
        expect(hrtGuideLangFor(lang)).toBe(nearest);
        expect(await loadHrtGuideContent(lang)).toBe(await loadHrtGuideContent(nearest));
    });

    // The Chinese text is written in an academic register: its claims carry
    // author-year citations, and each one must be a paper in its reference list.
    it('zh cites its claims by author and year, and only papers it lists', async () => {
        const content = await loadHrtGuideContent('zh');
        const references = sectionText(content, 'sources');
        const body = strings(content, 'sources').join('\n');
        const cited = [...body.matchAll(/([A-Z][A-Za-z' ]+?)(?: 等| 和 Cheung|、Liang 和 Cheung)?，(\d{4})/g)];
        expect(cited.length).toBeGreaterThan(30);
        for (const [, author, year] of cited) {
            const surname = author.trim().split(' ').pop() as string;
            expect(references, `${author} ${year}`).toMatch(new RegExp(`${surname}[^\\n]*?\\b${year};`));
        }
    });

    it.each(WRITTEN)('%s has formulas that render', async lang => {
        const content = await loadHrtGuideContent(lang);
        const formulas = content.sections
            .flatMap(section => section.blocks)
            .filter((block): block is Extract<OpSecBlock, { type: 'math' }> => block.type === 'math');
        expect(formulas.length).toBeGreaterThan(0);
        for (const block of formulas) {
            expect(() =>
                katex.renderToString(block.text, { displayMode: true, throwOnError: true, strict: 'ignore' }),
            ).not.toThrow();
        }
    });

    it('keeps section ids unique and ordered by reading level', async () => {
        const content = await loadHrtGuideContent('en');
        const ids = content.sections.map(section => section.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);

        const levels = content.sections.map(section => section.level);
        expect(levels.lastIndexOf('basic')).toBeLessThan(levels.indexOf('advanced'));
        expect(levels.lastIndexOf('advanced')).toBeLessThan(levels.indexOf('extended'));
    });

    // The gel section tells a newcomer what one ruler, one pump and one gram
    // hold. Those numbers must be the ones the dose form converts with.
    it.each(WRITTEN)('%s states the gel amounts the dose form uses', async lang => {
        const gel = sectionText(await loadHrtGuideContent(lang), 'gel');
        const g = lang === 'ru' ? 'г' : 'g';
        const mg = lang === 'ru' ? 'мг' : 'mg';
        for (const id of ['oestrogel-cn-ruler', 'oestrogel-pump', 'generic-006', 'sandrena-1']) {
            const preset = GEL_PRESETS.find(p => p.id === id);
            if (!preset) throw new Error(`no gel preset ${id}`);
            expect(gel, id).toContain(`${num(lang, preset.gramsPerUnit)} ${g}`);
            expect(gel, id).toContain(`${num(lang, preset.mgPerUnit)} ${mg}`);
        }
    });

    it.each(WRITTEN)('%s covers the reactions and the emergencies it was written for', async lang => {
        const content = await loadHrtGuideContent(lang);
        const ids = content.sections.map(section => section.id);
        for (const id of [
            'gel',
            'breast-lumps',
            'mood',
            'tiredness',
            'liver-gallbladder',
            'bleeding',
            'interactions-surgery',
            'sexual-fertility',
            'red-flags',
            'sources',
        ]) {
            expect(ids).toContain(id);
        }
        // Every paper in the list carries its PubMed id, so a reader can check it.
        const sources = content.sections.find(section => section.id === 'sources');
        const papers = (sources?.blocks ?? [])
            .flatMap(block => (block.type === 'ul' ? block.items : []))
            .filter(item => /\b(19|20)\d\d;/.test(item));
        expect(papers.length).toBeGreaterThan(40);
        for (const paper of papers) expect(paper).toMatch(/PMID \d{7,8}\.$/);
    });

    // The safety sections were added in a deliberate order, the same in every
    // language, so a reader looking for bleeding or fertility advice finds it
    // where the contents list promises.
    it('places the added safety sections in the agreed order', async () => {
        const content = await loadHrtGuideContent('en');
        const ids = content.sections.map(section => section.id);
        const order = [
            'tiredness',
            'liver-gallbladder',
            'bleeding',
            'interactions-surgery',
            'sexual-fertility',
            'red-flags',
        ];
        const positions = order.map(id => ids.indexOf(id));
        for (const position of positions) expect(position).toBeGreaterThanOrEqual(0);
        expect(positions).toEqual([...positions].sort((a, b) => a - b));
    });
});
