import 'server-only';
import { resolveClubLogoUrl } from '@/lib/directory/club-logo';

import prisma from '@/lib/prisma';
import { getPublicClubMapPoint, type PublicClubMapPoint } from '@/lib/club-map';
import { nearestByDistance } from '@/lib/geo/distance';
import { buildClubMediaItems, getClubPrimaryMediaImage, type ClubPhotoMediaInput } from '@/lib/club-media';
import {
  STATIC_RANKED_OVERRIDES,
  parseScmScoreBreakdown,
  type ScmScoreBreakdown,
} from '@/lib/directory/scm-score';
import { getInstagramUrlFromSocialMedia } from '@/lib/directory/instagram';
import { cachePublicQuery } from '@/lib/data-cache';

/**
 * Directory read models for the club page upgrade and the ranked Barcelona page.
 *
 * Every query uses an explicit `select`: fees and prices are never read here, so they can never
 * reach the rendered page. `dataProvenance` is read only by `getClubProfileExtras`, which keeps
 * nothing but the public `nearestMetro` field (never `.private`).
 */

const PUBLIC_CLUB_WHERE = {
  isActive: true,
  verificationStatus: { not: 'INACTIVE' as const },
};

export interface NearestMetro {
  station: string;
  lines: string[];
}

export interface ClubProfileExtras {
  photos: ClubPhotoMediaInput[];
  coverImageUrl: string | null;
  logoUrl: string | null;
  scmRank: number | null;
  scmScore: number | null;
  scmScoreBreakdown: ScmScoreBreakdown | null;
  languages: string[];
  minAge: number | null;
  vibeTags: string[];
  amenities: string[];
  /** Raw Club.openingHours Json; parse with lib/directory/opening-hours. */
  openingHours: unknown;
  nearestMetro: NearestMetro | null;
}

function parseNearestMetro(dataProvenance: unknown): NearestMetro | null {
  if (!dataProvenance || typeof dataProvenance !== 'object') return null;
  const raw = (dataProvenance as Record<string, unknown>).nearestMetro;
  if (!raw || typeof raw !== 'object') return null;
  const { station, lines } = raw as { station?: unknown; lines?: unknown };
  if (typeof station !== 'string' || !station.trim()) return null;
  return {
    station: station.trim().slice(0, 60),
    lines: Array.isArray(lines)
      ? lines.filter((line): line is string => typeof line === 'string' && /^[A-Za-z0-9]{1,4}$/.test(line.trim())).map((line) => line.trim()).slice(0, 6)
      : [],
  };
}

/** Uncached read; throws on DB errors so failures are never cached (see lib/data-cache). */
async function queryGetClubProfileExtras(clubId: string): Promise<ClubProfileExtras | null> {
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    select: {
      coverImageUrl: true,
      slug: true,
      logoUrl: true,
      scmRank: true,
      scmScore: true,
      scmScoreBreakdown: true,
      languages: true,
      minAge: true,
      vibeTags: true,
      amenities: true,
      openingHours: true,
      dataProvenance: true,
      photos: {
        select: { url: true, altText: true, displayOrder: true, isHero: true },
        orderBy: [{ isHero: 'desc' }, { displayOrder: 'asc' }],
        take: 24,
      },
    },
  });

  if (!club) {
    return null;
  }

  return {
    photos: club.photos,
    coverImageUrl: club.coverImageUrl,
    logoUrl: resolveClubLogoUrl(club.slug, club.logoUrl),
    scmRank: club.scmRank,
    scmScore: club.scmScore,
    scmScoreBreakdown: parseScmScoreBreakdown(club.scmScoreBreakdown),
    languages: club.languages.map((code) => code.trim().toLowerCase()).filter(Boolean),
    minAge: club.minAge,
    vibeTags: club.vibeTags,
    amenities: club.amenities,
    openingHours: club.openingHours,
    nearestMetro: parseNearestMetro(club.dataProvenance),
  };
}

const cachedGetClubProfileExtras = cachePublicQuery(queryGetClubProfileExtras, ['getClubProfileExtras-v1']);

export async function getClubProfileExtras(clubId: string): Promise<ClubProfileExtras | null> {
  try {
    return await cachedGetClubProfileExtras(clubId);
  } catch (error) {
    console.error('getClubProfileExtras error:', error);
    return null;
  }
}

export interface NearbyClub {
  id: string;
  slug: string;
  name: string;
  neighborhood: string;
  coverImageUrl: string | null;
  logoUrl: string | null;
  images: string[];
  isVerified: boolean;
  verificationStatus: string;
  scmRank: number | null;
  scmScore: number | null;
  googleRating: number | null;
  mapPoint: PublicClubMapPoint;
  distanceMeters: number;
  walkingMinutes: number;
}

/** The `limit` nearest active clubs (haversine) to `origin`, excluding `excludeClubId`. */
async function queryGetNearbyClubs(
  origin: { lat: number; lng: number },
  excludeClubId: string,
  limit = 6
): Promise<NearbyClub[]> {
  const clubs = await prisma.club.findMany({
    where: { ...PUBLIC_CLUB_WHERE, id: { not: excludeClubId } },
    select: {
      id: true,
      slug: true,
      name: true,
      neighborhood: true,
      coverImageUrl: true,
      logoUrl: true,
      images: true,
      isVerified: true,
      verificationStatus: true,
      scmRank: true,
      scmScore: true,
      googleRatingSnapshot: true,
      coordinates: true,
    },
  });

  const candidates = clubs.flatMap((club) => {
    const mapPoint = getPublicClubMapPoint(club.coordinates);
    if (!mapPoint) return [];
    return [{
      id: club.id,
      slug: club.slug,
      name: club.name,
      neighborhood: club.neighborhood,
      coverImageUrl: club.coverImageUrl,
      logoUrl: resolveClubLogoUrl(club.slug, club.logoUrl),
      images: club.images,
      isVerified: club.isVerified,
      verificationStatus: club.verificationStatus,
      scmRank: club.scmRank,
      scmScore: club.scmScore,
      googleRating: club.googleRatingSnapshot,
      mapPoint,
      point: mapPoint,
    }];
  });

  return nearestByDistance(origin, candidates, limit).map(({ point: _point, ...rest }) => rest);
}

const cachedGetNearbyClubs = cachePublicQuery(queryGetNearbyClubs, ['getNearbyClubs-v1']);

export async function getNearbyClubs(
  origin: { lat: number; lng: number },
  excludeClubId: string,
  limit = 6
): Promise<NearbyClub[]> {
  try {
    return await cachedGetNearbyClubs(origin, excludeClubId, limit);
  } catch (error) {
    console.error('getNearbyClubs error:', error);
    return [];
  }
}

export interface RankedClub {
  id: string;
  slug: string;
  name: string;
  neighborhood: string;
  district: string | null;
  cityName: string;
  citySlug: string;
  rank: number;
  score: number | null;
  breakdown: ScmScoreBreakdown | null;
  googleRating: number | null;
  googleReviewCount: number | null;
  coverImageUrl: string | null;
  images: string[];
  /** Pre-rendered square logo tile (render with ClubLogo; null -> monogram). */
  logoUrl: string | null;
  /** Controlled-vocabulary keys from lib/directory/tags.ts (unknown legacy values are ignored by resolveClubTags). */
  vibeTags: string[];
  amenities: string[];
  /** Public Instagram profile URL derived from socialMedia.instagram (null when missing/invalid). */
  instagramUrl: string | null;
  shortDescription: string | null;
  localizedContent: unknown;
  isVerified: boolean;
  verificationStatus: string;
  listingTier: string;
  publicDataReviewedAt: string | null;
  mapPoint: PublicClubMapPoint | null;
  /** Set for STATIC_RANKED_OVERRIDES entries (rank/score come from code, not the DB row). */
  staticOverride: boolean;
}

const RANKED_SELECT = {
  id: true,
  slug: true,
  name: true,
  neighborhood: true,
  district: true,
  scmRank: true,
  scmScore: true,
  scmScoreBreakdown: true,
  googleRatingSnapshot: true,
  googleReviewCountSnapshot: true,
  coverImageUrl: true,
  images: true,
  logoUrl: true,
  vibeTags: true,
  amenities: true,
  socialMedia: true,
  shortDescription: true,
  localizedContent: true,
  isVerified: true,
  verificationStatus: true,
  listingTier: true,
  publicDataReviewedAt: true,
  coordinates: true,
  city: { select: { name: true, slug: true } },
} as const;

/**
 * Active clubs in a city that carry an SCM rank, ordered by rank, merged with the read-only
 * static overrides. An override is skipped only when its club already carries a DB rank; if a DB
 * row holds the same rank number, the override (the SCM Verified pick) is listed first so it is
 * never silently dropped while ranks are being renumbered.
 */
async function queryGetRankedClubs(citySlug = 'barcelona'): Promise<RankedClub[]> {
  const rows = await prisma.club.findMany({
    where: { ...PUBLIC_CLUB_WHERE, scmRank: { not: null }, city: { slug: citySlug } },
    select: RANKED_SELECT,
    orderBy: { scmRank: 'asc' },
  });

  const ranked: RankedClub[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    neighborhood: row.neighborhood,
    district: row.district,
    cityName: row.city.name,
    citySlug: row.city.slug,
    rank: row.scmRank as number,
    score: row.scmScore,
    breakdown: parseScmScoreBreakdown(row.scmScoreBreakdown),
    googleRating: row.googleRatingSnapshot,
    googleReviewCount: row.googleReviewCountSnapshot,
    coverImageUrl: row.coverImageUrl,
    images: row.images,
    logoUrl: resolveClubLogoUrl(row.slug, row.logoUrl),
    vibeTags: row.vibeTags,
    amenities: row.amenities,
    instagramUrl: getInstagramUrlFromSocialMedia(row.socialMedia),
    shortDescription: row.shortDescription,
    localizedContent: row.localizedContent,
    isVerified: row.isVerified,
    verificationStatus: row.verificationStatus,
    listingTier: row.listingTier,
    publicDataReviewedAt: row.publicDataReviewedAt?.toISOString() ?? null,
    mapPoint: getPublicClubMapPoint(row.coordinates),
    staticOverride: false,
  }));

  const takenSlugs = new Set(ranked.map((club) => club.slug));
  const pendingOverrides = STATIC_RANKED_OVERRIDES.filter((override) => !takenSlugs.has(override.slug));

  if (pendingOverrides.length > 0) {
    const overrideRows = await prisma.club.findMany({
      where: { ...PUBLIC_CLUB_WHERE, slug: { in: pendingOverrides.map((o) => o.slug) }, city: { slug: citySlug } },
      select: RANKED_SELECT,
    });

    for (const override of pendingOverrides) {
      const row = overrideRows.find((candidate) => candidate.slug === override.slug);
      if (!row) continue;
      ranked.push({
        id: row.id,
        slug: row.slug,
        name: row.name,
        neighborhood: row.neighborhood,
        district: row.district,
        cityName: row.city.name,
        citySlug: row.city.slug,
        rank: override.rank,
        score: override.score,
        breakdown: override.breakdown,
        googleRating: row.googleRatingSnapshot ?? override.googleRating,
        googleReviewCount: row.googleReviewCountSnapshot ?? override.googleReviewCount,
        coverImageUrl: row.coverImageUrl,
        images: row.images,
        logoUrl: resolveClubLogoUrl(row.slug, row.logoUrl),
        vibeTags: row.vibeTags,
        amenities: row.amenities,
        instagramUrl: getInstagramUrlFromSocialMedia(row.socialMedia),
        shortDescription: row.shortDescription,
        localizedContent: row.localizedContent,
        isVerified: row.isVerified,
        verificationStatus: row.verificationStatus,
        listingTier: row.listingTier,
        publicDataReviewedAt: row.publicDataReviewedAt?.toISOString() ?? new Date(`${override.checkedOn}T00:00:00Z`).toISOString(),
        mapPoint: getPublicClubMapPoint(row.coordinates),
        staticOverride: true,
      });
    }
  }

  return ranked.sort((a, b) => a.rank - b.rank || Number(b.staticOverride) - Number(a.staticOverride));
}

const cachedGetRankedClubs = cachePublicQuery(queryGetRankedClubs, ['getRankedClubs-v1']);

export async function getRankedClubs(citySlug = 'barcelona'): Promise<RankedClub[]> {
  try {
    return await cachedGetRankedClubs(citySlug);
  } catch (error) {
    console.error('getRankedClubs error:', error);
    return [];
  }
}

/** Cover for ranked cards/pins: coverImageUrl, else the club's media (Club 311's hero, illustrated fallback). */
export function getRankedCoverImage(club: Pick<RankedClub, 'slug' | 'name' | 'coverImageUrl' | 'images' | 'citySlug' | 'neighborhood' | 'district' | 'isVerified' | 'verificationStatus'>): string {
  if (club.coverImageUrl?.trim()) return club.coverImageUrl.trim();
  return getClubPrimaryMediaImage(
    buildClubMediaItems({
      slug: club.slug,
      name: club.name,
      images: club.images,
      citySlug: club.citySlug,
      neighborhood: club.neighborhood,
      district: club.district,
      isVerified: club.isVerified,
      verificationStatus: club.verificationStatus,
    })
  );
}
