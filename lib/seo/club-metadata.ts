import type { Locale } from '@/lib/i18n-config';

/**
 * CTR-oriented <title> / meta description templates for club profile pages.
 * Pure functions: callers pass in the photo count and facts they already have.
 */

export const CLUB_TITLE_MAX_LENGTH = 60;
export const CLUB_DESCRIPTION_MAX_LENGTH = 158;
/** Below this many real photos the title does not advertise a photo count. */
export const MIN_PHOTOS_FOR_TITLE = 3;

export interface LocaleContentLike {
  shortDescription?: string;
  description?: string;
  metaDescription?: string;
  faq?: Array<{ q: string; a: string }>;
}

export interface ClubTitleInput {
  name: string;
  cityName?: string | null;
  photoCount?: number;
}

export interface ClubDescriptionInput {
  name: string;
  cityName?: string | null;
  neighborhood?: string | null;
  metaDescription?: string | null;
  localizedContent?: unknown;
  googleRating?: number | null;
  googleReviewCount?: number | null;
}

function cleanName(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function buildBase(name: string, cityName?: string | null): string {
  const cleanCity = cityName?.trim() || 'Barcelona';
  const cleaned = cleanName(name);
  return cleaned.toLowerCase().includes(cleanCity.toLowerCase()) ? cleaned : `${cleaned} ${cleanCity}`;
}

function titleCandidates(lang: Locale, base: string, photoCount: number): string[] {
  const showPhotos = photoCount >= MIN_PHOTOS_FOR_TITLE;
  const n = photoCount;

  switch (lang) {
    case 'es':
      return [
        ...(showPhotos
          ? [`${base}: ${n} fotos, horarios y cómo hacerte socio`, `${base}: ${n} fotos y cómo hacerte socio`]
          : []),
        `${base}: horarios y cómo hacerte socio`,
        `${base}: cómo hacerte socio`,
        base,
      ];
    case 'fr':
      return [
        ...(showPhotos ? [`${base} : ${n} photos, horaires et adhésion`, `${base} : ${n} photos et adhésion`] : []),
        `${base} : horaires et adhésion`,
        `${base} : adhésion`,
        base,
      ];
    case 'de':
      return [
        ...(showPhotos
          ? [`${base}: ${n} Fotos, Öffnungszeiten & Mitgliedschaft`, `${base}: ${n} Fotos & Mitgliedschaft`]
          : []),
        `${base}: Öffnungszeiten & Mitgliedschaft`,
        `${base}: Mitgliedschaft`,
        base,
      ];
    case 'en':
    default:
      return [
        ...(showPhotos ? [`${base}: ${n} Photos, Hours & How to Join`, `${base}: ${n} Photos & How to Join`] : []),
        `${base}: Hours & How to Join`,
        `${base}: How to Join`,
        base,
      ];
  }
}

function truncateAtWord(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  const slice = value.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice).replace(/[\s,.:;–—-]+$/, '')}…`;
}

/** Returns the first template variant that fits in 60 characters. */
export function buildClubSeoTitle(lang: Locale, input: ClubTitleInput): string {
  const base = buildBase(input.name, input.cityName);
  const candidates = titleCandidates(lang, base, Math.max(0, Math.floor(input.photoCount ?? 0)));
  const fitting = candidates.find((candidate) => candidate.length <= CLUB_TITLE_MAX_LENGTH);
  return fitting ?? truncateAtWord(cleanName(input.name), CLUB_TITLE_MAX_LENGTH);
}

/** Reads `localizedContent[lang]` defensively (shape per the build brief schema contract). */
export function getLocalizedClubContent(localizedContent: unknown, lang: Locale): LocaleContentLike | null {
  if (!localizedContent || typeof localizedContent !== 'object' || Array.isArray(localizedContent)) {
    return null;
  }

  const entry = (localizedContent as Record<string, unknown>)[lang];
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return null;
  }

  return entry as LocaleContentLike;
}

function formatRating(rating: number): string {
  return (Math.round(rating * 10) / 10).toFixed(1);
}

function buildTemplateDescription(lang: Locale, input: ClubDescriptionInput): string {
  const name = cleanName(input.name);
  const city = input.cityName?.trim() || 'Barcelona';
  const neighborhood = input.neighborhood?.trim();
  const place = neighborhood && neighborhood.toLowerCase() !== city.toLowerCase() ? `${neighborhood}, ${city}` : city;
  const hasRating =
    typeof input.googleRating === 'number' &&
    input.googleRating > 0 &&
    typeof input.googleReviewCount === 'number' &&
    input.googleReviewCount > 0;
  const rating = hasRating ? formatRating(input.googleRating as number) : null;
  const count = hasRating ? input.googleReviewCount : null;

  switch (lang) {
    case 'es':
      return [
        `${name} es un club social cannábico en ${place}`,
        hasRating ? `, con ${rating}/5 en ${count} reseñas de Google.` : '.',
        ' Fotos, horarios y cómo hacerte socio.',
      ].join('');
    case 'fr':
      return [
        `${name} est un club social cannabique à ${place}`,
        hasRating ? `, noté ${rating}/5 sur ${count} avis Google.` : '.',
        ' Photos, horaires et adhésion.',
      ].join('');
    case 'de':
      return [
        `${name} ist ein Cannabis Social Club in ${place}`,
        hasRating ? ` mit ${rating}/5 aus ${count} Google-Bewertungen.` : '.',
        ' Fotos, Öffnungszeiten und Mitgliedschaft.',
      ].join('');
    case 'en':
    default:
      return [
        `${name} is a cannabis social club in ${place}`,
        hasRating ? `, rated ${rating}/5 from ${count} Google reviews.` : '.',
        ' See photos, opening hours and how to join.',
      ].join('');
  }
}

/**
 * Meta description priority:
 *   1. localizedContent[lang].metaDescription
 *   2. club.metaDescription (legacy, single-language)
 *   3. locale template from neighbourhood + Google rating facts.
 */
export function buildClubSeoDescription(lang: Locale, input: ClubDescriptionInput): string {
  const localized = getLocalizedClubContent(input.localizedContent, lang)?.metaDescription?.trim();
  const legacy = input.metaDescription?.trim();
  const chosen = localized || legacy || buildTemplateDescription(lang, input);
  return truncateAtWord(chosen.replace(/\s+/g, ' ').trim(), CLUB_DESCRIPTION_MAX_LENGTH);
}
