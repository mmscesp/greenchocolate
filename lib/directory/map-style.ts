import type { StyleSpecification } from 'maplibre-gl';

/**
 * Dark vector basemap for the club maps: OpenFreeMap's keyless "dark" style (OpenMapTiles schema),
 * re-tinted in code to SCM's navy/teal palette. Falls back to dimmed OSM raster tiles if the
 * style cannot be fetched.
 */
export const OPENFREEMAP_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/dark';

const OSM_TILE_URL = process.env.NEXT_PUBLIC_OSM_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export const MAP_ATTRIBUTION_LINKS = [
  { label: 'OpenFreeMap', href: 'https://openfreemap.org' },
  { label: '© OpenMapTiles', href: 'https://www.openmaptiles.org/' },
] as const;

const PALETTE = {
  background: '#0b1220',
  land: '#0d1524',
  water: '#08202c',
  waterLabel: '#3d7a89',
  park: '#0c1d1f',
  building: '#121c2b',
  roadMinor: '#172133',
  roadMajor: '#22304a',
  motorway: '#2b3c59',
  rail: '#1a2537',
  path: '#162032',
  label: '#93a3b8',
  labelMuted: '#5f6f86',
  district: '#6d7f96',
  halo: 'rgba(8, 13, 22, 0.92)',
};

type StyleLayer = StyleSpecification['layers'][number];
type Mutable = { paint?: Record<string, unknown>; layout?: Record<string, unknown>; minzoom?: number };

function paint(layer: StyleLayer, values: Record<string, unknown>) {
  const target = layer as Mutable;
  target.paint = { ...(target.paint ?? {}), ...values };
}

function layout(layer: StyleLayer, values: Record<string, unknown>) {
  const target = layer as Mutable;
  target.layout = { ...(target.layout ?? {}), ...values };
}

function hide(layer: StyleLayer) {
  layout(layer, { visibility: 'none' });
}

/** Fades a layer in between two zoom levels so the city overview stays uncluttered. */
const fadeIn = (from: number, to: number, max = 1) => ['interpolate', ['linear'], ['zoom'], from, 0, to, max];

/**
 * Re-styles the OpenFreeMap dark layers (by id) into SCM's calm navy basemap: flat land, quiet parks,
 * three clear road weights, no casings/outlines/arrows/boundaries, street names only when zoomed in
 * (sentence case), and small spaced-out district labels. Unknown layers keep their original style.
 */
export function tintDarkStyle(style: StyleSpecification): StyleSpecification {
  const layers = style.layers.map((source) => {
    const layer = { ...source } as StyleLayer;
    const id = layer.id;

    if (id === 'background') paint(layer, { 'background-color': PALETTE.background });
    else if (id === 'water') paint(layer, { 'fill-color': PALETTE.water });
    else if (id === 'waterway') paint(layer, { 'line-color': PALETTE.water });
    else if (id === 'water_name') paint(layer, { 'text-color': PALETTE.waterLabel, 'text-halo-color': PALETTE.halo, 'text-halo-width': 1 });
    else if (id === 'landuse_residential') paint(layer, { 'fill-color': PALETTE.land, 'fill-opacity': 0.7 });
    else if (id === 'landuse_park' || id === 'landcover_wood') paint(layer, { 'fill-color': PALETTE.park, 'fill-opacity': 0.9 });
    else if (id === 'building') {
      paint(layer, { 'fill-color': PALETTE.building, 'fill-outline-color': PALETTE.building, 'fill-opacity': fadeIn(14, 16, 0.85) });
    } else if (id === 'highway_path' || id === 'road_pier' || id === 'road_area_pier') {
      paint(layer, id === 'road_area_pier' ? { 'fill-color': PALETTE.path } : { 'line-color': PALETTE.path, 'line-opacity': fadeIn(14.5, 16, 0.8) });
    } else if (id === 'highway_minor' || id === 'aeroway-taxiway') {
      paint(layer, {
        'line-color': PALETTE.roadMinor,
        'line-opacity': fadeIn(11.5, 13.5),
        'line-width': ['interpolate', ['exponential', 1.55], ['zoom'], 12, 0.6, 14, 2, 17, 7, 20, 18],
      });
    } else if (id.endsWith('_casing')) hide(layer);
    else if (id === 'highway_major_inner' || id === 'highway_major_subtle') {
      paint(layer, {
        'line-color': PALETTE.roadMajor,
        'line-width': ['interpolate', ['exponential', 1.4], ['zoom'], 10, 0.8, 13, 2.2, 16, 7, 20, 22],
      });
    } else if (id === 'highway_motorway_inner' || id === 'highway_motorway_subtle') {
      paint(layer, {
        'line-color': PALETTE.motorway,
        'line-width': ['interpolate', ['exponential', 1.4], ['zoom'], 8, 1, 13, 3, 16, 9, 20, 26],
      });
    } else if (id === 'road_oneway' || id === 'road_oneway_opposite') hide(layer);
    else if (id.endsWith('dashline')) hide(layer);
    else if (id.startsWith('railway')) paint(layer, { 'line-color': PALETTE.rail, 'line-opacity': fadeIn(12, 14, 0.9) });
    else if (id.startsWith('boundary')) hide(layer);
    else if (id.startsWith('aeroway')) paint(layer, id === 'aeroway-area' ? { 'fill-color': PALETTE.land } : { 'line-color': PALETTE.roadMinor });
    else if (id.startsWith('highway_name')) {
      (layer as Mutable).minzoom = 14;
      layout(layer, {
        'text-transform': 'none',
        'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10.5, 18, 13],
        'text-letter-spacing': 0.02,
      });
      paint(layer, { 'text-color': PALETTE.labelMuted, 'text-halo-color': PALETTE.halo, 'text-halo-width': 1.2, 'text-halo-blur': 0.5 });
    } else if (id === 'place_suburb' || id === 'place_other') {
      // District / neighbourhood names: small, spaced capitals, quiet; neighbourhoods only when zoomed in.
      if (id === 'place_other') (layer as Mutable).minzoom = 13.5;
      layout(layer, {
        'text-size': ['interpolate', ['linear'], ['zoom'], 11, 9.5, 15, 11.5],
        'text-letter-spacing': 0.14,
        'text-transform': 'uppercase',
        'text-max-width': 8,
      });
      paint(layer, { 'text-color': PALETTE.district, 'text-halo-color': PALETTE.halo, 'text-halo-width': 1.2, 'text-opacity': 0.85 });
    } else if (id.startsWith('place_')) {
      layout(layer, { 'icon-image': '', 'text-transform': 'none', 'text-letter-spacing': 0.02 });
      paint(layer, { 'text-color': PALETTE.label, 'text-halo-color': PALETTE.halo, 'text-halo-width': 1.2 });
    }

    return layer;
  });

  return { ...style, layers };
}

export const FALLBACK_RASTER_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: [OSM_TILE_URL],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': PALETTE.background } },
    {
      id: 'osm',
      type: 'raster',
      source: 'osm',
      paint: {
        'raster-saturation': -0.85,
        'raster-brightness-max': 0.32,
        'raster-contrast': 0.1,
        'raster-opacity': 0.9,
      },
    },
  ],
};

let stylePromise: Promise<StyleSpecification> | null = null;

/** Fetches (once per page) and tints the dark vector style; resolves to the raster fallback on error. */
export function loadScmMapStyle(): Promise<StyleSpecification> {
  if (!stylePromise) {
    stylePromise = fetch(OPENFREEMAP_STYLE_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`map style ${response.status}`);
        return response.json() as Promise<StyleSpecification>;
      })
      .then((style) => (Array.isArray(style?.layers) ? tintDarkStyle(style) : FALLBACK_RASTER_STYLE))
      .catch(() => {
        stylePromise = null;
        return FALLBACK_RASTER_STYLE;
      });
  }
  return stylePromise;
}
