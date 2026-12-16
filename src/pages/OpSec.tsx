import React from 'react';
import GuideArticle, { GUIDE_COLUMN } from '../components/GuideArticle';
import PageHeader from '../components/PageHeader';
import { useTranslation } from '../contexts/LanguageContext';
import { loadOpSecContent, peekOpSecContent, type OpSecContent } from '../content/opsec';

interface OpSecProps {
    onBack: () => void;
}

/** The guide in the reader's language. Each language is fetched on first
 *  open, which is quick, so until it arrives the page shows only its title. */
function useOpSecContent(lang: string): OpSecContent | null {
    // Bumped when a language finishes loading, so the page re-reads the cache.
    const [, setLoaded] = React.useState('');
    React.useEffect(() => {
        if (peekOpSecContent(lang)) return;
        let live = true;
        loadOpSecContent(lang).then(() => live && setLoaded(lang));
        return () => {
            live = false;
        };
    }, [lang]);
    return peekOpSecContent(lang);
}

const OpSec: React.FC<OpSecProps> = ({ onBack }) => {
    const { lang, t } = useTranslation();
    const content = useOpSecContent(lang);
    if (!content) {
        return (
            <div className="opsec-page min-h-full flex-none">
                <PageHeader onBack={onBack} title={t('opsec.title')} columnClassName={GUIDE_COLUMN} />
            </div>
        );
    }
    return <GuideArticle content={content} onBack={onBack} />;
};

export default OpSec;
