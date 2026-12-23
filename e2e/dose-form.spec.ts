import { expect, test } from '@playwright/test';
import { Ester, Route } from '../src/domain';
import { baseStorage, gotoApp, nowHours, seedStorage } from './helpers';

// The dose form (DoseForm, design/system/README.md "The dose form"): the route
// is chosen by its drawing, the amount is a figure with its unit, and the last
// dose taken sits on top, one tap from being logged again.

test.use({ timezoneId: 'UTC' });

test('the last dose is one tap from being logged again', async ({ page, context }) => {
    const nowH = nowHours();
    await page.clock.setFixedTime(nowH * 3_600_000);
    await seedStorage(
        context,
        baseStorage({
            'hrt-events': JSON.stringify([
                { id: 'older', route: Route.oral, ester: Ester.E2, doseMG: 2, timeH: nowH - 240, extras: {} },
                { id: 'last', route: Route.injection, ester: Ester.EV, doseMG: 4, timeH: nowH - 96, extras: {} },
            ]),
        }),
    );
    await gotoApp(page);
    await page.getByRole('button', { name: 'History', exact: true }).click();
    await page.getByRole('button', { name: 'Add dose' }).first().click();

    // The History row under the form writes the same equivalent; the note
    // under the figure is the paragraph.
    const note = (text: string) => page.getByRole('paragraph').filter({ hasText: text });
    const route = (name: string) =>
        page.getByRole('group', { name: 'Route' }).getByRole('button', { name, exact: true });
    await expect(page.getByText('Last dose 4 days ago')).toBeVisible();
    await route('Oral').click();
    await expect(route('Oral')).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: 'Use the same dose' }).click();
    await expect(route('Injection')).toHaveAttribute('aria-pressed', 'true');
    await expect(route('Oral')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByLabel('Dose (mg)')).toHaveValue('4');
    await expect(note('3.06 mg as estradiol')).toBeVisible();
    // Already the same dose: the offer steps aside, and keeps its place.
    await expect(page.getByRole('button', { name: 'Use the same dose' })).toBeHidden();

    // The figure takes a new amount like any field.
    await page.getByLabel('Dose (mg)').fill('5');
    await expect(note('3.82 mg as estradiol')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use the same dose' })).toBeVisible();
});

test('with nothing logged yet there is no last dose, and the quick option says what it does', async ({
    page,
    context,
}) => {
    await seedStorage(context, baseStorage());
    await gotoApp(page);
    await page.getByRole('button', { name: 'History', exact: true }).click();
    await page.getByRole('button', { name: 'Add dose' }).first().click();

    await expect(page.getByRole('group', { name: 'Route' }).getByRole('button', { pressed: true })).toHaveCount(1);
    await expect(page.getByText(/^Last dose/)).toHaveCount(0);
    const keep = page.getByRole('button', { name: 'Save current dose as quick option' });
    await expect(keep).toBeDisabled();
    await page.getByLabel('Dose (mg)').fill('4');
    await expect(keep).toBeEnabled();
});
