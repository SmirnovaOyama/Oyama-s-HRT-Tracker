import { expect, test, type Page } from '@playwright/test';
import { baseStorage, gotoApp, seedStorage } from './helpers';

// The app answers the reader's own display settings (src/styles/adaptive.css,
// design/system/README.md "Adapts to the reader"). These pin the parts that
// went missing before: in a contrast theme the switch, the chosen chip and the
// capsule buttons were said only with fills and shadows, which the browser
// drops; with more contrast asked for, nothing changed at all.

/** A system colour as this browser resolves it right now. */
const systemColor = (page: Page, name: string) =>
    page.evaluate(color => {
        const probe = document.createElement('span');
        probe.style.cssText = `forced-color-adjust:none;color:${color}`;
        document.body.appendChild(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
    }, name);

const openDoseForm = async (page: Page) => {
    await page.getByRole('button', { name: 'History', exact: true }).click();
    await page.getByRole('button', { name: 'Add dose' }).first().click();
    await expect(page.getByRole('switch').first()).toBeVisible();
};

test('a contrast theme still shows the chosen chip, the switch and button edges', async ({ page, context }) => {
    await seedStorage(context, baseStorage());
    await page.emulateMedia({ forcedColors: 'active' });
    await gotoApp(page);
    await openDoseForm(page);

    const highlight = await systemColor(page, 'Highlight');
    const chosen = page.locator('.chip-on').first();
    await expect(chosen).toHaveCSS('background-color', highlight);

    const track = page.getByRole('switch').first();
    expect(await track.evaluate(el => getComputedStyle(el).boxShadow)).not.toBe('none');
    const knob = track.locator('.switch-knob');
    expect(await knob.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(
        await track.evaluate(el => getComputedStyle(el).backgroundColor),
    );

    const save = page.locator('.btn-primary:visible').first();
    await expect(save).toHaveCSS('border-top-width', '2px');
    await expect(save).toHaveCSS('border-top-style', 'solid');
});

test('more contrast deepens the quiet tokens, and only when asked', async ({ page, context }) => {
    await seedStorage(context, baseStorage());
    const token = (name: string) =>
        page.evaluate(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

    await page.emulateMedia({ contrast: 'no-preference' });
    await gotoApp(page);
    const mutedAtRest = await token('--text-muted');

    await page.emulateMedia({ contrast: 'more' });
    await expect.poll(() => token('--text-muted')).not.toBe(mutedAtRest);
    expect(await token('--hairline')).toBe('1px');
    const nav = page.locator('.glass').first();
    if (await nav.count()) {
        expect(await nav.evaluate(el => getComputedStyle(el).backdropFilter)).toBe('none');
    }

    await page.emulateMedia({ contrast: 'no-preference' });
    await expect.poll(() => token('--text-muted')).toBe(mutedAtRest);
});

test('the page area is the one main landmark, and a page with a way back has a heading', async ({ page, context }) => {
    await seedStorage(context, baseStorage());
    await gotoApp(page);
    await expect(page.getByRole('main')).toHaveCount(1);

    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('button', { name: /Supplies/ }).click();
    const heading = page.getByRole('heading', { level: 1 }).filter({ hasText: 'Supplies' });
    await expect(heading).toBeVisible();
    await expect(heading.getByRole('button')).toBeVisible();
    await expect(page.getByRole('main')).toHaveCount(1);
});
