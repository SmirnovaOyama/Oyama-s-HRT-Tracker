import React from 'react';
import { refusedFieldProps } from './refusedField';

/** An amount as the History row writes it: two places at most, "3.06". */
export const shortMg = (value: string) => {
    const v = parseFloat(value);
    return Number.isFinite(v) ? String(Math.round(v * 100) / 100) : value;
};

/**
 * The amount of a dose as a figure: the field's name above, the number in the
 * Overview's light numerals, the unit right after it as "4 mg" is written,
 * and an optional line under it (what the dose comes to as estradiol). The
 * input is as wide as what's typed in it, so the unit follows the number; a
 * press anywhere on the line puts the caret in it.
 */
const DoseFigure: React.FC<{
    label: string;
    value: string;
    onChange: (value: string) => void;
    unit: string;
    /** Under the figure. Always laid out when given, so a line appearing as
     *  the first digit goes in doesn't move Save. */
    note?: React.ReactNode;
    /** Two figures side by side (a dose and its estradiol equivalent). */
    compact?: boolean;
    /** Save was refused for an empty or zero dose; see refusedFieldProps. */
    invalid?: boolean;
    errorId?: string;
}> = ({ label, value, onChange, unit, note, compact = false, invalid, errorId }) => {
    const id = React.useId();
    const inputRef = React.useRef<HTMLInputElement>(null);
    const width = Math.max(1, value.length) + 0.3;

    return (
        <div className="min-w-0">
            <label htmlFor={id} className="field-label mb-2">
                {label}
            </label>
            <div
                className={`dose-figure ${compact ? 'is-compact' : ''}`}
                onPointerDown={e => {
                    if (e.target !== inputRef.current) {
                        e.preventDefault();
                        inputRef.current?.focus();
                    }
                }}
            >
                <input
                    ref={inputRef}
                    id={id}
                    {...refusedFieldProps(value, invalid, errorId)}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.001"
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    onFocus={e => e.currentTarget.select()}
                    placeholder="0"
                    style={{ width: `${width}ch` }}
                    className="figure-input select-text"
                />
                <span aria-hidden="true" className="shrink-0 text-sm text-[var(--text-muted)]">
                    {unit}
                </span>
            </div>
            {note !== undefined && <p className="field-hint min-h-[1.125rem]">{note}</p>}
        </div>
    );
};

export default DoseFigure;
