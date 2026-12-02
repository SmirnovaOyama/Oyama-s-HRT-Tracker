import { expect, test } from '@playwright/test';
import { baseStorage, seedStorage } from './helpers';

const CASES = [
    {
        lang: 'zh',
        settings: '设置',
        about: '关于',
        nav: 'HRT 指南',
        title: 'HRT 用药、反应与安全指南',
        disclaimer: '免责声明',
    },
    {
        lang: 'en',
        settings: 'Settings',
        about: 'About',
        nav: 'HRT guide',
        title: 'HRT medicines, effects and safety',
        disclaimer: 'Disclaimer',
    },
] as const;

for (const testCase of CASES) {
    test(`HRT guide opens from About (${testCase.lang})`, async ({ page, context }) => {
        await seedStorage(context, baseStorage({ 'hrt-lang': testCase.lang }));
        await page.goto('/');

        await page.getByRole('button', { name: testCase.settings, exact: true }).click();
        await page.getByRole('tab', { name: testCase.about, exact: true }).click();
        await page.getByRole('button', { name: testCase.nav, exact: true }).click();

        await expect(page.getByText(testCase.title, { exact: true })).toBeVisible();
        await expect(page.getByRole('heading', { name: testCase.disclaimer })).toBeVisible();

        const gel = page.locator('#gel');
        await gel.scrollIntoViewIfNeeded();
        await expect(gel).toContainText('0.06%');
        await expect(gel).toContainText('1.25 g');
        await expect(gel).toContainText('0.75 mg');
    });
}
