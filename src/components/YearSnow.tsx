import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '../contexts/LanguageContext';
import { snowScene, SNOW_W } from '../utils/yearSnow';
import { SNOW_SETTLED, snowArt } from '../utils/yearSnowArt';
import type { YearReview } from '../utils/yearReview';

/** Frames a second: pixel art reads as itself at a film's pace, and it halves the work. */
const FPS = 24;

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The year's winter landscape (utils/yearSnowArt.ts), played once and then
 * left snowing. It stops while it is off the screen, and where less motion is
 * asked for it is the finished picture from the start.
 */
const YearSnow: React.FC<{ review: YearReview; christmas: boolean; label: string }> = ({
    review,
    christmas,
    label,
}) => {
    const { t } = useTranslation();
    const canvas = useRef<HTMLCanvasElement>(null);
    const art = useMemo(
        () => snowArt(snowScene(review), { year: review.year, thanks: true, christmas }),
        [review, christmas],
    );
    const clock = useRef(0);
    const [reduced] = useState(still);

    const paint = useCallback(() => {
        const ctx = canvas.current?.getContext('2d');
        if (ctx) art.draw(ctx, clock.current);
    }, [art]);

    useEffect(() => {
        const el = canvas.current;
        if (!el) return;
        clock.current = reduced ? SNOW_SETTLED : 0;
        paint();
        if (reduced) return;
        let frame = 0;
        let last = 0;
        const tick = (now: number) => {
            frame = requestAnimationFrame(tick);
            // A long gap is the tab coming back, not time the scene has missed.
            const step = last ? now - last : 0;
            if (step && step < 1000 / FPS - 2) return;
            last = now;
            clock.current += Math.min(step, 100);
            paint();
        };
        const seen = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(frame);
            last = 0;
            if (entry.isIntersecting) frame = requestAnimationFrame(tick);
        });
        seen.observe(el);
        return () => {
            seen.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [paint, reduced]);

    return (
        <div className="mx-auto max-w-md">
            <canvas
                ref={canvas}
                width={SNOW_W}
                height={art.height}
                role="img"
                aria-label={label}
                className="block h-auto w-full rounded-2xl"
                style={{ imageRendering: 'pixelated' }}
            />
            {!reduced && (
                <button
                    type="button"
                    onClick={() => (clock.current = 0)}
                    className="tap-target mt-3 text-sm font-medium text-[var(--accent-ink)]"
                >
                    {t('year.replay')}
                </button>
            )}
        </div>
    );
};

export default YearSnow;
