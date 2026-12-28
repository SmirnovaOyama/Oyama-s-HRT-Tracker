import React, { useMemo, useState } from 'react';
import ChipChoice from '../components/ChipChoice';
import DoseDoodle from '../components/DoseDoodle';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import PictureNotice from '../components/PictureNotice';
import { settingsSection } from '../components/SettingsListItem';
import Tick from '../components/Tick';
import { WaitMark } from '../components/Waiting';
import YearSnow from '../components/YearSnow';
import { useHRTMode } from '../contexts/HRTModeContext';
import { useTranslation } from '../contexts/LanguageContext';
import { Route, type DoseEvent, type LabResult, type SimulationResult } from '../domain';
import { useDrawnPicture } from '../hooks/useDrawnPicture';
import { useElementSize } from '../hooks/useElementSize';
import { useChristmas } from '../lib/season';
import { clinicalUnit } from '../utils/clinicalUnit';
import { LOCALE_MAP } from '../utils/helpers';
import { fmtAxis } from '../utils/levelPicture';
import { esterName, fill, inPhrase } from '../utils/regimenText';
import { DEFAULT_YEAR_PICTURE, drawYearPicture, type YearPictureOptions } from '../utils/yearPicture';
import { calendarPlot, dateSpan, daysParts, levelPlot, monthMarks } from '../utils/yearPlot';
import { reviewYear, yearInSeason, yearsLogged, type YearReview as Review } from '../utils/yearReview';
import { treeColour } from '../utils/yearSnowArt';

/* A year looked back on: a winter landscape grown from it, then the totals,
   how the estimated level ran, a square for every day, what was taken and the
   labs, then a picture of it to keep. It reads what the app already holds and
   stores nothing (utils/yearReview.ts).

   It says what happened and leaves it at that: no score, no share of doses
   missed, nothing about where a level ought to have been. */

const muted = 'text-[var(--text-muted)]';
const heading = 'group-heading mt-10 mb-3';

/** The plots' height, and the room at their left for the axis numbers, in CSS pixels. */
const CURVE_H = 168;
const GUTTER = 40;

const Months: React.FC<{ year: number; width: number; y: number; months: string[] }> = ({ year, width, y, months }) => (
    <>
        {monthMarks(year, width).map(m =>
            // Every second one on a phone, where twelve would touch.
            width < 420 && m.month % 2 ? null : (
                <text key={m.month} x={m.x} y={y} fill="var(--chart-axis)" style={{ fontSize: '0.75rem' }}>
                    {months[m.month]}
                </text>
            ),
        )}
    </>
);

const LevelCurve: React.FC<{ review: Review; months: string[]; label: string }> = ({ review, months, label }) => {
    const [el, setEl] = useState<HTMLDivElement | null>(null);
    const width = useElementSize(el).width - GUTTER;
    const plot = width > 0 ? levelPlot(review, width, CURVE_H, true) : null;
    return (
        <div ref={setEl} style={{ height: CURVE_H + 32 }}>
            {plot && (
                <svg width={width + GUTTER} height={CURVE_H + 32} role="img" aria-label={label} className="max-w-full">
                    {plot.grid.map(g => (
                        <g key={g.value}>
                            <line
                                x1={GUTTER}
                                x2={GUTTER + width}
                                y1={g.y + 6}
                                y2={g.y + 6}
                                stroke="var(--chart-grid)"
                            />
                            <text
                                x={GUTTER - 8}
                                y={g.y + 10}
                                textAnchor="end"
                                fill="var(--chart-axis)"
                                style={{ fontSize: '0.75rem' }}
                            >
                                {fmtAxis(g.value)}
                            </text>
                        </g>
                    ))}
                    <g transform={`translate(${GUTTER} 6)`}>
                        <path d={plot.band} fill="var(--chart-line)" opacity={0.18} />
                        <path
                            d={plot.line}
                            fill="none"
                            stroke="var(--chart-line)"
                            strokeWidth={2.25}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        {plot.labs.map(l => (
                            <path
                                key={l.id}
                                d={`M${l.x} ${l.y - 4.5}l4.5 4.5l-4.5 4.5l-4.5 -4.5Z`}
                                fill="var(--chart-dot)"
                                stroke="var(--chart-lab)"
                                strokeWidth={2}
                                strokeLinejoin="round"
                            />
                        ))}
                        <Months year={review.year} width={width} y={CURVE_H + 22} months={months} />
                    </g>
                </svg>
            )}
        </div>
    );
};

const DoseCalendar: React.FC<{ review: Review; months: string[]; label: string }> = ({ review, months, label }) => {
    const [el, setEl] = useState<HTMLDivElement | null>(null);
    const width = useElementSize(el).width - GUTTER;
    const plot = width > 0 ? calendarPlot(review, width) : null;
    return (
        <div ref={setEl}>
            {plot && (
                <svg
                    width={width + GUTTER}
                    height={plot.height + 26}
                    role="img"
                    aria-label={label}
                    className="max-w-full"
                >
                    <g transform={`translate(${GUTTER} 0)`}>
                        {plot.cells.map((c, i) => (
                            <rect
                                key={i}
                                x={c.x}
                                y={c.y}
                                width={plot.size}
                                height={plot.size}
                                rx={plot.size * 0.22}
                                fill={`var(--heatmap-${c.level})`}
                            />
                        ))}
                        <Months year={review.year} width={width} y={plot.height + 20} months={months} />
                    </g>
                </svg>
            )}
        </div>
    );
};

interface YearReviewProps {
    events: DoseEvent[];
    labResults: LabResult[];
    simulation: SimulationResult | null;
    calibrationFn: (timeH: number) => number;
    onBack: () => void;
}

const YearReview: React.FC<YearReviewProps> = ({ events, labResults, simulation, calibrationFn, onBack }) => {
    const { t, lang } = useTranslation();
    const { isTransmasc } = useHRTMode();
    const locale = LOCALE_MAP[lang] || 'en-US';
    const { on: christmas } = useChristmas();
    const [now] = useState(() => Date.now());

    const years = useMemo(() => yearsLogged(events, now), [events, now]);
    const [picked, setPicked] = useState<number | null>(null);
    const inSeason = yearInSeason(now);
    const year =
        picked !== null && years.includes(picked)
            ? picked
            : inSeason !== null && years.includes(inSeason)
              ? inSeason
              : years[0];

    const review = useMemo(
        () =>
            year === undefined
                ? null
                : reviewYear({ year, events, labResults, simulation, calibrationFn, isTransmasc, now }),
        [year, events, labResults, simulation, calibrationFn, isTransmasc, now],
    );

    // Not kept between visits: a name or a result is only on a picture asked for just now.
    const [options, setOptions] = useState<YearPictureOptions>(DEFAULT_YEAR_PICTURE);

    // Everything the page and the picture say, once, so they can't disagree.
    const words = useMemo(() => {
        if (!review) return null;
        const count = (n: number) => new Intl.NumberFormat(locale).format(n);
        const day = (ms: number) => new Date(ms).toLocaleDateString(locale, { month: 'short', day: 'numeric' });
        const month = new Intl.DateTimeFormat(locale, { month: 'short' });
        const route = (r: Route) =>
            t(r === Route.patchApply ? 'regimen.route.patchApply' : `route.${r}`)
                .replace(/\s*[(（].*$/, '')
                .trim();
        const { stretch, average } = review;
        return {
            span: dateSpan(review.from, review.to, locale, 'long'),
            months: Array.from({ length: 12 }, (_, m) => month.format(new Date(2024, m, 1))),
            totals: [
                { label: t('year.doses'), value: count(review.doses), unit: '' },
                { label: t('year.days'), ...daysParts(review.daysWithDose, locale) },
                ...(stretch ? [{ label: t('year.stretch'), ...daysParts(stretch.days, locale) }] : []),
            ],
            average:
                average === null
                    ? null
                    : {
                          label: t('year.average'),
                          value: average >= 10 ? count(Math.round(average)) : average.toFixed(1),
                          unit: isTransmasc ? 'ng/dL' : 'pg/mL',
                      },
            medicines: review.drugs.map(d => ({
                key: `${d.ester}|${d.route}|${d.customName ?? ''}`,
                name: esterName(d.ester, t, d.customName),
                full: [esterName(d.ester, t, d.customName), inPhrase(route(d.route))].join(t('list.sep')),
                detail: [route(d.route), dateSpan(d.first, d.last, locale), ...(d.isNew ? [t('year.new')] : [])].join(
                    t('list.sep'),
                ),
                doses: d.doses === 1 ? t('heatmap.dose_one') : fill(t('heatmap.doses'), { n: count(d.doses) }),
            })),
            stretchOf:
                stretch &&
                [esterName(stretch.ester, t, stretch.customName), dateSpan(stretch.first, stretch.last, locale)].join(
                    t('list.sep'),
                ),
            labs: review.labs.map(l => ({
                key: l.id,
                name: day(l.timeH * 3600000),
                value: `${Number(l.concValue.toFixed(2))} ${clinicalUnit(l.unit)}`,
            })),
        };
    }, [review, t, locale, isTransmasc]);

    const draw = useMemo(() => {
        if (!review || !words) return null;
        return () =>
            drawYearPicture(
                {
                    review,
                    span: words.span,
                    title: t('year.title'),
                    totals: words.totals,
                    caption: t(review.average === null ? 'year.caption_doses' : 'year.caption'),
                    medicines: {
                        heading: t('year.medicines'),
                        rows: words.medicines.map((m, drug) => ({ name: m.full, value: m.doses, drug })),
                    },
                    labs: { heading: t('picture.part_labs'), rows: words.labs },
                    christmas,
                    name: ['Transgender', 'HRT Tracker'],
                    host: window.location.hostname,
                },
                options,
            );
    }, [review, words, options, t, christmas]);
    const { url, current, failed, saving, done, save } = useDrawnPicture(draw, `transgender-hrt-tracker-${year}`);

    if (!review || !words)
        return (
            <div className="relative pb-10 md:pb-32">
                <PageHeader onBack={onBack} title={t('year.title')} />
                <div className={`${PAGE_COLUMN} flex flex-col items-center py-16 text-center`}>
                    <DoseDoodle className="mb-6 h-auto w-24" />
                    <p className="text-sm font-semibold text-[var(--text)]">{t('home.empty_title')}</p>
                    <p className={`mt-1 max-w-xs text-sm text-balance ${muted}`}>{t('year.empty')}</p>
                </div>
            </div>
        );

    const hasCurve = review.weeks.length >= 3;
    const figures = [...words.totals, ...(words.average ? [words.average] : [])];
    const parts: { key: keyof YearPictureOptions; label: string; show: boolean }[] = [
        { key: 'totals', label: t('year.part_totals'), show: true },
        { key: 'medicines', label: t('year.part_medicines'), show: true },
        { key: 'labs', label: t('picture.part_labs'), show: words.labs.length > 0 },
        { key: 'greeting', label: t('year.part_greeting'), show: true },
        { key: 'footer', label: t('picture.part_footer'), show: true },
    ];

    return (
        <div className="relative pb-10 md:pb-32">
            <PageHeader onBack={onBack} title={t('year.title')} />
            <div className={`${PAGE_COLUMN} mt-3`}>
                {years.length > 1 && (
                    <ChipChoice
                        label={t('year.pick')}
                        value={String(year)}
                        options={years.map(y => ({ value: String(y), label: String(y) }))}
                        onChange={y => setPicked(Number(y))}
                        className="mb-8"
                    />
                )}

                {/* The year stands in the scene itself. */}
                <h1 className="sr-only">{year}</h1>
                <YearSnow
                    review={review}
                    christmas={christmas}
                    label={[t('year.title'), year, t('year.thanks'), ...(christmas ? [t('year.christmas')] : [])].join(
                        ', ',
                    )}
                />
                <p className="mt-4 text-sm font-medium text-[var(--text)]">{words.span}</p>
                <p className={`mt-1.5 text-xs leading-relaxed ${muted}`}>
                    {t(review.average === null ? 'year.caption_doses' : 'year.caption')}
                </p>

                <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-7">
                    {figures.map(f => (
                        <div key={f.label} className="flex flex-col justify-between">
                            <dt className={`text-xs font-medium ${muted}`}>{f.label}</dt>
                            <dd className="mt-1.5 font-display text-3xl leading-none font-light tracking-[-0.03em] tabular-nums text-[var(--text)]">
                                {f.value}
                                {f.unit && (
                                    <span
                                        className={`ms-1.5 text-sm leading-none font-normal tracking-normal ${muted}`}
                                    >
                                        {f.unit}
                                    </span>
                                )}
                            </dd>
                        </div>
                    ))}
                </dl>
                {words.stretchOf && (
                    <p className={`mt-5 text-xs leading-relaxed whitespace-pre-line ${muted}`}>
                        {fill(t('year.stretch_hint'), { what: words.stretchOf })}
                    </p>
                )}

                {hasCurve && (
                    <section>
                        <h2 className={heading}>{t('year.levels')}</h2>
                        <LevelCurve
                            review={review}
                            months={words.months}
                            label={`${t('year.levels')}, ${words.average?.label} ${words.average?.value} ${words.average?.unit}`}
                        />
                        <p className={`mt-2 text-xs leading-relaxed ${muted}`}>
                            {fill(t('year.levels_hint'), {
                                hormone: inPhrase(t(isTransmasc ? 'label.total_t' : 'label.e2')),
                                unit: words.average?.unit ?? '',
                            })}
                        </p>
                    </section>
                )}

                <section>
                    <h2 className={heading}>{t('heatmap.title')}</h2>
                    <DoseCalendar
                        review={review}
                        months={words.months}
                        label={words.totals
                            .slice(0, 2)
                            .map(f => `${f.label} ${f.value}`)
                            .join(', ')}
                    />
                </section>

                <section>
                    <h2 className="group-heading mt-10 mb-1">{t('year.medicines')}</h2>
                    <div className={settingsSection}>
                        {words.medicines.map((m, drug) => (
                            <div key={m.key} className="flex items-center gap-4 py-3.5">
                                {/* Its tree in the landscape. */}
                                <svg viewBox="0 0 7 8" width={14} height={16} aria-hidden="true" className="shrink-0">
                                    <path
                                        d="M3 0h1v2h1v2h1v2h1v1H4v1H3V7H0V6h1V4h1V2h1z"
                                        fill={treeColour(drug)}
                                        shapeRendering="crispEdges"
                                    />
                                </svg>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm break-words text-[var(--text)]">{m.name}</p>
                                    <p className={`mt-0.5 text-xs ${muted}`}>{m.detail}</p>
                                </div>
                                <p className={`shrink-0 text-sm tabular-nums ${muted}`}>{m.doses}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {words.labs.length > 0 && (
                    <section>
                        <h2 className="group-heading mt-10 mb-1">{t('picture.part_labs')}</h2>
                        <div className={settingsSection}>
                            {words.labs.map(l => (
                                <div key={l.key} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                                    <p className="text-[var(--text)]">{l.name}</p>
                                    <p className={`tabular-nums ${muted}`}>{l.value}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                <section className="mt-10 border-t-(length:--hairline) border-[var(--border)] pt-8 md:grid md:grid-cols-[minmax(0,1fr)_16rem] md:gap-8">
                    <div className="flex h-[52dvh] items-center justify-center rounded-2xl bg-[var(--surface-muted)] p-3 md:h-[34rem] md:p-5">
                        {url ? (
                            <img
                                src={url}
                                alt={t('picture.preview')}
                                className="max-h-full max-w-full rounded-xl border-(length:--hairline) border-[var(--border)]"
                                style={{ opacity: current ? 1 : 0.6, transition: 'opacity 120ms' }}
                            />
                        ) : failed ? (
                            <p className={`text-sm ${muted}`}>{t('picture.failed')}</p>
                        ) : (
                            <WaitMark size={20} />
                        )}
                    </div>
                    <div className="mt-6 md:mt-0">
                        <h2 className="group-heading mb-3">{t('picture.show')}</h2>
                        <div className="flex flex-wrap gap-2">
                            {parts
                                .filter(p => p.show)
                                .map(p => (
                                    <button
                                        key={p.key}
                                        type="button"
                                        aria-pressed={options[p.key]}
                                        onClick={() => setOptions(o => ({ ...o, [p.key]: !o[p.key] }))}
                                        className={`chip tap-target whitespace-nowrap ${options[p.key] ? 'chip-on' : 'chip-static'}`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                        </div>
                        <p className={`mt-3 text-xs leading-relaxed ${muted}`}>{t('year.private')}</p>
                        <button
                            type="button"
                            onClick={save}
                            disabled={saving}
                            aria-busy={saving}
                            className="btn-primary mt-6 inline-flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {done && <Tick on size={16} tone="current" />}
                            {done ? t('picture.saved') : t('picture.export')}
                        </button>
                        <PictureNotice />
                    </div>
                </section>
            </div>
        </div>
    );
};

export default YearReview;
