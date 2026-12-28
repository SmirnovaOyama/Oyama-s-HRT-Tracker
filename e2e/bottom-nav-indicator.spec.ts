import { expect, test, type Page } from '@playwright/test';
import { baseStorage, seedStorage } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

async function openApp(page: Page) {
    await page.goto('/');
    await expect(page.locator('nav.bottom-nav')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible();
}

async function expectLineOnActiveTab(page: Page) {
    const nav = page.locator('nav.bottom-nav');
    const active = nav.locator('button[aria-current="page"]');
    const line = nav.locator('[data-nav-line]');
    const dot = nav.locator('[data-nav-dot]');
    const firstTab = nav.locator('button').first();
    const lastTab = nav.locator('button').last();
    await expect(line).toBeVisible();
    await expect(dot).toBeVisible();
    await expect
        .poll(async () => {
            const [activeBox, lineBox, dotBox, firstBox, lastBox] = await Promise.all([
                active.boundingBox(),
                line.boundingBox(),
                dot.boundingBox(),
                firstTab.boundingBox(),
                lastTab.boundingBox(),
            ]);
            if (!activeBox || !lineBox || !dotBox || !firstBox || !lastBox) return Number.POSITIVE_INFINITY;
            const activeCenter = activeBox.x + activeBox.width / 2;
            const dotCenter = dotBox.x + dotBox.width / 2;
            const lineCenterY = lineBox.y + lineBox.height / 2;
            const dotCenterY = dotBox.y + dotBox.height / 2;
            const rowLeft = firstBox.x;
            const rowRight = lastBox.x + lastBox.width;
            return Math.max(
                Math.abs(dotCenter - activeCenter),
                Math.abs(lineCenterY - dotCenterY),
                Math.abs(lineBox.x - rowLeft),
                Math.abs(lineBox.x + lineBox.width - rowRight),
                dotCenter < firstBox.x || dotCenter > rowRight ? Number.POSITIVE_INFINITY : 0,
            );
        })
        .toBeLessThan(2);

    const [firstBox, lastBox, lineBox] = await Promise.all([
        firstTab.boundingBox(),
        lastTab.boundingBox(),
        line.boundingBox(),
    ]);
    // The line runs all the way across the bar, from the first tab to the last.
    expect(lineBox!.width).toBeGreaterThanOrEqual(lastBox!.x + lastBox!.width - firstBox!.x - 2);
}

test.describe('phone bottom nav indicator', () => {
    test('the ink line follows the active tab', async ({ context, page }) => {
        await seedStorage(context, baseStorage());
        await openApp(page);

        const nav = page.locator('nav.bottom-nav');
        const indicator = nav.locator('[data-nav-indicator]');
        await expect(indicator).toBeVisible();
        await expect(nav.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute(
            'aria-current',
            'page',
        );
        await expectLineOnActiveTab(page);

        await nav.getByRole('button', { name: 'History', exact: true }).click();
        await expect(nav.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
        await expectLineOnActiveTab(page);
    });

    test('the line bead leaps in an arc and presses the line down before rebounding', async ({ context, page }) => {
        await seedStorage(context, baseStorage());
        await openApp(page);

        const nav = page.locator('nav.bottom-nav');
        const history = nav.getByRole('button', { name: 'History', exact: true });

        const [overviewBox, historyBox] = await Promise.all([
            nav.getByRole('button', { name: 'Overview', exact: true }).boundingBox(),
            history.boundingBox(),
        ]);
        const overviewCenter = overviewBox!.x + overviewBox!.width / 2;
        const historyCenter = historyBox!.x + historyBox!.width / 2;

        // Hold the animations so the leap, press and rebound shapes can be checked
        // rather than raced.
        await page.evaluate(() => {
            const w = window as typeof window & { __navAnimations?: Animation[] };
            w.__navAnimations = [];
            const orig = Element.prototype.animate;
            Element.prototype.animate = function (this: Element, ...args: Parameters<Element['animate']>) {
                const anim = orig.apply(this, args);
                if (this.matches('[data-nav-dot], [data-nav-line], .nav-line-half')) {
                    anim.pause();
                    w.__navAnimations!.push(anim);
                }
                return anim;
            };
        });

        await history.click();
        await expect(history).toHaveAttribute('aria-current', 'page');
        await page.waitForFunction(
            () => (window as typeof window & { __navAnimations?: Animation[] }).__navAnimations!.length >= 1,
        );

        const state = await page.evaluate(() => {
            const w = window as typeof window & { __navAnimations?: Animation[] };
            const animations = w.__navAnimations!;
            const effectOf = (anim: Animation) => anim.effect as KeyframeEffect | null;
            const timing = (selector: string) => {
                const anim = animations.find(a => effectOf(a)?.target?.matches(selector));
                if (!anim) throw new Error(`no animation for ${selector}`);
                const t = effectOf(anim)!.getTiming();
                return {
                    anim,
                    delay: Number(t.delay) || 0,
                    duration: Number(t.duration) || 0,
                };
            };
            const jumpAnim = animations.find(a =>
                effectOf(a)
                    ?.getKeyframes()
                    .some(frame => 'transform' in frame),
            )!;
            const jumpTiming = effectOf(jumpAnim)!.getTiming();
            const jumpDuration = Number(jumpTiming.duration) || 0;
            const bend = timing('.nav-line-half-left');
            const dotPress = animations.find(a => effectOf(a)?.target?.matches('[data-nav-dot]') && a !== jumpAnim)!;

            const setTime = (time: number) => {
                for (const anim of animations) anim.currentTime = time;
            };
            const rect = (selector: string) => {
                const r = document.querySelector(selector)!.getBoundingClientRect();
                return {
                    x: r.x,
                    y: r.y,
                    width: r.width,
                    height: r.height,
                    right: r.right,
                    bottom: r.bottom,
                    cx: r.x + r.width / 2,
                    cy: r.y + r.height / 2,
                };
            };
            const sag = (selector: string, direction: number) => {
                const el = document.querySelector(selector)!;
                const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform);
                return direction * (el as HTMLElement).offsetWidth * matrix.b;
            };
            const restDotY = rect('[data-nav-dot]').cy;
            const maxEnd = Math.max(
                ...animations.map(anim => {
                    const t = effectOf(anim)!.getTiming();
                    return (Number(t.delay) || 0) + (Number(t.duration) || 0);
                }),
            );

            setTime(jumpDuration * 0.45);
            const mid = {
                line: rect('[data-nav-line]'),
                dot: rect('[data-nav-dot]'),
                sagLeft: sag('.nav-line-half-left', 1),
                sagRight: sag('.nav-line-half-right', -1),
            };

            setTime(bend.delay + bend.duration * 0.28);
            const pressed = {
                dot: rect('[data-nav-dot]'),
                sagLeft: sag('.nav-line-half-left', 1),
                sagRight: sag('.nav-line-half-right', -1),
            };

            setTime(bend.delay + bend.duration * 0.58);
            const rebound = {
                dot: rect('[data-nav-dot]'),
                sagLeft: sag('.nav-line-half-left', 1),
                sagRight: sag('.nav-line-half-right', -1),
            };

            return { mid, pressed, rebound, maxEnd, restDotY, hasDotPress: Boolean(dotPress) };
        });

        // Mid-flight: the bead is in the air between the tabs and the line stays level.
        expect(state.mid.dot.cy).toBeLessThan(state.mid.line.cy - 2);
        expect(state.mid.dot.cx).toBeGreaterThan(overviewCenter + 1);
        expect(state.mid.dot.cx).toBeLessThan(historyCenter - 1);
        expect(Math.abs(state.mid.sagLeft)).toBeLessThan(0.2);
        expect(Math.abs(state.mid.sagRight)).toBeLessThan(0.2);

        // Landing: the bead sinks and the line bows down under it.
        expect(state.hasDotPress).toBe(true);
        expect(state.pressed.sagLeft).toBeGreaterThan(1.5);
        expect(state.pressed.sagRight).toBeGreaterThan(1.5);
        expect(Math.abs(state.pressed.sagLeft - state.pressed.sagRight)).toBeLessThan(0.8);
        expect(state.pressed.dot.cy).toBeGreaterThan(state.restDotY + 0.8);

        // Rebound: the line springs slightly past level, while the bead settles rather than hopping.
        expect(state.rebound.sagLeft).toBeLessThan(-0.1);
        expect(state.rebound.sagRight).toBeLessThan(-0.1);
        expect(Math.abs(state.rebound.dot.cy - state.restDotY)).toBeLessThan(0.8);

        // The whole gesture is brisk rather than lingering on the old slow timing.
        expect(state.maxEnd).toBeLessThanOrEqual(400);

        await page.evaluate(() => {
            for (const anim of (window as typeof window & { __navAnimations?: Animation[] }).__navAnimations!) {
                anim.finish();
            }
        });
        await expectLineOnActiveTab(page);
    });

    test('the indicator lands directly on the active tab with reduced motion', async ({ context, page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await seedStorage(context, baseStorage());
        await openApp(page);

        const nav = page.locator('nav.bottom-nav');
        await expect(nav.locator('[data-nav-indicator]')).toBeVisible();

        await nav.getByRole('button', { name: 'Labs', exact: true }).click();
        await expectLineOnActiveTab(page);
        const animations = await nav
            .locator('[data-nav-line], [data-nav-dot], .nav-line-half')
            .evaluateAll(els => els.reduce((count, el) => count + el.getAnimations().length, 0));
        expect(animations).toBe(0);
    });
});
