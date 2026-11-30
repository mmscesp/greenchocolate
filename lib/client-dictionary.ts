import type { Dictionary } from '@/hooks/useLanguage';

/**
 * The locale layout passes a dictionary to the client `LanguageProvider`, which serialises it into
 * every page's HTML / RSC payload. The full dictionary is ~190 KB per locale, so the client only
 * receives what client components can read:
 *
 * - SERVER_ONLY_NAMESPACES are read exclusively by server components (via getDictionary).
 * - ROUTE_SCOPED_NAMESPACES are large and used by one area of the site only; those routes add them
 *   back with <DictionaryScope namespaces={[...]}> (components/i18n/DictionaryScope.tsx).
 *
 * Everything else (including any namespace added later) stays in the core client dictionary, so a
 * new client-side key never silently falls back to the raw key.
 */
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
  const excluded = new Set<string>([...SERVER_ONLY_NAMESPACES, ...ROUTE_SCOPED_NAMESPACES]);
  const keep = new Set(CORE_KEYS_FROM_SCOPED_NAMESPACES);
  const result: Dictionary = {};
  for (const [key, value] of Object.entries(dictionary)) {
    if (!excluded.has(namespaceOf(key)) || keep.has(key)) {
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
