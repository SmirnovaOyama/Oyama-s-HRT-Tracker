import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus } from './icons';
import { headerAction } from './PageHeader';
import { WaitMark } from './Waiting';
import Tick from './Tick';
import { useTranslation } from '../contexts/LanguageContext';
import { useDialog } from '../contexts/DialogContext';
import type { LevelPicture } from '../utils/levelPicture';

/* The Overview kept as a picture (utils/levelPicture.ts), in one tap, as
   Oyama Journal saves a night: on a phone the share sheet opens with it (to
   keep it in Photos or send it), elsewhere it is saved as a file. Once it's
   handed over, the icon turns to a tick for a moment, as a saved template's
   does.

   A phone shares a file only straight from a tap, and drawing takes a
   moment, so the picture is drawn ahead, quietly, once the page has been
   open a little while and again whenever the chart changes. A tap before
   it's ready draws it then; if the phone won't share after the wait, the
   picture is saved instead. */

async function drawn(make: () => LevelPicture | null): Promise<File> {
    const picture = make();
    if (!picture) throw new Error('No chart on the page');
    const { drawLevelPicture } = await import('../utils/levelPicture');
    const blob = await drawLevelPicture(picture);
    return new File([blob], `${picture.file}.png`, { type: 'image/png' });
}

function save(file: File) {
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
    save(file);
    return true;
}

/** The header action. `signature` changes whenever what the picture shows would. */
const SavePicture: React.FC<{ make: () => LevelPicture | null; signature: string }> = ({ make, signature }) => {
    const { t } = useTranslation();
    const { showDialog } = useDialog();
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const ready = useRef<{ key: string; file: File } | null>(null);
    const latest = useRef(make);
    useEffect(() => {
        latest.current = make;
    });

    // The chart redraws itself (a range chosen, the hour moving on), and the
    // picture drawn ahead would show the old one: watch it, and draw again
    // once it has settled.
    const [version, setVersion] = useState(0);
    useEffect(() => {
        const chart = document.querySelector('.main-view [data-picture="chart"]');
        if (!chart) return;
        let timer = 0;
        const watch = new MutationObserver(() => {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => setVersion(v => v + 1), 400);
        });
        watch.observe(chart, { subtree: true, childList: true, attributes: true, characterData: true });
        return () => {
            watch.disconnect();
            window.clearTimeout(timer);
        };
    }, [signature]);
    const key = `${signature}:${version}`;

    useEffect(() => {
        let live = true;
        const timer = window.setTimeout(() => {
            drawn(() => latest.current())
                .then(file => {
                    if (live) ready.current = { key, file };
                })
                .catch(() => {});
        }, 1200);
        return () => {
            live = false;
            window.clearTimeout(timer);
        };
    }, [key]);

    useEffect(() => {
        if (!done) return;
        const timer = window.setTimeout(() => setDone(false), 1600);
        return () => window.clearTimeout(timer);
    }, [done]);

    const onClick = () => {
        if (busy) return;
        if (ready.current?.key === key) {
            void handOver(ready.current.file).then(given => given && setDone(true));
            return;
        }
        setBusy(true);
        drawn(() => latest.current())
            .then(file => {
                ready.current = { key, file };
                return handOver(file);
            })
            .then(given => given && setDone(true))
            .catch(() => showDialog('alert', t('picture.failed')))
            .finally(() => setBusy(false));
    };

    return (
        <button
            type="button"
            className={`${headerAction} text-[var(--text-muted)] tap-target max-sm:w-9 max-sm:justify-center max-sm:px-0`}
            aria-label={t('picture.save')}
            title={t('picture.save')}
            aria-busy={busy}
            onClick={onClick}
        >
            <span className="inline-grid shrink-0 place-items-center" aria-hidden="true">
                {busy ? (
                    <WaitMark size={16} />
                ) : (
                    <>
                        <ImagePlus
                            size={16}
                            strokeWidth={1.75}
                            data-hidden={done}
                            className="copy-glyph col-start-1 row-start-1"
                        />
                        <Tick on={done} size={16} tone="current" className="col-start-1 row-start-1" />
                    </>
                )}
            </span>
            <span className="max-sm:hidden">{t('picture.save')}</span>
            <span role="status" className="sr-only">
                {done ? t('picture.saved') : ''}
            </span>
        </button>
    );
};

export default SavePicture;
