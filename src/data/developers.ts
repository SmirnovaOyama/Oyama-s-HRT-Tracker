import everyoneAvatar from '../assets/everyone-avatar.webp';
import laozhongAvatar from '../assets/laozhong-avatar.webp';

interface DeveloperDetails {
    /** Shown instead of the login when set; required without a login. */
    name?: string;
    /** Bundled with the app, like the other Credits pictures. */
    avatar: string;
    role: string;
    /** A short introduction, in English like the rest of this page. */
    bio: string;
    /** What they look after, e.g. Frontend, Backend, Security. */
    focus?: string[];
    /** Languages they usually write. */
    languages?: string[];
    website?: { label: string; href: string };
}

/** `login` is the GitHub login, and the GitHub link at the bottom of the card. */
export type Developer = DeveloperDetails & ({ login: string } | { login?: undefined; name: string });

/**
 * The developer list on the Credits page. To add someone, append one object;
 * the row, the expandable card and the GitHub link are generated from it.
 * Leave a field out and its block is not rendered.
 *
 * The details here come from public GitHub profiles and repository history.
 * Anyone adding themselves should edit their own entry.
 */
export const DEVELOPERS: Developer[] = [
    {
        name: 'everyone on this planet',
        avatar: everyoneAvatar,
        role: 'Maintainer',
        bio: 'The one cannot be defeated',
    },
    {
        login: 'LaoZhong-Mihari',
        avatar: laozhongAvatar,
        role: 'Original author',
        bio: 'Created the original HRT-Recorder and the pharmacokinetic model this app builds on. Studies chemistry and biology.',
        focus: ['PK model', 'Swift', 'Research'],
        languages: ['Swift', 'TypeScript', 'Python'],
    },
];
