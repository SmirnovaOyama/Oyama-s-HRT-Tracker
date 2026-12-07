import React from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import { useTranslation } from '../contexts/LanguageContext';
import { UPDATES, updateDay, updateLang, updateText } from '../data/updates';
import { LOCALE_MAP } from '../utils/helpers';

/** What has changed in the app, newest first. The entries live in data/updates.ts. */
const Updates: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { t, lang } = useTranslation();
    return (
        <div className="md:pb-32">
            <PageHeader onBack={onBack} title={t('updates.title')} />
            <div className={`${PAGE_COLUMN} mt-3 select-text space-y-8 pb-8`}>
                {UPDATES.map(day => (
                    <section key={day.date}>
                        <h2 className="group-heading mb-2">
                            <time dateTime={day.date}>{updateDay(day.date, lang)}</time>
                        </h2>
                        <ul className="space-y-2 text-sm leading-relaxed text-[var(--text)]">
                            {day.lines.map(line => (
                                <li key={line.en} lang={LOCALE_MAP[updateLang(line, lang)]}>
                                    {updateText(line, lang)}
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </div>
    );
};

export default Updates;
