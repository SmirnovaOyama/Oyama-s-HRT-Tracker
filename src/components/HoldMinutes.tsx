import React, { useId, useState } from 'react';
import Stepper from './Stepper';
import { SL_HOLD_MAX, SL_HOLD_MIN } from '../utils/plan';
import { sublingualThetaFromHold } from '../../logic';

/**
 * A sublingual hold time typed in for a plan item, as the dose form takes one:
 * whole or part minutes, 1 to 60, with the θ it stands for under it. Reports
 * NaN while what's typed isn't a time yet, which keeps the plan from saving.
 */
const HoldMinutes: React.FC<{
    value: number;
    onChange: (minutes: number) => void;
    t: (key: string) => string;
}> = ({ value, onChange, t }) => {
    const hintId = useId();
    const [text, setText] = useState(() => (Number.isFinite(value) ? String(value) : ''));
    const n = Number(text);
    const valid = text.trim() !== '' && Number.isFinite(n) && n >= SL_HOLD_MIN && n <= SL_HOLD_MAX;
    return (
        <div className="space-y-2">
            <div aria-describedby={hintId}>
                <Stepper
                    label={t('sl.hold_time_min')}
                    value={text}
                    min={SL_HOLD_MIN}
                    max={SL_HOLD_MAX}
                    step={() => 1}
                    inputStep="any"
                    onChange={v => {
                        setText(v);
                        const m = Number(v);
                        onChange(
                            v.trim() !== '' && Number.isFinite(m) && m >= SL_HOLD_MIN && m <= SL_HOLD_MAX ? m : NaN,
                        );
                    }}
                />
            </div>
            <p id={hintId} className={`field-hint ${valid ? '' : 'is-error'}`} aria-live="polite">
                {valid
                    ? `${t('sl.theta_approx')}: ${sublingualThetaFromHold(n).toFixed(3)}`
                    : t('plan.hold_range').replace('{min}', String(SL_HOLD_MIN)).replace('{max}', String(SL_HOLD_MAX))}
            </p>
        </div>
    );
};

export default HoldMinutes;
