import 'server-only';
import { cache } from 'react';

import prisma from '@/lib/prisma';
import { cachePublicQuery } from '@/lib/data-cache';
import { getPublicClubMapPoint, type PublicClubMapPoint } from '@/lib/club-map';
import { resolveClubLogoUrl } from '@/lib/directory/club-logo';
import type { HubClubInput } from '@/lib/directory/hubs';
import { getInstagramUrlFromSocialMedia } from '@/lib/directory/instagram';
import { STATIC_RANKED_OVERRIDES } from '@/lib/directory/scm-score';
import { isClubIndexable, readSeoIndexable } from '@/lib/seo/club-indexing';

/**
 * Read model for landmark / neighbourhood hubs, the hub index and club-page hub links.
 *
 * Only clubs with an indexable public page are listed (same rule as the sitemap), so hubs never
 * point at thin or unreviewed listings. Explicit `select`: no fees, prices or private provenance;
 * `dataProvenance` is reduced to the public `nearestMetro` field.
 */

export interface HubClub extends HubClubInput {
  id: string;
  name: string;
  neighborhood: string;
  district: string | null;
  cityName: string;
  citySlug: string;
  mapPoint: PublicClubMapPoint | null;
  score: number | null;
  googleRating: number | null;
  logoUrl: string | null;
  vibeTags: string[];
  amenities: string[];
  instagramUrl: string | null;
  shortDescription: string | null;
  localizedContent: unknown;
  staticOverride: boolean;
  isVerified: boolean;
  verificationStatus: string;
  listingTier: string;
  minAge: number | null;
  publicDataReviewedAt: string | null;
  nearestMetro: { station: string; lines: string[] } | null;
}

function parseNearestMetro(dataProvenance: unknown): HubClub['nearestMetro'] {
  if (!dataProvenance || typeof dataProvenance !== 'object') return null;
  const raw = (dataProvenance as Record<string, unknown>).nearestMetro;
  if (!raw || typeof raw !== 'object') return null;
  const { station, lines } = raw as { station?: unknown; lines?: unknown };
  if (typeof station !== 'string' || !station.trim()) return null;
  return {
    station: station.trim().slice(0, 60),
    lines: Array.isArray(lines)
      ? lines
          .filter((line): line is string => typeof line === 'string' && /^[A-Za-z0-9 ]{1,8}$/.test(line.trim()))
          .map((line) => line.trim())
          .slice(0, 6)
      : [],
  };
}

/** Uncached read; throws on DB errors so failures are never cached (see lib/data-cache). */
async function queryCityHubClubs(citySlug: string): Promise<HubClub[]> {
  const rows = await prisma.club.findMany({
    where: { isActive: true, verificationStatus: { not: 'INACTIVE' }, city: { slug: citySlug } },
    select: {
      id: true,
      slug: true,
      name: true,
      neighborhood: true,
      district: true,
      coordinates: true,
      scmRank: true,
      scmScore: true,
      googleRatingSnapshot: true,
      googleReviewCountSnapshot: true,
      logoUrl: true,
      vibeTags: true,
      amenities: true,
      socialMedia: true,
      shortDescription: true,
      localizedContent: true,
      isVerified: true,
      verificationStatus: true,
      listingTier: true,
      seoIndexable: true,
      minAge: true,
      publicDataReviewedAt: true,
      dataProvenance: true,
      city: { select: { name: true, slug: true } },
    },
  });

  return rows
    .filter((row) =>
      isClubIndexable({
        isActive: true,
        isVerified: row.isVerified,
        verificationStatus: row.verificationStatus,
        seoIndexable: readSeoIndexable(row),
      })
    )
    .map((row) => {
      const override = STATIC_RANKED_OVERRIDES.find((entry) => entry.slug === row.slug);
      const mapPoint = getPublicClubMapPoint(row.coordinates);
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        neighborhood: row.neighborhood,
        district: row.district,
        cityName: row.city.name,
        citySlug: row.city.slug,
        point: mapPoint ? { lat: mapPoint.lat, lng: mapPoint.lng } : null,
        mapPoint,
        // Static overrides (Club 311) carry the read-only rank/score/rating; the DB row is never touched.
        rank: row.scmRank ?? override?.rank ?? null,
        score: row.scmScore ?? override?.score ?? null,
        verifiedPick: Boolean(override) || row.isVerified || row.verificationStatus === 'SCM_VERIFIED',
        googleRating: row.googleRatingSnapshot ?? override?.googleRating ?? null,
        googleReviewCount: row.googleReviewCountSnapshot ?? override?.googleReviewCount ?? null,
        logoUrl: resolveClubLogoUrl(row.slug, row.logoUrl),
        vibeTags: row.vibeTags,
        amenities: row.amenities,
        instagramUrl: getInstagramUrlFromSocialMedia(row.socialMedia),
        shortDescription: row.shortDescription,
        localizedContent: row.localizedContent,
        staticOverride: Boolean(override),
        isVerified: row.isVerified,
        verificationStatus: row.verificationStatus,
        listingTier: row.listingTier,
        minAge: row.minAge,
        publicDataReviewedAt:
          row.publicDataReviewedAt?.toISOString() ??
          (override ? new Date(`${override.checkedOn}T12:00:00Z`).toISOString() : null),
        nearestMetro: parseNearestMetro(row.dataProvenance),
      } satisfies HubClub;
    });
}

const cachedCityHubClubs = cachePublicQuery(queryCityHubClubs, ['getCityHubClubs-v1']);

/** All indexable, active clubs of a city (data-cached; deduplicated per request with React `cache`). */
export const getCityHubClubs = cache(async (citySlug: string): Promise<HubClub[]> => {
  try {
    return await cachedCityHubClubs(citySlug);
  } catch (error) {
    console.error('getCityHubClubs error:', error);
    return [];
  }
});

export interface AgePolicyStats {
  /** Ranked clubs with a published minimum age. */
  total: number;
  byAge: Array<{ age: number; count: number }>;
}

/** Minimum-age policies across the SCM-ranked clubs of a city (for the how-to-join guide). */
async function queryGetRankedAgePolicyStats(citySlug: string): Promise<AgePolicyStats> {
  const rows = await prisma.club.groupBy({
    by: ['minAge'],
    where: {
      isActive: true,
      verificationStatus: { not: 'INACTIVE' },
      scmRank: { not: null },
      minAge: { not: null },
      city: { slug: citySlug },
    },
    _count: { _all: true },
  });
  const byAge = rows
    .filter((row): row is typeof row & { minAge: number } => typeof row.minAge === 'number')
    .map((row) => ({ age: row.minAge, count: row._count._all }))
    .sort((a, b) => a.age - b.age);
  return { total: byAge.reduce((sum, entry) => sum + entry.count, 0), byAge };
}

const cachedGetRankedAgePolicyStats = cachePublicQuery(queryGetRankedAgePolicyStats, ['getRankedAgePolicyStats-v1']);

export async function getRankedAgePolicyStats(citySlug: string): Promise<AgePolicyStats> {
  try {
    return await cachedGetRankedAgePolicyStats(citySlug);
  } catch (error) {
    console.error('getRankedAgePolicyStats error:', error);
    return { total: 0, byAge: [] };
  }
}

/** Uncached photo read as a plain object (JSON-serialisable for the data cache); throws on DB errors. */
async function queryClubPhotoUrlsBySlug(slugs: string[], perClub: number): Promise<Record<string, string[]>> {
  const result: Record<string, string[]> = {};
  const rows = await prisma.clubPhoto.findMany({
    where: { club: { slug: { in: slugs } } },
    select: { url: true, club: { select: { slug: true } } },
    orderBy: [{ isHero: 'desc' }, { displayOrder: 'asc' }],
  });
  for (const row of rows) {
    const list = result[row.club.slug] ?? [];
    if (list.length < perClub && row.url?.trim()) list.push(row.url.trim());
    result[row.club.slug] = list;
  }
  return result;
}

const cachedClubPhotoUrlsBySlug = cachePublicQuery(queryClubPhotoUrlsBySlug, ['getClubPhotoUrlsBySlug-v1']);

/** Vetted ClubPhoto URLs per club slug (sitemap image entries). */
export async function getClubPhotoUrlsBySlug(slugs: string[], perClub = 8): Promise<Map<string, string[]>> {
  if (slugs.length === 0) return new Map();
  try {
    // Sorted so the same set of clubs shares one cache entry regardless of order.
    const byslug = await cachedClubPhotoUrlsBySlug(Array.from(new Set(slugs)).sort(), perClub);
    return new Map(Object.entries(byslug));
  } catch (error) {
    console.error('getClubPhotoUrlsBySlug error:', error);
    return new Map();
  }
}
