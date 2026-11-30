/**
 * Small, dependency-free screen-space clustering for the club maps (a few hundred pins at most).
 * Pins are HTML markers (logo tiles), so clustering happens here instead of in a GeoJSON source:
 * clusters depend only on the zoom level and are recomputed when it changes by half a step.
 */

export interface ClusterInputPoint {
  id: string;
  lat: number;
  lng: number;
  /** Lower = more important (kept as the cluster's representative). */
  priority: number;
  /** Pinned points are never absorbed into a cluster (current club, verified clubs). */
  pinned?: boolean;
}

export interface MapCluster {
  key: string;
  /** Member ids, most important first. */
  ids: string[];
  lat: number;
  lng: number;
}

const TILE_SIZE = 512;

/** Web-mercator world pixel coordinates at `zoom`. */
export function projectToWorld(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const sin = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

const METERS_PER_DEGREE_LAT = 111_320;

/**
 * Spreads points that share (almost) the same coordinate on a small ring so they never stack
 * exactly on top of each other. Deterministic: same input -> same offsets.
 */
export function spreadDuplicatePoints<T extends { id: string; lat: number; lng: number }>(
  points: T[],
  { thresholdMeters = 12, radiusMeters = 16 }: { thresholdMeters?: number; radiusMeters?: number } = {}
): T[] {
  const groups: T[][] = [];
  for (const point of [...points].sort((a, b) => a.id.localeCompare(b.id))) {
    const group = groups.find((candidate) => {
      const anchor = candidate[0];
      const dLat = (point.lat - anchor.lat) * METERS_PER_DEGREE_LAT;
      const dLng = (point.lng - anchor.lng) * METERS_PER_DEGREE_LAT * Math.cos((anchor.lat * Math.PI) / 180);
      return Math.hypot(dLat, dLng) < thresholdMeters;
    });
    if (group) group.push(point);
    else groups.push([point]);
  }

  const offsets = new Map<string, { lat: number; lng: number }>();
  for (const group of groups) {
    if (group.length < 2) continue;
    const anchor = group[0];
    group.forEach((point, index) => {
      const angle = (2 * Math.PI * index) / group.length - Math.PI / 2;
      const dLat = (radiusMeters * Math.sin(angle)) / METERS_PER_DEGREE_LAT;
      const dLng = (radiusMeters * Math.cos(angle)) / (METERS_PER_DEGREE_LAT * Math.cos((anchor.lat * Math.PI) / 180));
      offsets.set(point.id, { lat: anchor.lat + dLat, lng: anchor.lng + dLng });
    });
  }

  if (offsets.size === 0) return points;
  return points.map((point) => {
    const offset = offsets.get(point.id);
    return offset ? { ...point, ...offset } : point;
  });
}

/**
 * Greedy clustering in world-pixel space: walks points by priority and absorbs every unassigned,
 * unpinned point within `radiusPx`. Single-member clusters are plain pins.
 */
export function clusterPoints(points: ClusterInputPoint[], zoom: number, radiusPx = 44): MapCluster[] {
  const projected = points
    .map((point) => ({ point, world: projectToWorld(point.lat, point.lng, zoom) }))
    .sort((a, b) => Number(Boolean(b.point.pinned)) - Number(Boolean(a.point.pinned)) || a.point.priority - b.point.priority || a.point.id.localeCompare(b.point.id));
  const assigned = new Set<string>();
  const clusters: MapCluster[] = [];

  for (const { point, world } of projected) {
    if (assigned.has(point.id)) continue;
    assigned.add(point.id);

    if (point.pinned) {
      clusters.push({ key: point.id, ids: [point.id], lat: point.lat, lng: point.lng });
      continue;
    }

    const members = [point];
    for (const other of projected) {
      if (assigned.has(other.point.id) || other.point.pinned) continue;
      if (Math.hypot(other.world.x - world.x, other.world.y - world.y) <= radiusPx) {
        assigned.add(other.point.id);
        members.push(other.point);
      }
    }

    const lat = members.reduce((sum, member) => sum + member.lat, 0) / members.length;
    const lng = members.reduce((sum, member) => sum + member.lng, 0) / members.length;
    clusters.push({
      key: members.length === 1 ? point.id : `cluster:${members.map((member) => member.id).sort().join('|')}`,
      ids: members.map((member) => member.id),
      lat: members.length === 1 ? point.lat : lat,
      lng: members.length === 1 ? point.lng : lng,
    });
  }

  return clusters;
}

/** Largest pairwise span (meters) of a set of points; used to decide zoom-in vs. list for a cluster. */
export function spanMeters(points: Array<{ lat: number; lng: number }>): number {
  if (points.length < 2) return 0;
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  const midLat = (Math.max(...lats) + Math.min(...lats)) / 2;
  const dLat = (Math.max(...lats) - Math.min(...lats)) * METERS_PER_DEGREE_LAT;
  const dLng = (Math.max(...lngs) - Math.min(...lngs)) * METERS_PER_DEGREE_LAT * Math.cos((midLat * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

/**
 * Points that form the "core" of a set: drops far outliers (e.g. one club in Badalona) so the
 * initial view frames the dense city centre instead of the whole metro area.
 */
export function getCorePoints<T extends { lat: number; lng: number }>(points: T[], minRadiusMeters = 1800): T[] {
  if (points.length < 6) return points;
  const median = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };
  const center = { lat: median(points.map((point) => point.lat)), lng: median(points.map((point) => point.lng)) };
  const distances = points.map((point) => spanMeters([center, point]));
  const sorted = [...distances].sort((a, b) => a - b);
  const p75 = sorted[Math.floor(sorted.length * 0.75)];
  const threshold = Math.max(minRadiusMeters, p75 * 1.6);
  const core = points.filter((_, index) => distances[index] <= threshold);
  return core.length >= Math.ceil(points.length * 0.6) ? core : points;
}
