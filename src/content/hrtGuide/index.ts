import type { OpSecContent } from '../opsec/types';

/** The languages the HRT guide has been written in. */
export type HrtGuideLang = 'en' | 'ru' | 'zh';

/** Each language is its own chunk, fetched only when the guide is opened. */
const LOADERS: Record<HrtGuideLang, () => Promise<{ default: OpSecContent }>> = {
    en: () => import('./en'),
    ru: () => import('./ru'),
    zh: () => import('./zh'),
};

/** Readers of Traditional Chinese and Cantonese get the Simplified Chinese
 *  text until a Traditional one is written: it is far closer to them than
 *  English. Every other language without a translation reads English. */
const NEAREST: Record<string, HrtGuideLang> = {
    'zh-TW': 'zh',
    yue: 'zh',
};

const loaded = new Map<HrtGuideLang, OpSecContent>();

const keyFor = (lang: string): HrtGuideLang => (lang in LOADERS ? (lang as HrtGuideLang) : (NEAREST[lang] ?? 'en'));

/** The language the guide is actually shown in for a reader of `lang`. */
export const hrtGuideLangFor = (lang: string): HrtGuideLang => keyFor(lang);

/** The guide in this language if it has already been fetched. */
export function peekHrtGuideContent(lang: string): OpSecContent | null {
    return loaded.get(keyFor(lang)) ?? null;
}

export async function loadHrtGuideContent(lang: string): Promise<OpSecContent> {
    const key = keyFor(lang);
    const cached = loaded.get(key);
    if (cached) return cached;
    const content = (await LOADERS[key]()).default;
    loaded.set(key, content);
    return content;
}
