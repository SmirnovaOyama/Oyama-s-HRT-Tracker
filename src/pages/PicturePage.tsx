import React, { useEffect, useState } from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import Segmented from '../components/Segmented';
import Tick from '../components/Tick';
import { WaitMark } from '../components/Waiting';
import { useTranslation } from '../contexts/LanguageContext';
import { heldPicture, type PictureRange } from '../utils/chartPicture';
import { DEFAULT_PICTURE, drawLevelPicture, type PictureOptions } from '../utils/levelPicture';

/* The Overview kept as a picture, as Oyama Journal saves a night, with a say
   in what it shows: the picture itself at the top (beside the choices, on a
   wide screen), redrawn as each choice is made, then the range and the parts
   to show as chips, then the button. Saving hands it over: on a phone the
   share sheet opens with it (to keep it in Photos or send it), elsewhere it
   is saved as a file.

   It draws from the copy the Overview held when the button was tapped
   (utils/chartPicture.ts). What's turned on or off is kept on this device for
   next time; the range starts from the one the chart was showing. A part only
   appears when the chart has something for it: no cyproterone without
   cyproterone, no lab results without a lab. */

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

const PicturePage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { t } = useTranslation();
    const [picture] = useState(heldPicture);
    const read = picture?.read ?? null;
    const [options, setOptions] = useState<PictureOptions>(() => ({ ...keptOptions(), range: read?.range ?? '7d' }));
    const [file, setFile] = useState<{ file: File; url: string; for: PictureOptions } | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [done, setDone] = useState(false);

    // Nothing held (the page reached by Forward after a reload): back to the Overview.
    useEffect(() => {
        if (!picture) onBack();
    }, [picture, onBack]);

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
        if (!picture) return;
        let live = true;
        const timer = window.setTimeout(() => {
            drawLevelPicture(picture, options)
                .then(blob => {
                    if (!live) return;
                    const f = new File([blob], `${picture.file}.png`, { type: 'image/png' });
                    setFailed(false);
                    setFile({ file: f, url: URL.createObjectURL(f), for: options });
                })
                .catch(() => live && setFailed(true));
        }, 120);
        return () => {
            live = false;
            window.clearTimeout(timer);
        };
    }, [options, picture]);

    // Each preview's address let go once a newer one replaces it.
    useEffect(
        () => () => {
            if (file) URL.revokeObjectURL(file.url);
        },
        [file],
    );

    useEffect(() => {
        if (!done) return;
        const timer = window.setTimeout(() => setDone(false), 1600);
        return () => window.clearTimeout(timer);
    }, [done]);

    const current = file?.for === options ? file.file : null;
    const save = () => {
        if (saving || !picture) return;
        // Straight from the tap when it's drawn, so a phone will share it.
        if (current) {
            void handOver(current).then(given => given && setDone(true));
            return;
        }
        setSaving(true);
        drawLevelPicture(picture, options)
            .then(blob => handOver(new File([blob], `${picture.file}.png`, { type: 'image/png' })))
            .then(given => given && setDone(true))
            .catch(() => setFailed(true))
            .finally(() => setSaving(false));
    };

    const toggle = (k: Part) => setOptions(o => ({ ...o, [k]: !o[k] }));
    const parts: { key: Part; label: string; show: boolean }[] = [
        { key: 'reading', label: t('picture.part_reading'), show: true },
        { key: 'time', label: t('picture.part_time'), show: true },
        { key: 'heading', label: t('picture.part_heading'), show: true },
        { key: 'secondary', label: read?.secondary?.label ?? t('picture.part_secondary'), show: !!read?.secondary },
        { key: 'target', label: t('picture.part_target'), show: !!read?.target },
        { key: 'labs', label: t('picture.part_labs'), show: !!read?.labs.length },
        { key: 'doses', label: t('picture.part_doses'), show: !!read?.doses.length },
        {
            key: 'ahead',
            label: t('picture.part_ahead'),
            show: !!read && read.data.length > 0 && read.data[read.data.length - 1].t > read.now,
        },
        { key: 'footer', label: t('picture.part_footer'), show: true },
    ];
    const ranges: { id: PictureRange; label: string }[] = [
        { id: '7d', label: t('chart.range_7d') },
        { id: '30d', label: t('chart.range_30d') },
        { id: 'all', label: t('chart.range_all') },
    ];

    return (
        <div className="relative pb-10 md:pb-32">
            <PageHeader onBack={onBack} title={t('picture.save')} columnClassName={`${PAGE_COLUMN} md:max-w-5xl`} />
            <div className={`${PAGE_COLUMN} mt-3 md:grid md:max-w-5xl md:grid-cols-[minmax(0,1fr)_17rem] md:gap-10`}>
                {/* The picture, as it will be saved. */}
                <div className="flex h-[38dvh] items-center justify-center rounded-2xl bg-[var(--surface-muted)] p-3 md:sticky md:top-24 md:h-[min(calc(100dvh-10rem),44rem)] md:p-6">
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

                <div className="mt-6 md:mt-0">
                    <h2 className="group-heading mb-3">{t('picture.range')}</h2>
                    <Segmented
                        options={ranges}
                        value={options.range ?? '7d'}
                        onChange={v => setOptions(o => ({ ...o, range: v }))}
                        aria-label={t('picture.range')}
                    />

                    <h2 className="group-heading mt-6 mb-3">{t('picture.show')}</h2>
                    <div className="flex flex-wrap gap-2">
                        {parts
                            .filter(p => p.show)
                            .map(p => (
                                <button
                                    key={p.key}
                                    type="button"
                                    aria-pressed={options[p.key]}
                                    onClick={() => toggle(p.key)}
                                    className={`chip tap-target whitespace-nowrap ${options[p.key] ? 'chip-on' : 'chip-static'}`}
                                >
                                    {p.label}
                                </button>
                            ))}
                    </div>

                    <button
                        type="button"
                        onClick={save}
                        disabled={saving || !picture}
                        aria-busy={saving}
                        className="btn-primary mt-8 inline-flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {done && <Tick on size={16} tone="current" />}
                        {done ? t('picture.saved') : t('picture.export')}
                    </button>

                    {/* Said where the picture is handed over: posted to Douyin,
                        these pictures have been throttled and taken down, and
                        the person posting should hear that it wasn't them. */}
                    <section
                        aria-labelledby="picture-notice"
                        className="mt-8 border-t-(length:--hairline) border-[var(--border)] pt-5 text-xs leading-relaxed text-[var(--text-muted)]"
                    >
                        <h2 id="picture-notice" className="mb-2 text-sm font-medium text-[var(--text)]">
                            {t('picture.notice_title')}
                        </h2>
                        <p>{t('picture.notice_found')}</p>
                        <p className="mt-2">{t('picture.notice_angry')}</p>
                        <p className="mt-2 text-sm font-semibold text-[var(--accent-ink)]">
                            {t('picture.notice_rage')}
                        </p>
                        <p className="mt-2 text-[var(--text)]">{t('picture.notice_you')}</p>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default PicturePage;
