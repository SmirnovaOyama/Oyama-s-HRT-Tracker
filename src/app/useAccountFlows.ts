import { useEffect, useRef, useState } from 'react';
import type { ViewKey } from '../hooks/useAppNavigation';
import type { User } from '../services/auth';

interface AccountFlowOptions {
    user: User | null;
    currentView: ViewKey;
    handleViewChange: (view: ViewKey) => void;
}

/**
 * The account detour: a feature that needs an account sends people to Account,
 * remembers where they were going, and carries on once they are signed in.
 */
export const useAccountFlows = ({ user, currentView, handleViewChange }: AccountFlowOptions) => {
    const [afterSignIn, setAfterSignIn] = useState<ViewKey | null>(null);
    const [signInReason, setSignInReason] = useState<'share' | undefined>(undefined);

    // Navigating to Account can be deferred while the history entry it was
    // opened from unwinds. Only clear the reason once Account was actually
    // reached and then left; otherwise this effect runs on the page that sent
    // the user there and wipes the reason before the form can show it.
    const accountVisited = useRef(false);

    const requireSignIn = (reason?: 'share', then?: ViewKey) => {
        setSignInReason(reason);
        setAfterSignIn(then ?? null);
        handleViewChange('account');
    };

    useEffect(() => {
        if (!user || !afterSignIn) return;
        const next = afterSignIn;
        setAfterSignIn(null);
        setSignInReason(undefined);
        handleViewChange(next);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user, afterSignIn]);

    // Left Account without signing in: the reason no longer applies.
    useEffect(() => {
        if (currentView === 'account') {
            accountVisited.current = true;
            return;
        }
        if (!accountVisited.current) return;
        accountVisited.current = false;
        setAfterSignIn(null);
        setSignInReason(undefined);
    }, [currentView]);

    return {
        signInReason,
        requireSignIn,
    };
};
