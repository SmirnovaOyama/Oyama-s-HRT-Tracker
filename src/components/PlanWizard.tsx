import React, { useEffect, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
    Ester,
    GEL_SITE_ORDER,
    GNRH_AGONISTS,
    Route,
    SL_TIER_ORDER,
    SublingualTierParams,
    CUSTOM_NAME_MAX,
} from '../domain';
import Tick from './Tick';
import Doodle from './Doodle';
import StepFoot from './StepFoot';
import { useTranslation } from '../contexts/LanguageContext';
import { useHRTMode } from '../contexts/HRTModeContext';
import { useUpdateHeld } from '../utils/swUpdate';
import CustomRhythm from './CustomRhythm';
import HoldMinutes from './HoldMinutes';
import GelDoseConverter from './dose_form/GelDoseConverter';
import {
    PlanItem,
    PlanDraft,
    FREQUENCIES,
    PLAN_DRUGS,
    customSeed,
    draftDoseOk,
    draftHoldOk,
    draftToItem,
    freshDraft,
    parseFrequency,
} from '../utils/plan';
import {
    asTitle,
    drugLabel,
    frequencyLabel,
    gelSiteName,
    productNames,
    regimenLabel,
    supplyLabel,
} from '../utils/regimenText';
import { scrollParent } from '../utils/scrollParent';

const divider = 'border-b-(length:--hairline) border-[var(--border)]';

type StepKey = 'route' | 'drug' | 'dose' | 'site' | 'hold' | 'freq';

/** The rhythms a route is usually on. Any other is typed in under the last row. */
const COMMON_FREQ: Partial<Record<Route, string[]>> = {
    [Route.injection]: ['e3', 'e5', 'e7', 'e10', 'e14'],
    [Route.oral]: ['d1', 'd2', 'd3', 'e2'],
    [Route.sublingual]: ['d1', 'd2', 'd3', 'e2'],
    [Route.gel]: ['d1', 'd2'],
    [Route.patchApply]: ['e3', 'e3.5', 'e7'],
};
/** A GnRH agonist is injected too, but as a monthly or three-monthly depot. */
const commonFreq = (route: Route, ester: Ester): string[] =>
    GNRH_AGONISTS.has(ester) ? ['e28', 'e84'] : (COMMON_FREQ[route] ?? []);

interface RowProps {
    on: boolean;
    onClick: () => void;
    title: string;
    desc?: string;
    /** Shown in place of the tick on a row that can't be chosen. */
    note?: string;
    mark?: React.ReactNode;
}

/** One choice: the intro's row, with a drawing in front when the choice has one. */
const Row: React.FC<RowProps> = ({ on, onClick, title, desc, note, mark }) => (
    <button
        type="button"
        onClick={onClick}
        disabled={!!note}
        aria-pressed={on}
        className={`flex w-full items-center gap-3.5 py-4 text-start ${divider} last:border-b-0`}
    >
        {mark}
        <span className="min-w-0 flex-1">
            <span className={`block text-sm ${note ? 'text-muted' : 'text-body'} ${on ? 'font-semibold' : ''}`}>
                {title}
            </span>
            {desc && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{desc}</span>}
        </span>
        {note ? <span className="shrink-0 text-xs text-muted">{note}</span> : <Tick on={on} />}
    </button>
);

interface PlanWizardProps {
    plan: PlanItem[];
    onAdd: (item: PlanItem) => void;
    onCancel: () => void;
    /** Its bar of buttons sits above the phone's bottom bar, as on the Plan
     *  page. The intro has none, so there it goes down to the screen's edge. */
    aboveNav?: boolean;
}

/**
 * Adding a drug to the plan, one question a screen: a heading, rows to choose
 * from, and the intro's foot along the bottom (StepFoot: a bar per question,
 * the back arrow, the button that goes on). It is the Plan page's own content while it runs, not a layer over
 * the app, so the sidebar and the way back stay where they always are.
 *
 * Choosing a route fills in everything after it with what is usual for that
 * route, so the later screens open already answered and Next is enough when
 * the usual fits.
 */
const PlanWizard: React.FC<PlanWizardProps> = ({ plan, onAdd, onCancel, aboveNav = true }) => {
    const { t } = useTranslation();
    const { mode } = useHRTMode();
    // Half-answered questions aren't cut short by the update screen.
    useUpdateHeld();

    const routes = Object.keys(PLAN_DRUGS[mode]) as Route[];
    // A drug by a route is in the plan once; what is already there can't be picked again.
    // Custom medications are the exception: several differently named ones can share a route.
    const free = (r: Route) =>
        (PLAN_DRUGS[mode][r] ?? []).filter(e => e === Ester.CUSTOM || !plan.some(i => i.route === r && i.ester === e));

    const [draft, setDraft] = useState<PlanDraft | null>(null);
    const [at, setAt] = useState(0);
    const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
    // "Another rhythm" chosen on the last step: the rows above lose their
    // tick and the custom fields unfold under it.
    const [custom, setCustom] = useState(false);
    const customRef = useRef<HTMLDivElement>(null);
    // Unfolded under the last row, the fields would sit below the bottom bar;
    // once they've opened they're brought up into view.
    useEffect(() => {
        if (!custom) return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const timer = window.setTimeout(
            () => customRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }),
            reduce ? 0 : 340,
        );
        return () => clearTimeout(timer);
    }, [custom]);

    const drugs = draft ? (PLAN_DRUGS[mode][draft.route] ?? []) : [];
    const steps: StepKey[] = [
        'route',
        ...(!draft || drugs.length > 1 ? ['drug' as const] : []),
        'dose',
        ...(draft?.route === Route.gel ? ['site' as const] : []),
        ...(draft?.route === Route.sublingual ? ['hold' as const] : []),
        'freq',
    ];
    const step = steps[Math.min(at, steps.length - 1)];
    const isLast = at >= steps.length - 1;
    const item = draft && draftToItem(draft, 'draft');
    // Each step waits only on its own answer. Waiting on the whole item let a
    // half-typed rhythm on the last step disable Next on every step before
    // it, once Back had been pressed, with no way out but Cancel.
    const ready =
        step === 'route'
            ? !!draft
            : step === 'dose'
              ? !!draft && draftDoseOk(draft) && (draft.ester !== Ester.CUSTOM || !!draft.customName?.trim())
              : step === 'freq'
                ? !!draft && !!parseFrequency(draft.freq)
                : step === 'hold'
                  ? !!draft && draftHoldOk(draft)
                  : true;

    const go = (next: number) => {
        setDirection(next > at ? 'forward' : 'backward');
        setAt(next);
    };
    const forward = () => {
        if (!ready) return;
        if (!isLast) {
            go(at + 1);
            return;
        }
        const done = draft && draftToItem(draft, uuidv4());
        if (done) onAdd(done);
    };

    const pickRoute = (route: Route) => {
        const open = free(route);
        setDraft(d => freshDraft(route, d && d.route === route && open.includes(d.ester) ? d.ester : open[0]));
        setCustom(false);
    };
    const pickDrug = (ester: Ester) => {
        setDraft(d => d && freshDraft(d.route, ester));
        setCustom(false);
    };
    const patch = (p: Partial<PlanDraft>) => setDraft(d => d && { ...d, ...p });

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onCancel();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onCancel]);

    // Each step starts at the top of whatever the wizard scrolls in: the page,
    // or the intro's own scroller.
    const scroller = useRef<HTMLDivElement>(null);
    useEffect(() => {
        scrollParent(scroller.current)?.scrollTo({ top: 0 });
    }, [at]);

    // What has been answered so far, under the heading of the next question.
    const soFar =
        !draft || step === 'route'
            ? null
            : step === 'drug'
              ? t(`regimen.route.${draft.route}`)
              : step === 'dose' || !item
                ? supplyLabel(draft, t)
                : regimenLabel(item, t);

    const common = draft ? commonFreq(draft.route, draft.ester) : [];
    // The usual rhythms for the route, plus the drug's own if it isn't one of
    // them (a GnRH depot's), so the row it starts on is always in the list.
    const listed = draft && !common.includes(draft.freq) && !custom ? [...common, draft.freq] : common;
    const isPatch = draft?.route === Route.patchApply;

    const heading = step === 'dose' && isPatch ? t('plan.q_rate') : t(`plan.q_${step}`);

    return (
        <section aria-label={t('plan.add')} className="flex flex-1 select-none flex-col">
            {/* Top-aligned, unlike the intro: these steps differ in height, and
                centring each one would move the heading from step to step. */}
            <div ref={scroller} className="flex flex-1 items-start px-6">
                <div
                    key={step}
                    className={`mx-auto w-full max-w-md pt-2 pb-8 lg:pt-[6vh] ${direction === 'backward' ? 'view-enter-backward' : 'view-enter-forward'}`}
                >
                    <h1 className="text-[1.625rem] font-semibold text-body">{heading}</h1>
                    {draft && soFar && (
                        <div className="mt-3 flex items-center gap-2.5">
                            <Doodle name={draft.route} size={1.75} />
                            <span className="text-sm leading-relaxed text-muted">{soFar}</span>
                        </div>
                    )}

                    {step === 'route' && (
                        <div className="mt-6">
                            {routes.map(r => {
                                const on = draft?.route === r;
                                const full = free(r).length === 0;
                                // A route with one drug skips the drug question, so what it is sold as goes here.
                                const only = PLAN_DRUGS[mode][r] ?? [];
                                return (
                                    <Row
                                        key={r}
                                        on={on}
                                        onClick={() => pickRoute(r)}
                                        title={t(`regimen.route.${r}`)}
                                        desc={only.length === 1 ? productNames(r, only[0], t) || undefined : undefined}
                                        note={full ? t('plan.in_plan') : undefined}
                                        mark={<Doodle name={r} asleep={full} />}
                                    />
                                );
                            })}
                        </div>
                    )}

                    {step === 'drug' && draft && (
                        <div className="mt-6">
                            {drugs.map(e => (
                                <Row
                                    key={e}
                                    on={draft.ester === e}
                                    onClick={() => pickDrug(e)}
                                    title={drugLabel(e, t)}
                                    desc={productNames(draft.route, e, t) || undefined}
                                    note={free(draft.route).includes(e) ? undefined : t('plan.in_plan')}
                                />
                            ))}
                        </div>
                    )}

                    {step === 'dose' && draft && (
                        <div className="mt-8">
                            {draft.ester === Ester.CUSTOM && (
                                <label className="block mb-5">
                                    <span className="mb-1.5 block text-xs font-medium text-muted">
                                        {t('field.custom_name')}
                                    </span>
                                    <input
                                        type="text"
                                        maxLength={CUSTOM_NAME_MAX}
                                        value={draft.customName ?? ''}
                                        onChange={e => patch({ customName: e.target.value })}
                                        placeholder={t('field.custom_name_placeholder')}
                                        className="input-base w-full text-[var(--text)]"
                                        style={{ fontSize: '16px' }}
                                    />
                                </label>
                            )}
                            <label className={`flex items-baseline gap-3 pb-2 ${divider}`}>
                                <input
                                    type="number"
                                    inputMode="decimal"
                                    min="0"
                                    step="any"
                                    value={draft.dose}
                                    onChange={e => patch({ dose: e.target.value })}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter') forward();
                                    }}
                                    onFocus={e => e.currentTarget.select()}
                                    aria-label={heading}
                                    className="figure-input min-w-0 flex-1 bg-transparent text-[1.625rem] font-semibold tabular-nums text-body outline-none select-text"
                                />
                                <span className="shrink-0 text-sm text-muted">
                                    {isPatch ? `µg${t('regimen.per_day')}` : 'mg'}
                                </span>
                            </label>
                            {draft.route === Route.gel && draft.ester === Ester.E2 && (
                                <div className="mt-3">
                                    <GelDoseConverter onApply={mg => patch({ dose: mg })} />
                                </div>
                            )}
                        </div>
                    )}

                    {step === 'site' && draft && (
                        <div className="mt-6">
                            {GEL_SITE_ORDER.map((site, i) => (
                                <Row
                                    key={site}
                                    on={draft.gelSite === i}
                                    onClick={() => patch({ gelSite: i })}
                                    title={gelSiteName(i, t)}
                                />
                            ))}
                        </div>
                    )}

                    {step === 'hold' && draft && (
                        <div className="mt-6">
                            {SL_TIER_ORDER.map((tier, i) => (
                                <Row
                                    key={tier}
                                    on={draft.slHold === null && draft.slTier === i}
                                    onClick={() => patch({ slTier: i, slHold: null })}
                                    title={`${SublingualTierParams[tier].hold} min`}
                                    desc={t(`sl.tier.${tier}`)}
                                />
                            ))}
                            {/* A hold time of one's own, as the dose form takes it. */}
                            <Row
                                on={draft.slHold !== null}
                                onClick={() => {
                                    if (draft.slHold !== null) return;
                                    patch({ slHold: SublingualTierParams[SL_TIER_ORDER[draft.slTier]].hold });
                                }}
                                title={t('plan.hold_custom')}
                                desc={t('plan.hold_custom_desc')}
                            />
                            <div
                                className="disclosure"
                                data-open={draft.slHold !== null}
                                {...(draft.slHold !== null ? {} : { inert: '' })}
                            >
                                <div className="disclosure-inner">
                                    {draft.slHold !== null && (
                                        <div className="pt-2 pb-4 scroll-mb-28">
                                            <HoldMinutes
                                                value={draft.slHold}
                                                onChange={m => patch({ slHold: m })}
                                                t={t}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 'freq' && draft && (
                        <div className="mt-6">
                            {FREQUENCIES.filter(f => listed.includes(f.key)).map(f => (
                                <Row
                                    key={f.key}
                                    on={!custom && draft.freq === f.key}
                                    onClick={() => {
                                        setCustom(false);
                                        patch({ freq: f.key });
                                    }}
                                    title={asTitle(frequencyLabel(f, t))}
                                />
                            ))}
                            <Row
                                on={custom}
                                onClick={() => {
                                    if (custom) return;
                                    setCustom(true);
                                    patch({ freq: customSeed(draft.freq) });
                                }}
                                title={t('plan.freq_custom')}
                                desc={t('plan.freq_custom_desc')}
                            />
                            <div className="disclosure" data-open={custom} {...(custom ? {} : { inert: '' })}>
                                <div className="disclosure-inner">
                                    {custom && (
                                        <div ref={customRef} className="pt-2 pb-4 scroll-mb-28">
                                            <CustomRhythm freq={draft.freq} onChange={freq => patch({ freq })} t={t} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div
                className={`sticky bottom-0 shrink-0 border-t-(length:--hairline) border-[var(--border)] glass glass-bar px-6 pt-4 ${aboveNav ? 'pb-4 max-md:bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))]' : 'pb-[calc(1rem+env(safe-area-inset-bottom,0px))]'}`}
            >
                <div className="mx-auto w-full max-w-md">
                    <StepFoot
                        count={steps.length}
                        at={at}
                        onBack={() => go(at - 1)}
                        backLabel={t('onboarding.back')}
                        label={t(isLast ? 'plan.confirm_add' : 'onboarding.next')}
                        onNext={forward}
                        disabled={!ready}
                    />
                </div>
            </div>
        </section>
    );
};

export default PlanWizard;
