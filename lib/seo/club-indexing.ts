import type { Locale } from '@/lib/i18n-config';
import { isVerifiedClubStatus } from '@/lib/club-verification';

/**
 * Single source of truth for club-page indexability (build brief, "Decisions").
 *
 * A club page is indexable when:
 *   isActive && verificationStatus != INACTIVE &&
 *   (seoIndexable || isVerified || verificationStatus in [SCM_VERIFIED, FEATURED])
 *
 * …and only in the indexed club locales (en, es). fr/de club pages are noindex,follow,
 * excluded from the sitemap, and not listed in hreflang alternates.
 */

/** Locales whose club pages may be indexed (and appear in hreflang / sitemap). */
export const INDEXED_CLUB_LOCALES = ['en', 'es'] as const satisfies readonly Locale[];

/** Locales for the ranked "best cannabis clubs" page. */
export const INDEXED_RANKED_PAGE_LOCALES = ['en', 'es', 'de'] as const satisfies readonly Locale[];

/** Path (without locale) of the ranked Barcelona page. */
export const BARCELONA_RANKED_PAGE_PATH = '/spain/barcelona/best-cannabis-clubs';

export interface ClubIndexingInput {
  isActive?: boolean | null;
  isVerified?: boolean | null;
  verificationStatus?: string | null;
  seoIndexable?: boolean | null;
}

/**
 * Reads `seoIndexable` defensively from any club-like record (works even if a caller's
 * type or an older Prisma client does not declare the field yet).
 */
export function readSeoIndexable(record: unknown): boolean {
  if (!record || typeof record !== 'object') {
    return false;
  }

  return (record as { seoIndexable?: unknown }).seoIndexable === true;
}

/** Locale-independent rule: may this club have an indexable page at all? */
export function isClubIndexable(club: ClubIndexingInput): boolean {
  // `isActive` is treated as true when absent: public queries already filter on it.
  if (club.isActive === false) {
    return false;
  }

  if (club.verificationStatus === 'INACTIVE') {
    return false;
  }

  return club.seoIndexable === true || club.isVerified === true || isVerifiedClubStatus(club.verificationStatus);
}

export function isIndexedClubLocale(lang: string): lang is (typeof INDEXED_CLUB_LOCALES)[number] {
  return (INDEXED_CLUB_LOCALES as readonly string[]).includes(lang);
}

/** Locale-aware rule used by club page metadata. */
export function isClubPageIndexable(club: ClubIndexingInput, lang: string): boolean {
  return isIndexedClubLocale(lang) && isClubIndexable(club);
}

/** Locales a club should be listed under in the sitemap (empty when not indexable). */
export function getClubSitemapLocales(club: ClubIndexingInput): Locale[] {
  return isClubIndexable(club) ? [...INDEXED_CLUB_LOCALES] : [];
}
