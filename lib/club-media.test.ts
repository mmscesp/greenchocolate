import { describe, expect, it } from 'vitest';
import { buildClubMediaItems, getClubPrimaryMediaImage } from './club-media';

describe('club media resolver', () => {
  it('keeps Club 311 on the configured premium media set', () => {
    const items = buildClubMediaItems({
      slug: 'club-311-barcelona',
      name: 'Club 311',
      citySlug: 'barcelona',
      isVerified: true,
      verificationStatus: 'SCM_VERIFIED',
    });

    expect(getClubPrimaryMediaImage(items)).toBe('/images/clubs/club-311/hero.webp');
  });

  it('uses a district fallback cover for unverified Barcelona listings without images', () => {
    const items = buildClubMediaItems({
      slug: 'dragon-club-barcelona',
      name: 'Dragon Club',
      citySlug: 'barcelona',
      neighborhood: 'Eixample Dreta',
      district: 'Eixample',
      isVerified: false,
      verificationStatus: 'UNVERIFIED',
    });

    expect(items).toEqual([
      {
        kind: 'image',
        src: '/images/fallbacks/Districts/Eixample.webp',
        alt: 'District fallback image for Eixample Dreta, Barcelona',
      },
    ]);
  });

  it('does not replace real media for verified listings', () => {
    const items = buildClubMediaItems({
      slug: 'verified-example-barcelona',
      name: 'Verified Example',
      citySlug: 'barcelona',
      images: ['/images/clubs/example.webp'],
      isVerified: true,
      verificationStatus: 'SCM_VERIFIED',
    });

    expect(getClubPrimaryMediaImage(items)).toBe('/images/clubs/example.webp');
  });

  it('prefers ClubPhoto rows (hero first, then displayOrder) for imported listings', () => {
    const items = buildClubMediaItems({
      slug: 'terpy-bcn-barcelona',
      name: 'Terpy BCN',
      citySlug: 'barcelona',
      images: ['/images/legacy.webp'],
      photos: [
        { url: 'https://x.supabase.co/storage/v1/object/public/club-photos/a-1600.webp', altText: 'photo 2', displayOrder: 1 },
        { url: 'https://x.supabase.co/storage/v1/object/public/club-photos/b-1600.webp', altText: 'photo 1', displayOrder: 5, isHero: true },
        { url: ' ', altText: 'blank', displayOrder: 0 },
      ],
      isVerified: false,
      verificationStatus: 'UNVERIFIED',
    });

    expect(items.map((item) => item.alt)).toEqual(['photo 1', 'photo 2']);
    expect(getClubPrimaryMediaImage(items)).toContain('b-1600.webp');
  });

  it('keeps the Club 311 override even when ClubPhoto rows exist', () => {
    const items = buildClubMediaItems({
      slug: 'club-311-barcelona',
      name: 'Club 311',
      citySlug: 'barcelona',
      photos: [{ url: 'https://example.com/other.webp', altText: 'other', isHero: true }],
      isVerified: true,
      verificationStatus: 'SCM_VERIFIED',
    });

    const withoutPhotos = buildClubMediaItems({
      slug: 'club-311-barcelona',
      name: 'Club 311',
      citySlug: 'barcelona',
      isVerified: true,
      verificationStatus: 'SCM_VERIFIED',
    });
    expect(items).toBe(withoutPhotos);
    expect(items[0]).toEqual({ kind: 'image', src: '/images/clubs/club-311/hero.webp', alt: 'Club 311 main room with lounge seating and tables' });
    expect(items.some((item) => item.kind === 'video')).toBe(true);
  });
});
