import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { gotoApp, nowHours, registerUser, seedStorage, signedInStorage, stamp, type DoseEventFixture } from './helpers';

const event = (id: string, doseMG: number): DoseEventFixture => ({
    id,
    route: 'injection',
    ester: 'EV',
    doseMG,
    timeH: nowHours() - 24,
    extras: {},
    updatedAt: stamp(),
});

test('shows local storage diagnostics and downloads only health keys', async ({ page, context, request }) => {
    const user = await registerUser(request, 'diagnostics');
    const accountEvent = event('diag-account-1', 5);
    const localEvent = event('diag-local-1', 4);

    await seedStorage(
        context,
        signedInStorage(user, {
            'hrt-events': JSON.stringify([localEvent]),
            [`hrt-u${user.user.id}-events`]: JSON.stringify([accountEvent]),
        }),
    );

    await gotoApp(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Account' }).click();
    await page.getByRole('button', { name: /Storage diagnostics/ }).click();

    await expect(page.getByText('Signed-out records on this device')).toBeVisible();
    await expect(page.getByText('This account on this device')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download recovery snapshot/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^hrt-storage-diagnostics-.*\.json$/);

    const path = await download.path();
    expect(path).not.toBeNull();
    const parsed = JSON.parse(readFileSync(path!, 'utf8'));
    expect(parsed.meta.kind).toBe('hrt-storage-diagnostics');
    expect(parsed.entries.some((entry: { key: string }) => entry.key === 'hrt-events')).toBe(true);
    expect(parsed.entries.some((entry: { key: string }) => entry.key === `hrt-u${user.user.id}-events`)).toBe(true);
    expect(parsed.entries.some((entry: { key: string }) => entry.key.startsWith('auth_'))).toBe(false);
});
