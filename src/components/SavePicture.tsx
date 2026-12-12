import React from 'react';
import { ImagePlus } from './icons';
import { headerAction } from './PageHeader';
import { useTranslation } from '../contexts/LanguageContext';
import { useDialog } from '../contexts/DialogContext';
import { holdPicture } from '../utils/chartPicture';
import type { LevelPicture } from '../utils/levelPicture';

/* The Overview's "Save as image": what the chart shows is copied as it is now
   and the page that saves it opens (pages/PicturePage.tsx), where the reader
   picks what the picture shows and sees it redrawn as they go. */
const SavePicture: React.FC<{ make: () => LevelPicture | null; onOpen: () => void }> = ({ make, onOpen }) => {
    const { t } = useTranslation();
    const { showDialog } = useDialog();

    return (
        <button
            type="button"
            className={`${headerAction} text-[var(--text-muted)] tap-target max-sm:w-9 max-sm:justify-center max-sm:px-0`}
            aria-label={t('picture.save')}
            title={t('picture.save')}
            onClick={() => {
                const picture = make();
                if (!picture) {
                    showDialog('alert', t('picture.failed'));
                    return;
                }
                holdPicture(picture);
                onOpen();
            }}
        >
            <ImagePlus size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className="max-sm:hidden">{t('picture.save')}</span>
        </button>
    );
};

export default SavePicture;
