import type { Locale } from '@/lib/i18n-config';

/** Size of the published SCM Barcelona index ("#N of 50"). */
export const SCM_INDEX_SIZE = 50;
export const SCM_SCORE_MAX = 100;

export type ScmScoreCategory = 'google' | 'reputation' | 'facilities' | 'community' | 'access';

export type ScmScoreBreakdown = Record<ScmScoreCategory, number>;

/** Category order + maximum points (build brief schema contract: 40/25/15/10/10). */
export const SCM_SCORE_CATEGORIES: ReadonlyArray<{ key: ScmScoreCategory; max: number }> = [
  { key: 'google', max: 40 },
  { key: 'reputation', max: 25 },
  { key: 'facilities', max: 15 },
  { key: 'community', max: 10 },
  { key: 'access', max: 10 },
];

/** Reads `scmScoreBreakdown` JSON defensively; returns null unless every category is a finite number. */
export function parseScmScoreBreakdown(value: unknown): ScmScoreBreakdown | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const result = {} as ScmScoreBreakdown;
  for (const { key, max } of SCM_SCORE_CATEGORIES) {
    const raw = record[key];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      return null;
    }
    result[key] = Math.min(max, Math.max(0, raw));
  }
  return result;
}

/**
 * Read-only ranked entries for clubs whose DB row must not be touched (Club 311 is the
 * gold-standard verified profile; its SSD folder 32_weed_club_311 was skipped by the importer).
 * Values from D:\Barcelona_Cannabis_Clubs\32_weed_club_311\metadata.json (checked 2026-11-29).
 */
export interface StaticRankedOverride {
  slug: string;
  rank: number;
  score: number;
  breakdown: ScmScoreBreakdown;
  googleRating: number;
  googleReviewCount: number;
  checkedOn: string;
  shortDescription: Partial<Record<Locale, string>>;
}

export const STATIC_RANKED_OVERRIDES: readonly StaticRankedOverride[] = [
  {
    slug: 'club-311-barcelona',
    // Owner rule: the SCM Verified profile is always pinned first; everyone else is renumbered from 2.
    rank: 1,
    score: 74,
    breakdown: { google: 32, reputation: 14, facilities: 12, community: 8, access: 8 },
    googleRating: 4.9,
    googleReviewCount: 604,
    checkedOn: '2026-11-29',
    shortDescription: {
      en: 'Indoor-only, members-only club near the Sagrada Família with private lounges and member events. SCM Verified Profile.',
      es: 'Club solo para socios, de interior, cerca de la Sagrada Família, con salones privados y eventos para socios. Perfil verificado por SCM.',
      de: 'Reiner Indoor-Mitgliederclub nahe der Sagrada Família mit privaten Lounges und Mitglieder-Events. Von SCM verifiziertes Profil.',
      fr: 'Club réservé aux membres, en intérieur, près de la Sagrada Família, avec salons privés et événements pour les membres. Profil vérifié par SCM.',
    },
  },
];

/** "es" -> "Spanish" / "Español" etc. Unknown codes are returned upper-cased. */
export function formatLanguageName(code: string, locale: Locale): string {
  const normalized = code.trim().toLowerCase();
  if (!normalized) return '';
  try {
    const name = new Intl.DisplayNames([locale], { type: 'language' }).of(normalized);
    if (name && name.toLowerCase() !== normalized) {
      return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
    }
  } catch {
    // fall through
  }
  return normalized.toUpperCase();
}

export interface FaqItem {
  q: string;
  a: string;
}

/** Keeps only well-formed, non-empty Q&A pairs. */
export function sanitizeFaq(value: unknown): FaqItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is FaqItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as FaqItem).q === 'string' &&
        typeof (item as FaqItem).a === 'string'
    )
    .map((item) => ({ q: item.q.trim(), a: item.a.trim() }))
    .filter((item) => item.q.length > 0 && item.a.length > 0);
}

/** FAQPage JSON-LD; text must match the visible FAQ exactly. */
export function buildFaqPageJsonLd(faq: FaqItem[]): Record<string, unknown> | null {
  if (faq.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

/** ItemList JSON-LD where ListItem.position is the club's SCM rank. */
export function buildRankedItemListJsonLd(
  name: string,
  items: Array<{ rank: number; name: string; url: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: items.length,
    itemListElement: items.map((item) => ({
      '@type': 'ListItem',
      position: item.rank,
      name: item.name,
      url: item.url,
    })),
  };
}
