import 'server-only';
import { unstable_cache } from 'next/cache';

import type { GeoCoordinate } from '@/lib/club-map';
import { projectToBcnMap } from '@/lib/geo/barcelona-districts-map';
import { getCityHubClubs } from '@/lib/directory/hub-data';
import {
  HUB_CITY_SLUG,
  areaHubPath,
  buildHubIndex,
  landmarkHubPath,
  selectAreaHubClubs,
} from '@/lib/directory/hubs';
import type { Locale } from '@/lib/i18n-config';

/**
 * The few landmark / neighbourhood hubs the site-wide footer links to: only hubs that currently
 * qualify (>= HUB_MIN_CLUBS, so never a 404), busiest first. Each carries a point in the
 * district-map space so the footer's Barcelona outline can light it up on hover.
 */

export interface FooterHubLink {
  slug: string;
  /** Locale-less path, e.g. `/spain/barcelona/near/sagrada-familia`. */
  path: string;
  names: Record<Locale, string>;
  count: number;
  /** Position in the BCN district map viewBox (1000 wide), or null when unknown. */
  dot: { x: number; y: number } | null;
}

export interface FooterHubs {
  landmarks: FooterHubLink[];
  areas: FooterHubLink[];
}

const FOOTER_LANDMARK_LIMIT = 4;
const FOOTER_AREA_LIMIT = 4;
export const EMPTY_FOOTER_HUBS: FooterHubs = { landmarks: [], areas: [] };

function toDot(point: GeoCoordinate | null): FooterHubLink['dot'] {
  if (!point) return null;
  const { x, y } = projectToBcnMap(point.lat, point.lng);
  return { x: Math.round(x), y: Math.round(y) };
}

function centroid(points: readonly (GeoCoordinate | null)[]): GeoCoordinate | null {
  const known = points.filter((point): point is GeoCoordinate => Boolean(point));
  if (known.length === 0) return null;
  return {
    lat: known.reduce((sum, point) => sum + point.lat, 0) / known.length,
    lng: known.reduce((sum, point) => sum + point.lng, 0) / known.length,
  };
}

async function computeFooterHubs(): Promise<FooterHubs> {
  const clubs = await getCityHubClubs(HUB_CITY_SLUG);
  // getCityHubClubs swallows DB errors and returns []; throw so the empty result is not cached.
  if (clubs.length === 0) {
    throw new Error('footer hubs: no hub clubs');
  }
  const index = buildHubIndex(clubs);

  const landmarks = [...index.landmarks]
    .sort((a, b) => b.count - a.count)
    .slice(0, FOOTER_LANDMARK_LIMIT)
    .map(({ config, landmark, count }) => ({
      slug: config.slug,
      path: landmarkHubPath(config.slug),
      names: config.name,
      count,
      dot: toDot(landmark.point),
    }));

  // Barri hubs read better than district merges ("El Raval" over "Ciutat Vella").
  const areas = [...index.areas]
    .sort((a, b) => (a.config.level === b.config.level ? b.count - a.count : a.config.level === 'barri' ? -1 : 1))
    .slice(0, FOOTER_AREA_LIMIT)
    .map(({ config, count }) => ({
      slug: config.slug,
      path: areaHubPath(config.slug),
      names: config.name,
      count,
      dot: toDot(centroid(selectAreaHubClubs(config, clubs).clubs.map((club) => club.point))),
    }));

  return { landmarks, areas };
}

const getCachedFooterHubs = unstable_cache(computeFooterHubs, ['footer-hubs-v1'], { revalidate: 3600 });

export async function getFooterHubs(): Promise<FooterHubs> {
  try {
    return await getCachedFooterHubs();
  } catch {
    return EMPTY_FOOTER_HUBS;
  }
}
