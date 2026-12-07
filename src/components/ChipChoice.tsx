import React, { useId } from 'react';

export interface ChipOption<V extends string> {
    value: V;
    label: React.ReactNode;
    /** A short figure after the label, in a lighter weight (a hold time). */
    hint?: React.ReactNode;
}

/**
 * A choice among a few short options in a form, as Oyama Journal's forms make
 * it: a small label over a row of chips, one tap, all of them in sight, the
 * chosen one in the accent on its wash and the rest outlined. Chips are for a
 * few short words; a longer list, or long names, belongs in a CustomSelect.
 */
function ChipChoice<V extends string>({
    label,
    value,
    options,
    onChange,
    className = '',
}: {
    label: React.ReactNode;
    value: V;
    options: readonly ChipOption<V>[];
    onChange: (value: V) => void;
    className?: string;
}) {
    const id = useId();
    return (
        <div className={className}>
            <span id={id} className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                {label}
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby={id}>
                {options.map(o => {
                    const on = o.value === value;
                    return (
                        <button
                            type="button"
                            key={o.value}
                            className={`chip gap-1.5 ${on ? 'chip-on' : 'chip-static'}`}
                            aria-pressed={on}
                            onClick={() => onChange(o.value)}
                        >
                            {o.label}
                            {o.hint && <span className="font-normal tabular-nums opacity-70">{o.hint}</span>}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export default ChipChoice;
