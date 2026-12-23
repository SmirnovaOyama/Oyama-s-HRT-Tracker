import React from 'react';
import { useTranslation } from '../../contexts/LanguageContext';
import { Route, Ester, hasNoE2Equivalent } from '../../domain';
import DoseFigure from './DoseFigure';
import { fill } from '../../utils/regimenText';
import { shortMg } from './DoseFigure';

interface OralFieldsProps {
    ester: Ester;
    rawDose: string;
    e2Dose: string;
    onRawChange: (val: string) => void;
    onE2Change: (val: string) => void;
    route: Route;
    /** Save was refused for an empty or zero dose; see refusedFieldProps. */
    invalid?: boolean;
    errorId?: string;
}

const OralFields: React.FC<OralFieldsProps> = ({
    ester,
    rawDose,
    e2Dose,
    onRawChange,
    onE2Change,
    route,
    invalid,
    errorId,
}) => {
    const { t } = useTranslation();
    // Cyproterone, bicalutamide and the unmodelled drugs have no estradiol equivalent: their own dose is all there is.
    const rawOnly = hasNoE2Equivalent(ester);

    const evOnly = ester === Ester.EV && route === Route.oral;
    const single = evOnly || rawOnly;
    const equivalent = e2Dose ? fill(t('dose.equivalent_e2'), { mg: shortMg(e2Dose) }) : '';

    return (
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            {ester !== Ester.E2 && (
                <div className={single ? 'sm:col-span-2' : ''}>
                    <DoseFigure
                        label={t('field.dose_raw')}
                        value={rawDose}
                        onChange={onRawChange}
                        unit="mg"
                        compact={!single}
                        note={evOnly ? equivalent : undefined}
                        invalid={invalid}
                        errorId={errorId}
                    />
                </div>
            )}

            {!single && (
                <div className={ester === Ester.E2 ? 'sm:col-span-2' : ''}>
                    <DoseFigure
                        label={t('field.dose_e2')}
                        value={e2Dose}
                        onChange={onE2Change}
                        unit="mg"
                        compact={ester !== Ester.E2}
                        invalid={invalid}
                        errorId={errorId}
                    />
                </div>
            )}
        </div>
    );
};

export default OralFields;
