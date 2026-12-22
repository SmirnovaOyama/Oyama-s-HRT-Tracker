import React from 'react';
import { useTranslation } from '../contexts/LanguageContext';

/** Said where a picture is handed over: posted to Douyin, these pictures have
 *  been throttled and taken down, and the person posting should hear that it
 *  wasn't them. */
const PictureNotice: React.FC = () => {
    const { t } = useTranslation();
    return (
        <section
            aria-labelledby="picture-notice"
            className="mt-8 border-t-(length:--hairline) border-[var(--border)] pt-5 text-xs leading-relaxed text-[var(--text-muted)]"
        >
            <h2 id="picture-notice" className="mb-2 text-sm font-medium text-[var(--text)]">
                {t('picture.notice_title')}
            </h2>
            <p>{t('picture.notice_found')}</p>
            <p className="mt-2">{t('picture.notice_angry')}</p>
            <p className="mt-2 text-sm font-semibold text-[var(--accent-ink)]">{t('picture.notice_rage')}</p>
            <p className="mt-2 text-[var(--text)]">{t('picture.notice_you')}</p>
        </section>
    );
};

export default PictureNotice;
