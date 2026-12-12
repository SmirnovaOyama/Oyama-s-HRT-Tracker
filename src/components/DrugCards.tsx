import React, { useMemo } from 'react';
import { useTranslation } from '../contexts/LanguageContext';
import { DoseEvent, Ester, Route } from '../../logic';
import { Hormone, Regimen, hormoneOf } from '../utils/regimen';
import { esterName, dueLabel, fill } from '../utils/regimenText';
import { formatRelative, toDayKey } from '../utils/helpers';

/** Days the dot strip covers: two rows of fifteen, oldest top left, today bottom right. */
const WINDOW_DAYS = 30;
const PER_ROW = 15;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/**
 * One hue per kind of drug, three steps from light to deep. The steps differ in
 * lightness, not only in hue, so the mono theme's page-wide grayscale keeps them
 * apart, the same rule the heatmap follows.
 */
const RAMPS: Record<Hormone, { light: string[]; dark: string[] }> = {
    // Estradiol: the app's own clay.
    E2: {
        light: ['oklch(80.5% 0.085 40)', 'oklch(65.8% 0.1131 39.15)', 'oklch(49% 0.105 37)'],
        dark: ['oklch(45% 0.08 38)', 'oklch(65.8% 0.1131 39.15)', 'oklch(80.5% 0.085 40)'],
    },
    // Anti-androgens: olive.
    AA: {
        light: ['oklch(80% 0.07 115)', 'oklch(68% 0.09 115)', 'oklch(52% 0.09 115)'],
        dark: ['oklch(42% 0.06 115)', 'oklch(60% 0.08 115)', 'oklch(76% 0.08 115)'],
    },
    // Testosterone: lavender.
    T: {
        light: ['oklch(80% 0.06 285)', 'oklch(66% 0.09 285)', 'oklch(50% 0.11 285)'],
        dark: ['oklch(42% 0.07 285)', 'oklch(60% 0.09 285)', 'oklch(76% 0.07 285)'],
    },
    // Raloxifene: ochre.
    SERM: {
        light: ['oklch(82% 0.08 80)', 'oklch(72% 0.11 75)', 'oklch(60% 0.11 70)'],
        dark: ['oklch(45% 0.07 75)', 'oklch(62% 0.1 75)', 'oklch(78% 0.09 80)'],
    },
    other: {
        light: ['oklch(80% 0.01 88)', 'oklch(66% 0.012 89)', 'oklch(50% 0.013 90)'],
        dark: ['oklch(42% 0.01 88)', 'oklch(60% 0.012 89)', 'oklch(76% 0.01 88)'],
    },
};

interface Card {
    ester: Ester;
    lastH: number;
    count: number;
    /** One entry per day in the window, 0 for none, else 1 to 3 by the day's amount against this drug's busiest day. */
    levels: number[];
    regimen: Regimen | null;
}

/**
 * A card per drug: when it was last taken, how many times in the last thirty
 * days, those days as a strip of dots, and, when the drug runs on a steady
 * interval, a ring that fills toward the next dose.
 *
 * The dots are shaded by the day's amount of that one drug, which is a fair
 * comparison only because it never crosses drugs: 4 mg of estradiol valerate
 * against 12.5 mg of CPA would mean nothing.
 */
const DrugCards = ({
    events,
    regimens,
    nowH,
    isDarkMode = false,
    className = '',
}: {
    events: DoseEvent[];
    regimens: Regimen[];
    nowH: number;
    isDarkMode?: boolean;
    className?: string;
}) => {
    const { t, lang } = useTranslation();

    const cards = useMemo<Card[]>(() => {
        const today = startOfDay(new Date(nowH * 3600000));
        const first = addDays(today, -(WINDOW_DAYS - 1));
        const dayIndex = new Map<string, number>();
        for (let i = 0; i < WINDOW_DAYS; i++) dayIndex.set(toDayKey(addDays(first, i)), i);

        const byEster = new Map<Ester, { lastH: number; count: number; mg: number[]; doses: number[] }>();
        for (const e of events) {
            // A patch coming off ends a dose; a dose logged ahead hasn't been taken.
            if (e.route === Route.patchRemove || e.timeH > nowH) continue;
            let rec = byEster.get(e.ester);
            if (!rec) {
                rec = {
                    lastH: -Infinity,
                    count: 0,
                    mg: new Array(WINDOW_DAYS).fill(0),
                    doses: new Array(WINDOW_DAYS).fill(0),
                };
                byEster.set(e.ester, rec);
            }
            rec.lastH = Math.max(rec.lastH, e.timeH);
            const i = dayIndex.get(toDayKey(new Date(e.timeH * 3600000)));
            if (i === undefined) continue;
            rec.count += 1;
            rec.mg[i] += e.doseMG;
            rec.doses[i] += 1;
        }

        return (
            [...byEster.entries()]
                .map(([ester, rec]) => {
                    // Amount when there is one, so a double dose reads deeper than a single;
                    // a dose logged with no amount still lights its day.
                    const score = rec.mg.map((mg, i) => (mg > 0 ? mg : rec.doses[i]));
                    const max = Math.max(0, ...score);
                    const levels = score.map(s => (s <= 0 || max <= 0 ? 0 : s >= max ? 3 : s >= max * 0.6 ? 2 : 1));
                    // A drug can run as two regimens at once (a daily tablet and a weekly
                    // double); the ring follows whichever dose comes next.
                    // Any dose of the drug restarts the wait, whichever regimen it was logged under.
                    const mine = regimens
                        .filter(r => r.ester === ester)
                        .map(r => ({ ...r, nextH: Math.max(r.nextH, rec.lastH + r.intervalH) }))
                        .sort((a, b) => a.nextH - b.nextH);
                    return { ester, lastH: rec.lastH, count: rec.count, levels, regimen: mine[0] ?? null };
                })
                // A drug not taken in the window would be an empty card.
                .filter(card => card.count > 0)
                .sort((a, b) => b.lastH - a.lastH)
        );
    }, [events, regimens, nowH]);

    if (cards.length === 0) return null;

    const empty = isDarkMode ? 'var(--neutral-800, #2c2a26)' : 'var(--neutral-100)';

    return (
        <section className={className} aria-label={t('drugs.title')}>
            <h2 className="text-sm text-[var(--text-muted)] mb-3">{t('drugs.title')}</h2>
            <div className="grid grid-cols-1 min-[22rem]:grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3">
                {cards.map(card => {
                    const ramp = RAMPS[hormoneOf(card.ester)][isDarkMode ? 'dark' : 'light'];
                    return (
                        <article key={card.ester} className="rounded-2xl bg-[var(--surface-muted)] p-4 min-w-0">
                            {/* Floated, so a long name wraps under the ring rather than squeezing beside it. */}
                            <div className="flow-root">
                                {card.regimen && <NextRing regimen={card.regimen} nowH={nowH} />}
                                <h3
                                    lang={lang}
                                    className="text-base font-semibold text-[var(--text)] line-clamp-2 hyphens-auto"
                                >
                                    {esterName(card.ester, t)}
                                </h3>
                                <p className="text-sm text-[var(--text-muted)]">
                                    {fill(t('drugs.last'), { when: formatRelative(card.lastH * 3600, nowH * 3600, t) })}
                                </p>
                            </div>
                            <div className="mt-3 flex items-baseline gap-1.5">
                                <span className="text-5xl font-light tabular-nums leading-none text-[var(--text)]">
                                    {card.count}
                                </span>
                                <span className="text-sm text-[var(--text-muted)]">
                                    {card.count === 1 ? t('drugs.unit_one') : t('drugs.unit')}
                                </span>
                            </div>
                            <div
                                className="mt-4 grid gap-y-[3px] gap-x-[3px]"
                                style={{ gridTemplateColumns: `repeat(${PER_ROW}, minmax(0, 1fr))` }}
                                aria-hidden
                            >
                                {card.levels.map((lv, i) => (
                                    <span
                                        key={i}
                                        className="block aspect-square rounded-full"
                                        style={{ background: lv ? ramp[lv - 1] : empty }}
                                    />
                                ))}
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );

    /**
     * How far through its usual interval the drug is. The number is what is
     * left before the next dose, in days, or hours on the day it falls due; it
     * turns amber once the dose is late.
     */
    function NextRing({ regimen, nowH: now }: { regimen: Regimen; nowH: number }) {
        const left = regimen.nextH - now;
        const late = left < 0;
        const share = late ? 1 : Math.min(1, Math.max(0, 1 - left / regimen.intervalH));
        const value = late ? '!' : left >= 24 ? String(Math.ceil(left / 24)) : String(Math.max(1, Math.ceil(left)));
        const unit = late ? '' : left >= 24 ? t('drugs.ring_days') : t('drugs.ring_hours');
        const r = 15;
        const len = 2 * Math.PI * r;
        const stroke = late ? 'var(--warning)' : 'var(--status-positive)';
        const label = late
            ? fill(t('drugs.ring_late'), { when: dueLabel(regimen.nextH, lang, true, now) })
            : fill(t('drugs.ring_next'), { when: dueLabel(regimen.nextH, lang, true, now) });
        return (
            <div className="relative float-right ml-2 mb-1 w-11 h-11" title={label} role="img" aria-label={label}>
                <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <circle cx="18" cy="18" r={r} fill="none" stroke="var(--border)" strokeWidth="2.5" />
                    <circle
                        cx="18"
                        cy="18"
                        r={r}
                        fill="none"
                        stroke={stroke}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray={`${share * len} ${len}`}
                    />
                </svg>
                <span
                    className="absolute inset-0 flex flex-col items-center justify-center leading-none tabular-nums"
                    style={{ color: stroke }}
                >
                    <span className="text-sm font-medium">{value}</span>
                    {unit && <span className="text-[0.625rem] mt-px">{unit}</span>}
                </span>
            </div>
        );
    }
};

export default DrugCards;
