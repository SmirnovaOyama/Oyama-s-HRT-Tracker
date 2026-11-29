import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '..');

// Parse only the numeric major.minor.patch prefix; npm versions may carry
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

const packageLock = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));

describe('dependency security advisories stay fixed', () => {
    it('uses a minimatch release outside GHSA-g3hv-75wg-m249 (>= 11.0.1)', () => {
        const node = packageLock.packages?.['node_modules/minimatch'];
        expect(node, 'minimatch must be present in the lockfile').toBeDefined();
        expect(atLeast(node.version, [11, 0, 1]), `minimatch ${node.version} is vulnerable`).toBe(true);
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
});
