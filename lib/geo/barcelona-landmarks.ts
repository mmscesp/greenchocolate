import type { GeoCoordinate } from '@/lib/club-map';
import type { Locale } from '@/lib/i18n-config';
import { nearestByDistance } from '@/lib/geo/distance';

/**
 * Static reference points for "nearest landmarks" on Barcelona club pages.
 * Coordinates (WGS84) are the main entrance / centre of each landmark.
 */
export interface BarcelonaLandmark {
  id: string;
  point: GeoCoordinate;
  names: Record<Locale, string>;
}

export const BARCELONA_LANDMARKS: readonly BarcelonaLandmark[] = [
  {
    id: 'sagrada-familia',
    point: { lat: 41.40363, lng: 2.17436 },
    names: { en: 'Sagrada Família', es: 'Sagrada Família', fr: 'Sagrada Família', de: 'Sagrada Família' },
  },
  {
    id: 'la-rambla',
    point: { lat: 41.38164, lng: 2.17181 },
    names: { en: 'La Rambla (Boqueria)', es: 'La Rambla (Boqueria)', fr: 'La Rambla (Boqueria)', de: 'La Rambla (Boqueria)' },
  },
  {
    id: 'placa-catalunya',
    point: { lat: 41.38706, lng: 2.17007 },
    names: { en: 'Plaça de Catalunya', es: 'Plaça de Catalunya', fr: 'Plaça de Catalunya', de: 'Plaça de Catalunya' },
  },
  {
    id: 'park-guell',
    point: { lat: 41.41449, lng: 2.15270 },
    names: { en: 'Park Güell', es: 'Park Güell', fr: 'Parc Güell', de: 'Park Güell' },
  },
  {
    id: 'casa-batllo',
    point: { lat: 41.39164, lng: 2.16494 },
    names: {
      en: 'Casa Batlló (Passeig de Gràcia)',
      es: 'Casa Batlló (Passeig de Gràcia)',
      fr: 'Casa Batlló (Passeig de Gràcia)',
      de: 'Casa Batlló (Passeig de Gràcia)',
    },
  },
  {
    id: 'catedral',
    point: { lat: 41.38395, lng: 2.17620 },
    names: {
      en: 'Barcelona Cathedral (Gothic Quarter)',
      es: 'Catedral de Barcelona (Barri Gòtic)',
      fr: 'Cathédrale de Barcelone (Quartier gothique)',
      de: 'Kathedrale von Barcelona (Gotisches Viertel)',
    },
  },
  {
    id: 'barceloneta',
    point: { lat: 41.37843, lng: 2.19246 },
    names: { en: 'Barceloneta Beach', es: 'Playa de la Barceloneta', fr: 'Plage de la Barceloneta', de: 'Strand Barceloneta' },
  },
  {
    id: 'camp-nou',
    point: { lat: 41.38088, lng: 2.12282 },
    names: { en: 'Camp Nou', es: 'Camp Nou', fr: 'Camp Nou', de: 'Camp Nou' },
  },
  {
    id: 'sants',
    point: { lat: 41.37920, lng: 2.14004 },
    names: { en: 'Barcelona Sants station', es: 'Estación de Sants', fr: 'Gare de Sants', de: 'Bahnhof Barcelona Sants' },
  },
  {
    id: 'arc-de-triomf',
    point: { lat: 41.39106, lng: 2.18061 },
    names: { en: 'Arc de Triomf', es: 'Arc de Triomf', fr: 'Arc de Triomf', de: 'Arc de Triomf' },
  },
  {
    id: 'macba',
    point: { lat: 41.38330, lng: 2.16676 },
    names: { en: 'MACBA (El Raval)', es: 'MACBA (El Raval)', fr: 'MACBA (El Raval)', de: 'MACBA (El Raval)' },
  },
  {
    id: 'placa-espanya',
    point: { lat: 41.37503, lng: 2.14917 },
    names: { en: "Plaça d'Espanya", es: "Plaça d'Espanya", fr: "Plaça d'Espanya", de: "Plaça d'Espanya" },
  },
];

export interface NearbyLandmark {
  id: string;
  name: string;
  point: GeoCoordinate;
  distanceMeters: number;
  walkingMinutes: number;
}

/** Nearest landmarks to a point, localized. */
export function getNearestBarcelonaLandmarks(origin: GeoCoordinate, locale: Locale, limit = 3): NearbyLandmark[] {
  return nearestByDistance(origin, [...BARCELONA_LANDMARKS], limit).map((landmark) => ({
    id: landmark.id,
    name: landmark.names[locale] ?? landmark.names.en,
    point: landmark.point,
    distanceMeters: landmark.distanceMeters,
    walkingMinutes: landmark.walkingMinutes,
  }));
}
