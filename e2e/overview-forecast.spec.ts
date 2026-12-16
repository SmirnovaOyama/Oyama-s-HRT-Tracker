import { expect, test, type Page, type BrowserContext } from '@playwright/test';
import {
    computeCalibration,
    DEFAULT_PK_PARAMS,
    Ester,
    interpolateConcentration_E2,
    Route,
    runSimulation,
    runSimulationWithParams,
} from '../src/domain';
import { baseStorage, nowHours, seedStorage } from './helpers';

test.use({ timezoneId: 'UTC' });

test('Overview uses fitted estradiol clearance after the recorded dose has washed out', async ({ context, page }) => {
    const nowH = nowHours();
    const dose = {
        id: 'synthetic-record',
        route: Route.injection,
        ester: Ester.EV,
        doseMG: 4,
        timeH: nowH - 30 * 24 + 6,
        extras: {},
    };
    const withClearance = (kMul: number) => ({
        ...DEFAULT_PK_PARAMS,
        e2_kClear: DEFAULT_PK_PARAMS.e2_kClear * kMul,
        e2_kClearInj: DEFAULT_PK_PARAMS.e2_kClearInj * kMul,
    });
    const recorded = runSimulation([dose], 70)!;
    const labReference = runSimulationWithParams([dose], 70, withClearance(1.6))!;
    const labs = [12, 72, 152].map((offset, index) => {
        const timeH = dose.timeH + offset;
        return {
            id: `synthetic-lab-${index}`,
            timeH,
            concValue: interpolateConcentration_E2(labReference, timeH)!,
            unit: 'pg/ml' as const,
        };
    });
    const fit = computeCalibration(recorded, [dose], 70, labs, 'mipd');
    const scheduled = { ...dose, id: 'synthetic-projection', timeH: nowH + 6 };
    const combined = runSimulationWithParams([dose, scheduled], 70, withClearance(fit.kMul))!;
    const expected = interpolateConcentration_E2(combined, nowH + 18)! * fit.scale;
    expect(fit.kMul).toBeGreaterThan(1.3);
    expect(interpolateConcentration_E2(recorded, nowH + 18)).toBeLessThan(1);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.setFixedTime(nowH * 3_600_000);
    await seedStorage(
        context,
        baseStorage({
            'app-show-prediction': 'true',
            'hrt-weight': '70',
            'hrt-cal-method': 'mipd',
            'hrt-events': JSON.stringify([dose]),
            'hrt-lab-results': JSON.stringify(labs),
            'hrt-plan': JSON.stringify([{ ...dose, id: 'synthetic-plan', everyDays: 30, timesPerDay: 1 }]),
        }),
    );
    await page.goto('/');
    await page.getByRole('tab', { name: 'All', exact: true }).click();
    const plotted = await forecastAt(page, nowH - dose.timeH, 18);
    expect(Math.abs(plotted - expected), `Plotted ${plotted} pg/mL, reference ${expected} pg/mL`).toBeLessThan(1.5);
});

async function forecastAt(page: Page, recordAgeH: number, offsetH: number) {
    const forecast = page.locator('path[stroke-dasharray="5 4"][d^="M"]');
    await expect(forecast).toBeVisible();
    return forecast.evaluate(
        (element, { recordAgeH, offsetH }) => {
            const path = element as SVGPathElement;
            const svg = path.ownerSVGElement!;
            const nowLine = [...svg.querySelectorAll<SVGLineElement>('line[stroke-dasharray="2 4"]')].find(
                line => line.x1.baseVal.value === line.x2.baseVal.value,
            )!;
            const nowX = nowLine.x1.baseVal.value;
            const doseX = svg.querySelector<SVGCircleElement>('[data-dose-marker] circle')!.cx.baseVal.value;
            const x = nowX + (offsetH * (nowX - doseX)) / recordAgeH;
            const ticks = [...svg.querySelectorAll<SVGLineElement>('line:not([stroke-dasharray])')]
                .flatMap(line => {
                    const label = line.nextElementSibling;
                    const y = line.y1.baseVal.value;
                    return label?.tagName === 'text' && y === line.y2.baseVal.value
                        ? [{ y, value: Number(label.textContent) }]
                        : [];
                })
                .filter(tick => Number.isFinite(tick.value))
                .sort((a, b) => a.y - b.y);
            const top = ticks[0];
            const bottom = ticks.at(-1)!;
            let lo = 0;
            let hi = path.getTotalLength();
            for (let i = 0; i < 24; i++) {
                const mid = (lo + hi) / 2;
                if (path.getPointAtLength(mid).x < x) lo = mid;
                else hi = mid;
            }
            // At the cutoff even subpixel rounding of x can put us on a nearby vertical step.
            const y = path.getPointAtLength(offsetH === 0 ? 0 : (lo + hi) / 2).y;
            return top.value + ((y - top.y) / (bottom.y - top.y)) * (bottom.value - top.value);
        },
        { recordAgeH, offsetH },
    );
}

async function openPatchForecast(context: BrowserContext, page: Page, withPlan: boolean, method = 'mipd') {
    const nowH = nowHours();
    const patch = {
        id: 'record',
        route: Route.patchApply,
        ester: Ester.E2,
        doseMG: 0,
        timeH: nowH - 82,
        extras: { releaseRateUGPerDay: 100, patchWearH: 72 },
    };
    const plan = { ...patch, id: 'plan', everyDays: 7, timesPerDay: 1, extras: { ...patch.extras, patchWearH: 168 } };
    const reference = runSimulationWithParams([patch], 70, {
        ...DEFAULT_PK_PARAMS,
        e2_kClear: DEFAULT_PK_PARAMS.e2_kClear * 0.5,
    })!;
    const labs = [24, 73, 81].map(offset => {
        const timeH = patch.timeH + offset;
        return { id: String(offset), timeH, concValue: interpolateConcentration_E2(reference, timeH)!, unit: 'pg/ml' };
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.setFixedTime(nowH * 3_600_000);
    await seedStorage(
        context,
        baseStorage({
            'app-show-prediction': 'true',
            'hrt-weight': '70',
            'hrt-cal-method': method,
            'hrt-events': JSON.stringify([patch]),
            'hrt-lab-results': JSON.stringify(labs),
            'hrt-plan': JSON.stringify(withPlan ? [plan] : []),
        }),
    );
    await page.goto('/');
    await page.getByRole('tab', { name: 'All', exact: true }).click();
    return plan;
}

test('editing only the patch release rate updates the forecast without a reload', async ({ context, page }) => {
    await openPatchForecast(context, page, true);
    const before = await forecastAt(page, 82, 120);
    expect(before).toBeGreaterThan(100);
    await page.getByRole('button', { name: 'Medication plan', exact: true }).click();
    await page.getByRole('button', { name: /100/ }).click();
    await page.getByRole('spinbutton', { name: /Rate/ }).fill('200');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    // The plan is a tab of its own: back to the Journal, where the chart is.
    await page.getByRole('button', { name: 'Journal', exact: true }).click();
    await page.getByRole('tab', { name: 'All', exact: true }).click();
    expect(Math.abs((await forecastAt(page, 82, 120)) - 2 * before)).toBeLessThan(1.5);
});

for (const method of ['mipd', 'ekf', 'bayes', 'mcmc']) {
    test(method + ' keeps fitted patch washout with no further doses', async ({ context, page }) => {
        const plan = await openPatchForecast(context, page, false, method);
        await expect(page.getByText('Ahead: no more doses')).toBeVisible();
        const tail = await forecastAt(page, 82, 6);
        expect(tail).toBeGreaterThan(1);

        // A patch due in 86 hours cannot affect the next six hours.
        await page.evaluate(item => localStorage.setItem('hrt-plan', JSON.stringify([item])), plan);
        await page.reload();
        await page.getByRole('tab', { name: 'All', exact: true }).click();
        await expect(page.getByText('Ahead: your plan')).toBeVisible();
        expect(Math.abs((await forecastAt(page, 82, 6)) - tail)).toBeLessThan(0.5);
    });
}

test('a forward forecast uses the first lab as soon as its time arrives between samples', async ({ context, page }) => {
    const startH = nowHours();
    const start = startH * 3_600_000;
    // A long history spaces the next simulation sample more than ten minutes away.
    const events = [
        { id: 'early', route: Route.injection, ester: Ester.EV, doseMG: 4, timeH: startH - 3 * 365 * 24, extras: {} },
        {
            id: 'patch',
            route: Route.patchApply,
            ester: Ester.E2,
            doseMG: 0,
            timeH: startH - 12,
            extras: { releaseRateUGPerDay: 100, patchWearH: 72 },
        },
    ];
    const labs = [{ id: 'lab', timeH: startH + 10 / 60, concValue: 216.27, unit: 'pg/ml' as const }];
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install({ time: new Date(start - 20_000) });
    await page.clock.pauseAt(new Date(start));
    await seedStorage(
        context,
        baseStorage({
            'app-show-prediction': 'true',
            'hrt-weight': '70',
            'hrt-cal-method': 'bayes',
            'hrt-cal-history-mode': 'forward',
            'hrt-events': JSON.stringify(events),
            'hrt-lab-results': JSON.stringify(labs),
        }),
    );
    await page.goto('/');
    await expect(page.getByText('Ahead: no more doses')).toBeVisible();

    // A single lab cannot change clearance, so in this fixture the fitted
    // start must agree with the current estimate on both sides of the lab.
    const recorded = runSimulation(events, 70)!;
    const fit = computeCalibration(recorded, events, 70, labs, 'bayes', 'forward');
    const labH = labs[0].timeH;
    const expected = (t: number) => interpolateConcentration_E2(recorded, t)! * fit.factorFn(t);
    expect(fit.kMul).toBe(1);

    // The first dashed segment must not slope towards a future result either.
    expect(await forecastAt(page, 12, 5 / 60)).toBeCloseTo(expected(startH + 5 / 60), 0);
    await page.clock.fastForward(9 * 60_000);
    await expect.poll(() => forecastAt(page, 12, 0)).toBeCloseTo(expected(labH - 1 / 60), 0);
    await page.clock.fastForward(60_000);
    await expect.poll(() => forecastAt(page, 12, 0)).toBeCloseTo(expected(labH), 0);
});

test('forward E2 lab steps leave the CPA forecast path unchanged', async ({ context, page }) => {
    const startH = nowHours();
    const events = [
        { id: 'e2', route: Route.injection, ester: Ester.EV, doseMG: 4, timeH: startH - 48, extras: {} },
        { id: 'cpa', route: Route.oral, ester: Ester.CPA, doseMG: 10, timeH: startH - 20, extras: {} },
    ];
    const labs = [{ id: 'lab', timeH: startH + 10 / 60, concValue: 216, unit: 'pg/ml' }];
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.setFixedTime(startH * 3_600_000);
    await seedStorage(
        context,
        baseStorage({
            'app-show-prediction': 'true',
            'hrt-cal-method': 'bayes',
            'hrt-cal-history-mode': 'forward',
            'hrt-events': JSON.stringify(events),
            'hrt-lab-results': JSON.stringify(labs),
        }),
    );
    const paths = page.locator('path[stroke-dasharray="5 4"][d^="M"]');
    await page.goto('/');
    await expect(paths).toHaveCount(2);
    const cpa = await paths.last().getAttribute('d');
    await page.evaluate(() => localStorage.removeItem('hrt-lab-results'));
    await page.reload();
    await expect(paths).toHaveCount(2);
    expect(await paths.last().getAttribute('d')).toBe(cpa);
});
