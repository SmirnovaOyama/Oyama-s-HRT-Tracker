import { expect, test } from '@playwright/test';
import {
    computeCalibration,
    DEFAULT_PK_PARAMS,
    Ester,
    interpolateConcentration_E2,
    Route,
    runSimulation,
    runSimulationWithParams,
} from '../logic';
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
    const forecast = page.locator('path[stroke-dasharray="5 4"][d^="M"]');
    await expect(forecast).toBeVisible();
    const plotted = await forecast.evaluate((element, recordAgeH) => {
        const path = element as SVGPathElement;
        const svg = path.ownerSVGElement!;
        const nowLine = [...svg.querySelectorAll<SVGLineElement>('line[stroke-dasharray="2 4"]')].find(
            line => line.x1.baseVal.value === line.x2.baseVal.value,
        )!;
        const nowX = nowLine.x1.baseVal.value;
        const doseX = svg.querySelector<SVGCircleElement>('[data-dose-marker] circle')!.cx.baseVal.value;
        const x = nowX + (18 * (nowX - doseX)) / recordAgeH;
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
        const y = path.getPointAtLength((lo + hi) / 2).y;
        return top.value + ((y - top.y) / (bottom.y - top.y)) * (bottom.value - top.value);
    }, nowH - dose.timeH);
    expect(Math.abs(plotted - expected), `Plotted ${plotted} pg/mL, reference ${expected} pg/mL`).toBeLessThan(1.5);
});
