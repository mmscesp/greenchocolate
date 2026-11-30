import type { GeoCoordinate } from '@/lib/club-map';
import type { Locale } from '@/lib/i18n-config';
import { BARCELONA_LANDMARKS, type BarcelonaLandmark } from '@/lib/geo/barcelona-landmarks';
import { estimateWalkingMinutes, haversineMeters } from '@/lib/geo/distance';

/**
 * Landmark + neighbourhood hub definitions and the pure selection rules behind them
 * (SEO build brief, items 2, 3 and 6). No I/O: pages pass in the club list from
 * `lib/directory/hub-data.ts`, so the same rules drive pages, sitemap and internal links.
 */

export const HUB_CITY_SLUG = 'barcelona';
/** A hub page exists only when at least this many clubs qualify (thin pages 404). */
export const HUB_MIN_CLUBS = 3;
/** Landmark hubs list clubs within this straight-line distance of the landmark. */
export const LANDMARK_HUB_RADIUS_METERS = 1000;
/** Hubs are indexed (and listed in hreflang / sitemap) in these locales; fr renders noindex,follow. */
export const INDEXED_HUB_LOCALES = ['en', 'es', 'de'] as const satisfies readonly Locale[];
/** The how-to-join guide is written natively in all four site locales. */
export const INDEXED_GUIDE_LOCALES = ['en', 'es', 'de', 'fr'] as const satisfies readonly Locale[];
export const HOW_TO_JOIN_GUIDE_SLUG = 'how-to-join-a-cannabis-club';

export function isIndexedHubLocale(lang: string): boolean {
  return (INDEXED_HUB_LOCALES as readonly string[]).includes(lang);
}

export function landmarkHubPath(slug: string, citySlug = HUB_CITY_SLUG): string {
  return `/spain/${citySlug}/near/${slug}`;
}
export function landmarkHubIndexPath(citySlug = HUB_CITY_SLUG): string {
  return `/spain/${citySlug}/near`;
}
export function areaHubPath(slug: string, citySlug = HUB_CITY_SLUG): string {
  return `/spain/${citySlug}/clubs/${slug}`;
}
export function howToJoinGuidePath(citySlug = HUB_CITY_SLUG): string {
  return `/spain/${citySlug}/guides/${HOW_TO_JOIN_GUIDE_SLUG}`;
}

/* ------------------------------------------------------------------------------------------------
 * Config
 * ---------------------------------------------------------------------------------------------- */

type LocaleText = Record<Locale, string>;

export interface LandmarkHubConfig {
  /** URL slug (search-friendly; may differ from the landmark id). */
  slug: string;
  landmarkId: string;
  /** Short label for chips and breadcrumbs. */
  name: LocaleText;
  /** Prepositional phrase used in H1/title/answer: "near Sagrada Família", "cerca de la Sagrada Família". */
  near: LocaleText;
}

const same = (value: string): LocaleText => ({ en: value, es: value, de: value, fr: value });

export const LANDMARK_HUBS: readonly LandmarkHubConfig[] = [
  {
    slug: 'sagrada-familia',
    landmarkId: 'sagrada-familia',
    name: same('Sagrada Família'),
    near: { en: 'near Sagrada Família', es: 'cerca de la Sagrada Família', de: 'nahe der Sagrada Família', fr: 'près de la Sagrada Família' },
  },
  {
    slug: 'las-ramblas',
    landmarkId: 'la-rambla',
    name: same('La Rambla'),
    near: { en: 'near La Rambla', es: 'cerca de La Rambla', de: 'nahe La Rambla', fr: 'près de La Rambla' },
  },
  {
    slug: 'placa-catalunya',
    landmarkId: 'placa-catalunya',
    name: same('Plaça de Catalunya'),
    near: { en: 'near Plaça de Catalunya', es: 'cerca de Plaça de Catalunya', de: 'nahe Plaça de Catalunya', fr: 'près de la Plaça de Catalunya' },
  },
  {
    slug: 'passeig-de-gracia',
    landmarkId: 'casa-batllo',
    name: same('Passeig de Gràcia'),
    near: { en: 'near Passeig de Gràcia', es: 'cerca de Passeig de Gràcia', de: 'nahe Passeig de Gràcia', fr: 'près du Passeig de Gràcia' },
  },
  {
    slug: 'barcelona-cathedral',
    landmarkId: 'catedral',
    name: { en: 'Barcelona Cathedral', es: 'Catedral de Barcelona', de: 'Kathedrale von Barcelona', fr: 'Cathédrale de Barcelone' },
    near: {
      en: 'near Barcelona Cathedral',
      es: 'cerca de la Catedral de Barcelona',
      de: 'nahe der Kathedrale von Barcelona',
      fr: 'près de la cathédrale de Barcelone',
    },
  },
  {
    slug: 'arc-de-triomf',
    landmarkId: 'arc-de-triomf',
    name: same('Arc de Triomf'),
    near: { en: 'near Arc de Triomf', es: 'cerca del Arc de Triomf', de: 'nahe Arc de Triomf', fr: "près de l'Arc de Triomf" },
  },
  {
    slug: 'macba',
    landmarkId: 'macba',
    name: same('MACBA'),
    near: { en: 'near MACBA (El Raval)', es: 'cerca del MACBA (El Raval)', de: 'nahe MACBA (El Raval)', fr: 'près du MACBA (El Raval)' },
  },
  {
    slug: 'sants-station',
    landmarkId: 'sants',
    name: { en: 'Sants Station', es: 'Estación de Sants', de: 'Bahnhof Sants', fr: 'Gare de Sants' },
    near: { en: 'near Sants Station', es: 'cerca de la Estación de Sants', de: 'nahe Bahnhof Sants', fr: 'près de la gare de Sants' },
  },
  {
    slug: 'placa-espanya',
    landmarkId: 'placa-espanya',
    name: same("Plaça d'Espanya"),
    near: { en: "near Plaça d'Espanya", es: "cerca de Plaça d'Espanya", de: "nahe Plaça d'Espanya", fr: "près de la Plaça d'Espanya" },
  },
  {
    slug: 'camp-nou',
    landmarkId: 'camp-nou',
    name: same('Camp Nou'),
    near: { en: 'near Camp Nou', es: 'cerca del Camp Nou', de: 'nahe Camp Nou', fr: 'près du Camp Nou' },
  },
  {
    slug: 'park-guell',
    landmarkId: 'park-guell',
    name: { en: 'Park Güell', es: 'Park Güell', de: 'Park Güell', fr: 'Parc Güell' },
    near: { en: 'near Park Güell', es: 'cerca del Park Güell', de: 'nahe Park Güell', fr: 'près du parc Güell' },
  },
  {
    slug: 'barceloneta',
    landmarkId: 'barceloneta',
    name: { en: 'Barceloneta Beach', es: 'Playa de la Barceloneta', de: 'Strand Barceloneta', fr: 'Plage de la Barceloneta' },
    near: {
      en: 'near Barceloneta Beach',
      es: 'cerca de la playa de la Barceloneta',
      de: 'nahe Strand Barceloneta',
      fr: 'près de la plage de la Barceloneta',
    },
  },
];

export interface AreaHubConfig {
  slug: string;
  name: LocaleText;
  /** Prepositional phrase: "in El Raval", "en el Raval", "im Raval", "dans le Raval". */
  inPhrase: LocaleText;
  /** District-level merges (Eixample, Ciutat Vella) list after the barri hubs they contain. */
  level: 'barri' | 'district';
  /** Matches on the normalised `Club.neighborhood` / `Club.district` text. */
  match: (club: { neighborhood: string; district: string }) => boolean;
}

/** Lowercase, accent-free, apostrophes and hyphens folded to spaces. */
export function normalizePlaceText(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'`\-–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const AREA_HUBS: readonly AreaHubConfig[] = [
  {
    slug: 'sant-antoni',
    name: same('Sant Antoni'),
    inPhrase: { en: 'in Sant Antoni', es: 'en Sant Antoni', de: 'in Sant Antoni', fr: 'à Sant Antoni' },
    level: 'barri',
    match: ({ neighborhood }) => neighborhood === 'sant antoni',
  },
  {
    slug: 'el-raval',
    name: same('El Raval'),
    inPhrase: { en: 'in El Raval', es: 'en el Raval', de: 'im Raval', fr: 'dans le Raval' },
    level: 'barri',
    match: ({ neighborhood }) => neighborhood === 'el raval' || neighborhood === 'raval',
  },
  {
    slug: 'gothic-quarter',
    name: { en: 'Gothic Quarter', es: 'Barrio Gótico', de: 'Gotisches Viertel', fr: 'Quartier gothique' },
    inPhrase: {
      en: 'in the Gothic Quarter',
      es: 'en el Barrio Gótico',
      de: 'im Gotischen Viertel',
      fr: 'dans le Quartier gothique',
    },
    level: 'barri',
    match: ({ neighborhood }) => /\bgotic\b/.test(neighborhood),
  },
  {
    slug: 'el-born',
    name: same('El Born'),
    inPhrase: { en: 'in El Born', es: 'en el Born', de: 'in El Born', fr: 'dans le Born' },
    level: 'barri',
    // La Ribera is the official barri that contains El Born.
    match: ({ neighborhood }) => /\bborn\b/.test(neighborhood) || neighborhood === 'la ribera',
  },
  {
    slug: 'sant-pere',
    name: same('Sant Pere'),
    inPhrase: { en: 'in Sant Pere', es: 'en Sant Pere', de: 'in Sant Pere', fr: 'à Sant Pere' },
    level: 'barri',
    match: ({ neighborhood }) => neighborhood === 'sant pere',
  },
  {
    slug: 'eixample-dreta',
    name: { en: 'Eixample Dreta', es: 'Dreta de l’Eixample', de: 'Eixample Dreta', fr: 'Eixample Dreta' },
    inPhrase: {
      en: 'in Eixample Dreta',
      es: 'en la Dreta de l’Eixample',
      de: 'in Eixample Dreta',
      fr: "dans l'Eixample Dreta",
    },
    level: 'barri',
    match: ({ neighborhood }) => /\bdreta\b/.test(neighborhood) && /\beixample\b/.test(neighborhood),
  },
  {
    slug: 'eixample-esquerra',
    name: { en: 'Eixample Esquerra', es: 'Esquerra de l’Eixample', de: 'Eixample Esquerra', fr: 'Eixample Esquerra' },
    inPhrase: {
      en: 'in Eixample Esquerra',
      es: 'en la Esquerra de l’Eixample',
      de: 'in Eixample Esquerra',
      fr: "dans l'Eixample Esquerra",
    },
    level: 'barri',
    // Antiga + Nova Esquerra de l'Eixample, and the plain "Eixample Esquerra" spelling.
    match: ({ neighborhood }) => /\besquerra\b/.test(neighborhood) && /\beixample\b/.test(neighborhood),
  },
  {
    slug: 'fort-pienc',
    name: same('Fort Pienc'),
    inPhrase: { en: 'in Fort Pienc', es: 'en el Fort Pienc', de: 'in Fort Pienc', fr: 'à Fort Pienc' },
    level: 'barri',
    match: ({ neighborhood }) => neighborhood === 'fort pienc',
  },
  {
    slug: 'poblenou',
    name: same('Poblenou'),
    inPhrase: { en: 'in Poblenou', es: 'en el Poblenou', de: 'in Poblenou', fr: 'à Poblenou' },
    level: 'barri',
    match: ({ neighborhood }) => neighborhood === 'poblenou',
  },
  {
    slug: 'sants',
    name: same('Sants'),
    inPhrase: { en: 'in Sants', es: 'en Sants', de: 'in Sants', fr: 'à Sants' },
    level: 'barri',
    match: ({ neighborhood }) => neighborhood === 'sants' || neighborhood.startsWith('sants badal'),
  },
  {
    slug: 'les-corts',
    name: same('Les Corts'),
    inPhrase: { en: 'in Les Corts', es: 'en Les Corts', de: 'in Les Corts', fr: 'aux Corts' },
    level: 'barri',
    match: ({ neighborhood }) => neighborhood === 'les corts',
  },
  {
    slug: 'poble-sec',
    name: same('Poble-sec'),
    inPhrase: { en: 'in Poble-sec', es: 'en el Poble-sec', de: 'in Poble-sec', fr: 'à Poble-sec' },
    level: 'barri',
    match: ({ neighborhood }) => neighborhood === 'poble sec',
  },
  {
    slug: 'gracia',
    name: same('Gràcia'),
    inPhrase: { en: 'in Gràcia', es: 'en Gràcia', de: 'in Gràcia', fr: 'à Gràcia' },
    level: 'barri',
    match: ({ neighborhood }) => neighborhood === 'gracia' || neighborhood === 'vila de gracia',
  },
  {
    slug: 'eixample',
    name: same('Eixample'),
    inPhrase: { en: 'in the Eixample', es: 'en el Eixample', de: 'im Eixample', fr: "dans l'Eixample" },
    level: 'district',
    match: ({ district, neighborhood }) => /\beixample\b/.test(district) || (!district && /\beixample\b/.test(neighborhood)),
  },
  {
    slug: 'ciutat-vella',
    name: same('Ciutat Vella'),
    inPhrase: { en: 'in Ciutat Vella', es: 'en Ciutat Vella', de: 'in Ciutat Vella', fr: 'à Ciutat Vella' },
    level: 'district',
    match: ({ district }) => district === 'ciutat vella',
  },
];

/**
 * A club whose coordinates sit further than this from the median of its area is treated as a
 * data mismatch (wrong neighbourhood label or wrong geocode) and left out of that hub.
 */
export const AREA_MAX_SPREAD_METERS: Record<AreaHubConfig['level'], number> = { barri: 1500, district: 3000 };

export function getLandmarkHubConfig(slug: string): LandmarkHubConfig | null {
  return LANDMARK_HUBS.find((hub) => hub.slug === slug) ?? null;
}
export function getAreaHubConfig(slug: string): AreaHubConfig | null {
  return AREA_HUBS.find((hub) => hub.slug === slug) ?? null;
}
export function getHubLandmark(config: LandmarkHubConfig): BarcelonaLandmark | null {
  return BARCELONA_LANDMARKS.find((landmark) => landmark.id === config.landmarkId) ?? null;
}

/* ------------------------------------------------------------------------------------------------
 * Selection
 * ---------------------------------------------------------------------------------------------- */

export interface HubClubInput {
  slug: string;
  neighborhood: string | null;
  district: string | null;
  point: GeoCoordinate | null;
  rank: number | null;
  /** SCM Verified pick (Club 311): listed first whenever it qualifies for a hub. */
  verifiedPick: boolean;
  googleReviewCount: number | null;
}

export type WithDistance<T> = T & { distanceMeters: number; walkingMinutes: number };

/** Verified pick first; then the rest in the given comparator order. */
function verifiedFirst<T extends HubClubInput>(clubs: T[], compare: (a: T, b: T) => number): T[] {
  return [...clubs].sort((a, b) => Number(b.verifiedPick) - Number(a.verifiedPick) || compare(a, b));
}

/** Clubs within the radius of a landmark, sorted by walking distance (verified pick pinned first). */
export function selectLandmarkHubClubs<T extends HubClubInput>(
  origin: GeoCoordinate,
  clubs: readonly T[],
  radiusMeters = LANDMARK_HUB_RADIUS_METERS
): Array<WithDistance<T>> {
  const within = clubs.flatMap((club) => {
    if (!club.point) return [];
    const distanceMeters = haversineMeters(origin, club.point);
    if (distanceMeters > radiusMeters) return [];
    return [{ ...club, distanceMeters, walkingMinutes: estimateWalkingMinutes(distanceMeters) }];
  });
  return verifiedFirst(within, (a, b) => a.distanceMeters - b.distanceMeters);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Ranked clubs by rank, then unranked clubs by Google review count. */
export function compareByIndex(a: HubClubInput, b: HubClubInput): number {
  if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
  if (a.rank !== null) return -1;
  if (b.rank !== null) return 1;
  return (b.googleReviewCount ?? 0) - (a.googleReviewCount ?? 0);
}

export interface AreaSelection<T> {
  clubs: T[];
  /** Matched by label but left out because the coordinates disagree with the area. */
  excluded: T[];
  center: GeoCoordinate | null;
}

/** Clubs of an area hub: label match + coordinate sanity check; verified pick, then SCM rank order. */
export function selectAreaHubClubs<T extends HubClubInput>(config: AreaHubConfig, clubs: readonly T[]): AreaSelection<T> {
  const matched = clubs.filter((club) =>
    config.match({ neighborhood: normalizePlaceText(club.neighborhood), district: normalizePlaceText(club.district) })
  );
  const located = matched.filter((club) => club.point);
  // Fewer than 3 located members give no trustworthy centre, so nothing is excluded.
  if (located.length < HUB_MIN_CLUBS) {
    return { clubs: verifiedFirst(matched, compareByIndex), excluded: [], center: located[0]?.point ?? null };
  }
  const center = { lat: median(located.map((club) => club.point!.lat)), lng: median(located.map((club) => club.point!.lng)) };
  const maxSpread = AREA_MAX_SPREAD_METERS[config.level];
  const kept: T[] = [];
  const excluded: T[] = [];
  for (const club of matched) {
    if (club.point && haversineMeters(center, club.point) > maxSpread) excluded.push(club);
    else kept.push(club);
  }
  return { clubs: verifiedFirst(kept, compareByIndex), excluded, center };
}

/* ------------------------------------------------------------------------------------------------
 * Index + per-club links
 * ---------------------------------------------------------------------------------------------- */

export interface LandmarkHubSummary {
  config: LandmarkHubConfig;
  landmark: BarcelonaLandmark;
  count: number;
}
export interface AreaHubSummary {
  config: AreaHubConfig;
  count: number;
}
export interface HubIndex {
  landmarks: LandmarkHubSummary[];
  areas: AreaHubSummary[];
}

/** Every hub that currently qualifies (>= HUB_MIN_CLUBS), in config order. */
export function buildHubIndex(clubs: readonly HubClubInput[]): HubIndex {
  const landmarks = LANDMARK_HUBS.flatMap((config) => {
    const landmark = getHubLandmark(config);
    if (!landmark) return [];
    const count = selectLandmarkHubClubs(landmark.point, clubs).length;
    return count >= HUB_MIN_CLUBS ? [{ config, landmark, count }] : [];
  });
  const areas = AREA_HUBS.flatMap((config) => {
    const count = selectAreaHubClubs(config, clubs).clubs.length;
    return count >= HUB_MIN_CLUBS ? [{ config, count }] : [];
  });
  return { landmarks, areas };
}

export interface ClubHubLinks {
  /** Area hubs listing this club, most specific (barri) first. */
  areas: AreaHubConfig[];
  /** Landmark hubs listing this club, nearest first (max 2). */
  landmarks: Array<{ config: LandmarkHubConfig; distanceMeters: number }>;
}

/** Hubs a club page should link to (only hubs that exist and actually list the club). */
export function getClubHubLinks(slug: string, clubs: readonly HubClubInput[], index: HubIndex = buildHubIndex(clubs)): ClubHubLinks {
  const club = clubs.find((candidate) => candidate.slug === slug);
  if (!club) return { areas: [], landmarks: [] };

  const areas = index.areas
    .filter(({ config }) => selectAreaHubClubs(config, clubs).clubs.some((member) => member.slug === slug))
    .map(({ config }) => config)
    .sort((a, b) => (a.level === b.level ? 0 : a.level === 'barri' ? -1 : 1));

  const landmarks = club.point
    ? index.landmarks
        .map(({ config, landmark }) => ({ config, distanceMeters: haversineMeters(landmark.point, club.point!) }))
        .filter((entry) => entry.distanceMeters <= LANDMARK_HUB_RADIUS_METERS)
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, 2)
    : [];

  return { areas, landmarks };
}

/* ------------------------------------------------------------------------------------------------
 * Name collisions ("Not to be confused with")
 * ---------------------------------------------------------------------------------------------- */

const GENERIC_NAME_WORDS = new Set([
  'the', 'club', 'clubs', 'social', 'cannabis', 'weed', 'bcn', 'barcelona', 'csc', 'association', 'asociacion',
  'associacio', 'private', 'members', 'member', 'high', 'green', 'smoke', 'house', 'lounge', 'coffeeshop', 'coffeshop',
  'shop', 'de', 'la', 'el', 'les', 'del', 'y', 'and', '&', '420', 'gallery', 'cafe',
]);

/** First distinctive word of a club name ("Bcn Kush Weed Club" -> "kush"). */
export function distinctiveNameToken(name: string): string | null {
  const words = normalizePlaceText(name)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 3 && !GENERIC_NAME_WORDS.has(word) && !/^\d+$/.test(word));
  return words[0] ?? null;
}

/** Other clubs whose first distinctive name word is the same (e.g. the three "Kush" clubs). */
export function findNameCollisions<T extends { slug: string; name: string }>(club: T, clubs: readonly T[]): T[] {
  const token = distinctiveNameToken(club.name);
  if (!token) return [];
  return clubs.filter((other) => other.slug !== club.slug && distinctiveNameToken(other.name) === token);
}
