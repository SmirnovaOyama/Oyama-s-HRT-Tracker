import React from 'react';
import { useTranslation } from '../../contexts/LanguageContext';
import { Route, Ester, SL_TIER_ORDER, SublingualTierParams } from '../../domain';
import DoseFigure from './DoseFigure';
import { fill } from '../../utils/regimenText';
import { shortMg } from './DoseFigure';

interface SublingualFieldsProps {
    ester: Ester;
    rawDose: string;
    e2Dose: string;
    onRawChange: (val: string) => void;
    onE2Change: (val: string) => void;
    slTier: number;
    setSlTier: (val: number) => void;
    useCustomTheta: boolean;
    setUseCustomTheta: (val: boolean) => void;
    customHoldInput: string;
    setCustomHoldInput: (val: string) => void;
    customHoldValue: number;
    setCustomHoldValue: (val: number) => void;
    thetaFromHold: (hold: number) => number;
    route: Route;
    /** Save was refused for an empty or zero dose; see refusedFieldProps. */
    invalid?: boolean;
    errorId?: string;
}

const SublingualFields: React.FC<SublingualFieldsProps> = ({
    ester,
    rawDose,
    e2Dose,
    onRawChange,
    onE2Change,
    slTier,
    setSlTier,
    useCustomTheta,
    setUseCustomTheta,
    customHoldInput,
    setCustomHoldInput,
    customHoldValue,
    setCustomHoldValue,
    thetaFromHold,
    route,
    invalid,
    errorId,
}) => {
    const { t } = useTranslation();
    const tierLabelId = React.useId();
    const holdLabelId = React.useId();
    const holdId = React.useId();

    const handleCustomHoldChange = (str: string) => {
        setCustomHoldInput(str);
        const val = parseFloat(str);
        if (Number.isFinite(val) && val >= 1) {
            setCustomHoldValue(val);
        }
    };

    const tierOptions = SL_TIER_ORDER.map((tierKey, index) => ({
        value: String(index),
        label: t(`sl.tier.${tierKey}`),
        description: `${SublingualTierParams[tierKey].hold} min`,
    }));

    const evOnly = ester === Ester.EV && route === Route.sublingual;
    const equivalent = e2Dose ? fill(t('dose.equivalent_e2'), { mg: shortMg(e2Dose) }) : '';

    return (
        <div className="space-y-4">
            <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <label id={tierLabelId} className="field-label">
                        {t('field.sl_absorption')}
                    </label>
                    <button
                        type="button"
                        onClick={() => setUseCustomTheta(!useCustomTheta)}
                        className="text-xs font-semibold text-[var(--accent-ink)]"
                    >
                        {useCustomTheta ? t('sl.use_presets') : t('sl.use_custom')}
                    </button>
                </div>

                {!useCustomTheta ? (
                    // Four short answers, as chips, each with its hold time.
                    <div className="flex flex-wrap gap-2" role="group" aria-labelledby={tierLabelId}>
                        {tierOptions.map(({ value, label, description }) => (
                            <button
                                type="button"
                                key={value}
                                className={`chip gap-1.5 ${String(slTier) === value ? 'chip-on' : 'chip-static'}`}
                                aria-pressed={String(slTier) === value}
                                onClick={() => setSlTier(parseInt(value, 10))}
                            >
                                {label}
                                <span className="font-normal opacity-70 tabular-nums">{description}</span>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="pt-2 pb-1 space-y-2">
                        <label
                            id={holdLabelId}
                            htmlFor={holdId}
                            className="text-xs font-medium text-[var(--text-muted)]"
                        >
                            {t('sl.hold_time_min')}
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                id={holdId}
                                type="number"
                                inputMode="decimal"
                                min="1"
                                max="60"
                                value={customHoldInput}
                                onChange={e => handleCustomHoldChange(e.target.value)}
                                className="input-base w-16 h-9 text-center text-sm font-medium text-[var(--text)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                style={{ fontSize: '16px' }}
                            />
                            <span className="text-xs text-[var(--text-muted)]">{t('unit.min_short')}</span>
                            <input
                                type="range"
                                aria-labelledby={holdLabelId}
                                min="1"
                                max="60"
                                value={customHoldValue}
                                onChange={e => {
                                    const v = parseInt(e.target.value);
                                    setCustomHoldValue(v);
                                    setCustomHoldInput(v.toString());
                                }}
                                className="flex-1 h-1 accent-[var(--accent)]"
                            />
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                            {t('sl.theta_approx')}: {thetaFromHold(customHoldValue).toFixed(3)}
                        </p>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                {ester !== Ester.E2 && (
                    <div className={evOnly || ester === Ester.CPA ? 'sm:col-span-2' : ''}>
                        <DoseFigure
                            label={t('field.dose_raw')}
                            value={rawDose}
                            onChange={onRawChange}
                            unit="mg"
                            compact={!evOnly && ester !== Ester.CPA}
                            note={evOnly ? equivalent : undefined}
                            invalid={invalid}
                            errorId={errorId}
                        />
                    </div>
                )}

                {!evOnly && ester !== Ester.CPA && (
                    <div className={ester === Ester.E2 ? 'sm:col-span-2' : ''}>
                        <DoseFigure
                            label={t('field.dose_e2')}
                            value={e2Dose}
                            onChange={onE2Change}
                            unit="mg"
                            compact={ester !== Ester.E2}
                            invalid={invalid}
                            errorId={errorId}
                        />
                    </div>
                )}
            </div>
        </div>
    );
};

export default SublingualFields;
