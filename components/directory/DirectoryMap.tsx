'use client';

import { useMemo } from 'react';
import type { ClubCard } from '@/app/actions/clubs';
import ClubDirectoryMap from '@/components/clubs/ClubDirectoryMap';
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
  /** Real photo URL(s) for the map preview card; empty -> illustrated fallback. */
  images: string[];
  isVerified: boolean;
  verificationStatus: string;
  listingTier?: string;
  mapPoint: PublicClubMapPoint;
}

function toClubCard(pin: DirectoryMapPin): ClubCard {
  return {
    id: pin.id,
    name: pin.name,
    slug: pin.slug,
    shortDescription: null,
    description: '',
    neighborhood: pin.neighborhood,
    cityName: pin.cityName,
    citySlug: pin.citySlug,
    images: pin.images,
    logoUrl: null,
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
    googleRatingSnapshot: null,
    googleReviewCountSnapshot: null,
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
}

/** Reuses the OpenStreetMap/MapLibre club directory map for club and ranked pages. */
export default function DirectoryMap({ pins, cityCenter = DEFAULT_CITY_MAP_CENTER, className, mapClassName }: DirectoryMapProps) {
  const clubs = useMemo(() => pins.map(toClubCard), [pins]);

  return <ClubDirectoryMap clubs={clubs} cityCenter={cityCenter} className={className} mapClassName={mapClassName} />;
}
