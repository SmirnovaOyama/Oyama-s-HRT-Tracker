/**
 * The hosted site is no longer available, a fact read by both the page and the
 * Worker. Visitors get one page (src/pages/SiteClosed.tsx) for downloading
 * everything they have recorded, and the API answers only what that page needs.
 *
 * To open the site again, set CLOSED to false and deploy.
 */
const CLOSED = true;

/**
 * Only the hosted site and its pull request previews close. Self-hosted copies,
 * the desktop app and local development run the same code on other hosts, and
 * go on working.
 */
const HOSTED = /^(?:hrt\.mahiro\.uk|(?:[a-z0-9-]+-)?hrt-tracker\.oyamasmirnona\.workers\.dev)$/i;

export const isSiteClosed = (hostname: string, closed: boolean = CLOSED): boolean => closed && HOSTED.test(hostname);

/** Method and path of every API call still answered while the site is closed. */
const OPEN_ROUTES: readonly [method: string, path: RegExp][] = [
    // Signing in, to reach a cloud backup, and signing out again.
    ['POST', /^\/api\/login$/],
    ['POST', /^\/api\/auth\/passkey-(?:options|verify)$/],
    ['DELETE', /^\/api\/user\/sessions\/[^/]+$/],
    // Reading cloud backups, never writing them.
    ['GET', /^\/api\/content(?:\/[^/]+)?$/],
    // Signing out also takes this device's dose reminders off the server.
    ['DELETE', /^\/api\/reminders$/],
    // The payment processor reports donations already made.
    ['POST', /^\/api\/donation\/webhook$/],
];

export const isOpenWhileClosed = (method: string, pathname: string): boolean =>
    OPEN_ROUTES.some(([m, path]) => m === method && path.test(pathname));
