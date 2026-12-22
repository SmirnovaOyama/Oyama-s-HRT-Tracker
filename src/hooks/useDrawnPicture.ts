import { useEffect, useState } from 'react';

/* A picture drawn on this device, redrawn as its choices change, then handed
   over: what the pages that save one share (pages/PicturePage.tsx,
   pages/YearReview.tsx). */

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

/**
 * `draw` makes the PNG and must keep its identity until something it draws
 * changes (useCallback): a new one is what asks for a redraw. Null draws
 * nothing. `name` is the file's, without its ending.
 */
export function useDrawnPicture(draw: (() => Promise<Blob>) | null, name: string) {
    const [file, setFile] = useState<{ file: File; url: string; by: () => Promise<Blob> } | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [done, setDone] = useState(false);

    // Redrawn a moment after each change, so a run of taps draws once.
    useEffect(() => {
        if (!draw) return;
        let live = true;
        const timer = window.setTimeout(() => {
            draw()
                .then(blob => {
                    if (!live) return;
                    const f = new File([blob], `${name}.png`, { type: 'image/png' });
                    setFailed(false);
                    setFile({ file: f, url: URL.createObjectURL(f), by: draw });
                })
                .catch(() => live && setFailed(true));
        }, 120);
        return () => {
            live = false;
            window.clearTimeout(timer);
        };
    }, [draw, name]);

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

    const current = !!file && file.by === draw;
    const save = () => {
        if (saving || !draw) return;
        // Straight from the tap when it's drawn, so a phone will share it.
        if (file && current) {
            void handOver(file.file).then(given => given && setDone(true));
            return;
        }
        setSaving(true);
        draw()
            .then(blob => handOver(new File([blob], `${name}.png`, { type: 'image/png' })))
            .then(given => given && setDone(true))
            .catch(() => setFailed(true))
            .finally(() => setSaving(false));
    };

    return { url: file?.url ?? null, current, failed, saving, done, save };
}
