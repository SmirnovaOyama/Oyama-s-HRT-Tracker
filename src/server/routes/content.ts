import { getContent, listContent, storeContent } from '../../../contentStore';
import { checkRateLimit } from '../rateLimit';
import { MAX_CLOUD_BACKUP_BYTES } from '../../../backupPolicy';
import { readBackupEnvelope } from '../../../backupEnvelope';
import { readSmallJsonBody } from '../../../requestInput';

import type { RequestContext } from '../../../worker';

export async function handleContentRoute(ctx: RequestContext, userId: string): Promise<Response | null> {
    const { request, env, url, corsHeaders, withSecurityHeaders, jsonError } = ctx;

    if (!url.pathname.startsWith('/api/content')) return null;

    if (url.pathname === '/api/content' && request.method === 'GET') {
        const content = await listContent(env, userId);
        return withSecurityHeaders(
            new Response(JSON.stringify(content), {
                status: 200,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json',
                    'Cache-Control': 'no-store',
                },
            }),
        );
    }

    if (url.pathname === '/api/content' && request.method === 'POST') {
        if (!(await checkRateLimit(env, `content-write:${userId}`, 20))) {
            return jsonError('RATE_LIMITED', 'Too many backups. Please try again later.', 429, {
                'Retry-After': '60',
            });
        }
        const parsedBody = await readSmallJsonBody(request, MAX_CLOUD_BACKUP_BYTES);
        if (!parsedBody.ok) {
            return parsedBody.tooLarge
                ? jsonError('TOO_LARGE', 'Backup exceeds the 2 MiB limit', 413)
                : jsonError('INVALID_REQUEST', 'Invalid JSON body', 400);
        }
        const body = parsedBody.value as { data?: unknown; expectedBase?: unknown } | null;
        const data = body?.data;
        if (data === undefined) {
            return jsonError('INVALID_REQUEST', 'Missing data', 400);
        }
        // Compatible by default: an older cached client can still save a
        // plaintext backup, but the response tells it (and the audit trail)
        // that the row is not encrypted. Unknown or malformed envelopes are
        // always rejected. ENFORCE_ENCRYPTED_BACKUPS=1 restores the strict
        // reject for deployments that have finished their rollout window.
        const envelope = readBackupEnvelope(data);
        if (envelope.kind === 'unsupported') {
            return jsonError(
                'UNSUPPORTED_ENCRYPTION',
                'This cloud backup uses an encryption version this server does not support',
                400,
            );
        }
        if (envelope.kind === 'invalid') {
            return jsonError('INVALID_ENCRYPTION', 'Cloud backup encryption envelope is malformed', 400);
        }
        const plaintextWarning = envelope.kind === 'plaintext';
        if (plaintextWarning && env.ENFORCE_ENCRYPTED_BACKUPS === '1') {
            return jsonError(
                'ENCRYPTION_REQUIRED',
                'Cloud backups must be encrypted in the browser before upload',
                400,
            );
        }
        const expectedBase = body?.expectedBase;
        if (expectedBase !== undefined && typeof expectedBase !== 'string') {
            return jsonError('INVALID_REQUEST', 'Invalid expectedBase', 400);
        }
        const id = await storeContent(env, userId, data, expectedBase);
        if (id === null) {
            return jsonError('CONFLICT', 'Cloud backup changed; retry', 409);
        }
        return withSecurityHeaders(
            new Response(
                JSON.stringify({
                    message: 'Content saved',
                    id,
                    ...(plaintextWarning ? { warning: 'PLAINTEXT_BACKUP' } : {}),
                }),
                {
                    status: 201,
                    headers: {
                        ...corsHeaders,
                        'Content-Type': 'application/json',
                        'Cache-Control': 'no-store',
                    },
                },
            ),
        );
    }

    if (url.pathname.match(/^\/api\/content\/[^/]+$/) && request.method === 'DELETE') {
        const backupId = url.pathname.split('/').pop();
        await env.DB.prepare('DELETE FROM content WHERE id = ? AND user_id = ?').bind(backupId, userId).run();
        return withSecurityHeaders(
            new Response(JSON.stringify({ message: 'Backup deleted' }), {
                status: 200,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json',
                    'Cache-Control': 'no-store',
                },
            }),
        );
    }

    if (url.pathname.match(/^\/api\/content\/[^/]+$/) && request.method === 'GET') {
        const backupId = url.pathname.split('/').pop()!;
        const row = await getContent(env, userId, backupId);
        if (!row) return jsonError('NOT_FOUND', 'Not found', 404);
        return withSecurityHeaders(
            new Response(JSON.stringify(row), {
                status: 200,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json',
                    'Cache-Control': 'no-store',
                },
            }),
        );
    }

    return null;
}
