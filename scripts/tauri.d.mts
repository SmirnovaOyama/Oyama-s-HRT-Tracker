export function normalizeApiOrigin(raw: string | undefined): string | null;
export function mergeCspConnectSrc(csp: string, source: string): string;
export function buildTauriOverride(
    config: unknown,
    rawOrigin: string | undefined,
): { app: { security: { csp: string; devCsp: string } } } | null;
export function buildTauriArgs(
    mode: 'dev' | 'build',
    args: string[],
    env: { VITE_API_ORIGIN?: string } | undefined,
    config: unknown,
): string[];
