export const LIVE_CITY_SLUG = 'barcelona';
export const CANONICAL_DIRECTORY_PATH = '/spain/barcelona/clubs';
/** The live city's old landing page; it permanently redirects to the directory. */
export const REDIRECTED_CITY_PATH = `/spain/${LIVE_CITY_SLUG}`;

/**
 * Where links to a city should point. The live city has a directory, so its old `/spain/<city>`
 * page 308s there; other cities keep their own (coming-soon) page.
 */
export function getCityLandingPath(citySlug: string): string {
  const slug = citySlug.toLowerCase();
  return slug === LIVE_CITY_SLUG ? CANONICAL_DIRECTORY_PATH : `/spain/${slug}`;
}

export interface SeoIndexPolicy {
  index: boolean;
  follow: boolean;
}

const INDEX_FOLLOW: SeoIndexPolicy = { index: true, follow: true };
const NOINDEX_FOLLOW: SeoIndexPolicy = { index: false, follow: true };
const NOINDEX_NOFOLLOW: SeoIndexPolicy = { index: false, follow: false };

const privateRoutePrefixes = [
  '/account',
  '/auth',
  '/forgot-password',
  '/resend-confirmation',
  '/reset-password',
  '/profile',
  '/admin',
  '/club-panel',
  '/dashboard',
];

const noindexFollowPrefixes = ['/events', '/learn', '/safety'];

export function normalizeSeoPath(path: string): string {
  if (!path || path === '/') {
    return '/';
  }

  const withoutLocale = path.replace(/^\/(es|en|fr|de)(?=\/|$)/, '') || '/';
  return withoutLocale.endsWith('/') && withoutLocale !== '/' ? withoutLocale.slice(0, -1) : withoutLocale;
}

export function isCanonicalDirectoryPath(path: string): boolean {
  return normalizeSeoPath(path) === CANONICAL_DIRECTORY_PATH;
}

export function getCityIndexPolicy(citySlug: string): SeoIndexPolicy {
  return citySlug.toLowerCase() === LIVE_CITY_SLUG ? INDEX_FOLLOW : NOINDEX_FOLLOW;
}

export function getRouteIndexPolicy(path: string): SeoIndexPolicy {
  const normalized = normalizeSeoPath(path);

  if (privateRoutePrefixes.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    return NOINDEX_NOFOLLOW;
  }

  if (noindexFollowPrefixes.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    return NOINDEX_FOLLOW;
  }

  const cityMatch = normalized.match(/^\/spain\/([^/]+)(?:\/|$)/);
  if (cityMatch) {
    return getCityIndexPolicy(cityMatch[1]);
  }

  return INDEX_FOLLOW;
}

export function shouldIncludeInSitemap(path: string): boolean {
  const normalized = normalizeSeoPath(path);
  const policy = getRouteIndexPolicy(normalized);

  if (!policy.index) {
    return false;
  }

  // Redirect sources never go in the sitemap.
  if (normalized === '/clubs' || normalized === REDIRECTED_CITY_PATH) {
    return false;
  }

  return true;
}
