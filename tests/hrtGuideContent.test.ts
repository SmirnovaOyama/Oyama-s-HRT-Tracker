import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { loadHrtGuideContent } from '../src/content/hrt-guide';

const DISCLAIMER_NEEDLES = {
    zh: ['不构成医疗建议', '说明书', '急救'],
    en: ['not medical advice', 'label', 'emergency'],
} as const;

const BASIC_1 = ['before-you-start', 'forms-overview', 'gel', 'oral-sublingual', 'patches'];

const BASIC_2 = ['injections', 'anti-androgens', 'progesterone', 'testosterone', 'missed-overdose'];

const ADVANCED_1 = ['breast', 'mood', 'mania-psychosis-sleep', 'vte', 'liver-gallbladder', 'prolactin-meningioma'];

const ADVANCED_2 = [
    'cardio-metabolic-bone',
    'skin-sites',
    'sexual-fertility',
    'bleeding',
    'labs',
    'interactions-surgery',
];

const ALL_SECTIONS = [
    'before-you-start',
    'forms-overview',
    'gel',
    'oral-sublingual',
    'patches',
    'injections',
    'anti-androgens',
    'progesterone',
    'testosterone',
    'missed-overdose',
    'breast',
    'mood',
    'mania-psychosis-sleep',
    'vte',
    'liver-gallbladder',
    'prolactin-meningioma',
    'cardio-metabolic-bone',
    'skin-sites',
    'sexual-fertility',
    'bleeding',
    'labs',
    'interactions-surgery',
    'pharmacokinetics',
    'evidence',
    'emergency',
    'references',
];

describe('HRT guide content', () => {
    it.each(['zh', 'en'] as const)('%s has a title, intro and disclaimer', async lang => {
        const content = await loadHrtGuideContent(lang);
        expect(content.title.trim().length).toBeGreaterThan(0);
        expect(content.intro.trim().length).toBeGreaterThan(0);
        expect(content.disclaimer.length).toBeGreaterThanOrEqual(3);
        const text = content.disclaimer.join(' ').toLowerCase();
        for (const needle of DISCLAIMER_NEEDLES[lang]) {
            expect(text).toContain(needle.toLowerCase());
        }
        expect(content.basicHeading.trim().length).toBeGreaterThan(0);
        expect(content.advancedHeading.trim().length).toBeGreaterThan(0);
        expect(content.extendedHeading.trim().length).toBeGreaterThan(0);
    });

    it('falls back to Chinese for zh-TW and yue, and to English for other languages', async () => {
        const [zh, en, zhTw, yue, ja] = await Promise.all([
            loadHrtGuideContent('zh'),
            loadHrtGuideContent('en'),
            loadHrtGuideContent('zh-TW'),
            loadHrtGuideContent('yue'),
            loadHrtGuideContent('ja'),
        ]);
        expect(zhTw).toBe(zh);
        expect(yue).toBe(zh);
        expect(ja).toBe(en);
    });

    it.each(['zh', 'en'] as const)('%s has the first basic sections in order', async lang => {
        const content = await loadHrtGuideContent(lang);
        expect(content.sections.map(section => section.id)).toEqual(expect.arrayContaining(BASIC_1));
        for (const id of BASIC_1) {
            const section = content.sections.find(item => item.id === id);
            expect(section?.level).toBe('basic');
            expect(section?.title.trim().length).toBeGreaterThan(0);
            expect(section?.blocks.length).toBeGreaterThan(0);
        }
    });

    it.each(['zh', 'en'] as const)('%s explains the gel ruler in grams and milligrams', async lang => {
        const content = await loadHrtGuideContent(lang);
        const gel = content.sections.find(section => section.id === 'gel');
        const text = JSON.stringify(gel);
        for (const needle of ['0.06%', '0.6 mg', '1.25 g', '0.75 mg', '2.5 g', '1.5 mg']) {
            expect(text).toContain(needle);
        }
        expect(text).toMatch(/包装|标签|说明书|label|pack/i);
    });

    it.each(['zh', 'en'] as const)('%s has the second basic sections in order', async lang => {
        const content = await loadHrtGuideContent(lang);
        expect(content.sections.map(section => section.id)).toEqual(expect.arrayContaining(BASIC_2));
        for (const id of BASIC_2) {
            const section = content.sections.find(item => item.id === id);
            expect(section?.level).toBe('basic');
            expect(section?.blocks.length).toBeGreaterThan(0);
        }
    });

    it.each(['zh', 'en'] as const)('%s says testosterone is not contraception', async lang => {
        const content = await loadHrtGuideContent(lang);
        const text = JSON.stringify(content.sections.find(section => section.id === 'testosterone'));
        expect(text).toMatch(lang === 'zh' ? /不是避孕|不能避孕/ : /not (a )?contraception|not birth control/i);
    });

    it.each(['zh', 'en'] as const)('%s has the first advanced sections in order', async lang => {
        const content = await loadHrtGuideContent(lang);
        expect(content.sections.map(section => section.id)).toEqual(expect.arrayContaining(ADVANCED_1));
        for (const id of ADVANCED_1) {
            const section = content.sections.find(item => item.id === id);
            expect(section?.level).toBe('advanced');
            expect(section?.blocks.length).toBeGreaterThan(0);
        }
    });

    it.each(['zh', 'en'] as const)('%s makes VTE and mania urgent', async lang => {
        const content = await loadHrtGuideContent(lang);
        const vte = JSON.stringify(content.sections.find(section => section.id === 'vte'));
        const mania = JSON.stringify(content.sections.find(section => section.id === 'mania-psychosis-sleep'));
        expect(vte).toMatch(lang === 'zh' ? /急救|立即就医/ : /emergency|urgent/i);
        expect(mania).toMatch(lang === 'zh' ? /急救|立即|精神科/ : /emergency|urgent|psychiatric/i);
    });

    it.each(['zh', 'en'] as const)('%s has the second advanced sections in order', async lang => {
        const content = await loadHrtGuideContent(lang);
        const ids = content.sections.map(section => section.id);
        const advanced2 = ids.filter(id => ADVANCED_2.includes(id));
        expect(advanced2).toEqual(ADVANCED_2);
        expect(ids[ids.indexOf('prolactin-meningioma') + 1]).toBe('cardio-metabolic-bone');
        for (const id of ADVANCED_2) {
            const section = content.sections.find(item => item.id === id);
            expect(section?.level).toBe('advanced');
            expect(section?.blocks.length).toBeGreaterThan(0);
        }
    });

    it.each(['zh', 'en'] as const)('%s lists the core monitoring labs', async lang => {
        const content = await loadHrtGuideContent(lang);
        const text = JSON.stringify(content.sections.find(section => section.id === 'labs')).toLowerCase();
        for (const needle of lang === 'zh'
            ? ['雌二醇', '睾酮', '血常规', '肝']
            : ['estradiol', 'testosterone', 'cbc', 'liver']) {
            expect(text).toContain(needle);
        }
    });

    it.each(['zh', 'en'] as const)('%s has all 26 sections in order with matching levels', async lang => {
        const content = await loadHrtGuideContent(lang);
        expect(content.sections.map(section => section.id)).toEqual(ALL_SECTIONS);
        const levels = content.sections.map(section => section.level);
        expect(levels.lastIndexOf('basic')).toBeLessThan(levels.indexOf('advanced'));
        expect(levels.lastIndexOf('advanced')).toBeLessThan(levels.indexOf('extended'));
    });

    it('keeps the planned block shape in every section in both languages', async () => {
        const [zh, en] = await Promise.all([loadHrtGuideContent('zh'), loadHrtGuideContent('en')]);
        for (const section of zh.sections) {
            expect(section.blocks.length).toBeGreaterThanOrEqual(3);
            expect(section.blocks.length).toBeLessThanOrEqual(6);
            expect(section.blocks.some(block => block.type === 'warn' || block.type === 'callout')).toBe(true);
            const enSection = en.sections.find(item => item.id === section.id);
            expect(enSection).toBeDefined();
            expect(enSection?.blocks.map(block => block.type)).toEqual(section.blocks.map(block => block.type));
        }
    });

    it.each(['zh', 'en'] as const)('%s has no empty strings or forbidden punctuation', async lang => {
        const content = await loadHrtGuideContent(lang);
        const strings = [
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
            ...content.sections.flatMap(section => [
                section.title,
                ...section.blocks.flatMap(block => {
                    if (block.type === 'ul' || block.type === 'ol') return block.items;
                    if (block.type === 'math') return block.caption ? [block.caption] : [];
                    if (block.type === 'mermaid') return block.caption ? [block.code, block.caption] : [block.code];
                    return [block.text];
                }),
            ]),
        ];
        for (const text of strings) {
            expect(text.trim().length).toBeGreaterThan(0);
            expect(text).not.toMatch(/—|→/);
        }
    });

    it.each(['zh', 'en'] as const)('%s closes every cited PMID in the references', async lang => {
        const content = await loadHrtGuideContent(lang);
        const body = JSON.stringify(content.sections.filter(section => section.id !== 'references'));
        const cited = new Set([...body.matchAll(/PMID\s*(\d{7,8})/g)].map(match => match[1]));
        const references = content.sections.find(section => section.id === 'references');
        const refsText = JSON.stringify(references);
        for (const pmid of cited) {
            expect(refsText).toContain(pmid);
        }
        expect(cited.size).toBeGreaterThanOrEqual(20);
    });

    it.each(['zh', 'en'] as const)('%s has renderable display math', async lang => {
        const content = await loadHrtGuideContent(lang);
        const math = content.sections.flatMap(section => section.blocks).filter(block => block.type === 'math');
        expect(math.length).toBeGreaterThan(0);
        for (const block of math) {
            expect(() =>
                katex.renderToString(block.text, { displayMode: true, throwOnError: true, strict: 'ignore' }),
            ).not.toThrow();
        }
    });
});
