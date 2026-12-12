import React, { useCallback, useEffect, useState } from 'react';
import { ImagePlus } from './icons';
import { headerAction } from './PageHeader';
import Tick from './Tick';
import PictureSheet from './PictureSheet';
import { useTranslation } from '../contexts/LanguageContext';
import type { LevelPicture } from '../utils/levelPicture';

/* The Overview kept as a picture (utils/levelPicture.ts), as Oyama Journal
   saves a night. The button opens PictureSheet, where the reader picks what
   the picture shows and sees it redrawn as they go; saving hands it over: on
   a phone the share sheet opens with it (to keep it in Photos or send it),
   elsewhere it is saved as a file. Once it's handed over, the icon turns to a
   tick for a moment, as a saved template's does. */

function download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    // appendChild, not append(): the Worker types shadow the DOM one here.
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Shared on a phone that can, saved anywhere else. Called straight from the
 *  tap: the share is asked for before anything else is awaited. */
async function handOver(file: File): Promise<boolean> {
    const phone = window.matchMedia('(pointer: coarse)').matches;
    if (phone && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({ files: [file] });
            return true;
        } catch (e) {
            if ((e as Error).name === 'AbortError') return false;
        }
    }
    download(file);
    return true;
}

/** The header action. */
const SavePicture: React.FC<{ make: () => LevelPicture | null }> = ({ make }) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [done, setDone] = useState(false);

    useEffect(() => {
        if (!done) return;
        const timer = window.setTimeout(() => setDone(false), 1600);
        return () => window.clearTimeout(timer);
    }, [done]);

    const close = useCallback(() => setOpen(false), []);
    const save = useCallback(async (file: File) => {
        const given = await handOver(file);
        if (given) setDone(true);
        return given;
    }, []);

    return (
        <>
            <button
                type="button"
                className={`${headerAction} text-[var(--text-muted)] tap-target max-sm:w-9 max-sm:justify-center max-sm:px-0`}
                aria-label={t('picture.save')}
                title={t('picture.save')}
                aria-haspopup="dialog"
                onClick={() => setOpen(true)}
            >
                <span className="inline-grid shrink-0 place-items-center" aria-hidden="true">
                    <ImagePlus
                        size={16}
                        strokeWidth={1.75}
                        data-hidden={done}
                        className="copy-glyph col-start-1 row-start-1"
                    />
                    <Tick on={done} size={16} tone="current" className="col-start-1 row-start-1" />
                </span>
                <span className="max-sm:hidden">{t('picture.save')}</span>
                <span role="status" className="sr-only">
                    {done ? t('picture.saved') : ''}
                </span>
            </button>
            {open && <PictureSheet make={make} onClose={close} onSave={save} />}
        </>
    );
};

export default SavePicture;
