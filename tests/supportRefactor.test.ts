import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const gone = [
    'src/shared/communityVote.ts',
    'src/utils/communityVote.ts',
    'src/server/communityVoteServer.ts',
    'tests/communityVote.test.ts',
    'tests/voteErrorOrder.test.ts',
];

describe('community vote removal', () => {
    it('removes the vote backend files', () => {
        for (const file of gone) expect(existsSync(file)).toBe(false);
    });

    it('removes vote references from runtime routes', () => {
        for (const file of [
            'src/server/worker.ts',
            'src/server/routes/public.ts',
            'src/server/routes/admin.ts',
            'src/server/routes/userProfile.ts',
        ]) {
            const src = readFileSync(file, 'utf8');
            expect(src).not.toMatch(/communityVote|community_vote|ensureCommunityVoteSchema|\/api\/vote/);
        }
    });
});
