import React, { useState, useEffect, useId } from 'react';
import { useTranslation } from '../contexts/LanguageContext';
import { useDialog } from '../contexts/DialogContext';
import { LabResult, LabAssay, LAB_ASSAYS, isT_LabUnit, convertToPgMl, convertToNgDl } from '../../logic';
import { Clock, Close } from './icons';
import { v4 as uuidv4 } from 'uuid';
import DateTimePicker from './DateTimePicker';
import { SelectChevron } from './CustomSelect';
import { headerAction, headerActionAccent } from './PageHeader';
import { LOCALE_MAP } from '../utils/helpers';
import { clinicalUnit } from '../utils/clinicalUnit';

type LabUnit = LabResult['unit'];

interface LabResultFormProps {
    resultToEdit?: LabResult | null;
    onSave: (result: LabResult) => void;
    onCancel: () => void;
    onDelete?: (id: string) => void;
    /** Units a new entry starts in: the ones the person's last lab of each
     *  hormone used, so a clinic that reports pg/mL isn't met with pmol/L on
     *  every entry. Without a past lab, pmol/L and ng/dL. */
    defaultE2Unit?: LabUnit;
    defaultTUnit?: LabUnit;
    /** The test method a new entry starts with: the last lab's, since a
     *  clinic tends to use the same one every time. */
    defaultAssay?: LabAssay;
}

// "Not sure" is stored as no assay at all.
type AssayChoice = LabAssay | 'unknown';
const ASSAY_CHOICES: AssayChoice[] = ['unknown', ...LAB_ASSAYS];
const withAssay = (choice: AssayChoice) => (choice === 'unknown' ? {} : { assay: choice });

const E2_UNITS: LabUnit[] = ['pmol/l', 'pg/ml'];
const T_UNITS: LabUnit[] = ['ng/dl', 'nmol/l'];

// A lab value worth saving: a real number above zero. Calibration drops a zero
// anyway, so Save stays disabled rather than accepting one and doing nothing.
const parseLabValue = (s: string): number | null => {
    const n = parseFloat(s);
    return s.trim() !== '' && Number.isFinite(n) && n > 0 ? n : null;
};

// The same value in the hormone's other unit, for display only. A number in
// the wrong unit is 3.67× (estradiol) or 29× (testosterone) off, and seeing
// "≈ 41 pg/mL" beside a 150 meant as pg/mL is what catches the slip.
const fmtApprox = (v: number) => (v >= 100 ? String(Math.round(v)) : v >= 1 ? v.toFixed(1) : v.toFixed(2));
const otherUnitReading = (value: number, unit: LabUnit, units: LabUnit[]): string | null => {
    const other = units.find(u => u !== unit);
    if (!other) return null;
    const toBase = isT_LabUnit(unit) ? convertToNgDl : convertToPgMl;
    return `≈ ${fmtApprox(toBase(value, unit) / toBase(1, other))} ${clinicalUnit(other)}`;
};

// One hormone's value + unit toggle. Reused for the estradiol row, the
// testosterone row, and (in edit mode) the single row matching whichever
// hormone the record being edited already belongs to.
const HormoneValueField: React.FC<{
    label: string;
    units: LabUnit[];
    unit: LabUnit;
    onUnitChange: (u: LabUnit) => void;
    value: string;
    onValueChange: (v: string) => void;
}> = ({ label, units, unit, onUnitChange, value, onValueChange }) => {
    const id = useId();
    const parsed = parseLabValue(value);
    const reading = parsed !== null ? otherUnitReading(parsed, unit, units) : null;
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                {label}
            </label>
            {/* The other-unit reading sits inside the field, so it appears
                as you type without pushing the rows below it down. */}
            <div className="relative">
                <input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    placeholder="0.0"
                    value={value}
                    onChange={e => onValueChange(e.target.value)}
                    aria-invalid={value.trim() !== '' && parsed === null}
                    className="input-base w-full text-[var(--text)] placeholder:text-[var(--text-muted)] tabular-nums"
                    style={{ fontSize: '16px', paddingInlineEnd: reading ? '7.5rem' : undefined }}
                />
                {reading && (
                    <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs text-[var(--text-muted)] tabular-nums">
                        {reading}
                    </span>
                )}
            </div>
            {/* The unit as chips under the figure, as the journal's amount has
                them: one tap, both in sight, the chosen one in the accent. */}
            <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label={label}>
                {units.map(u => (
                    <button
                        type="button"
                        key={u}
                        className={`chip ${unit === u ? 'chip-on' : 'chip-static'}`}
                        aria-pressed={unit === u}
                        onClick={() => onUnitChange(u)}
                    >
                        {clinicalUnit(u)}
                    </button>
                ))}
            </div>
        </div>
    );
};

const LabResultForm: React.FC<LabResultFormProps> = ({
    resultToEdit,
    onSave,
    onCancel,
    onDelete,
    defaultE2Unit = 'pmol/l',
    defaultTUnit = 'ng/dl',
    defaultAssay,
}) => {
    const { t, lang } = useTranslation();
    const { showDialog } = useDialog();
    const [dateStr, setDateStr] = useState('');
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

    // Editing an existing record: single value tied to that record's hormone.
    const [editUnit, setEditUnit] = useState<LabUnit>('pmol/l');
    const [editValue, setEditValue] = useState('');

    // Adding new: estradiol and testosterone are independent fields, so one
    // blood draw covering both markers can be logged as a single entry at a
    // single timestamp instead of two separate saves. The add form is
    // remounted each time it opens, so the starting units are read once here.
    const [e2Unit, setE2Unit] = useState<LabUnit>(defaultE2Unit);
    const [e2Value, setE2Value] = useState('');
    const [tUnit, setTUnit] = useState<LabUnit>(defaultTUnit);
    const [tValue, setTValue] = useState('');
    const [assay, setAssay] = useState<AssayChoice>(defaultAssay ?? 'unknown');

    useEffect(() => {
        if (resultToEdit) {
            const d = new Date(resultToEdit.timeH * 3600000);
            const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            setDateStr(iso);
            setEditValue(resultToEdit.concValue.toString());
            setEditUnit(resultToEdit.unit);
            setAssay(resultToEdit.assay ?? 'unknown');
        } else {
            const now = new Date();
            const iso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            setDateStr(iso);
            setE2Value('');
            setTValue('');
        }
    }, [resultToEdit]);

    const editNum = parseLabValue(editValue);
    const e2Num = parseLabValue(e2Value);
    const tNum = parseLabValue(tValue);
    // A field left empty is fine; one holding something that isn't a value
    // keeps Save disabled, rather than saving the other field and silently
    // dropping this one.
    const addFieldsOk = (e2Value.trim() === '' || e2Num !== null) && (tValue.trim() === '' || tNum !== null);

    const handleSave = () => {
        if (!dateStr) return;
        const timeH = new Date(dateStr).getTime() / 3600000;
        if (isNaN(timeH)) return;

        if (resultToEdit) {
            if (editNum === null) return;
            onSave({ id: resultToEdit.id, timeH, concValue: editNum, unit: editUnit, ...withAssay(assay) });
            return;
        }

        if (!addFieldsOk || (e2Num === null && tNum === null)) return;
        if (e2Num !== null) onSave({ id: uuidv4(), timeH, concValue: e2Num, unit: e2Unit, ...withAssay(assay) });
        if (tNum !== null) onSave({ id: uuidv4(), timeH, concValue: tNum, unit: tUnit, ...withAssay(assay) });
    };

    const canSave = resultToEdit ? editNum !== null : addFieldsOk && (e2Num !== null || tNum !== null);
    const formatWhen = (d: Date) =>
        d.toLocaleString(LOCALE_MAP[lang] || 'en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    const editIsT = isT_LabUnit(editUnit);

    return (
        <div className="flex flex-col h-full">
            <div className="flex flex-1 flex-col gap-5 pt-2">
                {resultToEdit ? (
                    <div>
                        <HormoneValueField
                            label={editIsT ? t('lab.value_t') : t('lab.value')}
                            units={editIsT ? T_UNITS : E2_UNITS}
                            unit={editUnit}
                            onUnitChange={setEditUnit}
                            value={editValue}
                            onValueChange={setEditValue}
                        />
                    </div>
                ) : (
                    <>
                        <div>
                            <HormoneValueField
                                label={t('lab.value')}
                                units={E2_UNITS}
                                unit={e2Unit}
                                onUnitChange={setE2Unit}
                                value={e2Value}
                                onValueChange={setE2Value}
                            />
                        </div>
                        <div>
                            <HormoneValueField
                                label={t('lab.value_t')}
                                units={T_UNITS}
                                unit={tUnit}
                                onUnitChange={setTUnit}
                                value={tValue}
                                onValueChange={setTValue}
                            />
                            {/* Said under the two figures it is about. */}
                            <p className="mt-2 text-xs text-[var(--text-muted)]">{t('lab.dual_hint')}</p>
                        </div>
                    </>
                )}

                {/* How it was measured. Optional, and for both hormones of a
                    draw at once: one blood sample goes through one lab. Its
                    four answers as chips, as the journal offers a few short
                    choices: one tap, all of them in sight. */}
                <div>
                    <span className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">{t('lab.assay')}</span>
                    <div className="flex flex-wrap gap-2" role="group" aria-label={t('lab.assay')}>
                        {ASSAY_CHOICES.map(a => (
                            <button
                                type="button"
                                key={a}
                                className={`chip ${assay === a ? 'chip-on' : 'chip-static'}`}
                                aria-pressed={assay === a}
                                onClick={() => setAssay(a)}
                            >
                                {t(`lab.assay.${a}`)}
                            </button>
                        ))}
                    </div>
                    {/* One line on the chosen method, so the choice can be made without looking it up. */}
                    <p className="mt-2 text-xs text-[var(--text-muted)]">{t(`lab.assay_desc.${assay}`)}</p>
                </div>

                {/* When the blood was drawn: as the journal asks the time, a
                    line that says it and unfolds the picker under it, after
                    what was measured. */}
                <div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-[var(--text-muted)]">{t('lab.date')}</span>
                        <button
                            type="button"
                            onClick={() => setIsDatePickerOpen(v => !v)}
                            aria-expanded={isDatePickerOpen}
                            className={`${isDatePickerOpen ? headerActionAccent : headerAction} -me-2.5 tabular-nums`}
                        >
                            <Clock size={16} />
                            {dateStr ? formatWhen(new Date(dateStr)) : '—'}
                            <SelectChevron open={isDatePickerOpen} />
                        </button>
                    </div>
                    <DateTimePicker
                        isOpen={isDatePickerOpen}
                        inline
                        onClose={() => setIsDatePickerOpen(false)}
                        onConfirm={date => {
                            const iso = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
                                .toISOString()
                                .slice(0, 16);
                            setDateStr(iso);
                        }}
                        initialDate={dateStr ? new Date(dateStr) : new Date()}
                        mode="datetime"
                        title={t('lab.date')}
                    />
                </div>
            </div>

            {/* The buttons, as the journal's forms end: the one that saves,
                Cancel beside it, and Delete in words at the far end. */}
            <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 pt-5">
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={!canSave || !dateStr}
                    className="btn-primary min-w-[5.5rem]"
                >
                    {t('btn.save')}
                </button>
                <button type="button" onClick={onCancel} className="btn-secondary">
                    {t('btn.cancel')}
                </button>
                {resultToEdit && onDelete && (
                    <button
                        type="button"
                        // The question is the heading; the body names the one
                        // result going, as saved, so the right row is deleted.
                        onClick={() =>
                            showDialog(
                                'confirm',
                                `${resultToEdit.concValue} ${clinicalUnit(resultToEdit.unit)}\n${formatWhen(new Date(resultToEdit.timeH * 3600000))}`,
                                () => {
                                    onDelete(resultToEdit.id);
                                    onCancel();
                                },
                                { danger: true, title: t('lab.delete_confirm'), confirmLabel: t('btn.delete') },
                            )
                        }
                        className="ms-auto inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-medium text-[var(--danger)] hover:bg-[var(--surface-hover)]"
                    >
                        <Close size={15} />
                        {t('btn.delete')}
                    </button>
                )}
            </div>
        </div>
    );
};

export default LabResultForm;
