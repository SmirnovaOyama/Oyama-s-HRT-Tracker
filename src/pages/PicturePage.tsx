import React, { useEffect, useMemo, useState } from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import PictureNotice from '../components/PictureNotice';
import Segmented from '../components/Segmented';
import Tick from '../components/Tick';
import { WaitMark } from '../components/Waiting';
import { useTranslation } from '../contexts/LanguageContext';
import { useDrawnPicture } from '../hooks/useDrawnPicture';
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

const PicturePage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { t } = useTranslation();
    const [picture] = useState(heldPicture);
    const read = picture?.read ?? null;
    const [options, setOptions] = useState<PictureOptions>(() => ({ ...keptOptions(), range: read?.range ?? '7d' }));
    const draw = useMemo(() => (picture ? () => drawLevelPicture(picture, options) : null), [picture, options]);
    const { url, current, failed, saving, done, save } = useDrawnPicture(draw, picture?.file ?? '');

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
                    {url ? (
                        <img
                            src={url}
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

                    <PictureNotice />
                </div>
            </div>
        </div>
    );
};

export default PicturePage;
