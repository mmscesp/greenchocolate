import { BCN_BARRI_LINES, BCN_DISTRICTS, BCN_MAP_VIEWBOX } from '@/lib/geo/barcelona-districts-map';

/**
 * Crops the stylised Barcelona map (lib/geo/barcelona-districts-map.ts) to a viewport so a zoomed-in
 * snippet only ships the district outlines and barri hairlines it actually shows.
 */
export interface MapView {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Box {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function bboxOf(d: string): Box {
  const numbers = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const box: Box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (let index = 0; index + 1 < numbers.length; index += 2) {
    const x = numbers[index];
    const y = numbers[index + 1];
    if (x < box.minX) box.minX = x;
    if (x > box.maxX) box.maxX = x;
    if (y < box.minY) box.minY = y;
    if (y > box.maxY) box.maxY = y;
  }
  return box;
}

const overlaps = (box: Box, view: MapView) =>
  box.maxX >= view.x && box.minX <= view.x + view.w && box.maxY >= view.y && box.minY <= view.y + view.h;

let districtBoxes: Array<{ code: string; d: string; box: Box }> | null = null;
let barriSegments: Array<{ d: string; box: Box }> | null = null;

function geometry() {
  if (!districtBoxes) districtBoxes = BCN_DISTRICTS.map((district) => ({ code: district.code, d: district.d, box: bboxOf(district.d) }));
  if (!barriSegments) barriSegments = BCN_BARRI_LINES.split(/(?=M)/).map((d) => ({ d, box: bboxOf(d) }));
  return { districtBoxes, barriSegments };
}

/** District outlines + barri hairlines that intersect `view`. */
export function cropBcnMap(view: MapView): { districts: Array<{ code: string; d: string }>; barris: string } {
  const { districtBoxes: districts, barriSegments: barris } = geometry();
  return {
    districts: districts.filter((entry) => overlaps(entry.box, view)).map(({ code, d }) => ({ code, d })),
    barris: barris
      .filter((entry) => overlaps(entry.box, view))
      .map((entry) => entry.d)
      .join(''),
  };
}

/** True when a projected point lies on (or right next to) the city map. */
export function isOnBcnMap(point: { x: number; y: number }): boolean {
  return point.x > 0 && point.y > 0 && point.x < BCN_MAP_VIEWBOX.width && point.y < BCN_MAP_VIEWBOX.height;
}
