import React from 'react';
import { ChevronLeft } from './icons';

interface StepFootProps {
    count: number;
    /** The step showing, from 0. */
    at: number;
    /** Tapping a bar goes to its step. Without it the bars only show progress. */
    onStep?: (step: number) => void;
    /** Shown from the second step on. */
    onBack: () => void;
    backLabel: string;
    label: string;
    onNext: () => void;
    disabled?: boolean;
}

/**
 * The foot of a run of screens, as Oyama Journal's intro has it: a bar per
 * screen, filled up to the one showing, and under them a round back arrow
 * beside a wide button that goes on. The intro and the plan's questions share
 * it, so adding a drug from the intro walks the same way the intro does.
 */
const StepFoot: React.FC<StepFootProps> = ({ count, at, onStep, onBack, backLabel, label, onNext, disabled }) => (
    <>
        <div className="mb-4 flex gap-1.5" aria-hidden="true">
            {Array.from({ length: count }, (_, k) => {
                const fill = (
                    <span
                        className="block h-full rounded-full bg-[var(--accent)] transition-[width] duration-500 ease-out"
                        style={{ width: k <= at ? '100%' : '0%' }}
                    />
                );
                const bar = 'h-1 flex-1 overflow-hidden rounded-full bg-[var(--border)]';
                return onStep ? (
                    <button key={k} type="button" tabIndex={-1} onClick={() => onStep(k)} className={bar}>
                        {fill}
                    </button>
                ) : (
                    <span key={k} className={bar}>
                        {fill}
                    </span>
                );
            })}
        </div>
        <div className="flex items-center gap-3">
            {at > 0 && (
                <button type="button" onClick={onBack} className="btn-secondary !px-3" aria-label={backLabel}>
                    <ChevronLeft size={18} />
                </button>
            )}
            <button
                type="button"
                onClick={onNext}
                disabled={disabled}
                className="btn-primary flex-1 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
            >
                {label}
            </button>
        </div>
    </>
);

export default StepFoot;
