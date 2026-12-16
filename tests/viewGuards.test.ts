import { describe, expect, it, vi } from 'vitest';

// `guards.tsx` reaches the navigation module, which reads `window.history` at
// import time. These tests only exercise the pure guard predicate.
vi.mock('../src/hooks/navHistory', () => ({
    depthLeft: () => 0,
    isSteppingBack: () => false,
    navDepth: () => 0,
    pushNavEntry: vi.fn(),
    readNavEntry: () => null,
    replaceNavEntry: vi.fn(),
    stepBack: vi.fn(),
    TAB_RESELECT: 'app:tab-reselect',
}));

import { isViewGone } from '../src/app/guards';

const base = {
    authToken: 'token',
    devMode: false,
    ageBeta: false,
    currentView: 'account-diagnostics' as const,
};

describe('view guards', () => {
    it('leaves account diagnostics when the auth token is gone', () => {
        expect(isViewGone({ ...base, authToken: null })).toBe(true);
    });

    it('keeps account diagnostics open while signed in', () => {
        expect(isViewGone(base)).toBe(false);
    });
});
