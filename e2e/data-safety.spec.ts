import { expect, test } from '@playwright/test';
import {
    baseStorage,
    confirmDialog,
    dismissAlert,
    emptyMode,
    gotoApp,
    makeBundle,
    nowHours,
    pasteAndImport,
    pasteAndReplace,
    readStorage,
    seedStorage,
} from './helpers';

const event = (id: string, updatedAt = Date.now() - 60_000) => ({
    id,
    route: 'injection',
    ester: 'EV',
    doseMG: 2,
    timeH: nowHours() - 24,
    extras: {},
    updatedAt,
});

const ids = (records: unknown): string[] => {
    if (!Array.isArray(records)) {
        throw new Error(`expected a record array, got ${JSON.stringify(records)}`);
    }
    return records.map((record: { id: string }) => record.id).sort();
};

const bundleWith = (events: Array<ReturnType<typeof event>>) =>
    makeBundle({
        modes: {
            transfem: { ...emptyMode(), events },
            transmasc: emptyMode(),
        },
    });

/** A valid import always asks for confirmation before it writes anything. */
const mergeImport = async (page: Parameters<typeof pasteAndImport>[0], text: string) => {
    await pasteAndImport(page, text);
    const preview = page.locator('[data-prompt="confirm"]');
    await expect(preview).toBeVisible();
    await confirmDialog(page, 'Merge');
    const calibration = page.locator('[data-prompt="confirm"]');
    if (await calibration.isVisible()) {
        await expect(calibration).toContainText("Use the backup's calibration");
        await confirmDialog(page, "Use the backup's");
    }
    const done = page.locator('[data-prompt="alert"]');
    await expect(done).toContainText('Backup merged.');
    await dismissAlert(page);
};

test.describe('data safety when a user makes a mistake', () => {
    test('a malformed merge import leaves existing records untouched', async ({ page }) => {
        await seedStorage(page.context(), baseStorage({ 'hrt-events': JSON.stringify([event('keep-me')]) }));
        await gotoApp(page);
        await pasteAndImport(page, '{bad json');
        await expect(page.locator('[data-prompt="alert"]')).toContainText(
            'Import failed. Please check that the file is valid.',
        );
        await dismissAlert(page);
        expect(ids(await readStorage(page, 'hrt-events'))).toEqual(['keep-me']);
    });

    test('a malformed replace never wipes the device', async ({ page }) => {
        await seedStorage(page.context(), baseStorage({ 'hrt-events': JSON.stringify([event('replace-keep')]) }));
        await gotoApp(page);
        await pasteAndReplace(page, '{"format":"wrong"');
        await expect(page.locator('[data-prompt="alert"]')).toContainText('Import failed');
        await dismissAlert(page);
        expect(ids(await readStorage(page, 'hrt-events'))).toEqual(['replace-keep']);
    });

    test('a merge import adds records without dropping the old ones', async ({ page }) => {
        await seedStorage(page.context(), baseStorage({ 'hrt-events': JSON.stringify([event('before-import')]) }));
        await gotoApp(page);
        await mergeImport(page, JSON.stringify(bundleWith([event('from-file')])));
        await expect
            .poll(async () => ids(await readStorage(page, 'hrt-events')))
            .toEqual(['before-import', 'from-file']);
    });

    test('importing the same file twice does not duplicate records', async ({ page }) => {
        await seedStorage(page.context(), baseStorage());
        await gotoApp(page);
        const bundle = bundleWith([event('only-once')]);
        await mergeImport(page, JSON.stringify(bundle));
        await expect.poll(async () => ids(await readStorage(page, 'hrt-events'))).toEqual(['only-once']);
        await mergeImport(page, JSON.stringify(bundle));
        await page.waitForTimeout(1_000);
        expect(ids(await readStorage(page, 'hrt-events'))).toEqual(['only-once']);
    });

    test('records survive a 181-day jump forward and a jump back', async ({ page }) => {
        await page.clock.install({ time: new Date('2026-12-07T12:00:00Z') });
        await seedStorage(page.context(), baseStorage({ 'hrt-events': JSON.stringify([event('clock-keep')]) }));
        await gotoApp(page);
        await page.clock.setSystemTime(new Date('2027-06-06T12:00:00Z'));
        await page.reload();
        await expect.poll(async () => ids(await readStorage(page, 'hrt-events'))).toEqual(['clock-keep']);
        await page.clock.setSystemTime(new Date('2025-06-01T12:00:00Z'));
        await page.reload();
        await expect.poll(async () => ids(await readStorage(page, 'hrt-events'))).toEqual(['clock-keep']);
    });

    test('a record stamped years in the future is still shown after reload', async ({ page }) => {
        const future = Date.now() + 5 * 365 * 24 * 60 * 60 * 1000;
        await seedStorage(
            page.context(),
            baseStorage({ 'hrt-events': JSON.stringify([event('future-record', future)]) }),
        );
        await gotoApp(page);
        await page.reload();
        await expect.poll(async () => ids(await readStorage(page, 'hrt-events'))).toEqual(['future-record']);
    });
});
