import type { GuideContent } from '../guide/types';

export type HrtGuideLang = 'zh' | 'en';

export type HrtGuideContent = GuideContent;

const LOADERS: Record<HrtGuideLang, () => Promise<{ default: GuideContent }>> = {
    zh: () => import('./zh'),
    en: () => import('./en'),
};

const loaded = new Map<HrtGuideLang, GuideContent>();

const keyFor = (lang: string): HrtGuideLang =>
    lang === 'zh' || lang === 'zh-TW' || lang === 'yue' ? 'zh' : 'en';

export function peekHrtGuideContent(lang: string): GuideContent | null {
    return loaded.get(keyFor(lang)) ?? null;
}

export async function loadHrtGuideContent(lang: string): Promise<GuideContent> {
    const key = keyFor(lang);
    const cached = loaded.get(key);
    if (cached) return cached;
    const content = (await LOADERS[key]()).default;
    loaded.set(key, content);
    return content;
}
