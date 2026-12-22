import { expect, it } from 'vitest';
import { bandOutlinePath, pictureCurves } from '../src/utils/levelPicture';

it('separates the fitted forecast endpoint from the historical reading in saved pictures', () => {
    const data = [
        { t: 0, p: 5, s: 3 },
        { t: 1, p: 0.56, s: 2 },
        { t: 2, p: 11, s: 1 },
    ];
    const { history, forecast } = pictureCurves(data, 1, 11.7);
    expect(history).toEqual(data.slice(0, 2));
    expect(forecast.map(d => [d.t, d.p])).toEqual([
        [1, 11.7],
        [2, 11],
    ]);
    expect(data[1].p).toBe(0.56);
    expect(pictureCurves(data, 1, 0).forecast[0].p).toBe(0);
    expect(pictureCurves(data, 1, null)).toEqual({ history: data, forecast: data });
});

it('draws the saved picture error band around each run, as the live chart does', () => {
    const data = [
        { t: 0, p: 100, s: null },
        { t: 3600000, p: 100, s: null },
        { t: 7200000, p: null, s: null },
        { t: 10800000, p: 100, s: null },
        { t: 14400000, p: 100, s: null },
    ];
    const path = bandOutlinePath(
        data,
        () => Math.log(1.2),
        t => t / 3600000,
        v => v,
    );

    expect(path.match(/M/g)).toHaveLength(2);
    expect(path.match(/Z/g)).toHaveLength(2);
    expect(path).toContain('M0.0 120.0');
    expect(path).toContain('L1.0 83.3');
    expect(path).toContain('M3.0 120.0');
    expect(
        bandOutlinePath(
            data.slice(0, 1),
            () => Math.log(1.2),
            t => t,
            v => v,
        ),
    ).toBe('');
    expect(
        bandOutlinePath(
            data.slice(0, 2),
            () => 0,
            t => t,
            v => v,
        ),
    ).toBe('');
});
