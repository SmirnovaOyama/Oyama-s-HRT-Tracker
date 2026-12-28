import React, { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Check, Close, Plus } from '../components/icons';
import { BODY_WEIGHT_KG_MAX, BODY_WEIGHT_KG_MIN, Ester, ExtraKey, Route, isPlausibleBodyWeightKG } from '../domain';
import PixelCat from '../components/PixelCat';
import Doodle from '../components/Doodle';
import PlanWizard from '../components/PlanWizard';
import PageHeader from '../components/PageHeader';
import StepFoot from '../components/StepFoot';
import Wordmark from '../components/Wordmark';
import OnboardingCurve, { useOnboardingCurve, BEATS, type Beat, type CurveData } from '../components/OnboardingCurve';
import { useTranslation } from '../contexts/LanguageContext';
import { useHRTMode } from '../contexts/HRTModeContext';
import { useDialog } from '../contexts/DialogContext';
import { usePixelCats } from '../contexts/PixelCatContext';
import type { Lang } from '../i18n/translations';
import { PlanItem, PLAN_DRUGS } from '../utils/plan';
import { asTitle, frequencyLabel, gelSiteName, regimenLabel } from '../utils/regimenText';

const ONBOARDING_KEY = 'app-onboarded';

/**
 * Anyone with records on this device has been using the app since before there
 * was an intro, and greeting them as a stranger — worse, offering to set the
 * language and HRT mode they already chose — is the one way this screen can do
 * harm. So an existing dose log counts as having been onboarded.
 *
 * The keys are the ones useAppData writes: `hrt-events` while signed out,
 * `hrt-masc-events` for transmasc, and `hrt-u<id>-` prefixed variants per
 * account. Matched by shape rather than listed, since the accounts on a device
 * aren't known here.
 */
const EVENTS_KEY = /^hrt-(u[^-]+-)?(masc-)?events$/;

export const shouldShowOnboarding = (): boolean => {
    if (localStorage.getItem(ONBOARDING_KEY) === 'true') return false;
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !EVENTS_KEY.test(key)) continue;
        const value = localStorage.getItem(key);
        if (value && value !== '[]') return false;
    }
    return true;
};

export const markOnboardingSeen = (): void => {
    localStorage.setItem(ONBOARDING_KEY, 'true');
};

const divider = 'border-b-(length:--hairline) border-[var(--border)]';

/** A choice on a stage (a language, a mode): a rounded row, washed in the accent when it's the one chosen. */
const choice = (on: boolean) =>
    `flex w-full shrink-0 items-center justify-between gap-3 rounded-2xl border px-4 text-start transition-colors ${
        on
            ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent-ink)]'
            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-hover)]'
    }`;

/* ── the "how it works" stage ─────────────────────────────────────────── */

/** What each beat of the chart shows, in beat order — see BEATS. */
const HOW_ROWS = ['onboarding.how_log', 'onboarding.how_chart', 'onboarding.how_calibrate'];

/** How long the finished chart stands before the story starts again, ms. */
const HOLD_MS = 2600;

/**
 * One line giving way to the next: the old one drifts up and fades while the
 * new one rises into its place. Every line sits in the same grid cell, the
 * ones not showing hidden but holding their room, so the box is as tall as
 * the longest and the chart above it never moves.
 */
const StackFade: React.FC<{ k: number; count: number; render: (i: number) => ReactNode; className?: string }> = ({
    k,
    count,
    render,
    className = '',
}) => {
    const [leaving, setLeaving] = useState<number | null>(null);
    const shown = useRef(k);
    useEffect(() => {
        if (shown.current === k) return;
        setLeaving(shown.current);
        shown.current = k;
        const id = window.setTimeout(() => setLeaving(null), 900);
        return () => window.clearTimeout(id);
    }, [k]);
    return (
        <div className={`grid ${className}`}>
            {Array.from({ length: count }, (_, i) => (
                <div
                    key={i === k ? `in${i}` : i === leaving ? `out${i}` : `${i}`}
                    aria-hidden={i !== k}
                    className={`col-start-1 row-start-1 ${
                        i === k ? (leaving !== null ? 'ob-enter' : '') : i === leaving ? 'ob-leave' : 'invisible'
                    }`}
                >
                    {render(i)}
                </div>
            ))}
        </div>
    );
};

/**
 * The Overview's chart telling how the app works, in three beats: doses land
 * on the timeline, the model's curve draws through them, then blood tests come
 * in under it and the curve comes down to meet them. Under the chart, the line
 * for the beat that is playing. It plays again after a pause, the way the
 * journal's demos keep going, and from the top each time its screen is shown:
 * the intro mounts it afresh for every visit.
 */
const HowStage: React.FC<{ curve: CurveData | null; active: boolean }> = ({ curve, active }) => {
    const { t } = useTranslation();
    const [beat, setBeat] = useState<Beat>(0);
    // Bumped to play the chart from its start: a beat replayed is the same
    // state twice, and its marks need something to remount on.
    const [playKey, setPlayKey] = useState(0);

    // Nothing plays until the engine has answered.
    useEffect(() => {
        if (!active || !curve) return;
        const id = window.setTimeout(
            () => {
                if (beat < 2) {
                    setBeat((beat + 1) as Beat);
                } else {
                    setBeat(0);
                    setPlayKey(k => k + 1);
                }
            },
            BEATS[beat] + (beat === 2 ? HOLD_MS : 0),
        );
        return () => window.clearTimeout(id);
    }, [active, curve, beat, playKey]);

    // One picture and one line, as the journal's stages are: the chart with
    // its unit and the word that it's an example over it, and under it the
    // name of the beat that is playing, centred like the chart.
    return (
        <div className="w-full max-w-[22rem]">
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs text-[var(--text-muted)]">
                <span>{curve?.unit}</span>
                <span className="min-w-0 truncate">{t('onboarding.how_chart_caption')}</span>
            </div>
            <OnboardingCurve data={curve} beat={beat} playKey={playKey} />
            <StackFade
                k={beat}
                count={HOW_ROWS.length}
                className="mt-5 text-center"
                render={i => <p className="text-[0.9375rem] font-medium text-[var(--text)]">{t(HOW_ROWS[i])}</p>}
            />
        </div>
    );
};

/* ── the story ──────────────────────────────────────────────────────── */

interface Screen {
    key: string;
    kicker?: string;
    title?: string;
    body?: ReactNode;
    stage: (active: boolean) => ReactNode;
    /** Only the stage, no words under it: the languages, which say what
     *  they are in every language at once. */
    bare?: boolean;
}

interface OnboardingProps {
    /** Same list Settings uses, rather than a second copy that can drift. */
    languageOptions: { value: string; label: string }[];
    /**
     * The live values, not blanks: replaying the intro shows what is already
     * set, so walking through it again changes nothing that isn't touched.
     */
    weight: number;
    onWeightChange: (kg: number) => void;
    plan: PlanItem[];
    onAddPlanItem: (item: PlanItem) => void;
    onDeletePlanItem: (id: string) => void;
    onDone: () => void;
}

/**
 * First run, told the way Oyama Journal tells its intro: each screen is a
 * stage (a live piece of the app: the cat, the Overview's chart drawing
 * itself, the plan) over a few words. Swipe, tap Next or use the arrow keys;
 * the bars at the foot say how far along it is, and tapping one goes there.
 *
 * Language comes first, so everything after it is read in the reader's own,
 * then the welcome and HRT mode, what the app does, the two things the
 * estimate and the Overview are built on (body weight and the plan), and what
 * it does with your data and what it can't do for you. What is chosen on a
 * screen is kept the moment it's chosen.
 *
 * Rendered instead of the app shell, not over it: the nav would invite
 * tabbing away halfway through, leaving language and mode on defaults that
 * the flow exists to ask about.
 */
const Onboarding: React.FC<OnboardingProps> = ({
    languageOptions,
    weight,
    onWeightChange,
    plan,
    onAddPlanItem,
    onDeletePlanItem,
    onDone,
}) => {
    const { t, lang, setLang } = useTranslation();
    const { mode, setMode, isTransmasc } = useHRTMode();
    const { showDialog } = useDialog();
    const { showCats } = usePixelCats();
    // Started here, at the top, so the engine has the language and welcome
    // screens to finish in before its chart is wanted.
    const curve = useOnboardingCurve(isTransmasc);

    // Kept as typed, so a half-typed figure ("6" on the way to "65") isn't
    // snapped back. Each plausible value is applied as it lands, like the
    // language and mode: leaving the screen keeps it too.
    const [weightStr, setWeightStr] = useState(() => String(weight));
    const weightOk = isPlausibleBodyWeightKG(parseFloat(weightStr));
    const typeWeight = (s: string) => {
        setWeightStr(s);
        const kg = parseFloat(s);
        // Unchanged is left alone: setWeight stamps the value for sync, and
        // passing through the intro again is not an edit.
        if (isPlausibleBodyWeightKG(kg) && kg !== weight) onWeightChange(kg);
    };

    const [step, setStep] = useState(0);
    // Counts the visits to the chart's screen, so each one draws it afresh.
    const [howVisit, setHowVisit] = useState(0);

    // Adding to the plan from the intro: the Plan page's own questions (below).
    const [addingPlan, setAddingPlan] = useState(false);
    const routes = Object.keys(PLAN_DRUGS[mode]) as Route[];
    const canAddPlan = routes.some(r =>
        (PLAN_DRUGS[mode][r] ?? []).some(e => e === Ester.CUSTOM || !plan.some(i => i.route === r && i.ester === e)),
    );

    const modeOptions = [
        { value: 'transfem', labelKey: 'mode.transfem', descKey: 'onboarding.mode_transfem_desc' },
        { value: 'transmasc', labelKey: 'mode.transmasc', descKey: 'onboarding.mode_transmasc_desc' },
    ] as const;

    const screens: Screen[] = [
        {
            key: 'language',
            bare: true,
            stage: () => (
                <div
                    role="radiogroup"
                    aria-label={t('drawer.lang')}
                    className="flex h-full max-h-full w-full max-w-[20rem] flex-col gap-1.5 self-stretch overflow-y-auto overscroll-contain scrollbar-hide"
                    // `safe`: centred while the nine fit, scrolled from the
                    // first when a short window can't hold them.
                    style={{ touchAction: 'pan-y', justifyContent: 'safe center' }}
                >
                    {languageOptions.map(({ value, label }) => {
                        const on = value === lang;
                        return (
                            <button
                                key={value}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                onClick={() => setLang(value as Lang)}
                                className={`${choice(on)} py-2.5 text-[0.9375rem] ${on ? 'font-semibold' : ''}`}
                            >
                                {label}
                                {on && <Check size={16} strokeWidth={2.4} />}
                            </button>
                        );
                    })}
                </div>
            ),
        },
        {
            key: 'welcome',
            kicker: 'Transgender HRT Tracker',
            title: t('onboarding.welcome_title'),
            body: t('onboarding.welcome_subtitle'),
            // The cat is the welcome: whatever it happens to be doing at this
            // hour is the greeting. It obeys "show pixel cats" like every other
            // cat, and with them off the app's own icon stands in.
            stage: () =>
                showCats ? (
                    <span className="ob-pop">
                        <PixelCat pose="donut" size={176} />
                    </span>
                ) : (
                    <img
                        src="/pwa-192x192.png"
                        alt=""
                        width={124}
                        height={124}
                        className="ob-pop size-[124px] rounded-[28px]"
                    />
                ),
        },
        {
            key: 'mode',
            kicker: t('settings.hrt_mode'),
            title: t('onboarding.mode_title'),
            stage: () => (
                <div
                    role="radiogroup"
                    aria-label={t('settings.hrt_mode')}
                    className="flex w-full max-w-[20rem] flex-col gap-2.5"
                >
                    {modeOptions.map(({ value, labelKey, descKey }) => {
                        const on = mode === value;
                        return (
                            <button
                                key={value}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                onClick={() => setMode(value)}
                                className={`${choice(on)} py-3.5`}
                            >
                                <span className="min-w-0">
                                    <span className={`block text-[0.9375rem] ${on ? 'font-semibold' : ''}`}>
                                        {t(labelKey)}
                                    </span>
                                    <span className="mt-0.5 block text-xs leading-relaxed text-[var(--text-muted)]">
                                        {t(descKey)}
                                    </span>
                                </span>
                                {on && <Check size={16} strokeWidth={2.4} className="shrink-0" />}
                            </button>
                        );
                    })}
                </div>
            ),
        },
        {
            key: 'how',
            kicker: t('onboarding.how_title'),
            title: t('onboarding.how_headline'),
            stage: active => <HowStage key={howVisit} curve={curve} active={active} />,
        },
        {
            key: 'weight',
            kicker: t('status.weight'),
            title: t('onboarding.weight_title'),
            body: t('onboarding.weight_subtitle'),
            // Prefilled with what the model is using right now (70 kg on a
            // fresh install), so Next on its own is an answer, and the one the
            // chart would have used anyway.
            stage: () => (
                <div className="w-full max-w-[16rem]">
                    <label className={`flex items-baseline gap-2 pb-2 ${divider} focus-within:border-[var(--text)]`}>
                        <input
                            type="number"
                            inputMode="decimal"
                            min={BODY_WEIGHT_KG_MIN}
                            max={BODY_WEIGHT_KG_MAX}
                            step="any"
                            value={weightStr}
                            onChange={e => typeWeight(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') next();
                            }}
                            onFocus={e => e.currentTarget.select()}
                            aria-label={t('status.weight')}
                            // As wide as its figure, so the unit follows the
                            // number the way the journal writes "4 mg".
                            style={{ width: `${Math.max(2, weightStr.length) + 0.25}ch` }}
                            className="figure-input min-w-0 max-w-full flex-none bg-transparent font-display text-[3.25rem] font-light leading-none tracking-[-0.035em] tabular-nums text-[var(--text)] outline-none select-text"
                        />
                        <span className="shrink-0 text-sm text-[var(--text-muted)]">kg</span>
                    </label>
                    {/* Always laid out, only shown when wrong: a line appearing
                        and vanishing as a figure passes through "6" on its way
                        to "65" would bob the stage. An empty field says
                        nothing; Next is just off. */}
                    <p
                        className={`mt-3 text-xs leading-relaxed text-[var(--danger)] ${weightStr !== '' && !weightOk ? '' : 'invisible'}`}
                    >
                        {t('error.weightRange')}
                    </p>
                </div>
            ),
        },
        {
            key: 'plan',
            kicker: t('plan.title'),
            title: t('onboarding.plan_title'),
            // Optional: someone who doesn't know their dose yet, or only wants
            // the log, walks past with Next.
            stage: () => (
                <div
                    className="h-full max-h-full w-full self-stretch overflow-y-auto overscroll-contain scrollbar-hide"
                    style={{ touchAction: 'pan-y' }}
                >
                    <div className="flex min-h-full flex-col justify-center">
                        {plan.length === 0 && (
                            <div className="mb-2 flex justify-center gap-2" aria-hidden="true">
                                {routes.map(r => (
                                    <Doodle key={r} name={r} />
                                ))}
                            </div>
                        )}
                        {plan.map(item => (
                            <div key={item.id} className={`flex items-center gap-3.5 py-3.5 ${divider}`}>
                                <Doodle name={item.route} />
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-[var(--text)]">{regimenLabel(item, t)}</p>
                                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
                                        {asTitle(frequencyLabel(item, t))}
                                        {item.route === Route.gel &&
                                            `, ${gelSiteName(item.extras[ExtraKey.gelSite] ?? 0, t)}`}
                                    </p>
                                </div>
                                {/* Confirmed like on the Plan page: on a replayed
                                    intro these are rows someone has been living with. */}
                                <button
                                    type="button"
                                    onClick={() =>
                                        showDialog(
                                            'confirm',
                                            t('plan.delete_confirm'),
                                            () => onDeletePlanItem(item.id),
                                            {
                                                danger: true,
                                            },
                                        )
                                    }
                                    aria-label={t('btn.delete')}
                                    className="shrink-0 rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                                >
                                    <Close size={16} />
                                </button>
                            </div>
                        ))}
                        {canAddPlan && (
                            <button
                                type="button"
                                onClick={() => setAddingPlan(true)}
                                className={`flex w-full items-center text-start ${
                                    plan.length ? 'gap-3.5 py-3.5' : 'justify-center gap-2 py-2'
                                }`}
                            >
                                {/* In a Doodle-sized box beside rows, so the label lines up with the drug names above it. */}
                                <span
                                    className={`flex shrink-0 items-center justify-center text-[var(--accent-ink)] ${plan.length ? 'h-9 w-9' : ''}`}
                                >
                                    <Plus size={20} />
                                </span>
                                <span className="text-sm font-medium text-[var(--accent-ink)]">{t('plan.add')}</span>
                            </button>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: 'privacy',
            kicker: t('onboarding.privacy_kicker'),
            title: t('onboarding.privacy_title'),
            // The warning is words, in red.
            body: <span className="text-[var(--danger)]">{t('onboarding.privacy_medical')}</span>,
            stage: () => (
                <div className="flex w-full max-w-[20rem] flex-col items-center">
                    <span className="ob-pop">
                        <Doodle name="lock" size={5.5} />
                    </span>
                    <ul className="mt-5 flex w-full flex-col gap-2.5">
                        {['onboarding.privacy_local', 'onboarding.privacy_cloud'].map(key => (
                            <li key={key} className="flex items-center gap-2.5 text-sm text-[var(--text)]">
                                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[var(--accent-subtle)] text-[var(--accent-ink)]">
                                    <Check size={13} strokeWidth={2.4} />
                                </span>
                                {t(key)}
                            </li>
                        ))}
                    </ul>
                </div>
            ),
        },
    ];

    const [drag, setDrag] = useState(0);
    const press = useRef<{ x: number; y: number; t: number; id: number; axis?: 'x' | 'y' } | null>(null);
    const frame = useRef<HTMLDivElement>(null);
    const last = screens.length - 1;
    const current = screens[step].key;
    // Only the weight can be left in a state the app can't use. Going past it
    // by the bars or a swipe keeps the last plausible figure.
    const ready = current !== 'weight' || weightOk;

    const go = (n: number) => {
        const to = Math.max(0, Math.min(last, n));
        if (to !== step && screens[to].key === 'how') setHowVisit(v => v + 1);
        setStep(to);
    };
    function next() {
        if (!ready) return;
        if (step === last) onDone();
        else go(step + 1);
    }

    // The arrow keys turn the screens, except while they're moving a caret.
    useEffect(() => {
        const on = (e: KeyboardEvent) => {
            const el = e.target as HTMLElement | null;
            if (addingPlan || el?.closest('input, textarea, select, [contenteditable="true"]')) return;
            if (e.key === 'ArrowRight') go(step + 1);
            else if (e.key === 'ArrowLeft') go(step - 1);
        };
        window.addEventListener('keydown', on);
        return () => window.removeEventListener('keydown', on);
    });

    // A swipe: sideways moves the screens with the finger; let go past a
    // fifth of the width (or flicked) and it turns. Not from inside a field,
    // where a sideways drag selects its figure.
    const onDown = (e: React.PointerEvent) => {
        if (e.button !== 0 || (e.target as HTMLElement).closest('input, textarea')) return;
        press.current = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    };
    const onMove = (e: React.PointerEvent) => {
        const p = press.current;
        if (!p || p.id !== e.pointerId) return;
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (!p.axis && Math.hypot(dx, dy) > 8) {
            p.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
            if (p.axis === 'x') (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        }
        if (p.axis !== 'x') return;
        const edge = (step === 0 && dx > 0) || (step === last && dx < 0);
        setDrag(edge ? dx * 0.3 : dx);
    };
    const onUp = (e: React.PointerEvent) => {
        const p = press.current;
        press.current = null;
        if (!p || p.axis !== 'x') return setDrag(0);
        const dx = e.clientX - p.x;
        const w = frame.current?.clientWidth ?? 360;
        const fast = Math.abs(dx) / Math.max(1, performance.now() - p.t) > 0.5;
        if ((dx < -w / 5 || (fast && dx < -30)) && step < last) go(step + 1);
        else if ((dx > w / 5 || (fast && dx > 30)) && step > 0) go(step - 1);
        setDrag(0);
    };

    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // The plan's questions take the intro's place while they run, under a
    // title whose back arrow backs out of them, the way the Plan page has
    // them. There is no bottom bar here, so their buttons go to the edge.
    if (addingPlan) {
        return (
            <div
                data-prompt-area
                className="flex h-[100dvh] w-full select-none flex-col bg-[var(--bg)] font-sans text-[var(--text)]"
            >
                <div aria-hidden="true" className="shrink-0 pt-[env(safe-area-inset-top,0px)]" />
                <div className="flex flex-1 flex-col overflow-y-auto scrollbar-hide">
                    <PageHeader onBack={() => setAddingPlan(false)} title={t('plan.add')} />
                    <PlanWizard
                        plan={plan}
                        onAdd={item => {
                            onAddPlanItem(item);
                            setAddingPlan(false);
                        }}
                        onCancel={() => setAddingPlan(false)}
                        aboveNav={false}
                    />
                </div>
            </div>
        );
    }

    return (
        <div
            data-prompt-area
            className="flex h-[100dvh] w-full select-none flex-col bg-[var(--bg)] font-sans text-[var(--text)]"
        >
            <Wordmark />

            {/* The screens and the buttons under them, as one group: on a tall
                window it stands in the middle, the button close under the
                words, not pinned to the foot with an empty field between. */}
            <div className="flex min-h-0 flex-1 flex-col justify-center">
                {/* Clipped, not hidden: the screens move only by transform,
                    and a hidden box can still be scrolled, which focus did
                    when a prompt opened under the plan, shifting every screen
                    sideways. A clipped one can't be scrolled at all. */}
                <div
                    ref={frame}
                    className="relative mx-auto w-full max-w-lg flex-1 max-h-[40rem] overflow-clip"
                    style={{ touchAction: 'pan-y' }}
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                >
                    <div
                        className="flex h-full"
                        style={{
                            transform: `translate3d(calc(${-step * 100}% + ${drag}px), 0, 0)`,
                            transition: drag || still ? 'none' : 'transform 560ms cubic-bezier(0.22, 0.9, 0.24, 1)',
                        }}
                    >
                        {screens.map((s, k) => (
                            <section
                                key={s.key}
                                // A screen whose words outgrow a short window
                                // scrolls on its own rather than being cut off.
                                className={`ob-screen flex h-full w-full shrink-0 flex-col overflow-y-auto scrollbar-hide px-6 pt-5 ${s.bare ? 'justify-center pb-5' : ''}`}
                                data-active={k === step}
                                aria-hidden={k !== step}
                                {...(k === step ? {} : { inert: '' })}
                            >
                                <div
                                    className={`ob-stage relative grid min-h-[15rem] flex-1 place-items-center overflow-clip rounded-[1.75rem] bg-[var(--surface-muted)] px-6 py-6 ${s.bare ? '' : 'max-h-[24rem]'}`}
                                >
                                    {s.stage(k === step)}
                                </div>
                                {!s.bare && (
                                    <div className="pt-7 pb-4">
                                        {s.kicker && (
                                            <p
                                                className="ob-rise text-sm font-semibold text-[var(--accent-ink)]"
                                                style={{ '--i': 0 } as CSSProperties}
                                            >
                                                {s.kicker}
                                            </p>
                                        )}
                                        <h1
                                            className="ob-rise mt-2 font-display text-[2.125rem] font-semibold leading-[1.08] tracking-[-0.03em]"
                                            style={{ '--i': 1 } as CSSProperties}
                                        >
                                            {s.title}
                                        </h1>
                                        {s.body && (
                                            <p
                                                className="ob-rise mt-3 text-[0.9375rem] leading-relaxed text-[var(--text-muted)]"
                                                style={{ '--i': 2 } as CSSProperties}
                                            >
                                                {s.body}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </section>
                        ))}
                    </div>
                </div>

                <div className="mx-auto w-full max-w-lg shrink-0 px-6 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
                    <p className="sr-only" aria-live="polite">
                        {t('onboarding.step')
                            .replace('{n}', String(step + 1))
                            .replace('{total}', String(screens.length))}
                    </p>
                    <StepFoot
                        count={screens.length}
                        at={step}
                        onStep={go}
                        onBack={() => go(step - 1)}
                        backLabel={t('onboarding.back')}
                        label={t(step === last ? 'onboarding.start' : 'onboarding.next')}
                        onNext={next}
                        disabled={!ready}
                    />
                </div>
            </div>
        </div>
    );
};

export default Onboarding;
