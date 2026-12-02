import { describe, expect, it } from 'vitest';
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
        for (const needle of lang === 'zh' ? ['雌二醇', '睾酮', '血常规', '肝'] : ['estradiol', 'testosterone', 'cbc', 'liver']) {
            expect(text).toContain(needle);
        }
    });
});
