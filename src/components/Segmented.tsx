import React from 'react';

export interface SegmentedOption<K extends string> {
    id: K;
    label: React.ReactNode;
}

/**
 * A compact choice of two to four short options that switches a view or a
 * unit in place: the chart's range, how far ahead to warn. Drawn as Oyama
 * Journal draws it, and as the dose form draws its route: a row of chips, the
 * chosen one in the accent's ink on its soft wash and the rest outlined,
 * wrapping to a second line on a narrow screen rather than running off it.
 * Flat: no track under them, no raised thumb, no shadow.
 *
 * Every chip keeps one weight, so choosing one never nudges its neighbours.
 * Longer lists belong in a Select; whole-panel switches in Tabs.
 */
function Segmented<K extends string>({
    options,
    value,
    onChange,
    className = '',
    ...aria
}: {
    options: readonly SegmentedOption<K>[];
    value: K;
    onChange: (id: K) => void;
    className?: string;
    'aria-label'?: string;
}) {
    return (
        <div
            role="tablist"
            aria-label={aria['aria-label']}
            className={`inline-flex flex-wrap items-center gap-2 ${className}`}
        >
            {options.map(({ id, label }) => {
                const selected = id === value;
                return (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => onChange(id)}
                        className={`chip tap-target whitespace-nowrap ${selected ? 'chip-on' : 'chip-static'}`}
                    >
                        {label}
                    </button>
                );
            })}
        </div>
    );
}

export default Segmented;
