import { expect, it } from 'vitest';
import { pictureCurves } from '../src/utils/levelPicture';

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
