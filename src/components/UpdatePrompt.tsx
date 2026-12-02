import React, { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../contexts/LanguageContext';
import { applyAppUpdate, useAppUpdateDue } from '../utils/swUpdate';
import UpdateDoodle from './UpdateDoodle';
import Wordmark from './Wordmark';

/**
 * A new version of the app is waiting (utils/swUpdate.ts), and it has to be
 * loaded before the app is used any further: Oyama Journal's update screen,
 * drawn as the intro draws a screen. The stage holds the cat climbing out of
 * its parcel, then the words, then the one button. Nothing closes it but the
 * button, and the page behind it can't be reached meanwhile. It only comes up
 * when nothing typed would be lost: while a dose, a result or a plan is being
 * written, it waits.
 */
const UpdatePrompt: React.FC = () => {
    const { t } = useTranslation();
    const due = useAppUpdateDue();
    const [going, setGoing] = useState(false);
    // On for the frame after it's drawn, so its words rise in as the intro's do.
    const [shown, setShown] = useState(false);
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!due) return;
        const root = document.getElementById('root');
        root?.setAttribute('inert', '');
        // The dialog itself, not its button, so no focus ring shows until Tab.
        box.current?.focus();
        const frame = requestAnimationFrame(() => setShown(true));
        // Escape and the like close nothing here.
        const keep = (e: KeyboardEvent) => {
            if (e.key === 'Escape') e.preventDefault();
        };
        window.addEventListener('keydown', keep, true);
        return () => {
            cancelAnimationFrame(frame);
            root?.removeAttribute('inert');
            window.removeEventListener('keydown', keep, true);
        };
    }, [due]);

    if (!due) return null;

    return createPortal(
        <div
            ref={box}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="update-title"
            className="fixed inset-0 z-[70] flex h-[100dvh] w-full select-none flex-col bg-[var(--bg)] font-sans text-[var(--text)] outline-none"
        >
            <Wordmark />

            <div className="flex min-h-0 flex-1 flex-col justify-center">
                <section
                    className="ob-screen mx-auto flex w-full max-w-lg flex-1 max-h-[40rem] flex-col px-6 pt-5"
                    data-active={shown}
                >
                    <div className="ob-stage relative grid min-h-[15rem] flex-1 max-h-[24rem] place-items-center overflow-hidden rounded-[1.75rem] bg-[var(--surface-muted)] px-6 py-6">
                        <UpdateDoodle size={5.5} leaping={going} />
                    </div>
                    <div className="pt-7 pb-4">
                        <h1
                            id="update-title"
                            className="ob-rise font-display text-[2.125rem] font-semibold leading-[1.08] tracking-[-0.03em]"
                            style={{ '--i': 0 } as CSSProperties}
                        >
                            {t('update.title')}
                        </h1>
                    </div>
                </section>

                <div className="mx-auto w-full max-w-lg shrink-0 px-6 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
                    <button
                        type="button"
                        onClick={() => {
                            setGoing(true);
                            applyAppUpdate();
                        }}
                        disabled={going}
                        className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {going ? t('update.reloading') : t('update.refresh')}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
};

export default UpdatePrompt;
