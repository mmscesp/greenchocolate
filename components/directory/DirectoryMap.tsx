'use client';

import { useMemo } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
import type { ClubCard } from '@/app/actions/clubs';
import ClubDirectoryMap, { type ClubMapPinMeta } from '@/components/clubs/ClubDirectoryMap';
import { DEFAULT_CITY_MAP_CENTER, type GeoCoordinate, type PublicClubMapPoint } from '@/lib/club-map';

/** Minimal, serialisable club pin (server -> client). */
export interface DirectoryMapPin {
  id: string;
  slug: string;
  name: string;
  neighborhood: string;
  district?: string | null;
  cityName: string;
  citySlug: string;
  /** Kept for backwards compatibility; pins and popups use the logo tile, not photos. */
  images: string[];
  isVerified: boolean;
  verificationStatus: string;
  listingTier?: string;
  mapPoint: PublicClubMapPoint;
  /** Square logo tile (Club.logoUrl); monogram fallback when missing. */
  logoUrl?: string | null;
  /** SCM rank: ranked clubs get numbered pins. A legacy "#N " name prefix is also understood. */
  rank?: number | null;
  score?: number | null;
  googleRating?: number | null;
  googleReviewCount?: number | null;
}

const RANK_PREFIX = /^#(\d{1,3})\s+/;

function splitRankFromName(pin: DirectoryMapPin): { name: string; rank: number | null } {
  const match = pin.name.match(RANK_PREFIX);
  const parsedRank = match ? Number(match[1]) : null;
  return {
    name: match ? pin.name.slice(match[0].length) : pin.name,
    rank: pin.rank ?? parsedRank,
  };
}

function toClubCard(pin: DirectoryMapPin): ClubCard {
  const { name } = splitRankFromName(pin);
  return {
    id: pin.id,
    name,
    slug: pin.slug,
    shortDescription: null,
    description: '',
    neighborhood: pin.neighborhood,
    cityName: pin.cityName,
    citySlug: pin.citySlug,
    images: pin.images,
    logoUrl: pin.logoUrl ?? null,
    rating: null,
    reviewCount: null,
    priceRange: null,
    amenities: [],
    vibeTags: [],
    isVerified: pin.isVerified,
    verificationStatus: pin.verificationStatus,
    listingTier: pin.listingTier ?? 'STANDARD',
    district: pin.district ?? null,
    googlePlaceId: null,
    googleMapsUrl: null,
    googleRatingSnapshot: pin.googleRating ?? null,
    googleReviewCountSnapshot: pin.googleReviewCount ?? null,
    publicDataReviewedAt: null,
    metaTitle: null,
    metaDescription: null,
    capacity: null,
    foundedYear: null,
    mapPoint: pin.mapPoint,
  };
}

interface DirectoryMapProps {
  pins: DirectoryMapPin[];
  cityCenter?: GeoCoordinate;
  className?: string;
  mapClassName?: string;
  /** Club page: the club being viewed (big highlighted pin with its name). */
  focusClubId?: string | null;
  /** Club page: "Open in Google Maps" link shown on the map. */
  externalMapsUrl?: string | null;
  /** Landmark hubs: reference marker the walking distances are measured from. */
  landmark?: { lat: number; lng: number; label: string } | null;
  /** Max zoom used when fitting all pins. */
  fitMaxZoom?: number;
  /** List -> map sync: pin id hovered in an outside list. */
  highlightedPinId?: string | null;
  /** Map -> list sync: pin hover / focus. */
  onHoverPin?: (pinId: string | null) => void;
  /** Pin click (the popup still opens). */
  onSelectPin?: (pinId: string) => void;
  /** Full-screen map: one-finger pan on touch. */
  greedyGestures?: boolean;
  /** Pixels covered at the bottom by floating UI (keeps popups clear of it). */
  bottomInset?: number;
  /** Static teaser: no gestures, controls or popups (homepage hero). */
  preview?: boolean;
  /** Cluster radius in screen px (smaller = more individual logo pins). */
  clusterRadius?: number;
  /** Receives the MapLibre map once ready (null on teardown): lets the homepage hero drive the camera. */
  onMapReady?: (map: MapLibreMap | null) => void;
}

/** Dark vector club map (logo / rank pins, clustering, popups) for club and ranked pages. */
export default function DirectoryMap({
  pins,
  cityCenter = DEFAULT_CITY_MAP_CENTER,
  className,
  mapClassName,
  focusClubId,
  externalMapsUrl,
  landmark = null,
  fitMaxZoom,
  highlightedPinId = null,
  onHoverPin,
  onSelectPin,
  greedyGestures = false,
  bottomInset = 0,
  preview = false,
  clusterRadius,
  onMapReady,
}: DirectoryMapProps) {
  const clubs = useMemo(() => pins.map(toClubCard), [pins]);
  const pinMeta = useMemo(() => {
    const meta: Record<string, ClubMapPinMeta> = {};
    for (const pin of pins) {
      const { rank } = splitRankFromName(pin);
      if (rank || typeof pin.score === 'number') meta[pin.id] = { rank, score: pin.score ?? null };
    }
    return meta;
  }, [pins]);

  return (
    <ClubDirectoryMap
      clubs={clubs}
      cityCenter={cityCenter}
      className={className}
      mapClassName={mapClassName}
      focusClubId={focusClubId}
      pinMeta={pinMeta}
      externalMapsUrl={externalMapsUrl}
      referencePoint={landmark}
      fitMaxZoom={fitMaxZoom}
      highlightedClubId={highlightedPinId}
      onHoverClub={onHoverPin}
      onSelectClub={onSelectPin}
      greedyGestures={greedyGestures}
      bottomInset={bottomInset}
      preview={preview}
      clusterRadius={clusterRadius}
      onMapReady={onMapReady}
    />
  );
}
