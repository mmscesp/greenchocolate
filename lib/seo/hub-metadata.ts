import type { Locale } from '@/lib/i18n-config';
import { formatCheckedMonth, truncateAtWord } from '@/lib/seo/club-metadata';

/**
 * <title> / meta description templates for landmark hubs, neighbourhood hubs and the hub index.
 * Pure: counts and dates come from the caller's data. Titles <= 60, descriptions <= 155.
 */

export const HUB_TITLE_MAX_LENGTH = 60;
export const HUB_DESCRIPTION_MAX_LENGTH = 155;

function firstFitting(candidates: string[], max: number): string {
  return candidates.find((candidate) => candidate.length <= max) ?? truncateAtWord(candidates[candidates.length - 1], max);
}

function capitalizeFirst(value: string): string {
  return value.charAt(0).toLocaleUpperCase() + value.slice(1);
}

/** "near La Rambla" -> "Near La Rambla" (EN title case only). */
function titleCasePhrase(lang: Locale, phrase: string): string {
  return lang === 'en' ? capitalizeFirst(phrase) : phrase;
}

export interface LandmarkHubMetaInput {
  /** "near Sagrada Família" / "cerca de la Sagrada Família" (lib/directory/hubs LANDMARK_HUBS.near). */
  near: string;
  /** Plain landmark label for the description ("Sagrada Família"). */
  landmarkName: string;
  count: number;
  year: number;
  checkedAt?: string | Date | null;
}

export function buildLandmarkHubTitle(lang: Locale, input: LandmarkHubMetaInput): string {
  const near = titleCasePhrase(lang, input.near);
  const y = input.year;
  switch (lang) {
    case 'es':
      return firstFitting(
        [
          `Clubs Cannábicos ${near} (${y}): Mapa y Distancias`,
          `Clubs Cannábicos ${near} (${y}): Mapa`,
          `Clubs Cannábicos ${near} (${y})`,
          `Clubs Cannábicos ${near}`,
        ],
        HUB_TITLE_MAX_LENGTH
      );
    case 'de':
      return firstFitting(
        [`Cannabis Clubs ${near} (${y}): Karte & Gehzeiten`, `Cannabis Clubs ${near} (${y}): Karte`, `Cannabis Clubs ${near} (${y})`, `Cannabis Clubs ${near}`],
        HUB_TITLE_MAX_LENGTH
      );
    case 'fr':
      return firstFitting(
        [`Clubs de cannabis ${near} (${y}) : carte et temps à pied`, `Clubs de cannabis ${near} (${y}) : carte`, `Clubs de cannabis ${near} (${y})`, `Clubs de cannabis ${near}`],
        HUB_TITLE_MAX_LENGTH
      );
    case 'en':
    default:
      return firstFitting(
        [
          `Cannabis Clubs ${near} (${y}): Map & Walking Times`,
          `Cannabis Clubs ${near} (${y}): Walking Map`,
          `Cannabis Clubs ${near} (${y})`,
          `Cannabis Clubs ${near}`,
        ],
        HUB_TITLE_MAX_LENGTH
      );
  }
}

export function buildLandmarkHubDescription(lang: Locale, input: LandmarkHubMetaInput): string {
  const { count: n, landmarkName: name } = input;
  const month = formatCheckedMonth(input.checkedAt, lang);
  const variants: string[] = (() => {
    switch (lang) {
      case 'es':
        return [
          `${n} clubs cannábicos a menos de 1 km de ${name}, Barcelona, ordenados por distancia a pie. Mapa, SCM Score, valoraciones de Google y cómo hacerse socio.`,
          `${n} clubs cannábicos a menos de 1 km de ${name}, Barcelona, por distancia a pie: mapa, valoraciones y cómo hacerse socio.`,
        ];
      case 'de':
        return [
          `${n} Cannabis Social Clubs im Umkreis von 1 km um ${name}, Barcelona, nach Gehzeit sortiert. Karte, SCM Score, Google-Bewertungen und Mitgliedschaft.`,
          `${n} Cannabis Clubs bis 1 km um ${name}, Barcelona, nach Gehzeit: Karte, Bewertungen und Mitgliedschaft.`,
        ];
      case 'fr':
        return [
          `${n} clubs de cannabis à moins de 1 km de ${name}, Barcelone, triés par temps de marche. Carte, SCM Score, avis Google et adhésion.`,
          `${n} clubs de cannabis à moins de 1 km de ${name}, Barcelone : carte, avis et adhésion.`,
        ];
      case 'en':
      default:
        return [
          `${n} cannabis clubs within 1 km of ${name}, Barcelona, sorted by walking time. Map, SCM Score, Google ratings and how to join.`,
          `${n} cannabis clubs within 1 km of ${name}, Barcelona, by walking time: map, ratings and how to join.`,
        ];
    }
  })();
  return withChecked(lang, variants, month);
}

export interface AreaHubMetaInput {
  /** "in El Raval" / "en el Raval" (lib/directory/hubs AREA_HUBS.inPhrase). */
  inPhrase: string;
  count: number;
  year: number;
  checkedAt?: string | Date | null;
}

export function buildAreaHubTitle(lang: Locale, input: AreaHubMetaInput): string {
  const where = input.inPhrase;
  const { count: n, year: y } = input;
  switch (lang) {
    case 'es':
      return firstFitting(
        [
          `Clubs Cannábicos ${where}, Barcelona (${n} clubs, ${y})`,
          `Clubs Cannábicos ${where}, Barcelona (${n} clubs)`,
          `Clubs Cannábicos ${where} (${n} clubs, ${y})`,
          `Clubs Cannábicos ${where}, Barcelona`,
          `Clubs Cannábicos ${where}`,
        ],
        HUB_TITLE_MAX_LENGTH
      );
    case 'de':
      return firstFitting(
        [
          `Cannabis Clubs ${where}, Barcelona (${n} Clubs, ${y})`,
          `Cannabis Clubs ${where}, Barcelona (${n} Clubs)`,
          `Cannabis Clubs ${where} (${n} Clubs, ${y})`,
          `Cannabis Clubs ${where}, Barcelona`,
          `Cannabis Clubs ${where}`,
        ],
        HUB_TITLE_MAX_LENGTH
      );
    case 'fr':
      return firstFitting(
        [
          `Clubs de cannabis ${where}, Barcelone (${n} clubs, ${y})`,
          `Clubs de cannabis ${where}, Barcelone (${n} clubs)`,
          `Clubs de cannabis ${where} (${n} clubs, ${y})`,
          `Clubs de cannabis ${where}`,
        ],
        HUB_TITLE_MAX_LENGTH
      );
    case 'en':
    default:
      return firstFitting(
        [
          `Cannabis Clubs ${where}, Barcelona (${n} Clubs, ${y})`,
          `Cannabis Clubs ${where}, Barcelona (${n} Clubs)`,
          `Cannabis Clubs ${where} (${n} Clubs, ${y})`,
          `Cannabis Clubs ${where}, Barcelona`,
          `Cannabis Clubs ${where}`,
        ],
        HUB_TITLE_MAX_LENGTH
      );
  }
}

export function buildAreaHubDescription(lang: Locale, input: AreaHubMetaInput): string {
  const { count: n, inPhrase: where } = input;
  const month = formatCheckedMonth(input.checkedAt, lang);
  const variants: string[] = (() => {
    switch (lang) {
      case 'es':
        return [
          `${n} clubs cannábicos ${where}, Barcelona, en un mapa: SCM Score, valoraciones de Google, metro más cercano y cómo hacerse socio.`,
          `${n} clubs cannábicos ${where}, Barcelona: mapa, valoraciones y cómo hacerse socio.`,
        ];
      case 'de':
        return [
          `${n} Cannabis Social Clubs ${where}, Barcelona, auf einer Karte: SCM Score, Google-Bewertungen, nächste Metro und Mitgliedschaft.`,
          `${n} Cannabis Clubs ${where}, Barcelona: Karte, Bewertungen und Mitgliedschaft.`,
        ];
      case 'fr':
        return [
          `${n} clubs de cannabis ${where}, Barcelone, sur une carte : SCM Score, avis Google, métro le plus proche et adhésion.`,
          `${n} clubs de cannabis ${where}, Barcelone : carte, avis et adhésion.`,
        ];
      case 'en':
      default:
        return [
          `${n} cannabis social clubs ${where}, Barcelona, on one map: SCM Score, Google ratings, nearest metro and how to join.`,
          `${n} cannabis clubs ${where}, Barcelona: map, ratings and how to join.`,
        ];
    }
  })();
  return withChecked(lang, variants, month);
}

function withChecked(lang: Locale, variants: string[], month: string | null): string {
  const checked = month
    ? lang === 'es'
      ? ` Revisado en ${month}.`
      : lang === 'de'
        ? ` Geprüft ${month}.`
        : lang === 'fr'
          ? ` Vérifié en ${month}.`
          : ` Checked ${month}.`
    : '';
  for (const variant of variants) {
    const candidate = `${variant}${checked}`;
    if (candidate.length <= HUB_DESCRIPTION_MAX_LENGTH) return candidate;
  }
  return truncateAtWord(variants[variants.length - 1], HUB_DESCRIPTION_MAX_LENGTH);
}

/** Latest "checked" timestamp among the listed clubs (null when none is known). */
export function latestCheckedAt(values: Array<string | null | undefined>): string | null {
  let latest: number | null = null;
  for (const value of values) {
    if (!value) continue;
    const time = new Date(value).getTime();
    if (!Number.isNaN(time) && (latest === null || time > latest)) latest = time;
  }
  return latest === null ? null : new Date(latest).toISOString();
}
