import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '..');

// Parse only the numeric major.minor.patch prefix; Cargo/npm versions may carry
// pre-release/build suffixes that are irrelevant to the advisory ranges.
function numericVersion(raw: string): [number, number, number] {
    const match = /^(\d+)\.(\d+)\.(\d+)/.exec(raw);
    if (!match) throw new Error(`unparseable version: ${raw}`);
    return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function atLeast(raw: string, min: [number, number, number]): boolean {
    const v = numericVersion(raw);
    for (let i = 0; i < 3; i++) {
        if (v[i] !== min[i]) return v[i]! > min[i]!;
    }
    return true;
}

function cargoVersions(lock: string, name: string): string[] {
    const versions: string[] = [];
    for (const block of lock.split('[[package]]')) {
        const n = /^name = "([^"]+)"\s*$/m.exec(block);
        const v = /^version = "([^"]+)"\s*$/m.exec(block);
        if (n?.[1] === name && v?.[1]) versions.push(v[1]);
    }
    return versions;
}

const packageLock = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));
const cargoLock = readFileSync(resolve(root, 'src-tauri/Cargo.lock'), 'utf8');

describe('dependency security advisories stay fixed', () => {
    it('uses a cross-spawn release outside GHSA-ghv9-86vm-4v8m / GHSA-m6qr-m48x-3xhh / GHSA-w3gc-668g-rf8f (>= 7.1.1)', () => {
        const node = packageLock.packages?.['node_modules/cross-spawn'];
        expect(node, 'cross-spawn must be present in the lockfile').toBeDefined();
        expect(atLeast(node.version, [7, 1, 1]), `cross-spawn ${node.version} is vulnerable`).toBe(true);
    });

    it('uses a minimatch release outside GHSA-g3hv-75wg-m249 and GHSA-3924-r96c-gp9w (>= 11.0.10)', () => {
        const node = packageLock.packages?.['node_modules/minimatch'];
        expect(node, 'minimatch must be present in the lockfile').toBeDefined();
        expect(atLeast(node.version, [11, 0, 10]), `minimatch ${node.version} is vulnerable`).toBe(true);
    });

    it('uses a terser release outside GHSA-6jpm-p5cq-9q44 (>= 5.51.3)', () => {
        const node = packageLock.packages?.['node_modules/terser'];
        expect(node, 'terser must be present in the lockfile').toBeDefined();
        expect(atLeast(node.version, [5, 51, 3]), `terser ${node.version} is vulnerable`).toBe(true);
    });

    it('uses a ws release outside GHSA-37g9-w4hg-h9qr (>= 8.23.0)', () => {
        const node = packageLock.packages?.['node_modules/ws'];
        expect(node, 'ws must be present in the lockfile').toBeDefined();
        expect(atLeast(node.version, [8, 23, 0]), `ws ${node.version} is vulnerable`).toBe(true);
    });

    it('uses a wrangler release outside the vulnerable miniflare range (>= 4.170.1)', () => {
        const node = packageLock.packages?.['node_modules/wrangler'];
        expect(node, 'wrangler must be present in the lockfile').toBeDefined();
        expect(atLeast(node.version, [4, 170, 1]), `wrangler ${node.version} is vulnerable`).toBe(true);
    });

    // workbox-build globs the precache with `glob`, whose minimatch dependency
    // must match the major we override to. glob 11 pins minimatch ^10, so a
    // bare `minimatch` override to 11 makes the PWA precache silently empty.
    // glob 14 is the first release depending on minimatch ^11.
    it('keeps glob compatible with the minimatch 11 override (>= 14.0.7)', () => {
        const node = packageLock.packages?.['node_modules/glob'];
        expect(node, 'glob must be present in the lockfile').toBeDefined();
        expect(atLeast(node.version, [14, 0, 7]), `glob ${node.version} cannot match with minimatch 11`).toBe(true);
    });

    // filelist (used by workbox-build) pins minimatch ^5.0.1 and its glob
    // semantics differ; it must stay on 5.x or the precache breaks too.
    it('keeps filelist on its minimatch 5.x line', () => {
        const node = packageLock.packages?.['node_modules/filelist/node_modules/minimatch'];
        expect(node, 'filelist must resolve its own minimatch 5.x').toBeDefined();
        expect(node.version.startsWith('5.'), `filelist minimatch ${node.version} should be 5.x`).toBe(true);
    });

    it('has no rand in the advisory ranges (0.7.x, 0.9.0-0.9.2, 0.10.0)', () => {
        const versions = cargoVersions(cargoLock, 'rand');
        // rand is absent from the Tauri 2 tree (phf_generator no longer pulls 0.7.x);
        // absence also satisfies the advisory, so an empty list is a pass.
        for (const version of versions) {
            const [major, minor, patch] = numericVersion(version);
            const vulnerable =
                (major === 0 && minor === 7) ||
                (major === 0 && minor === 9 && patch < 3) ||
                (major === 0 && minor === 10 && patch === 0);
            expect(vulnerable, `rand ${version} is vulnerable`).toBe(false);
        }
    });

    // PARTIAL FIX ONLY — do not treat this as closing RUSTSEC-2024-0429.
    // The advisory is fully fixed in glib >= 0.20.0. The stable Tauri 2 stack
    // currently constrains gtk ^0.18 -> glib ^0.18, so the best available
    // version is 0.18.5. This assertion guards the achievable improvement
    // (off the vulnerable 0.15 line) and will be tightened to >= 0.20.0 once
    // upstream Tauri adopts gtk-rs 0.20. The Dependabot alert stays open.
    it('moves glib off the vulnerable 0.15 line (>= 0.18.0; full fix needs 0.20.0)', () => {
        const versions = cargoVersions(cargoLock, 'glib');
        expect(versions.length, 'glib should remain in the tree').toBeGreaterThan(0);
        for (const version of versions) {
            expect(atLeast(version, [0, 18, 0]), `glib ${version} is still on the vulnerable 0.15 line`).toBe(true);
        }
    });
});
