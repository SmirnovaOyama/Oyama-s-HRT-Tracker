import { useEffect, useRef, useState } from 'react';
import { type DoseEvent } from '../domain';
import { useAuth } from '../contexts/AuthContext';
import { useDialog } from '../contexts/DialogContext';
import { useHRTMode } from '../contexts/HRTModeContext';
import { useTranslation } from '../contexts/LanguageContext';
import { useAppData } from '../hooks/useAppData';
import { useAppNavigation } from '../hooks/useAppNavigation';
import { useCloudSync } from '../hooks/useCloudSync';
import { useLiveShareSync } from '../hooks/useLiveShareSync';
import { useReminderSync } from '../hooks/useReminders';
import { LOCAL_OWNER } from '../utils/backupState';
import { buildSyncStateFromStorage } from '../utils/localDataMigration';
import { hasContent } from '../utils/syncMerge';
import { shouldShowOnboarding } from '../pages/Onboarding';
import { useAccountFlows } from './useAccountFlows';
import { useAppPreferences } from './useAppPreferences';
import { useBackupActions } from './useBackupActions';
import { usePlanLog } from './usePlanLog';
import { useViewGoneGuard } from './guards';

/**
 * The signed-in app shell: data, navigation, local preferences and the
 * import/export/cloud actions that the page views wire together.
 *
 * Keeping this here rather than in App.tsx leaves the root as provider
 * composition and keeps the view map in AppViews.
 */
export const useAppShell = () => {
    const { t, lang, setLang } = useTranslation();
    const { showDialog } = useDialog();
    const { mode } = useHRTMode();
    const { user, token, logout } = useAuth();
    const [twoFAEnabled, setTwoFAEnabled] = useState(false);

    const preferences = useAppPreferences(setLang);
    const data = useAppData(showDialog, {
        withPrediction: preferences.showPrediction,
        targetRanges: preferences.targetRanges,
    });
    const nowH = data.currentTime.getTime() / 3600000;

    useLiveShareSync({
        authToken: token,
        mode,
        events: data.events,
        simulation: data.simulation,
        calibrationFn: data.calibrationFn,
    });

    useReminderSync({
        plan: data.plan,
        events: data.events,
        owner: user?.id ?? LOCAL_OWNER,
        mode,
        ready: data.readyScope === data.scope,
    });

    const navigation = useAppNavigation(user);

    const account = useAccountFlows({
        user,
        currentView: navigation.currentView,
        handleViewChange: navigation.handleViewChange,
    });

    // --- Local UI state ---
    // A dose on the Overview's chart sent here to be changed: History opens
    // it in place, where every other dose is edited.
    const [editFromOverview, setEditFromOverview] = useState<string | null>(null);
    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
    const [isQuickAddLabOpen, setIsQuickAddLabOpen] = useState(false);

    // --- First run ---
    const [showOnboarding, setShowOnboarding] = useState(shouldShowOnboarding);

    // A page whose guard below has gone false (signed out, developer mode off)
    // renders nothing, leaving a blank screen. The browser's Forward can land
    // on one after a sign-out, and an expired sign-in can leave one open, so
    // step up to the page it belongs to.
    useViewGoneGuard({
        authToken: token,
        devMode: preferences.devMode,
        ageBeta: data.ageBeta,
        currentView: navigation.currentView,
        onLeave: navigation.handleViewChange,
    });

    // Two-way sync with the cloud backup: pull, reconcile, push. Replaces both
    // the upload-only auto-backup and the startup "your data differs" prompt —
    // the prompt could only add records the cloud had and this device lacked, so
    // edits and deletions stayed unresolved and it reappeared every launch.
    const syncState = useCloudSync({
        token,
        userId: user?.id ?? null,
        enabled: preferences.autoSync,
        // Never touch the cloud while the data layer is mid-switch between
        // accounts or modes: the payload would mix one account's in-memory
        // records with another's storage keys.
        ready: data.readyScope === data.scope,
        buildPayload: data.buildExportPayload,
        applyRemote: data.applySyncedState,
        events: data.events,
        labResults: data.labResults,
        doseTemplates: data.doseTemplates,
        weight: data.weight,
        birthYear: data.birthYear,
        pkParams: data.pkParams,
        plan: data.plan,
        modelSettings: data.modelSettings,
    });

    // A new account starts empty, which is exactly what the old silent
    // adoption hid. Offer the signed-out records only after cloud sync has had
    // a turn, and only when this account has nothing of its own: otherwise a
    // shared device would push the previous person's history at the next
    // person without asking. Declining is remembered per account; the Account
    // page keeps the manual entry point.
    const promptedUserRef = useRef<string | null>(null);
    useEffect(() => {
        if (!user || data.readyScope !== data.scope || showOnboarding) return;
        if (syncState.status === 'idle' || syncState.status === 'syncing') return;
        if (promptedUserRef.current === user.id) return;
        promptedUserRef.current = user.id;
        const seenKey = `hrt-u${user.id}-local-import-prompted`;
        if (localStorage.getItem(seenKey)) return;
        if (!data.localImportSummary.hasAnything) return;
        if (hasContent(buildSyncStateFromStorage(localStorage, user.id))) return;
        localStorage.setItem(seenKey, '1');
        showDialog(
            'confirm',
            t('account.local_import_prompt').replace('{n}', String(data.localImportSummary.totalItems)),
            () => {
                data.importLocalData();
            },
            {
                title: t('account.local_import_title'),
                confirmLabel: t('account.local_import_confirm'),
            },
        );
    }, [
        user,
        data.readyScope,
        data.scope,
        data.localImportSummary,
        data.importLocalData,
        syncState.status,
        showOnboarding,
        showDialog,
        t,
    ]);

    const backup = useBackupActions({
        t,
        lang,
        user,
        token,
        showDialog,
        data,
        applyPortablePreferences: preferences.applyPortablePreferences,
        requireSignIn: account.requireSignIn,
        sync: syncState,
    });

    const planLog = usePlanLog({
        events: data.events,
        addEvent: data.addEvent,
        deleteEvent: data.deleteEvent,
    });

    const handleEditEvent = (event: DoseEvent) => {
        setEditFromOverview(event.id);
        navigation.handleViewChange('history');
    };

    return {
        ...data,
        ...preferences,
        ...navigation,
        ...account,
        ...backup,
        ...planLog,
        t,
        lang,
        setLang,
        showDialog,
        mode,
        user,
        token,
        logout,
        twoFAEnabled,
        setTwoFAEnabled,
        editFromOverview,
        setEditFromOverview,
        isQuickAddOpen,
        setIsQuickAddOpen,
        isQuickAddLabOpen,
        setIsQuickAddLabOpen,
        showOnboarding,
        setShowOnboarding,
        nowH,
        handleEditEvent,
        syncState,
    };
};

export type AppShell = ReturnType<typeof useAppShell>;
