import React, { useRef, useState } from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import Segmented from '../components/Segmented';
import Switch from '../components/Switch';
import { useHRTMode } from '../contexts/HRTModeContext';
import { useTranslation } from '../contexts/LanguageContext';
import { clinicalUnit } from '../utils/clinicalUnit';
import { fill } from '../utils/regimenText';
import {
    TARGET_BOUNDS,
    TARGET_PRESETS,
    TARGET_UNITS,
    formatLimit,
    formatRange,
    sameLimits,
    toModelUnit,
    unusableLimit,
} from '../utils/targetRange';
import type { TargetHormone, TargetRange, TargetRanges, TargetUnit } from '../utils/targetRange';

interface TargetSettingsProps {
    ranges: TargetRanges;
    onSave: (ranges: TargetRanges) => void;
    onBack: () => void;
}

const FIELD =
    'input-base text-[1.625rem] font-light tabular-nums w-28 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none';

// The range for the hormone the current mode follows; the other mode's is kept
// as it was. The limits are held in the model's unit and the fields only show
// them, so changing the unit rewrites the figures and not the range.
const TargetSettings: React.FC<TargetSettingsProps> = ({ ranges, onSave, onBack }) => {
    const { t } = useTranslation();
    const { isTransmasc } = useHRTMode();
    const hormone: TargetHormone = isTransmasc ? 'T' : 'E2';
    const [draft, setDraft] = useState<TargetRange>(ranges[hormone]);
    const [text, setText] = useState(() => ({
        low: formatLimit(draft.low, draft.unit),
        high: formatLimit(draft.high, draft.unit),
    }));
    // Set by a Save that was turned down; the message then stays only for as
    // long as the limits are still unusable.
    const [tried, setTried] = useState(false);

    const fields = useRef<Record<'low' | 'high', HTMLInputElement | null>>({ low: null, high: null });

    const wrong = unusableLimit(hormone, draft.low, draft.high);
    const showError = draft.on && tried && wrong !== null;

    const show = (next: TargetRange) => {
        setDraft(next);
        setText({ low: formatLimit(next.low, next.unit), high: formatLimit(next.high, next.unit) });
    };

    const setUnit = (unit: TargetUnit) => {
        const next = { ...draft, unit };
        setDraft(next);
        // An empty field has no figure to rewrite.
        setText(old => ({
            low: Number.isFinite(next.low) ? formatLimit(next.low, unit) : old.low,
            high: Number.isFinite(next.high) ? formatLimit(next.high, unit) : old.high,
        }));
    };

    const edit = (end: 'low' | 'high', value: string) => {
        setText(old => ({ ...old, [end]: value }));
        setDraft(old => ({ ...old, [end]: toModelUnit(parseFloat(value), old.unit) }));
    };

    // A form, so the keyboard's Done / Go key saves as well as the button.
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (draft.on && wrong) {
            setTried(true);
            // The message is under the fields, which a small phone has scrolled
            // out of sight by the time the button is reached.
            const field = fields.current[wrong];
            field?.focus({ preventScroll: true });
            field?.scrollIntoView({ block: 'center' });
            return;
        }
        // Switched off over unusable figures, the range keeps its last good ones.
        onSave({ ...ranges, [hormone]: wrong ? { ...ranges[hormone], on: false } : draft });
        onBack();
    };

    const [min, max] = TARGET_BOUNDS[hormone];
    const bounds = formatRange({ low: min, high: max, unit: draft.unit });
    const divider = 'border-b-(length:--hairline) border-[var(--border)]';
    const heading = 'text-xs font-semibold text-[var(--text-muted)]';

    return (
        <div className="relative md:pb-32">
            <PageHeader onBack={onBack} title={t('target.title')} />

            <form onSubmit={handleSubmit} noValidate className={`${PAGE_COLUMN} mt-4`}>
                <div className={`flex items-center justify-between gap-4 py-4 ${divider}`}>
                    <label htmlFor="target-on" className="cursor-pointer">
                        <span className="block text-sm text-[var(--text)]">{t('target.show')}</span>
                        <span id="target-on-desc" className="mt-0.5 block text-xs text-[var(--text-muted)]">
                            {t('target.show_desc')}
                        </span>
                    </label>
                    <Switch
                        id="target-on"
                        checked={draft.on}
                        onChange={on => setDraft(old => ({ ...old, on }))}
                        describedBy="target-on-desc"
                    />
                </div>

                {draft.on && (
                    <>
                        <div className={`py-5 ${divider}`}>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className={heading}>{t(isTransmasc ? 'label.total_t' : 'label.e2')}</p>
                                <Segmented
                                    aria-label={t('target.unit')}
                                    options={TARGET_UNITS[hormone].map(u => ({ id: u, label: clinicalUnit(u) }))}
                                    value={draft.unit}
                                    onChange={setUnit}
                                />
                            </div>
                            <div className="mt-4 flex items-end gap-5">
                                {(['low', 'high'] as const).map(end => (
                                    <label key={end} className="block">
                                        <span className="block text-xs text-[var(--text-muted)]">
                                            {t(`target.${end}`)}
                                        </span>
                                        <input
                                            ref={el => {
                                                fields.current[end] = el;
                                            }}
                                            type="number"
                                            step="any"
                                            inputMode="decimal"
                                            enterKeyHint="done"
                                            value={text[end]}
                                            onChange={e => edit(end, e.target.value)}
                                            aria-invalid={showError}
                                            aria-describedby="target-help"
                                            className={FIELD}
                                        />
                                    </label>
                                ))}
                                <span className="pb-3 text-sm font-medium text-[var(--text-muted)]">
                                    {clinicalUnit(draft.unit)}
                                </span>
                            </div>
                            <p
                                id="target-help"
                                aria-live="polite"
                                className={`mt-2 text-xs ${showError ? 'text-[var(--danger)]' : 'text-[var(--text-muted)]'}`}
                            >
                                {showError ? fill(t('target.error'), { range: bounds }) : bounds}
                            </p>
                        </div>

                        <div className={`py-5 ${divider}`}>
                            <p className={heading}>{t('target.presets')}</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                                {TARGET_PRESETS[hormone].map(({ source, range }) => {
                                    const chosen = sameLimits(draft, range);
                                    return (
                                        <button
                                            key={formatRange(range)}
                                            type="button"
                                            aria-pressed={chosen}
                                            onClick={() => show(range)}
                                            className={`chip tap-target ${chosen ? 'chip-on' : 'chip-static'}`}
                                        >
                                            {t(`target.preset.${source}`)} {formatRange(range)}
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                                {t(isTransmasc ? 'target.sources_t' : 'target.sources_e2')}
                            </p>
                        </div>
                    </>
                )}

                <p className="mt-4 text-xs leading-relaxed text-[var(--text-muted)]">{t('target.note')}</p>

                <button type="submit" className="btn-primary w-full mt-6">
                    {t('btn.save')}
                </button>
            </form>
        </div>
    );
};

export default TargetSettings;
