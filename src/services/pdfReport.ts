import { jsPDF } from 'jspdf';
import { autoTable, type CellInput, type UserOptions } from 'jspdf-autotable';
import { DoseEvent, ExtraKey, LabResult, Route, isT_LabUnit } from '../domain';
import { TRANSLATIONS } from '../i18n/translations';
import { clinicalUnit } from '../utils/clinicalUnit';
import { toDayKey } from '../utils/helpers';
import type { PlanItem } from '../utils/plan';
import { detectRegimens } from '../utils/regimen';
import { asTitle, drugLabel, frequencyLabel, intervalLabel } from '../utils/regimenText';

/*
 * The records as a printed page, set by the same rules as the app
 * (design/system): a white page, warm ink, hairline rows rather than boxes,
 * sentence case, and the accent used once. It opens with what a clinician asks
 * first, then the lab results, then the dose history, which can run to many
 * pages and so is set month by month.
 *
 * English in every language: the fonts a PDF carries for free have no
 * Cyrillic, Chinese, Japanese or Korean, and a font that does weighs
 * megabytes.
 */

/** The light theme's tokens in sRGB, since a PDF can't read oklch().
 *  tests/pdfReport.test.ts holds them to src/styles/transgender-hrt-tokens.css. */
export const REPORT_INK = {
    text: [24, 23, 20],
    'text-muted': [107, 104, 96],
    border: [227, 225, 220],
    'border-strong': [131, 128, 120],
    accent: [172, 87, 61],
} as const satisfies Record<string, readonly [number, number, number]>;

type Ink = [number, number, number];
const ink = (name: keyof typeof REPORT_INK): Ink => [...REPORT_INK[name]];

/** A4, in mm. */
const MARGIN = 20;
const FOOT = 12;
const HAIRLINE = 0.1;
/** A little over the height of one row. */
const ROW = 8.5;
/** The app's four type sizes (26, 20, 15 and 13px) at print scale, in points. */
const TYPE = { title: 20, section: 14, body: 10, caption: 8.5 };

interface ReportData {
    events: DoseEvent[];
    labResults: LabResult[];
    /** The medication plan. Without one, the current medicines are read off the log, as the Overview does. */
    plan?: PlanItem[];
}

const en = (key: string) => (TRANSLATIONS.en as Record<string, string>)[key] ?? key;

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** The local day and time. An unrepresentable date makes Intl throw, so it gets words instead. */
const dayAndTime = (date: Date): [string, string] =>
    Number.isNaN(date.getTime()) ? ['Invalid date', ''] : [dayFormat.format(date), timeFormat.format(date)];

const number = (n: number) => String(Number(n.toFixed(3)));

const dateOf = (timeH: number) => new Date(timeH * 3600000);

/** How much. A patch described by its rate stores no amount, and a removal has none. */
const doseText = (d: Pick<DoseEvent, 'route' | 'doseMG' | 'extras'>): string => {
    if (d.route === Route.patchRemove) return '';
    const rate = d.extras[ExtraKey.releaseRateUGPerDay];
    return rate ? `${number(rate)} µg/d` : `${number(d.doseMG)} mg`;
};

const newestFirst = <T extends { timeH: number }>(items: T[]): T[] => [...items].sort((a, b) => b.timeH - a.timeH);

/** The doses by calendar month, newest first. The heading has the month and year, so a row needs only its day. */
function dosesByMonth(events: DoseEvent[]): { month: string; rows: string[][] }[] {
    const months: { month: string; rows: string[][] }[] = [];
    for (const e of newestFirst(events)) {
        const date = dateOf(e.timeH);
        const valid = !Number.isNaN(date.getTime());
        const month = valid ? monthFormat.format(date) : 'Invalid date';
        if (months[months.length - 1]?.month !== month) months.push({ month, rows: [] });
        months[months.length - 1].rows.push([
            valid ? `${weekdayFormat.format(date)} ${date.getDate()}` : '',
            valid ? timeFormat.format(date) : '',
            drugLabel(e.ester, en, e.customName),
            en(`route.${e.route}`),
            doseText(e),
        ]);
    }
    return months;
}

const labName = (l: LabResult) => (isT_LabUnit(l.unit) ? 'Testosterone' : 'Estradiol');
const labValue = (l: LabResult) => `${l.concValue} ${clinicalUnit(l.unit)}`;

/** The period and the latest result of each test. A dose logged ahead of time has not happened, so it doesn't count. */
function summaryRows(events: DoseEvent[], labs: LabResult[], nowH: number): string[][] {
    const day = (timeH: number) => dayAndTime(dateOf(timeH))[0];
    const past = newestFirst([...events, ...labs].filter(r => r.timeH <= nowH));
    const rows: string[][] = [];
    if (past.length > 0) {
        const [from, to] = [day(past[past.length - 1].timeH), day(past[0].timeH)];
        rows.push(['Period covered', from === to ? from : `${from} to ${to}`]);
    }
    const latest = new Map<string, LabResult>();
    for (const l of newestFirst(labs)) if (l.timeH <= nowH && !latest.has(labName(l))) latest.set(labName(l), l);
    for (const [name, l] of latest) rows.push([`Latest ${name.toLowerCase()}`, `${labValue(l)} on ${day(l.timeH)}`]);
    return rows;
}

/** What is being taken now, by the rule the Overview follows: the plan if there is one, else the doses that recur. */
function currentMedicines(events: DoseEvent[], plan: PlanItem[], nowH: number): string[][] {
    const row = (d: Pick<DoseEvent, 'route' | 'ester' | 'doseMG' | 'extras' | 'customName'>, often: string) => [
        drugLabel(d.ester, en, d.customName),
        d.route === Route.patchApply ? en('regimen.route.patchApply') : en(`route.${d.route}`),
        asTitle(often),
        doseText(d),
    ];
    return plan.length > 0
        ? plan.map(i => row(i, frequencyLabel(i, en)))
        : detectRegimens(events, nowH).map(r => row(r, intervalLabel(r.intervalH, en)));
}

const labRows = (labs: LabResult[]): string[][] =>
    newestFirst(labs).map(l => [...dayAndTime(dateOf(l.timeH)), labName(l), labValue(l)]);

export const buildPDFDocument = ({ events, labResults, plan = [] }: ReportData, generatedAt = new Date()): jsPDF => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const width = doc.internal.pageSize.getWidth();
    const height = doc.internal.pageSize.getHeight();

    const write = (text: string, x: number, y: number, size: number, colour: Ink, align: 'left' | 'right' = 'left') => {
        doc.setFont('helvetica', 'normal')
            .setFontSize(size)
            .setTextColor(...colour);
        doc.text(text, x, y, { align });
    };

    const [day, time] = dayAndTime(generatedAt);
    write(en('export.pdf.title'), MARGIN, 28, TYPE.title, ink('text'));
    write(`Generated on ${day} at ${time}`, MARGIN, 34.5, TYPE.caption, ink('text-muted'));

    const nowH = generatedAt.getTime() / 3600000;
    const muted = { textColor: ink('text-muted') };
    let y = 50;

    /** A section's title, taken to the next page if rows would not fit under it, and a line on where it comes from. */
    const heading = (title: string, note?: string) => {
        if (y + 35 > height - MARGIN) {
            doc.addPage();
            y = MARGIN + 6;
        }
        write(title, MARGIN, y, TYPE.section, ink('text'));
        if (note) {
            y += 5.5;
            write(note, MARGIN, y, TYPE.caption, ink('text-muted'));
        }
        y += 3;
    };

    /** Hairline rows. The last column is an amount, lined up on the right with its heading, unless `amounts` is off. */
    const rows = (
        head: CellInput[] | null,
        body: string[][],
        columnStyles: UserOptions['columnStyles'],
        amounts = true,
    ) =>
        autoTable(doc, {
            startY: y,
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN + 4, left: MARGIN },
            theme: 'plain',
            rowPageBreak: 'avoid',
            head: head ? [head] : undefined,
            body,
            styles: {
                font: 'helvetica',
                fontSize: TYPE.body,
                textColor: ink('text'),
                lineColor: ink('border'),
                lineWidth: { bottom: HAIRLINE },
                cellPadding: { top: 2.1, right: 3, bottom: 2.1, left: 0 },
                valign: 'bottom',
            },
            headStyles: {
                fontStyle: 'normal',
                fontSize: TYPE.caption,
                textColor: ink('text-muted'),
                lineColor: ink('border-strong'),
            },
            columnStyles,
            didParseCell: ({ cell, column, table }) => {
                if (!amounts || column.index !== table.columns.length - 1) return;
                cell.styles.halign = 'right';
                cell.styles.cellPadding = { top: 2.1, right: 0, bottom: 2.1, left: 0 };
            },
            didDrawPage: ({ cursor }) => {
                if (cursor) y = cursor.y;
            },
        });

    const summary = summaryRows(events, labResults, nowH);
    if (summary.length > 0) {
        heading('Summary');
        rows(null, summary, { 0: { cellWidth: 48, ...muted } }, false);
        y += 14;
    }

    const medicines = currentMedicines(events, plan, nowH);
    if (medicines.length > 0) {
        heading(
            'Current medicines',
            plan.length > 0 ? 'From the medication plan' : 'Worked out from the doses logged in the past 6 weeks',
        );
        rows(['Medicine', 'Route', 'How often', 'Dose'], medicines, {
            1: { cellWidth: 32 },
            2: { cellWidth: 38 },
            3: { cellWidth: 26 },
        });
        y += 14;
    }

    if (labResults.length > 0) {
        heading(en('export.pdf.labs'));
        rows(['Date', 'Time', 'Test', 'Result'], labRows(labResults), {
            0: { cellWidth: 30 },
            1: { cellWidth: 18, ...muted },
            3: { cellWidth: 32 },
        });
        y += 14;
    }

    if (events.length > 0) {
        heading(en('export.pdf.history'));
        // A table for each month, so the month is named again when it runs onto another page.
        for (const { month, rows: body } of dosesByMonth(events)) {
            // The month goes to the next page rather than sit at the foot of this one with no dose under it.
            if (y + 2 * ROW > height - MARGIN - 4) {
                doc.addPage();
                y = MARGIN;
            }
            const name = { content: month, colSpan: 2, styles: { fontSize: TYPE.body, textColor: ink('text') } };
            rows([name, 'Medicine', 'Route', 'Dose'], body, {
                0: { cellWidth: 20 },
                1: { cellWidth: 20, ...muted },
                2: { cellWidth: 66 },
                3: { cellWidth: 36 },
                4: { cellWidth: 28 },
            });
            y += 6;
        }
    }

    // The foot goes on last, once the number of pages is known.
    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        write('Transgender', MARGIN, height - FOOT, TYPE.caption, ink('accent'));
        const name = doc.getTextWidth('Transgender ');
        write('HRT Tracker', MARGIN + name, height - FOOT, TYPE.caption, ink('text-muted'));
        write(`Page ${page} of ${pages}`, width - MARGIN, height - FOOT, TYPE.caption, ink('text-muted'), 'right');
    }

    doc.setProperties({ title: en('export.pdf.title'), creator: 'Transgender HRT Tracker' });
    return doc;
};

export const exportToPDF = (data: ReportData) => {
    const generatedAt = new Date();
    buildPDFDocument(data, generatedAt).save(`hrt-report-${toDayKey(generatedAt)}.pdf`);
};
