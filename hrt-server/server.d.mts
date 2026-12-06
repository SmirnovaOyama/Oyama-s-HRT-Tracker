import type { Server as TlsServer } from 'node:tls';

export const HRT_MAX_FRAME_BYTES: number;
export const HRT_PQ_AUTH_SCHEME: 'p256+ml-dsa-65';

export function pairPqSigningString(input: {
    fingerprint: string;
    pqKeyFingerprint: string;
    usernameKey: string;
    codeHash: string;
}): string;
export function requestPqSigningString(canonical: string): string;

export class HrtFrameError extends Error {
    code: string;
}

export function encodeFrame(message: Record<string, unknown>): Buffer;
export function decodeFrame(frame: Buffer): Record<string, unknown>;

export interface HrtServerOptions {
    key: string | Buffer;
    cert: string | Buffer;
    webOrigin: string;
    serviceToken: string;
    maxConnections?: number;
    authorizeCacheMs?: number;
    requestTimeoutMs?: number;
    idleTimeoutMs?: number;
    handshakeTimeoutMs?: number;
    pairStartsPerMinute?: number;
}

export function createHrtServer(options: HrtServerOptions): TlsServer;

export function startFromEnv(env?: NodeJS.ProcessEnv): Promise<TlsServer | null>;
