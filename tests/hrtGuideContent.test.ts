import { describe, expect, it } from 'vitest';
import { loadHrtGuideContent } from '../src/content/hrt-guide';

const DISCLAIMER_NEEDLES = {
    zh: ['不构成医疗建议', '说明书', '急救'],
    en: ['not medical advice', 'label', 'emergency'],
} as const;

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
});
