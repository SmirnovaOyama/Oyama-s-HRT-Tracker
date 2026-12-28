import React from 'react';

/**
 * The app's name over a screen that takes the whole window (the intro, the
 * update screen), where neither the sidebar nor the site label is up to say
 * which app this is. Oyama Journal heads its own intro the same way. The
 * name is never translated.
 */
const Wordmark: React.FC = () => (
    <div className="mx-auto flex w-full max-w-lg shrink-0 items-center gap-2.5 px-6 pt-[calc(0.875rem+env(safe-area-inset-top,0px))]">
        <img src="/pwa-192x192.png" alt="" width={30} height={30} className="size-[30px] rounded-[8px]" />
        <span className="font-display text-[1.25rem] leading-none tracking-[-0.015em]">
            <span className="font-normal text-[var(--text)]">Transgender</span>{' '}
            <span className="font-light text-[var(--text-muted)]">HRT Tracker</span>
        </span>
    </div>
);

export default Wordmark;
