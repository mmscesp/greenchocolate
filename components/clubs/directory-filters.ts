import type { ClubCard } from '@/app/actions/clubs';
import type { GeoCoordinate } from '@/lib/club-map';
import { AMENITY_TAGS, VIBE_TAGS } from '@/lib/directory/tags';
import { haversineMeters } from '@/lib/geo/distance';
import type { Locale } from '@/lib/i18n-config';
import { getClubStatusLabel, sanitizePublicLocationText } from '@/lib/public-club-safety';

/**
 * Directory filter model shared by the desktop filter bar, the mobile chip row and the URL.
 * Everything runs client-side on the city's full club list, so filters are instant and the
 * URL (`?q=&area=&verified=1&top=1&tags=&sort=&near=1&view=map`) is the source of truth.
 */
export type SortKey = 'rank' | 'rating' | 'distance';
export type DirectoryView = 'list' | 'map';

export interface DirectoryState {
  q: string;
  /** District or barri slug (e.g. `eixample`, `el-raval`). */
  area: string | null;
  verified: boolean;
  top: boolean;
  tags: string[];
  sort: SortKey;
  view: DirectoryView;
  near: boolean;
}

export const DEFAULT_DIRECTORY_STATE: DirectoryState = {
  q: '',
  area: null,
  verified: false,
  top: false,
  tags: [],
  sort: 'rank',
  view: 'list',
  near: false,
};

const TAG_DEFS = [...VIBE_TAGS, ...AMENITY_TAGS];
const KNOWN_TAGS = new Set(TAG_DEFS.map((tag) => tag.key));
const TOP_N = 10;
const MAX_QUERY = 80;

/** Quick chips, in order of preference; only tags that enough clubs actually have are shown. */
const QUICK_TAG_PREFERENCE = ['chill', 'social', 'pool_table', 'artsy', 'design_led', 'terrace', 'quiet', 'games', 'events', 'local'];

/** "Gràcia" -> "gracia", "L'Eixample" -> "l eixample". */
export function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function slugifyArea(value: string): string {
  return foldText(value).replace(/\s+/g, '-');
}

export function isVerifiedClub(club: ClubCard): boolean {
  return getClubStatusLabel(club) === 'Verified Profile';
}

/* ------------------------------------------------------------------------------------------------
 * URL <-> state
 * ---------------------------------------------------------------------------------------------- */

const truthy = (value: string | null) => value === '1' || value === 'true';

export function parseDirectoryParams(params: URLSearchParams): DirectoryState {
  const sort = params.get('sort');
  const tags = (params.get('tags') ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => KNOWN_TAGS.has(tag));
  const area = params.get('area')?.trim();
  return {
    // `search` is the legacy / WebSite SearchAction name for `q`.
    q: (params.get('q') ?? params.get('search') ?? '').trim().slice(0, MAX_QUERY),
    area: area ? slugifyArea(area) || null : null,
    verified: truthy(params.get('verified')),
    top: truthy(params.get('top')),
    tags: Array.from(new Set(tags)),
    sort: sort === 'rating' || sort === 'distance' ? sort : 'rank',
    view: params.get('view') === 'map' ? 'map' : 'list',
    near: truthy(params.get('near')),
  };
}

const OWN_PARAMS = ['q', 'search', 'area', 'verified', 'top', 'tags', 'sort', 'view', 'near'];

/** Writes the state into `current` (keeps foreign params such as utm_*). Returns "?..." or "". */
export function serializeDirectoryState(state: DirectoryState, current?: URLSearchParams): string {
  const params = new URLSearchParams(current);
  OWN_PARAMS.forEach((key) => params.delete(key));
  const q = state.q.trim();
  if (q) params.set('q', q.slice(0, MAX_QUERY));
  if (state.area) params.set('area', state.area);
  if (state.verified) params.set('verified', '1');
  if (state.top) params.set('top', '1');
  if (state.tags.length > 0) params.set('tags', state.tags.join(','));
  if (state.sort !== 'rank') params.set('sort', state.sort);
  if (state.near) params.set('near', '1');
  if (state.view === 'map') params.set('view', 'map');
  const text = params.toString();
  return text ? `?${text}` : '';
}

/** Filters that narrow the result set (search, area, verified, top 10, tags). Sort / view / near are not counted. */
export function countActiveFilters(state: DirectoryState): number {
  return (state.q.trim() ? 1 : 0) + (state.area ? 1 : 0) + (state.verified ? 1 : 0) + (state.top ? 1 : 0) + state.tags.length;
}

/* ------------------------------------------------------------------------------------------------
 * Areas: districts -> barris
 * ---------------------------------------------------------------------------------------------- */

export interface AreaBarri {
  slug: string;
  label: string;
  count: number;
}

export interface AreaDistrict {
  slug: string;
  /** null = clubs outside the city's districts (label comes from the dictionary). */
  label: string | null;
  count: number;
  barris: AreaBarri[];
}

const OUTSIDE_SLUG = 'nearby-towns';

/** "L'Eixample" and "Eixample" are the same district; accents never split a group. */
function districtKey(value: string): string {
  return slugifyArea(value.replace(/^l['’]\s*/i, ''));
}

/** Prefer the accented spelling ("Sagrada Família" over "Sagrada Familia"). */
function betterLabel(current: string | undefined, candidate: string): string {
  if (!current) return candidate;
  const accents = (value: string) => (value.normalize('NFD').match(/[̀-ͯ]/g) ?? []).length;
  return accents(candidate) > accents(current) ? candidate : current;
}

export interface ClubArea {
  district: string;
  barri: string | null;
}

export function getClubArea(club: Pick<ClubCard, 'district' | 'neighborhood'>): ClubArea {
  const barriLabel = sanitizePublicLocationText(club.neighborhood);
  const district = club.district?.trim() ? districtKey(club.district) : OUTSIDE_SLUG;
  return { district, barri: barriLabel ? slugifyArea(barriLabel) : null };
}

export function buildAreaTree(clubs: ClubCard[]): AreaDistrict[] {
  type DistrictEntry = { label?: string; count: number; barris: Map<string, { label?: string; count: number }> };
  const districts = new Map<string, DistrictEntry>();
  for (const club of clubs) {
    const area = getClubArea(club);
    const entry: DistrictEntry = districts.get(area.district) ?? { count: 0, barris: new Map() };
    entry.count += 1;
    if (area.district !== OUTSIDE_SLUG && club.district) {
      const candidate = club.district.trim();
      // "Eixample" beats "L'Eixample" when both spellings exist; otherwise keep the official name.
      const prefixed = (value: string) => /^l['’]/i.test(value);
      if (!entry.label || (prefixed(entry.label) && !prefixed(candidate))) entry.label = candidate;
      else if (prefixed(entry.label) === prefixed(candidate)) entry.label = betterLabel(entry.label, candidate);
    }
    const barriLabel = sanitizePublicLocationText(club.neighborhood);
    if (area.barri && barriLabel) {
      const barri = entry.barris.get(area.barri) ?? { count: 0 };
      barri.count += 1;
      barri.label = betterLabel(barri.label, barriLabel);
      entry.barris.set(area.barri, barri);
    }
    districts.set(area.district, entry);
  }

  return Array.from(districts.entries())
    .map(([slug, entry]) => ({
      slug,
      label: slug === OUTSIDE_SLUG ? null : entry.label ?? slug,
      count: entry.count,
      barris: Array.from(entry.barris.entries())
        .map(([barriSlug, barri]) => ({ slug: barriSlug, label: barri.label ?? barriSlug, count: barri.count }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    }))
    .sort((a, b) => (a.label === null ? 1 : b.label === null ? -1 : b.count - a.count || a.label.localeCompare(b.label)));
}

/** Label for an area slug (district or barri), or null when the slug matches nothing. */
export function findAreaLabel(tree: AreaDistrict[], slug: string | null): { label: string | null; kind: 'district' | 'barri' } | null {
  if (!slug) return null;
  for (const district of tree) {
    if (district.slug === slug) return { label: district.label, kind: 'district' };
  }
  for (const district of tree) {
    const barri = district.barris.find((item) => item.slug === slug);
    if (barri) return { label: barri.label, kind: 'barri' };
  }
  return null;
}

/* ------------------------------------------------------------------------------------------------
 * Filtering and sorting
 * ---------------------------------------------------------------------------------------------- */

export interface FilterContext {
  /** SCM rank per club id (Top 10). */
  ranks?: Record<string, number | null | undefined>;
  locale: Locale;
}

function searchableText(club: ClubCard, locale: Locale): string {
  const tagLabels = TAG_DEFS.filter((tag) => club.vibeTags.includes(tag.key) || club.amenities.includes(tag.key)).map(
    (tag) => tag.label[locale] ?? tag.label.en
  );
  return foldText([club.name, club.neighborhood, club.district, club.cityName, ...tagLabels].filter(Boolean).join(' '));
}

export function matchesQuery(club: ClubCard, query: string, locale: Locale = 'en'): boolean {
  const terms = foldText(query).split(' ').filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = searchableText(club, locale);
  return terms.every((term) => haystack.includes(term));
}

export function isTopRanked(club: ClubCard, ranks?: FilterContext['ranks']): boolean {
  const rank = ranks?.[club.id];
  return typeof rank === 'number' && rank <= TOP_N;
}

export function filterClubs(clubs: ClubCard[], state: DirectoryState, context: FilterContext): ClubCard[] {
  return clubs.filter((club) => {
    if (state.verified && !isVerifiedClub(club)) return false;
    if (state.top && !isTopRanked(club, context.ranks)) return false;
    if (state.area) {
      const area = getClubArea(club);
      if (area.district !== state.area && area.barri !== state.area) return false;
    }
    if (state.tags.length > 0 && !state.tags.every((tag) => club.vibeTags.includes(tag) || club.amenities.includes(tag))) return false;
    return matchesQuery(club, state.q, context.locale);
  });
}

export interface OrderedClub {
  club: ClubCard;
  meters: number | null;
}

/**
 * Order: `rank` keeps the server order (public SCM rank, SCM Verified pick first); `rating` sorts by
 * Google rating then review count, verified still first; `distance` is nearest first (needs a location).
 */
export function orderClubs(clubs: ClubCard[], sort: SortKey, origin: GeoCoordinate | null): OrderedClub[] {
  const withDistance = clubs.map((club) => ({
    club,
    meters: origin && club.mapPoint ? haversineMeters(origin, club.mapPoint) : null,
  }));
  if (sort === 'distance' && origin) {
    return withDistance
      .map((item, index) => ({ item, index }))
      .sort((a, b) => (a.item.meters ?? Number.POSITIVE_INFINITY) - (b.item.meters ?? Number.POSITIVE_INFINITY) || a.index - b.index)
      .map(({ item }) => item);
  }
  if (sort === 'rating') {
    return withDistance
      .map((item, index) => ({ item, index }))
      .sort((a, b) => {
        const verified = Number(isVerifiedClub(b.item.club)) - Number(isVerifiedClub(a.item.club));
        if (verified !== 0) return verified;
        const rating = (b.item.club.googleRatingSnapshot ?? 0) - (a.item.club.googleRatingSnapshot ?? 0);
        if (rating !== 0) return rating;
        const reviews = (b.item.club.googleReviewCountSnapshot ?? 0) - (a.item.club.googleReviewCountSnapshot ?? 0);
        return reviews !== 0 ? reviews : a.index - b.index;
      })
      .map(({ item }) => item);
  }
  return withDistance;
}

/** Tag counts over the given clubs (only known tag keys). */
export function countTags(clubs: ClubCard[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const club of clubs) {
    for (const key of Array.from(new Set([...club.vibeTags, ...club.amenities]))) {
      if (KNOWN_TAGS.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

/** The quick chips: preferred tags that at least `minCount` clubs have, max `limit`. */
export function pickQuickTags(counts: Map<string, number>, limit = 3, minCount = 4): string[] {
  return QUICK_TAG_PREFERENCE.filter((key) => (counts.get(key) ?? 0) >= minCount).slice(0, limit);
}
