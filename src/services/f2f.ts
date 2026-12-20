import { apiEndpoint, apiErrorFrom, apiRequest } from './apiClient';
import type { PasskeyStepUp } from './auth';

const reauthCode = (code: string, passkeyAssertion?: PasskeyStepUp): Record<string, unknown> => {
    if (passkeyAssertion) return { passkey_assertion: passkeyAssertion };
    const trimmed = code.trim();
    if (!trimmed) return {};
    return /^\d{6}$/.test(trimmed) ? { totp_code: trimmed } : { backup_code: trimmed };
};

export interface F2fKey {
    id: string;
    fingerprint: string;
    publicKey: string;
    status: 'active' | 'retired' | 'revoked' | string;
    createdAt: number;
}

export interface F2fStatus {
    registered: boolean;
    cohort?: {
        id: string;
        state: string;
        memberCount: number;
        totalSeats: number;
    };
    seat?: number;
    key?: F2fKey | null;
    escrow?: {
        publicKey: string;
        fingerprint: string;
    } | null;
}

export interface F2fMemberKey {
    fingerprint: string;
    publicKey: string;
    status: 'active' | 'retired' | string;
    createdAt: number;
}

export interface F2fMember {
    seat: number;
    username: string;
    keys: F2fMemberKey[];
}

export const f2fService = {
    status: (token: string) => apiRequest<F2fStatus>(token, '/api/f2f/status'),
    upload: (
        token: string,
        publicKey: string,
        fingerprint: string,
        password: string,
        code = '',
        passkeyAssertion?: PasskeyStepUp,
    ) =>
        apiRequest<{ cohort_id: string; seat: number; key_id: string; fingerprint: string; status: string }>(
            token,
            '/api/f2f/keys',
            { body: { public_key: publicKey, fingerprint, password, ...reauthCode(code, passkeyAssertion) } },
        ),
    retire: (token: string, keyId: string, password: string, code = '', passkeyAssertion?: PasskeyStepUp) =>
        apiRequest<{ ok: true; status: string }>(token, '/api/f2f/keys/retire', {
            body: { key_id: keyId, password, ...reauthCode(code, passkeyAssertion) },
        }),
    revoke: (token: string, keyId: string, password: string, code = '', passkeyAssertion?: PasskeyStepUp) =>
        apiRequest<{ ok: true; status: string }>(token, '/api/f2f/keys/revoke', {
            body: { key_id: keyId, password, ...reauthCode(code, passkeyAssertion) },
        }),
    createCliCode: (token: string) =>
        apiRequest<{ code: string; expires_at: number }>(token, '/api/f2f/cli/codes', {
            method: 'POST',
        }),
    members: async (token: string, cohortId: string) => {
        const result = await apiRequest<{ cohort: { id: string; state: string }; members: F2fMember[] }>(
            token,
            `/api/f2f/cohorts/${cohortId}/members`,
        );
        return result.members;
    },
    keyring: async (token: string, cohortId: string) => {
        const response = await fetch(apiEndpoint(`/api/f2f/cohorts/${cohortId}/keyring`), {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
            throw await apiErrorFrom(response);
        }
        return response.text();
    },
};
