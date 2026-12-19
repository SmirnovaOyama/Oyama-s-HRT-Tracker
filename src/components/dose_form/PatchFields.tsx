import React from 'react';
import { useTranslation } from '../../contexts/LanguageContext';
import Tabs, { useSwitchAnimation } from '../Tabs';
import DoseFigure from './DoseFigure';

const MODE_ORDER = ['rate', 'dose'] as const;

interface PatchFieldsProps {
    patchMode: 'dose' | 'rate';
    setPatchMode: (val: 'dose' | 'rate') => void;
    patchRate: string;
    setPatchRate: (val: string) => void;
    rawDose: string;
    onRawChange: (val: string) => void;
    patchWearDays: string;
    setPatchWearDays: (val: string) => void;
    /** Save was refused for an empty or zero dose; see refusedFieldProps. */
    invalid?: boolean;
    errorId?: string;
}

const inputCls =
    'input-base w-full text-[var(--text)] font-medium [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

// Common transdermal E2 patch nominal release rates (µg/day).
const RATE_PRESETS = [25, 37.5, 50, 75, 100];

// Common wear schedules. 3.5 d ≈ twice weekly, 7 d ≈ once weekly.
const WEAR_PRESETS: { days: number; labelKey: string }[] = [
    { days: 3.5, labelKey: 'patch.wear.twice_week' },
    { days: 7, labelKey: 'patch.wear.weekly' },
];

const formatNum = (val: number) => String(val);

// The shared pill (index.css .chip): the chosen preset in the accent, the
// others outlined, as the quick doses under a figure are.
const chipCls = (active: boolean) => `chip tabular-nums ${active ? 'chip-on' : 'chip-static'}`;

const PatchFields: React.FC<PatchFieldsProps> = ({
    patchMode,
    setPatchMode,
    patchRate,
    setPatchRate,
    rawDose,
    onRawChange,
    patchWearDays,
    setPatchWearDays,
    invalid,
    errorId,
}) => {
    const { t } = useTranslation();

    const modes: { key: 'dose' | 'rate'; label: string }[] = [
        { key: 'rate', label: t('field.patch_rate') },
        { key: 'dose', label: t('field.patch_total') },
    ];
    const modeAnim = useSwitchAnimation(patchMode, MODE_ORDER);

    const currentRate = parseFloat(patchRate);
    const currentWear = parseFloat(patchWearDays);
    const wearId = React.useId();

    return (
        <div className="space-y-4">
            <Tabs tabs={modes.map(m => ({ id: m.key, label: m.label }))} value={patchMode} onChange={setPatchMode} />

            <p className="text-xs text-[var(--text-muted)]">{t('patch.setup_hint')}</p>

            <div key={patchMode} className={modeAnim}>
                {patchMode === 'rate' ? (
                    <div>
                        <DoseFigure
                            label={t('field.patch_rate')}
                            value={patchRate}
                            onChange={setPatchRate}
                            unit="µg/d"
                            invalid={invalid}
                            errorId={errorId}
                        />
                        {/* Quick presets for common patch strengths. They are
                        the common rates themselves, so the line that used to
                        list the same five numbers under them is gone. */}
                        <div className="flex flex-wrap items-center gap-2 pt-3">
                            {RATE_PRESETS.map(r => {
                                const on = Number.isFinite(currentRate) && Math.abs(currentRate - r) < 1e-6;
                                return (
                                    <button
                                        key={r}
                                        type="button"
                                        onClick={() => setPatchRate(String(r))}
                                        aria-pressed={on}
                                        className={chipCls(on)}
                                    >
                                        {formatNum(r)} µg/d
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <DoseFigure
                        label={t('field.dose_raw')}
                        value={rawDose}
                        onChange={onRawChange}
                        unit="mg"
                        invalid={invalid}
                        errorId={errorId}
                    />
                )}
            </div>

            {/* Wear duration — applies to both input modes. Empty means the patch
                stays on until a separate "remove" event is logged. */}
            <div className="space-y-1.5">
                <label htmlFor={wearId} className="field-label">
                    {t('field.patch_wear')}
                </label>
                <input
                    id={wearId}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.5"
                    value={patchWearDays}
                    onChange={e => setPatchWearDays(e.target.value)}
                    className={inputCls}
                    placeholder={t('field.patch_wear_placeholder')}
                    style={{ fontSize: '16px' }}
                />
                <div className="flex flex-wrap items-center gap-2 pt-2">
                    {WEAR_PRESETS.map(w => (
                        <button
                            key={w.days}
                            type="button"
                            onClick={() => setPatchWearDays(String(w.days))}
                            aria-pressed={Number.isFinite(currentWear) && Math.abs(currentWear - w.days) < 1e-6}
                            className={chipCls(Number.isFinite(currentWear) && Math.abs(currentWear - w.days) < 1e-6)}
                        >
                            {t(w.labelKey)} ({formatNum(w.days)} d)
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => setPatchWearDays('')}
                        aria-pressed={!patchWearDays.trim()}
                        className={chipCls(!patchWearDays.trim())}
                    >
                        {t('field.patch_until_removed')}
                    </button>
                </div>
                <p className="field-hint">{t('field.patch_wear_hint')}</p>
            </div>
        </div>
    );
};

export default PatchFields;
