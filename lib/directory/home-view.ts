import type { ClubCard } from '@/app/actions/clubs';
import { buildAreaTree, getClubArea, slugifyArea } from '@/components/clubs/directory-filters';
import type { RankedTeaserItem } from '@/components/directory/RankedTeaser';
import { BCN_DISTRICTS, BCN_MAP_UNITS_PER_METER, projectToBcnMap } from '@/lib/geo/barcelona-districts-map';
import { estimateWalkingMinutes } from '@/lib/geo/distance';
import type { HubClub } from '@/lib/directory/hub-data';
import {
  LANDMARK_HUB_RADIUS_METERS,
  areaHubPath,
  landmarkHubPath,
  normalizePlaceText,
  selectLandmarkHubClubs,
  type HubIndex,
} from '@/lib/directory/hubs';
import type { Locale } from '@/lib/i18n-config';
import { sanitizePublicLocationText } from '@/lib/public-club-safety';

/**
 * View models for the directory homepage (pure; the page passes in the data it fetched).
 * Every count here uses the same rules as the page it links to: district counts use the directory's
 * area filter (`?area=`), landmark counts use the landmark hub radius.
 */

export interface HomeLogo {
  slug: string;
  name: string;
  logoUrl: string | null;
}

export interface HomeMapDot {
  x: number;
  y: number;
}

/* ------------------------------------------------------------------------------------------------
 * Ranking helpers
 * ---------------------------------------------------------------------------------------------- */

export interface ClubOrder {
  rank: number | null;
  verifiedPick: boolean;
}

/** slug -> SCM order (verified pick first, then rank, then nothing). */
export function buildClubOrder(hubClubs: readonly HubClub[]): Map<string, ClubOrder> {
  return new Map(hubClubs.map((club) => [club.slug, { rank: club.rank, verifiedPick: club.staticOverride }]));
}

function compareClubs(order: Map<string, ClubOrder>) {
  return (a: ClubCard, b: ClubCard) => {
    const oa = order.get(a.slug);
    const ob = order.get(b.slug);
    const pick = Number(Boolean(ob?.verifiedPick)) - Number(Boolean(oa?.verifiedPick));
    if (pick !== 0) return pick;
    const ra = oa?.rank ?? null;
    const rb = ob?.rank ?? null;
    if (ra !== null && rb !== null) return ra - rb;
    if (ra !== null) return -1;
    if (rb !== null) return 1;
    return (b.googleReviewCountSnapshot ?? 0) - (a.googleReviewCountSnapshot ?? 0);
  };
}

const toLogo = (club: { slug: string; name: string; logoUrl: string | null }): HomeLogo => ({
  slug: club.slug,
  name: club.name,
  logoUrl: club.logoUrl,
});

const round1 = (value: number) => Math.round(value * 10) / 10;

export function projectDot(point: { lat: number; lng: number }): HomeMapDot {
  const { x, y } = projectToBcnMap(point.lat, point.lng);
  return { x: round1(x), y: round1(y) };
}

/* ------------------------------------------------------------------------------------------------
 * Districts
 * ---------------------------------------------------------------------------------------------- */

export interface HomeDistrictBarri {
  label: string;
  count: number;
  href: string;
}

export interface HomeDistrict {
  /** Official district code ("01".."10"), matches BCN_DISTRICTS. */
  code: string;
  slug: string;
  name: string;
  count: number;
  href: string;
  logos: HomeLogo[];
  barris: HomeDistrictBarri[];
}

/**
 * The ten districts with club counts (directory area filter), top 3 logos and their busiest barris.
 * District link: its area hub when one exists with the same slug, else the directory filtered by area.
 */
export function buildHomeDistricts(
  clubs: readonly ClubCard[],
  index: HubIndex,
  order: Map<string, ClubOrder>,
  lang: Locale,
  directoryPath: string
): HomeDistrict[] {
  const tree = buildAreaTree([...clubs]);
  const hubSlugs = new Set(index.areas.map((entry) => entry.config.slug));
  const barriHubs = index.areas.filter((entry) => entry.config.level === 'barri').map((entry) => entry.config);
  const sorted = [...clubs].sort(compareClubs(order));

  return BCN_DISTRICTS.map((shape) => {
    const slug = slugifyArea(shape.name);
    const node = tree.find((entry) => entry.slug === slug);
    const members = sorted.filter((club) => getClubArea(club).district === slug);
    const href = hubSlugs.has(slug) ? `/${lang}${areaHubPath(slug)}` : `${directoryPath}?area=${slug}`;
    const barris = (node?.barris ?? []).slice(0, 4).map((barri) => {
      const hub = barriHubs.find((config) =>
        config.match({ neighborhood: normalizePlaceText(barri.label), district: normalizePlaceText(shape.name) })
      );
      return {
        label: barri.label,
        count: barri.count,
        href: hub ? `/${lang}${areaHubPath(hub.slug)}` : `${directoryPath}?area=${barri.slug}`,
      };
    });
    return {
      code: shape.code,
      slug,
      name: shape.name,
      count: node?.count ?? members.length,
      href,
      logos: members.slice(0, 3).map(toLogo),
      barris,
    };
  });
}

/* ------------------------------------------------------------------------------------------------
 * Landmarks
 * ---------------------------------------------------------------------------------------------- */

/** Owner's order; any other qualifying landmark hub follows. */
const LANDMARK_ORDER = [
  'sagrada-familia',
  'las-ramblas',
  'placa-catalunya',
  'passeig-de-gracia',
  'macba',
  'arc-de-triomf',
  'sants-station',
  'placa-espanya',
  'camp-nou',
  'barcelona-cathedral',
];

export interface HomeLandmark {
  slug: string;
  name: string;
  href: string;
  count: number;
  minutes: number;
  center: HomeMapDot;
  /** Walking radius in map units. */
  radius: number;
  /** Clubs inside the radius (map coordinates). */
  inside: HomeMapDot[];
  logos: HomeLogo[];
}

export function buildHomeLandmarks(index: HubIndex, hubClubs: readonly HubClub[], lang: Locale): HomeLandmark[] {
  const position = (slug: string) => {
    const at = LANDMARK_ORDER.indexOf(slug);
    return at === -1 ? LANDMARK_ORDER.length : at;
  };
  return [...index.landmarks]
    .sort((a, b) => position(a.config.slug) - position(b.config.slug))
    .map(({ config, landmark }) => {
      const within = selectLandmarkHubClubs(landmark.point, hubClubs);
      const ranked = [...within].sort(
        (a, b) =>
          Number(b.verifiedPick) - Number(a.verifiedPick) ||
          (a.rank ?? Number.POSITIVE_INFINITY) - (b.rank ?? Number.POSITIVE_INFINITY) ||
          a.distanceMeters - b.distanceMeters
      );
      return {
        slug: config.slug,
        name: config.name[lang],
        href: `/${lang}${landmarkHubPath(config.slug)}`,
        count: within.length,
        minutes: estimateWalkingMinutes(LANDMARK_HUB_RADIUS_METERS),
        center: projectDot(landmark.point),
        radius: round1(LANDMARK_HUB_RADIUS_METERS * BCN_MAP_UNITS_PER_METER),
        inside: within.flatMap((club) => (club.point ? [projectDot(club.point)] : [])),
        logos: ranked.slice(0, 3).map(toLogo),
      };
    });
}

/* ------------------------------------------------------------------------------------------------
 * Top picks
 * ---------------------------------------------------------------------------------------------- */

export interface HomePick {
  slug: string;
  name: string;
  rank: number;
  area: string | null;
  tagline: string | null;
  score: number | null;
  logoUrl: string | null;
  photo: string | null;
  verifiedPick: boolean;
  googleRating: number | null;
}

export const CLUB_311_PHOTO = '/images/clubs/club-311/hero.webp';

export function buildHomePicks(items: RankedTeaserItem[], photos: Map<string, string[]>): HomePick[] {
  return items.map((item) => ({
    slug: item.slug,
    name: item.name,
    rank: item.rank,
    area: item.neighborhood,
    tagline: item.tagline,
    score: item.verifiedPick ? null : item.score,
    logoUrl: item.logoUrl,
    photo: item.verifiedPick ? CLUB_311_PHOTO : photos.get(item.slug)?.[0] ?? null,
    verifiedPick: item.verifiedPick,
    googleRating: item.googleRating ?? null,
  }));
}

/* ------------------------------------------------------------------------------------------------
 * Vibes
 * ---------------------------------------------------------------------------------------------- */

export const HOME_VIBES = [
  { key: 'chill', icon: 'sofa' },
  { key: 'social', icon: 'users' },
  { key: 'design_led', icon: 'palette' },
  { key: 'artsy', icon: 'brush' },
  { key: 'pool_table', icon: 'pool' },
  { key: 'quiet', icon: 'moon' },
] as const;

export type HomeVibeIcon = (typeof HOME_VIBES)[number]['icon'];

export interface HomeVibe {
  key: string;
  icon: HomeVibeIcon;
  count: number;
  href: string;
  photos: Array<{ slug: string; name: string; url: string }>;
}

const MIN_VIBE_CLUBS = 4;

/** Vibe tiles: clubs with the tag (directory `?tags=` filter), each with 3 photos of different clubs. */
export function buildHomeVibes(
  clubs: readonly ClubCard[],
  order: Map<string, ClubOrder>,
  photos: Map<string, string[]>,
  directoryPath: string
): HomeVibe[] {
  const sorted = [...clubs].sort(compareClubs(order));
  const usedPhotos = new Set<string>();
  return HOME_VIBES.flatMap(({ key, icon }) => {
    const members = sorted.filter((club) => club.vibeTags.includes(key) || club.amenities.includes(key));
    if (members.length < MIN_VIBE_CLUBS) return [];
    const withPhoto = members.filter((club) => (photos.get(club.slug)?.length ?? 0) > 0);
    // Prefer photos not shown on another tile yet, then fill up with any.
    const fresh = withPhoto.filter((club) => !usedPhotos.has(photos.get(club.slug)![0]));
    const chosen = [...fresh, ...withPhoto.filter((club) => !fresh.includes(club))].slice(0, 3);
    chosen.forEach((club) => usedPhotos.add(photos.get(club.slug)![0]));
    return [
      {
        key,
        icon,
        count: members.length,
        href: `${directoryPath}?tags=${encodeURIComponent(key)}`,
        photos: chosen.map((club) => ({ slug: club.slug, name: club.name, url: photos.get(club.slug)![0] })),
      },
    ];
  });
}

/* ------------------------------------------------------------------------------------------------
 * Hero tour
 * ---------------------------------------------------------------------------------------------- */

export interface HomeTourStop {
  id: string;
  slug: string;
  name: string;
  area: string | null;
  logoUrl: string | null;
  verifiedPick: boolean;
  rank: number;
  googleRating: number | null;
}

export function buildHeroTour(picks: HomePick[], clubs: readonly ClubCard[]): HomeTourStop[] {
  const bySlug = new Map(clubs.map((club) => [club.slug, club]));
  return picks.flatMap((pick) => {
    const club = bySlug.get(pick.slug);
    if (!club?.mapPoint) return [];
    return [
      {
        id: club.id,
        slug: pick.slug,
        name: pick.name,
        area: pick.area ?? sanitizePublicLocationText(club.neighborhood),
        logoUrl: pick.logoUrl,
        verifiedPick: pick.verifiedPick,
        rank: pick.rank,
        googleRating: pick.googleRating,
      },
    ];
  });
}
