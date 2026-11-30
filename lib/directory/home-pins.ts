import { getClubs } from '@/app/actions/clubs';
import type { DirectoryMapPin } from '@/components/directory/DirectoryMap';

/** Map pins for the homepage hero map (only what the pin layer reads). */
export async function getHomeMapPins(citySlug: string): Promise<DirectoryMapPin[]> {
  const clubs = await getClubs({ citySlug });
  return clubs.flatMap((club): DirectoryMapPin[] =>
    club.mapPoint
      ? [
          {
            id: club.id,
            slug: club.slug,
            name: club.name,
            neighborhood: club.neighborhood,
            district: club.district,
            cityName: club.cityName,
            citySlug: club.citySlug,
            images: [],
            isVerified: club.isVerified,
            verificationStatus: club.verificationStatus,
            listingTier: club.listingTier,
            mapPoint: club.mapPoint,
            logoUrl: club.logoUrl,
          },
        ]
      : []
  );
}
