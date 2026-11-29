import { buildClubMediaItems } from '@/lib/club-media';

/**
 * Number of real photos to advertise in a club's SEO title.
 *
 * Sources: ClubPhoto rows (passed in) and any hard-coded gallery in lib/club-media.ts
 * (read-only use). The larger of the two is used rather than the sum, so a club whose
 * hard-coded gallery is later mirrored into ClubPhoto rows is not double counted.
 * Illustrated/fallback covers are never counted.
 */
export function getHardcodedGalleryPhotoCount(slug: string, name: string): number {
  const items = buildClubMediaItems({
    slug,
    name,
    images: [],
    citySlug: 'barcelona',
    isVerified: false,
    verificationStatus: 'UNVERIFIED',
  });

  return items.filter((item) => item.kind === 'image' && item.src.startsWith('/images/clubs/')).length;
}

export function getClubSeoPhotoCount(params: { slug: string; name: string; clubPhotoCount?: number | null }): number {
  const rows = Math.max(0, params.clubPhotoCount ?? 0);
  return Math.max(rows, getHardcodedGalleryPhotoCount(params.slug, params.name));
}
