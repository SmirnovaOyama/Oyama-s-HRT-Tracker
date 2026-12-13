import { expect, test } from '@playwright/test';
import { baseStorage, gotoApp, readStorage, seedStorage } from './helpers';

test('a dose-only plan edit keeps the original custom fraction behind a capped hold time', async ({
    context,
    page,
}) => {
    const plan = {
        id: 'legacy-hold',
        route: 'sublingual',
        ester: 'E2',
        doseMG: 1,
        everyDays: 1,
        timesPerDay: 1,
        extras: { sublingualTheta: 0.81 },
    };
    await seedStorage(context, baseStorage({ 'hrt-plan': JSON.stringify([plan]) }));
    await gotoApp(page);
    await page.getByRole('button', { name: 'Medication plan', exact: true }).click();
    await page.getByRole('button', { name: /Sublingual/i }).click();
    await page.getByRole('spinbutton', { name: /Dose/ }).fill('1.5');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect.poll(() => readStorage(page, 'hrt-plan')).toMatchObject([{ doseMG: 1.5, extras: plan.extras }]);
});
