import type { Dictionary } from '@/hooks/useLanguage';

/**
 * The locale layout passes a dictionary to the client `LanguageProvider`, which serialises it into
 * every page's HTML / RSC payload. The full dictionary is ~190 KB per locale, so the client only
 * receives what client components can read:
 *
 * - CORE_CLIENT_NAMESPACES: what the shared chrome (navbar, footer, auth, consent, age gate...)
 *   reads. Only these ship on every page.
 * - Everything else a client component reads is added by its route with
 *   <DictionaryScope prefixes={ROUTE_DICTIONARY_PREFIXES.<segment>}> (components/i18n/DictionaryScope.tsx).
 * - SERVER_ONLY_NAMESPACES are read exclusively by server components (via getDictionary).
 *
 * lib/client-dictionary.test.ts walks the import graph of every route and fails when a client
 * module reads a namespace that neither the core nor that route's scope provides, so a new
 * client-side key can't silently render as its raw key.
 */
export const CORE_CLIENT_NAMESPACES = [
  'auth',
  'brand',
  'club_profile',
  'clubs',
  'common',
  'cookie_consent',
  'error',
  'footer',
  'form',
  'language_selector',
  'nav',
  'not_found',
  'profile',
  'trust',
  'user',
] as const;

/** Route segment (first folder under app/[lang]; `home` = app/[lang]/page.tsx) -> extra client namespaces. */
export const ROUTE_DICTIONARY_PREFIXES = {
  home: ['directory'],
  auth: ['auth_callback'],
  clubs: ['city', 'directory', 'safety'],
  contact: ['article', 'hero', 'safety'],
  // editorial.categories: article category labels (lib/article-taxonomy) rendered by ArticleContent.
  editorial: ['article', 'blog', 'directory', 'editorial.categories', 'expert_byline', 'hero', 'safety'],
  events: ['events', 'hero', 'safety'],
  mission: ['article', 'hero', 'safety'],
  profile: [
    'application_status',
    'bookings',
    'dashboard',
    'favorites',
    'member_passport',
    'notifications',
    'requests',
    'reviews',
    'safety',
    'settings',
  ],
  safety: ['hero', 'safety'],
  'safety-kit': ['hero'],
  spain: ['article', 'city', 'city_clubs', 'directory', 'events', 'filters', 'hero', 'spain'],
} as const satisfies Record<string, readonly string[]>;
export const SERVER_ONLY_NAMESPACES = [
  'about',
  'account',
  'city_club_detail',
  'city_guides',
  'club',
  'contact',
  'editorial',
  'event_detail',
  'help',
  'language',
  'legal',
  'legal_disclaimer',
  'mission',
  'seo',
  'tools',
] as const;

export const ROUTE_SCOPED_NAMESPACES = ['landing', 'admin', 'club_panel', 'club_dashboard', 'safety_kit'] as const;

/** Individual keys of route-scoped namespaces that shared chrome (navbar user menu) needs everywhere. */
const CORE_KEYS_FROM_SCOPED_NAMESPACES = ['admin.common.admin'];

const namespaceOf = (key: string): string => {
  const dot = key.indexOf('.');
  return dot === -1 ? key : key.slice(0, dot);
};

export function buildCoreClientDictionary(dictionary: Dictionary): Dictionary {
  const core = new Set<string>(CORE_CLIENT_NAMESPACES);
  const keep = new Set(CORE_KEYS_FROM_SCOPED_NAMESPACES);
  const result: Dictionary = {};
  for (const [key, value] of Object.entries(dictionary)) {
    if (core.has(namespaceOf(key)) || keep.has(key)) {
      result[key] = value;
    }
  }
  return result;
}

/** Entries whose key is one of `prefixes` or nested under it ('landing' -> 'landing.*'; 'landing.eligibility' -> 'landing.eligibility.*'). */
export function pickDictionaryPrefixes(dictionary: Dictionary, prefixes: readonly string[]): Dictionary {
  const result: Dictionary = {};
  for (const [key, value] of Object.entries(dictionary)) {
    if (prefixes.some((prefix) => key === prefix || key.startsWith(`${prefix}.`))) {
      result[key] = value;
    }
  }
  return result;
}
