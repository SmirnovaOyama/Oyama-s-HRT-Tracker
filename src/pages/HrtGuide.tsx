import React from 'react';
import PageHeader from '../components/PageHeader';
import GuideArticle, { GUIDE_COLUMN } from '../components/GuideArticle';
import { useTranslation } from '../contexts/LanguageContext';
import {
    loadHrtGuideContent,
    peekHrtGuideContent,
    type HrtGuideContent,
} from '../content/hrt-guide';
import '../styles/opsec.css';

function useHrtGuideContent(lang: string): HrtGuideContent | null {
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

const HrtGuide: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { lang, t } = useTranslation();
    const content = useHrtGuideContent(lang);
    if (!content) {
        return (
            <div className="opsec-page min-h-full flex-none">
                <PageHeader onBack={onBack} title={t('hrt_guide.title')} columnClassName={GUIDE_COLUMN} />
            </div>
        );
    }
    return <GuideArticle content={content} onBack={onBack} />;
};

export default HrtGuide;
