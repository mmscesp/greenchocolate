import type { NearbyClub } from '@/lib/directory/directory-data';
import { CLUB_311_PHOTO } from '@/lib/directory/home-view';
import { getClubPhotoUrlsBySlug } from '@/lib/directory/hub-data';

/** A nearby club plus its lead vetted photo (null -> logo-led card). */
export type NearbyClubCard = NearbyClub & { photo: string | null };

const CLUB_311_SLUG = 'club-311-barcelona';

/** Adds each nearby club's hero ClubPhoto (one query for the whole list). */
export async function withNearbyPhotos(nearby: NearbyClub[]): Promise<NearbyClubCard[]> {
  if (nearby.length === 0) return [];
  const photos = await getClubPhotoUrlsBySlug(
    nearby.map((club) => club.slug),
    1
  );
  return nearby.map((club) => ({
    ...club,
    // Club 311's curated gallery lives in lib/club-media, not ClubPhoto (same photo as the homepage feature).
    photo: club.slug === CLUB_311_SLUG ? CLUB_311_PHOTO : photos.get(club.slug)?.[0] ?? null,
  }));
}
