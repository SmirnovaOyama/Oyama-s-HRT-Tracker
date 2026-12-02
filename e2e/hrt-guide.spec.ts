import { expect, test } from '@playwright/test';
import { baseStorage, seedStorage } from './helpers';

/** `guide` is the row in Settings and the page title; `disclaimer`, `lump`
 *  and `ruler` are words the reader must find on the page. `textLang` is the
 *  language the text is written in when it is not the app's own. */
const CASES = [
    {
        lang: 'en',
        settings: 'Settings',
        about: 'About',
        guide: 'HRT guide',
        disclaimer: 'Read this first',
        notAdvice: 'It is not medical advice',
        ruler: 'one full ruler is 2.5 g of gel, which holds 1.5 mg of estradiol',
        textLang: null,
    },
    {
        lang: 'ru',
        settings: 'Настройки',
        about: 'О приложении',
        guide: 'Справочник по ЗГТ',
        disclaimer: 'Сначала прочтите это',
        notAdvice: 'Это не медицинская консультация',
        ruler: 'одна полная линейка составляет 2,5 г геля, в которых 1,5 мг эстрадиола',
        textLang: null,
    },
    {
        lang: 'zh',
        settings: '设置',
        about: '关于',
        guide: 'HRT 用药指南',
        disclaimer: '免责声明',
        notAdvice: '本指南不构成医疗建议',
        ruler: '一整尺为 2.5 g 凝胶，含雌二醇 1.5 mg',
        textLang: null,
    },
    {
        // No Traditional Chinese text yet: the row is labelled in Traditional
        // Chinese and the article is the Simplified one, marked as such.
        lang: 'zh-TW',
        settings: '設定',
        about: '關於',
        guide: 'HRT 用藥指南',
        disclaimer: '免责声明',
        notAdvice: '本指南不构成医疗建议',
        ruler: '一整尺为 2.5 g 凝胶，含雌二醇 1.5 mg',
        textLang: 'zh',
    },
    {
        // Not translated yet: the row is labelled in Japanese, the text is English.
        lang: 'ja',
        settings: '設定',
        about: 'このアプリについて',
        guide: 'HRTガイド',
        disclaimer: 'Read this first',
        notAdvice: 'It is not medical advice',
        ruler: 'one full ruler is 2.5 g of gel, which holds 1.5 mg of estradiol',
        textLang: 'en',
    },
] as const;

for (const testCase of CASES) {
    test(`HRT guide opens from Settings and shows its text (${testCase.lang})`, async ({ page, context }) => {
        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));

        await seedStorage(context, baseStorage({ 'hrt-lang': testCase.lang }));
        await page.goto('/');

        await page.getByRole('button', { name: testCase.settings, exact: true }).click();
        await page.getByRole('tab', { name: testCase.about, exact: true }).click();
        await page.getByRole('button', { name: testCase.guide, exact: true }).click();

        // The disclaimer comes before anything else in the article.
        const article = page.locator('article.opsec-prose');
        const disclaimer = article.locator('.opsec-disclaimer');
        await expect(disclaimer.getByRole('heading', { name: testCase.disclaimer })).toBeVisible();
        await expect(disclaimer).toContainText(testCase.notAdvice);
        expect(await article.evaluate(node => node.firstElementChild?.className)).toContain('opsec-disclaimer');
        expect(await article.getAttribute('lang')).toBe(testCase.textLang);

        // One section from each reading level, and the ruler a newcomer asks about.
        for (const id of ['gel', 'breast-lumps', 'mood', 'red-flags', 'sources']) {
            await expect(page.locator(`#${id}`)).toBeAttached();
        }
        const gel = page.locator('#gel');
        await gel.scrollIntoViewIfNeeded();
        await expect(gel).toContainText(testCase.ruler);
        await expect(gel.locator('.opsec-math .katex')).toHaveCount(1);

        // The contents rail lists every section and jumps to the one clicked.
        const contents = page.locator('nav.opsec-contents');
        await expect(contents.getByRole('button')).toHaveCount(await page.locator('.opsec-section').count());
        const lumps = page.locator('#breast-lumps');
        await contents.getByRole('button', { name: await lumps.locator('h3').innerText(), exact: true }).click();
        await expect(lumps).toBeInViewport();

        expect(errors).toEqual([]);
    });
}

test('the security guide still opens beside the HRT guide', async ({ page, context }) => {
    await seedStorage(context, baseStorage({ 'hrt-lang': 'en' }));
    await page.goto('/');
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('tab', { name: 'About', exact: true }).click();

    await page.getByRole('button', { name: 'HRT guide', exact: true }).click();
    await expect(page.locator('#what-hrt-does')).toBeVisible();
    await page.goBack();

    await page.getByRole('button', { name: 'Everyday security', exact: true }).click();
    await expect(page.locator('#threat-model')).toBeVisible();
    await expect(page.locator('#what-hrt-does')).toHaveCount(0);
});
