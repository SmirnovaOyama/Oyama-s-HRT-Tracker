import React from 'react';
import GuideArticle, { GUIDE_COLUMN } from '../components/GuideArticle';
import PageHeader from '../components/PageHeader';
import { useTranslation } from '../contexts/LanguageContext';
import { hrtGuideLangFor, loadHrtGuideContent, peekHrtGuideContent } from '../content/hrtGuide';
import type { OpSecContent } from '../content/opsec';

interface HrtGuideProps {
    onBack: () => void;
}

/** The guide in the reader's language, or in English where it has not been
 *  translated yet. Until the text arrives the page shows only its title. */
function useHrtGuideContent(lang: string): OpSecContent | null {
    // Bumped when a language finishes loading, so the page re-reads the cache.
    const [, setLoaded] = React.useState('');
    React.useEffect(() => {
        if (peekHrtGuideContent(lang)) return;
        let live = true;
        loadHrtGuideContent(lang).then(() => live && setLoaded(lang));
        return () => {
            live = false;
        };
    }, [lang]);
    return peekHrtGuideContent(lang);
}

const HrtGuide: React.FC<HrtGuideProps> = ({ onBack }) => {
    const { lang, t } = useTranslation();
    const content = useHrtGuideContent(lang);
    if (!content) {
        return (
            <div className="opsec-page min-h-full flex-none">
                <PageHeader onBack={onBack} title={t('hrt_guide.title')} columnClassName={GUIDE_COLUMN} />
            </div>
        );
    }
    const textLang = hrtGuideLangFor(lang);
    return <GuideArticle content={content} onBack={onBack} textLang={textLang === lang ? undefined : textLang} />;
};

export default HrtGuide;
