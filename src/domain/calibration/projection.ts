import type { E2Projection } from './types';

/** Last sample or lab effective at timeH, including all ties. */
export function indexAtOrBefore(times: number[], timeH: number): number {
    let lo = 0;
    let hi = times.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (times[mid] <= timeH) lo = mid + 1;
        else hi = mid;
    }
    return lo - 1;
}

function projection(timeH: number[], samples: number[]): E2Projection {
    return {
        timeH,
        samples,
        atTime(t) {
            const i = indexAtOrBefore(timeH, t);
            if (i < 0 || t > timeH[timeH.length - 1]) return null;
            if (t === timeH[i]) return samples[i];
            const weight = (t - timeH[i]) / (timeH[i + 1] - timeH[i]);
            return samples[i] + (samples[i + 1] - samples[i]) * weight;
        },
    };
}

/**
 * A forward fit can jump between simulation samples. Insert both limits
 * at each lab so neither a moving forecast start nor a line drawn between
 * samples blends two different fits. At the lab itself the last value wins.
 */
export function projectOnGrid(
    times: number[],
    forwardLabs: number[] | null,
    sample: (segment: number, timeH: number, gridIndex: number) => number,
): E2Projection {
    if (!forwardLabs) {
        const samples = times.map((t, i) => sample(0, t, i));
        return projection(times, samples);
    }
    const timeH: number[] = [];
    const samples: number[] = [];
    let segment = -1;
    for (let i = 0; i < times.length; i++) {
        const t = times[i];
        while (segment + 1 < forwardLabs.length && forwardLabs[segment + 1] <= t) {
            const lab = forwardLabs[segment + 1];
            const previous = segment;
            // All labs with the same timestamp become effective together.
            while (forwardLabs[segment + 1] === lab) segment++;
            if (i === 0) continue;
            const weight = (lab - times[i - 1]) / (t - times[i - 1]);
            const atLab = (fit: number) => {
                const left = sample(fit, lab, i - 1);
                const right = sample(fit, lab, i);
                return left + (right - left) * weight;
            };
            timeH.push(lab);
            samples.push(atLab(previous));
            if (lab < t) {
                timeH.push(lab);
                samples.push(atLab(segment));
            }
        }
        timeH.push(t);
        samples.push(sample(segment, t, i));
    }
    return projection(timeH, samples);
}
