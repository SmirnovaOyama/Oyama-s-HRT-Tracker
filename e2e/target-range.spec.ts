import { expect, test, type Page } from '@playwright/test';
import { Ester, ExtraKey, Route } from '../src/domain';
import { baseStorage, gotoApp, nowHours, seedStorage } from './helpers';

// A 100 µg/day patch holds estradiol near 73 pg/mL: under the default
// 100–200 pg/mL, and inside the 250–600 pmol/L a reader asked for (issue #400).
const patches = (nowH: number) =>
    Array.from({ length: 20 }, (_, i) => ({
        id: `synthetic-patch-${i}`,
        route: Route.patchApply,
        ester: Ester.E2,
        doseMG: 0,
        timeH: nowH - 2 - i * 84,
        extras: { [ExtraKey.releaseRateUGPerDay]: 100, [ExtraKey.patchWearH]: 84 },
    }));

const openTarget = async (page: Page) => {
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    const target = page.getByRole('button', { name: /^Target range/ });
    // A phone lists the sections of the settings first.
    const general = page.getByRole('button', { name: /^General/ });
    await expect(target.or(general).first()).toBeVisible();
    if (!(await target.isVisible())) await general.click();
    await target.click();
    await expect(page.getByRole('switch', { name: /Show the target range/ })).toBeVisible();
};

test.beforeEach(async ({ context, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await seedStorage(context, baseStorage({ 'hrt-events': JSON.stringify(patches(nowHours())) }));
    await gotoApp(page);
});

test('a chosen range is what the Overview holds the level against, and it is kept', async ({ page }) => {
    await expect(page.getByText('Luteal-phase level').first()).toBeAttached();

    await openTarget(page);
    await page.getByRole('button', { name: 'Australian guidance 250–600 pmol/L' }).click();
    await expect(page.getByLabel('Minimum')).toHaveValue('250');
    // The unit rewrites the figures, not the range.
    await page.getByRole('tab', { name: 'pg/mL' }).click();
    await expect(page.getByLabel('Minimum')).toHaveValue('68.1');
    await page.getByRole('tab', { name: 'pmol/L' }).click();
    await expect(page.getByLabel('Maximum')).toHaveValue('600');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Target range/ })).toContainText('250–600 pmol/L');

    await page.reload();
    await page.getByRole('button', { name: 'Overview', exact: true }).click();
    await expect(page.getByText('Within your target range').first()).toBeAttached();
});

// Limits so close together that their figures do not fit side by side on a phone.
for (const width of [375, 390]) {
    test(`the limits of a narrow range can be read at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 667 });
        for (const [low, high, written] of [
            ['150', '170', ['150–170']],
            ['900', '1000', ['900–1000']],
            ['100', '200', ['100', '200']],
        ] as const) {
            await openTarget(page);
            await page.getByRole('tab', { name: 'pg/mL' }).click();
            await page.getByLabel('Minimum').fill(low);
            await page.getByLabel('Maximum').fill(high);
            await page.getByRole('button', { name: 'Save', exact: true }).click();
            await page.getByRole('button', { name: 'Overview', exact: true }).click();
            const labels = page.locator('.rail-label.bottom-0:visible');
            await expect(labels).toHaveText([...written]);
            const boxes = await labels.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
            for (const [i, box] of boxes.entries()) {
                expect(box.left).toBeGreaterThanOrEqual(0);
                expect(box.right).toBeLessThanOrEqual(width);
                if (i > 0) expect(box.left).toBeGreaterThan(boxes[i - 1].right + 4);
            }
        }
    });
}

test('a refused Save on a small phone leads to the limit to correct', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openTarget(page);
    const save = page.getByRole('button', { name: 'Save', exact: true });
    const message = page.getByText(/Enter a minimum below the maximum/);
    for (const [low, high, field] of [
        ['300', '200', 'Minimum'],
        ['100', '', 'Maximum'],
    ] as const) {
        await page.getByLabel('Minimum').fill(low);
        await page.getByLabel('Maximum').fill(high);
        await save.scrollIntoViewIfNeeded();
        await save.click();
        await expect(page.getByLabel(field)).toBeFocused();
        // In sight for real, and not under the header.
        for (const part of [page.getByLabel(field), message]) {
            const seen = await part.evaluate(el => {
                const box = el.getBoundingClientRect();
                const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
                return top === el || el.contains(top);
            });
            expect(seen).toBe(true);
        }
    }
});

test('unusable limits are turned down, and the range can be switched off', async ({ page }) => {
    await openTarget(page);
    await page.getByLabel('Minimum').fill('300');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText(/Enter a minimum below the maximum/)).toBeVisible();

    await page.getByRole('switch', { name: /Show the target range/ }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Target range/ })).toContainText('Off');
    await page.getByRole('button', { name: 'Overview', exact: true }).click();
    await expect(page.locator('[data-picture="chart"]')).toBeVisible();
    await expect(page.locator('[data-picture="chart"]').getByText('Target', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Luteal-phase level')).toHaveCount(0);
});
