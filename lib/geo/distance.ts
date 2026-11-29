import type { GeoCoordinate } from '@/lib/club-map';

const EARTH_RADIUS_M = 6_371_000;

/** Straight-line walking routes in Barcelona are ~25-30% longer than the crow flies. */
export const WALKING_ROUTE_FACTOR = 1.3;
/** Average adult walking pace: 4.8 km/h = 80 m/min. */
export const WALKING_METERS_PER_MINUTE = 80;
/** Beyond this, "minutes on foot" stops being a useful figure; show distance only. */
export const MAX_WALKING_MINUTES = 45;

const toRadians = (value: number) => (value * Math.PI) / 180;

/** Great-circle (haversine) distance in metres. */
export function haversineMeters(a: GeoCoordinate, b: GeoCoordinate): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Estimated walking minutes for a straight-line distance (route factor applied, min 1). */
export function estimateWalkingMinutes(straightLineMeters: number): number {
  return Math.max(1, Math.round((straightLineMeters * WALKING_ROUTE_FACTOR) / WALKING_METERS_PER_MINUTE));
}

/** "350 m" / "1.2 km" (locale-aware decimal separator). */
export function formatDistance(meters: number, locale: string): string {
  if (meters < 1000) {
    const rounded = Math.max(10, Math.round(meters / 10) * 10);
    return `${new Intl.NumberFormat(locale).format(rounded)} m`;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(meters / 1000)} km`;
}

/** Sorts candidates by distance from `origin` and returns the nearest `limit`. */
export function nearestByDistance<T extends { point: GeoCoordinate }>(
  origin: GeoCoordinate,
  candidates: T[],
  limit: number
): Array<T & { distanceMeters: number; walkingMinutes: number }> {
  return candidates
    .map((candidate) => {
      const distanceMeters = haversineMeters(origin, candidate.point);
      return { ...candidate, distanceMeters, walkingMinutes: estimateWalkingMinutes(distanceMeters) };
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, Math.max(0, limit));
}
