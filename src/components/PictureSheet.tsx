import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Close } from './icons';
import Segmented from './Segmented';
import Switch from './Switch';
import { WaitMark } from './Waiting';
import { useTranslation } from '../contexts/LanguageContext';
import { chartPicture, type PictureRange } from '../utils/chartPicture';
import { DEFAULT_PICTURE, type LevelPicture, type PictureOptions } from '../utils/levelPicture';

/* Saving the Overview as a picture, with a say in what it shows: the picture
   itself on one side (above, on a phone), redrawn as each choice is made, and
   the choices on the other. What's turned on or off is kept on this device for
   next time; the range starts from the one the chart is showing.

   A choice only appears when the chart has something for it to turn off: no
   cyproterone switch without cyproterone, no lab switch without a lab. */

type Part = Exclude<keyof PictureOptions, 'range'>;

const KEPT = 'oyama-picture-options';

function keptOptions(): PictureOptions {
    try {
        const raw = JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Record<string, unknown>;
        const out = { ...DEFAULT_PICTURE };
        for (const k of Object.keys(DEFAULT_PICTURE) as Part[]) if (typeof raw[k] === 'boolean') out[k] = raw[k];
        return out;
    } catch {
        return { ...DEFAULT_PICTURE };
    }
}

export async function drawPictureFile(picture: LevelPicture, options: PictureOptions): Promise<File> {
    const { drawLevelPicture } = await import('../utils/levelPicture');
    const blob = await drawLevelPicture(picture, options);
    return new File([blob], `${picture.file}.png`, { type: 'image/png' });
}

const PictureSheet: React.FC<{
    make: () => LevelPicture | null;
    onClose: () => void;
    /** Hands the file over (share sheet or download); true once it's gone. */
    onSave: (file: File) => Promise<boolean>;
}> = ({ make, onClose, onSave }) => {
    const { t } = useTranslation();
    const box = useRef<HTMLDivElement>(null);
    // What the chart has, read once: which switches mean anything.
    const [base] = useState(() => {
        const picture = make();
        const read = picture ? chartPicture(picture.chart) : null;
        return { picture, read };
    });
    const [options, setOptions] = useState<PictureOptions>(() => ({
        ...keptOptions(),
        range: base.read?.range ?? '7d',
    }));
    const [file, setFile] = useState<{ file: File; url: string; for: PictureOptions } | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);

    // Kept for next time, the range aside.
    useEffect(() => {
        const { range: _range, ...parts } = options;
        try {
            localStorage.setItem(KEPT, JSON.stringify(parts));
        } catch {
            /* private mode: it just won't be remembered */
        }
    }, [options]);

    // Redrawn a moment after each change, so a run of taps draws once.
    useEffect(() => {
        if (!base.picture) return;
        let live = true;
        const timer = window.setTimeout(() => {
            drawPictureFile(base.picture!, options)
                .then(f => {
                    if (!live) return;
                    setFailed(false);
                    setFile({ file: f, url: URL.createObjectURL(f), for: options });
                })
                .catch(() => live && setFailed(true));
        }, 120);
        return () => {
            live = false;
            window.clearTimeout(timer);
        };
    }, [options, base.picture]);

    // Each preview's address let go once a newer one replaces it.
    useEffect(
        () => () => {
            if (file) URL.revokeObjectURL(file.url);
        },
        [file],
    );

    // A dialog over the page: the page behind can't be reached, Escape closes.
    useEffect(() => {
        const root = document.getElementById('root');
        root?.setAttribute('inert', '');
        box.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
            }
        };
        window.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            root?.removeAttribute('inert');
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
        };
    }, [onClose]);

    const set = <K extends keyof PictureOptions>(k: K, v: PictureOptions[K]) => setOptions(o => ({ ...o, [k]: v }));
    const current = file?.for === options ? file.file : null;

    const save = () => {
        if (saving) return;
        // Straight from the tap when it's drawn, so a phone will share it.
        if (current) {
            void onSave(current).then(given => given && onClose());
            return;
        }
        if (!base.picture) return;
        setSaving(true);
        drawPictureFile(base.picture, options)
            .then(onSave)
            .then(given => given && onClose())
            .catch(() => setFailed(true))
            .finally(() => setSaving(false));
    };

    const read = base.read;
    const parts: { key: Part; label: string; show: boolean }[] = [
        { key: 'reading', label: t('picture.part_reading'), show: true },
        { key: 'time', label: t('picture.part_time'), show: true },
        { key: 'heading', label: t('picture.part_heading'), show: true },
        { key: 'secondary', label: read?.secondary?.label ?? t('picture.part_secondary'), show: !!read?.secondary },
        { key: 'target', label: t('picture.part_target'), show: !!read?.target },
        { key: 'labs', label: t('picture.part_labs'), show: !!read?.labs.length },
        { key: 'doses', label: t('picture.part_doses'), show: !!read?.doses.length },
        { key: 'ahead', label: t('picture.part_ahead'), show: !!read && read.data[read.data.length - 1].t > read.now },
        { key: 'footer', label: t('picture.part_footer'), show: true },
    ];
    const ranges: { id: PictureRange; label: string }[] = [
        { id: '7d', label: t('chart.range_7d') },
        { id: '30d', label: t('chart.range_30d') },
        { id: 'all', label: t('chart.range_all') },
    ];

    return createPortal(
        <div
            ref={box}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="picture-title"
            className="fixed inset-0 z-[60] flex h-[100dvh] w-full flex-col bg-[var(--bg)] font-sans text-[var(--text)] outline-none"
        >
            <div className="shrink-0 border-b-(length:--hairline) border-[var(--border)] pt-[env(safe-area-inset-top,0px)]">
                <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-4 md:px-8">
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('picture.close')}
                        title={t('picture.close')}
                        className="tap-target -ms-2 inline-grid size-9 place-items-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                    >
                        <Close size={18} strokeWidth={1.75} />
                    </button>
                    <h1 id="picture-title" className="flex-1 truncate text-base font-semibold">
                        {t('picture.save')}
                    </h1>
                </div>
            </div>

            {/* The picture stays in view while the choices under it (beside
                it, on a wide screen) scroll, so each change shows as it's made. */}
            <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col md:flex-row md:gap-10 md:px-8">
                {/* The picture, as it will be saved. */}
                <div className="shrink-0 px-6 pt-4 pb-4 md:min-h-0 md:flex-1 md:px-0 md:py-6">
                    <div className="flex h-[40dvh] items-center justify-center rounded-2xl bg-[var(--surface-muted)] p-3 md:h-full md:p-6">
                        {file ? (
                            <img
                                src={file.url}
                                alt={t('picture.preview')}
                                className="max-h-full max-w-full rounded-xl border-(length:--hairline) border-[var(--border)]"
                                style={{ opacity: current ? 1 : 0.6, transition: 'opacity 120ms' }}
                            />
                        ) : failed ? (
                            <p className="text-sm text-[var(--text-muted)]">{t('picture.failed')}</p>
                        ) : (
                            <WaitMark size={20} />
                        )}
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto border-t-(length:--hairline) border-[var(--border)] px-6 pt-5 pb-6 md:w-72 md:flex-none md:border-t-0 md:px-0 md:pt-6">
                    <h2 className="group-heading mb-3">{t('picture.range')}</h2>
                    <Segmented
                        options={ranges}
                        value={options.range ?? '7d'}
                        onChange={v => set('range', v)}
                        aria-label={t('picture.range')}
                    />

                    <h2 className="group-heading mt-7 mb-1">{t('picture.show')}</h2>
                    <ul>
                        {parts
                            .filter(p => p.show)
                            .map(p => (
                                <li
                                    key={p.key}
                                    className="flex items-center justify-between gap-4 border-b-(length:--hairline) border-[var(--border)] py-3 last:border-b-0"
                                >
                                    <label htmlFor={`picture-${p.key}`} className="cursor-pointer text-sm">
                                        {p.label}
                                    </label>
                                    <Switch
                                        id={`picture-${p.key}`}
                                        checked={options[p.key]}
                                        onChange={v => set(p.key, v)}
                                    />
                                </li>
                            ))}
                    </ul>
                </div>
            </div>

            <div className="shrink-0 border-t-(length:--hairline) border-[var(--border)]">
                <div className="mx-auto flex w-full max-w-5xl justify-end px-6 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:px-8">
                    <button
                        type="button"
                        onClick={save}
                        disabled={saving || !base.picture}
                        aria-busy={saving}
                        className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50 md:w-auto md:min-w-48"
                    >
                        {t('picture.export')}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
};

export default PictureSheet;
