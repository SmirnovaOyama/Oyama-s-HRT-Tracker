import React, { useEffect, useState } from 'react';
import { Clock } from './icons';
import { SettingsListItem, settingsSection } from './SettingsListItem';
import Switch from './Switch';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../contexts/LanguageContext';
import { useReminderState } from '../hooks/useReminders';
import {
    reminderServerKey,
    reminderSupport,
    setReminderClocks,
    turnRemindersOff,
    turnRemindersOn,
    type ReminderSupport,
} from '../services/reminders';
import { LOCAL_OWNER } from '../utils/backupState';
import type { PlanItem } from '../utils/plan';
import { fill, regimenLabel } from '../utils/regimenText';
import { clocksOfDay, clockText, parseClock } from '../utils/reminderTimes';

const muted = 'text-[var(--text-muted)]';

/** Reminders on the plan's page: the switch, and the time of day for each drug. */
const ReminderSection: React.FC<{ plan: PlanItem[] }> = ({ plan }) => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const { on, clocks, blocked, unsent } = useReminderState();
    // Nothing shows until it is known that both the browser and the server can do it.
    const [support, setSupport] = useState<ReminderSupport>('no');
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<'blocked' | 'failed' | null>(null);

    useEffect(() => {
        let gone = false;
        void (async () => {
            try {
                const can = await reminderSupport();
                if (can !== 'no' && (await reminderServerKey()) && !gone) setSupport(can);
            } catch {
                /* offline: the calendar file below still works */
            }
        })();
        return () => {
            gone = true;
        };
    }, []);

    // Switched on earlier, it can always be switched off, server or no server.
    if (!on && (support === 'no' || plan.length === 0)) return null;

    const change = async (next: boolean) => {
        if (busy) return;
        setBusy(true);
        setProblem(null);
        if (next) {
            const result = await turnRemindersOn(user?.id ?? LOCAL_OWNER);
            if (result !== 'on') setProblem(result);
        } else {
            await turnRemindersOff();
        }
        setBusy(false);
    };

    const warning =
        problem === 'failed'
            ? t('reminder.failed')
            : problem === 'blocked' || blocked
              ? t('reminder.blocked')
              : unsent
                ? t('reminder.unsent')
                : null;

    return (
        <section className="mt-8" aria-label={t('reminder.title')}>
            <div className={settingsSection}>
                <SettingsListItem
                    icon={Clock}
                    title={t('reminder.title')}
                    description={t(support === 'install' ? 'reminder.install' : 'reminder.desc')}
                    showChevron={false}
                    trailing={
                        support === 'install' ? undefined : (
                            <Switch checked={on} onChange={next => void change(next)} label={t('reminder.title')} />
                        )
                    }
                />
                {on &&
                    plan.map(item => {
                        const clock = clocks[item.id];
                        if (clock === undefined) return null;
                        const label = regimenLabel(item, t);
                        const others = clocksOfDay(item, clock).filter(c => c !== clock);
                        return (
                            <label key={item.id} className="flex items-center justify-between gap-4 py-3">
                                <span className="min-w-0">
                                    <span className="block text-sm text-[var(--text)]">{label}</span>
                                    {others.length > 0 && (
                                        <span className={`mt-0.5 block text-xs tabular-nums ${muted}`}>
                                            {fill(t('reminder.also'), {
                                                times: others.map(clockText).join(t('list.sep')),
                                            })}
                                        </span>
                                    )}
                                </span>
                                <input
                                    type="time"
                                    step={300}
                                    required
                                    defaultValue={clockText(clock)}
                                    onChange={e => {
                                        const minute = parseClock(e.target.value);
                                        if (minute !== null) setReminderClocks({ [item.id]: minute });
                                    }}
                                    aria-label={`${label}, ${t('reminder.time')}`}
                                    className="input-base w-auto shrink-0 tabular-nums"
                                    style={{ fontSize: '16px' }}
                                />
                            </label>
                        );
                    })}
            </div>
            <p role="status" className="text-xs leading-relaxed text-[var(--warning)]">
                {warning}
            </p>
            {support !== 'install' && <p className={`mt-2 text-xs leading-relaxed ${muted}`}>{t('reminder.note')}</p>}
        </section>
    );
};

export default ReminderSection;
