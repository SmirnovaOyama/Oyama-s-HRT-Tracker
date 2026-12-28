import { expect, test } from '@playwright/test';
import { Ester, Route } from '../src/domain';
import { baseStorage, seedStorage } from './helpers';

test.use({ timezoneId: 'UTC' });

const hours = (iso: string) => new Date(iso).getTime() / 3600000;
const doses = Array.from({ length: 40 }, (_, i) => ({
    id: `dose-${i}`,
    route: Route.injection,
    ester: Ester.EV,
    doseMG: 4,
    timeH: hours('2026-03-02T09:00:00Z') + i * 7 * 24,
    extras: {},
}));
const storage = baseStorage({
    'hrt-weight': '70',
    'hrt-events': JSON.stringify(doses),
    'hrt-lab-results': JSON.stringify([
        { id: 'lab-1', timeH: hours('2026-06-05T09:00:00Z'), concValue: 180, unit: 'pg/ml' },
    ]),
});

test('December offers the year from the Overview, and Back returns there', async ({ context, page }) => {
    await seedStorage(context, storage);
    await page.clock.setFixedTime(new Date('2026-12-22T12:00:00Z'));
    await page.goto('/');
    await page.getByRole('button', { name: 'Your 2026 in review' }).click();
    await expect(page.getByRole('heading', { name: '2026', exact: true })).toBeVisible();
    await expect(page.getByText('Estradiol valerate', { exact: true })).toBeVisible();

    // Names and results are asked for, never there by default.
    for (const name of ['Medicine names', 'Lab results'])
        await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('img[src^="blob:"]')).toBeVisible();
    const saved = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save image' }).click();
    expect((await saved).suggestedFilename()).toBe('transgender-hrt-tracker-2026.png');

    await page.goBack();
    await expect(page.getByRole('button', { name: 'Your 2026 in review' })).toBeVisible();
});

test('The rest of the year it is in Settings, Data management', async ({ context, page }) => {
    await seedStorage(context, storage);
    await page.clock.setFixedTime(new Date('2026-07-01T12:00:00Z'));
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'What-if' })).toBeVisible();
    await expect(page.getByRole('button', { name: /in review/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
    await page.getByRole('tab', { name: 'Data management' }).click();
    await page.getByRole('button', { name: 'Year in review' }).click();
    // Only the doses taken by then: 2 March to 29 June is 18 weeks.
    await expect(page.locator('dd').first()).toHaveText('18');
});
