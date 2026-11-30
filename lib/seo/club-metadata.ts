import type { Locale } from '@/lib/i18n-config';

/**
 * CTR-oriented <title> / meta description templates for club profile pages (SEO research 9.1).
 * Pure functions: callers pass in the photo count and the facts they already have; nothing here
 * invents a number. Titles stay <= 60 characters and descriptions <= 155 by falling back to
 * shorter variants before truncating.
 */

export const CLUB_TITLE_MAX_LENGTH = 60;
export const CLUB_DESCRIPTION_MAX_LENGTH = 155;
/** Below this many real photos the title does not advertise a photo count. */
export const MIN_PHOTOS_FOR_TITLE = 5;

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
  /** The page shows a Google rating + review count ("Reviews" is only promised when true). */
  hasReviews?: boolean;
  /** The page shows opening hours. Defaults to true (legacy behaviour). */
  hasHours?: boolean;
}

export interface ClubDescriptionInput {
  name: string;
  cityName?: string | null;
  neighborhood?: string | null;
  /** Kept for callers; the fact template below is now always used (research 9.1). */
  metaDescription?: string | null;
  localizedContent?: unknown;
  googleRating?: number | null;
  googleReviewCount?: number | null;
  /** Shown as "Checked {Mon YYYY}" (Club.publicDataReviewedAt). */
  checkedAt?: Date | string | null;
  /** The page shows opening hours. */
  hasHours?: boolean;
}

function cleanName(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function buildBase(name: string, cityName?: string | null): string {
  const cleanCity = cityName?.trim() || 'Barcelona';
  const cleaned = cleanName(name);
  return cleaned.toLowerCase().includes(cleanCity.toLowerCase()) ? cleaned : `${cleaned} ${cleanCity}`;
}

interface TitleFacts {
  photos: number | null;
  reviews: boolean;
  hours: boolean;
}

function titleCandidates(lang: Locale, base: string, facts: TitleFacts): string[] {
  const { photos: n, reviews, hours } = facts;
  const list: Array<string | false> = [];

  switch (lang) {
    case 'es':
      if (reviews) {
        list.push(
          n !== null && `${base}: Reseñas, ${n} Fotos y Cómo Hacerse Socio`,
          n !== null && `${base}: Reseñas, Fotos y Cómo Hacerse Socio`,
          hours && `${base}: Reseñas, Horarios y Cómo Hacerse Socio`,
          `${base}: Reseñas y Cómo Hacerse Socio`
        );
      } else {
        // Legacy wording (no rating on the page), e.g. Club 311's verified profile.
        list.push(
          n !== null && hours && `${base}: ${n} fotos, horarios y cómo hacerte socio`,
          n !== null && `${base}: ${n} fotos y cómo hacerte socio`,
          hours && `${base}: horarios y cómo hacerte socio`
        );
      }
      list.push(`${base}: Cómo Hacerse Socio`, base);
      break;
    case 'fr':
      if (reviews) {
        list.push(
          n !== null && `${base} : ${n} photos, avis et adhésion`,
          hours && `${base} : avis, horaires et adhésion`,
          `${base} : avis et adhésion`
        );
      } else {
        list.push(
          n !== null && hours && `${base} : ${n} photos, horaires et adhésion`,
          n !== null && `${base} : ${n} photos et adhésion`,
          hours && `${base} : horaires et adhésion`
        );
      }
      list.push(`${base} : adhésion`, base);
      break;
    case 'de':
      if (reviews) {
        list.push(
          n !== null && `${base}: ${n} Fotos, Bewertungen & Mitgliedschaft`,
          hours && `${base}: Bewertungen, Öffnungszeiten & Mitgliedschaft`,
          `${base}: Bewertungen & Mitgliedschaft`
        );
      } else {
        list.push(
          n !== null && hours && `${base}: ${n} Fotos, Öffnungszeiten & Mitgliedschaft`,
          n !== null && `${base}: ${n} Fotos & Mitgliedschaft`,
          hours && `${base}: Öffnungszeiten & Mitgliedschaft`
        );
      }
      list.push(`${base}: Mitgliedschaft`, base);
      break;
    case 'en':
    default:
      if (reviews) {
        list.push(
          n !== null && `${base}: ${n} Photos, Reviews & How to Join`,
          n !== null && `${base}: ${n} Photos & How to Join`,
          hours && `${base}: Reviews, Hours & Membership`,
          `${base}: Reviews & How to Join`
        );
      } else {
        list.push(
          n !== null && hours && `${base}: ${n} Photos, Hours & How to Join`,
          n !== null && `${base}: ${n} Photos & How to Join`,
          hours && `${base}: Hours & How to Join`
        );
      }
      list.push(`${base}: How to Join`, base);
      break;
  }

  return list.filter((candidate): candidate is string => Boolean(candidate));
}

export function truncateAtWord(value: string, maxLength: number): string {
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
  const photoCount = Math.max(0, Math.floor(input.photoCount ?? 0));
  const candidates = titleCandidates(lang, base, {
    photos: photoCount >= MIN_PHOTOS_FOR_TITLE ? photoCount : null,
    reviews: input.hasReviews === true,
    hours: input.hasHours !== false,
  });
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

const INTL_LOCALE: Record<Locale, string> = { en: 'en-GB', es: 'es-ES', fr: 'fr-FR', de: 'de-DE' };

/** "Nov 2026" / "nov 2026" / "Nov. 2026" (Europe/Madrid). */
export function formatCheckedMonth(value: Date | string | null | undefined, lang: Locale): string | null {
  if (!value) return null;
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(INTL_LOCALE[lang] ?? 'en-GB', { month: 'short', year: 'numeric', timeZone: 'Europe/Madrid' }).format(date);
}

function formatRatingValue(rating: number, lang: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALE[lang] ?? 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
    Math.round(rating * 10) / 10
  );
}

interface DescriptionParts {
  intro: string;
  /** Used when the full sentence does not fit (long club or neighbourhood names). */
  introShort: string;
  rating: string;
  /** Ordered from longest to shortest; the empty string is the last resort. */
  join: string[];
  checked: string;
}

function descriptionParts(lang: Locale, input: ClubDescriptionInput): DescriptionParts {
  const name = cleanName(input.name);
  const city = input.cityName?.trim() || 'Barcelona';
  const neighborhood = input.neighborhood?.trim();
  const place = neighborhood && neighborhood.toLowerCase() !== city.toLowerCase() ? `${neighborhood}, ${city}` : city;
  const hasRating =
    typeof input.googleRating === 'number' &&
    input.googleRating > 0 &&
    typeof input.googleReviewCount === 'number' &&
    input.googleReviewCount > 0;
  const rating = hasRating ? formatRatingValue(input.googleRating as number, lang) : '';
  const count = hasRating ? new Intl.NumberFormat(INTL_LOCALE[lang] ?? 'en-GB').format(input.googleReviewCount as number) : '';
  const month = formatCheckedMonth(input.checkedAt, lang);
  const hours = input.hasHours === true;

  switch (lang) {
    case 'es':
      return {
        intro: `${name}, club social cannábico privado en ${place}.`,
        introShort: `${name}, club cannábico en ${place}.`,
        rating: hasRating ? ` Valoración ${rating}/5 en Google (${count} reseñas).` : '',
        join: [
          ` Requisitos de socio, cómo entrar${hours ? ', horario' : ''} y mapa.`,
          ' Cómo hacerse socio.',
          '',
        ],
        checked: month ? ` Revisado en ${month}.` : '',
      };
    case 'fr':
      return {
        intro: `${name}, club social cannabique privé à ${place}.`,
        introShort: `${name}, club de cannabis à ${place}.`,
        rating: hasRating ? ` Noté ${rating}/5 sur Google (${count} avis).` : '',
        join: [` Adhésion, conditions${hours ? ', horaires' : ''} et plan.`, ' Comment devenir membre.', ''],
        checked: month ? ` Vérifié en ${month}.` : '',
      };
    case 'de':
      return {
        intro: `${name}: privater Cannabis Social Club in ${place}.`,
        introShort: `${name}: Cannabis Club in ${place}.`,
        rating: hasRating ? ` Google-Bewertung ${rating}/5 (${count} Bewertungen).` : '',
        join: [` Mitgliedschaft, Voraussetzungen${hours ? ', Öffnungszeiten' : ''} und Karte.`, ' So wirst du Mitglied.', ''],
        checked: month ? ` Geprüft ${month}.` : '',
      };
    case 'en':
    default:
      return {
        intro: `${name}, a private cannabis social club in ${place}.`,
        introShort: `${name}, cannabis club in ${place}.`,
        rating: hasRating ? ` Rated ${rating}/5 on Google (${count} reviews).` : '',
        join: [` Membership rules, how to join${hours ? ', hours' : ''} and map.`, ' How to join.', ''],
        checked: month ? ` Checked ${month}.` : '',
      };
  }
}

/**
 * Meta description (research 9.1): neighbourhood + Google rating/count as text + how to join +
 * "Checked {Mon YYYY}". Shorter "join" phrasings are tried before anything is truncated, so the
 * rating and the checked date survive on long club names.
 */
export function buildClubSeoDescription(lang: Locale, input: ClubDescriptionInput): string {
  const parts = descriptionParts(lang, input);
  for (const intro of [parts.intro, parts.introShort]) {
    for (const join of parts.join) {
      const candidate = `${intro}${parts.rating}${join}${parts.checked}`.replace(/\s+/g, ' ').trim();
      if (candidate.length <= CLUB_DESCRIPTION_MAX_LENGTH) {
        return candidate;
      }
    }
  }
  return truncateAtWord(`${parts.introShort}${parts.rating}${parts.checked}`.replace(/\s+/g, ' ').trim(), CLUB_DESCRIPTION_MAX_LENGTH);
}
