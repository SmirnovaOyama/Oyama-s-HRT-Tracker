import { describe, expect, it } from 'vitest';
import { DEVELOPERS } from '../src/data/developers';

describe('Credits developer list', () => {
    it('has one entry per person', () => {
        const names = DEVELOPERS.map(developer => developer.login ?? developer.name);
        expect(new Set(names).size).toBe(names.length);
    });

    it('gives every developer a login or a name, a role and an introduction', () => {
        for (const developer of DEVELOPERS) {
            if (developer.login === undefined) expect(developer.name.trim()).not.toBe('');
            else expect(developer.login).toMatch(/^[A-Za-z0-9-]+$/);
            expect(developer.role.trim()).not.toBe('');
            expect(developer.bio.trim()).not.toBe('');
            expect(developer.avatar).toBeTruthy();
        }
    });

    it('does not carry personal payment details', () => {
        for (const developer of DEVELOPERS) {
            expect('donations' in developer).toBe(false);
        }
    });
});
