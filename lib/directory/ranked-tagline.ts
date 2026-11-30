import type { RankedClub } from '@/lib/directory/directory-data';
import { cleanCardTagline } from '@/lib/directory/card-tagline';
import { STATIC_RANKED_OVERRIDES } from '@/lib/directory/scm-score';
import type { Locale } from '@/lib/i18n-config';
import { getLocalizedClubContent } from '@/lib/seo/club-metadata';

/** One-line card tagline: static-override copy, else localized shortDescription, else the legacy column. */
export function getRankedTagline(
  club: Pick<RankedClub, 'slug' | 'staticOverride' | 'localizedContent' | 'shortDescription'>,
  lang: Locale
): string | null {
  if (club.staticOverride) {
    const override = STATIC_RANKED_OVERRIDES.find((entry) => entry.slug === club.slug);
    const text = override?.shortDescription[lang] ?? override?.shortDescription.en;
    if (text) return cleanCardTagline(text);
  }

  const localized =
    getLocalizedClubContent(club.localizedContent, lang) ?? getLocalizedClubContent(club.localizedContent, 'en');
  return cleanCardTagline(localized?.shortDescription?.trim() || club.shortDescription);
}
