import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { SafetyAlert } from '../../logic';
import { Close } from './icons';

export default function SafetyAlertModal({
    alert,
    t,
    onClose,
    onOpenSettings,
}: {
    alert: SafetyAlert;
    t: (k: string) => string;
    onClose: () => void;
    onOpenSettings: () => void;
}) {
    const panelRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const previousFocus = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onCloseRef.current();
                return;
            }
            if (event.key !== 'Tab') return;

            const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            );
            if (!focusable || focusable.length === 0) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
            previousFocus?.focus();
        };
    }, []);

    if (typeof document === 'undefined') return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
            onClick={() => onCloseRef.current()}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="safety-alert-title"
                className="relative max-h-[90vh] w-full max-w-[var(--modal-width)] overflow-y-auto rounded-[var(--radius-xl)] border-(length:--hairline) border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl"
                onClick={event => event.stopPropagation()}
            >
                <button
                    ref={closeRef}
                    type="button"
                    className="tap-target absolute end-3 top-3 flex size-8 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                    aria-label={t('safety.modal.close')}
                    onClick={onClose}
                >
                    <Close size={16} strokeWidth={1.75} />
                </button>

                <h2 id="safety-alert-title" className="pe-8 text-lg font-semibold">
                    {alert.kind === 'cumulative_dose'
                        ? t('safety.modal.title_cumulative')
                        : t('safety.modal.title_extreme')}
                </h2>
                <p className="mt-3 text-sm text-[var(--text-muted)]">{t('safety.modal.body')}</p>

                <button type="button" className="btn-primary mt-5 w-full" onClick={onClose}>
                    {t('safety.modal.close')}
                </button>
                <button
                    type="button"
                    className="mt-3 w-full py-1 text-center text-xs text-[var(--text-muted)] underline hover:text-[var(--text)]"
                    onClick={onOpenSettings}
                >
                    {t('safety.modal.disable_hint')}
                </button>
            </div>
        </div>,
        document.body,
    );
}
