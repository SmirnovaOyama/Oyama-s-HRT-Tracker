import { expect, test } from '@playwright/test';
import {
    confirmDialog,
    downloadCompleteBackup,
    gotoApp,
    nowHours,
    readStorage,
    registerUser,
    seedStorage,
    signedInStorage,
    stamp,
    type DoseEventFixture,
} from './helpers';

const event = (id: string, doseMG: number, updatedAt: number): DoseEventFixture => ({
    id,
    route: 'injection',
    ester: 'EV',
    doseMG,
    timeH: nowHours() - 24,
    extras: {},
    updatedAt,
});

test('keeps signed-out plan and supplies out of a first sign-in', async ({ page, context, request }) => {
    const user = await registerUser(request, 'adopt');
    const startedAt = Date.now() - 3_600_000;
    const plan = [
        {
            id: 'adopt-plan-1',
            route: 'injection',
            ester: 'EV',
            doseMG: 5,
            extras: {},
            everyDays: 7,
            timesPerDay: 1,
        },
    ];
    const supplies = [
        {
            id: 'adopt-supply-1',
            route: 'injection',
            ester: 'EV',
            pack: { kind: 'vial', ml: 5, mgPerMl: 10 },
            count: 2,
            startedAt,
        },
    ];

    await seedStorage(
        context,
        signedInStorage(user, {
            'hrt-plan': JSON.stringify(plan),
            'hrt-supplies': JSON.stringify(supplies),
        }),
    );

    await gotoApp(page);

    // The signed-out plan is importable, but only on request. Back out of the
    // offer so the rest of the test checks the default, non-adopting state.
    await expect(page.locator('[data-prompt="confirm"]')).toContainText('Import records saved while signed out');
    await confirmDialog(page, 'Cancel');

    const prefix = `hrt-u${user.user.id}-`;
    const read = (key: string) => page.evaluate(k => localStorage.getItem(k), key);

    // Signed-out entries stay in the anonymous namespace. They are never
    // copied or moved into whichever account signs in next.
    expect(JSON.parse((await read('hrt-plan')) ?? '[]')).toHaveLength(1);
    expect(JSON.parse((await read('hrt-supplies')) ?? '[]')).toHaveLength(1);
    expect(JSON.parse((await read(`${prefix}plan`)) ?? '[]')).toHaveLength(0);
    expect(JSON.parse((await read(`${prefix}supplies`)) ?? '[]')).toHaveLength(0);

    // The account view does not render the anonymous plan.
    await expect(page.getByText('Due today', { exact: true })).toHaveCount(0);

    // A complete backup is scoped to the account, so it must not carry the
    // anonymous plan or supplies.
    const bundle = await downloadCompleteBackup(page);
    expect(bundle.modes.transfem.plan).toHaveLength(0);
    expect(bundle.modes.transfem.supplies).toHaveLength(0);
});

test('imports signed-out records only after the person confirms', async ({ page, context, request }) => {
    const user = await registerUser(request, 'import');
    const localEvent = event('local-import-1', 5, stamp());

    await seedStorage(
        context,
        signedInStorage(user, {
            'hrt-events': JSON.stringify([localEvent]),
        }),
    );

    await gotoApp(page);

    const prompt = page.locator('[data-prompt="confirm"]');
    await expect(prompt).toContainText('Import records saved while signed out');
    await prompt.getByRole('button', { name: 'Import', exact: true }).click();

    const prefix = `hrt-u${user.user.id}-`;
    await expect
        .poll(async () => ((await readStorage<DoseEventFixture[]>(page, `${prefix}events`)) ?? []).map(e => e.id))
        .toEqual(['local-import-1']);

    // Importing merges into the account. It never moves or clears the
    // signed-out copy, which may belong to the next person on this device.
    expect(((await readStorage<DoseEventFixture[]>(page, 'hrt-events')) ?? []).map(e => e.id)).toEqual([
        'local-import-1',
    ]);
});
