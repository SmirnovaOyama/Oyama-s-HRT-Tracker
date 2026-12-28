#!/usr/bin/env node
// Run the Tauri CLI with VITE_API_ORIGIN added to the desktop CSP.
//
// Desktop builds load the app from a custom protocol, so API requests go to a
// configured HTTP(S) origin. Tauri's CSP must allow that origin in connect-src
// for both production and development builds.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export function normalizeApiOrigin(raw) {
    const value = raw?.trim();
    if (!value) return null;
    let url;
    try {
        url = new URL(value);
    } catch {
        throw new Error('VITE_API_ORIGIN must be an absolute HTTP(S) origin');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new Error('VITE_API_ORIGIN must be an absolute HTTP(S) origin');
    }
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
        throw new Error('VITE_API_ORIGIN must be an HTTP(S) origin without credentials, path, query, or fragment');
    }
    return url.origin;
}

export function mergeCspConnectSrc(csp, source) {
    let found = false;
    const directives = csp
        .split(';')
        .map(part => part.trim())
        .filter(Boolean)
        .map(directive => {
            const [name, ...tokens] = directive.split(/\s+/);
            if (name.toLowerCase() !== 'connect-src') return directive;
            found = true;
            if (tokens.includes(source)) return directive;
            return [name, ...tokens, source].join(' ');
        });
    if (!found) directives.push(`connect-src ${source}`);
    return `${directives.join('; ')};`;
}

export function buildTauriOverride(config, rawOrigin) {
    const origin = normalizeApiOrigin(rawOrigin);
    if (!origin) return null;
    const security = config?.app?.security;
    if (typeof security?.csp !== 'string' || typeof security?.devCsp !== 'string') {
        throw new Error('src-tauri/tauri.conf.json is missing app.security.csp or devCsp');
    }
    return {
        app: {
            security: {
                csp: mergeCspConnectSrc(security.csp, origin),
                devCsp: mergeCspConnectSrc(security.devCsp, origin),
            },
        },
    };
}

export function buildTauriArgs(mode, args, env, config) {
    const override = buildTauriOverride(config, env?.VITE_API_ORIGIN);
    return override ? [mode, '--config', JSON.stringify(override), ...args] : [mode, ...args];
}

function main() {
    const [mode, ...args] = process.argv.slice(2);
    if (mode !== 'dev' && mode !== 'build') {
        console.error('Usage: node scripts/tauri.mjs dev|build [tauri args...]');
        process.exit(2);
    }
    const root = fileURLToPath(new URL('..', import.meta.url));
    const config = JSON.parse(readFileSync(path.join(root, 'src-tauri/tauri.conf.json'), 'utf8'));
    let tauriArgs;
    try {
        tauriArgs = buildTauriArgs(mode, args, process.env, config);
    } catch (error) {
        console.error(`tauri: ${error instanceof Error ? error.message : String(error)}`);
        process.exit(1);
    }
    const cli = path.join(root, 'node_modules/@tauri-apps/cli/tauri.js');
    const result = spawnSync(process.execPath, [cli, ...tauriArgs], {
        stdio: 'inherit',
        env: process.env,
    });
    if (result.error) {
        console.error(`tauri: ${result.error.message}`);
        process.exit(1);
    }
    if (result.signal) process.kill(process.pid, result.signal);
    process.exit(result.status ?? 1);
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entry === fileURLToPath(import.meta.url)) main();
