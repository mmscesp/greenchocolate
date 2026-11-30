import { describe, expect, it } from 'vitest';
import type { ClubCard } from '@/app/actions/clubs';
import type { HubClub } from '@/lib/directory/hub-data';
import { buildHubIndex } from '@/lib/directory/hubs';
import { BCN_DISTRICTS, BCN_MAP_VIEWBOX, projectToBcnMap } from '@/lib/geo/barcelona-districts-map';
import { buildClubOrder, buildHeroTour, buildHomeDistricts, buildHomePicks, buildHomeVibes, CLUB_311_PHOTO } from './home-view';

function club(partial: Partial<ClubCard> & { slug: string }): ClubCard {
  return {
    id: partial.slug,
    name: partial.slug,
    shortDescription: null,
    description: '',
    neighborhood: 'El Raval',
    cityName: 'Barcelona',
    citySlug: 'barcelona',
    images: [],
    logoUrl: null,
    rating: null,
    reviewCount: null,
    priceRange: null,
    amenities: [],
    vibeTags: [],
    isVerified: false,
    verificationStatus: 'UNVERIFIED',
    listingTier: 'STANDARD',
    district: 'Ciutat Vella',
    googlePlaceId: null,
    googleMapsUrl: null,
    googleRatingSnapshot: null,
    googleReviewCountSnapshot: null,
    publicDataReviewedAt: null,
    metaTitle: null,
    metaDescription: null,
    capacity: null,
    foundedYear: null,
    mapPoint: { lat: 41.381, lng: 2.17, precision: 'exact' } as ClubCard['mapPoint'],
    ...partial,
  };
}

function hub(slug: string, rank: number | null, staticOverride = false): HubClub {
  return { slug, rank, staticOverride } as unknown as HubClub;
}

describe('barcelona districts map asset', () => {
  it('has the ten districts and projects the city inside the view box', () => {
    expect(BCN_DISTRICTS).toHaveLength(10);
    const placaCatalunya = projectToBcnMap(41.38706, 2.17007);
    expect(placaCatalunya.x).toBeGreaterThan(0);
    expect(placaCatalunya.x).toBeLessThan(BCN_MAP_VIEWBOX.width);
    expect(placaCatalunya.y).toBeGreaterThan(0);
    expect(placaCatalunya.y).toBeLessThan(BCN_MAP_VIEWBOX.height);
  });

  it('puts the sea below the city (coast along the bottom edge)', () => {
    const barceloneta = projectToBcnMap(41.3784, 2.1925);
    const parkGuell = projectToBcnMap(41.4145, 2.1527);
    expect(barceloneta.y).toBeGreaterThan(parkGuell.y);
  });
});

describe('buildHomeDistricts', () => {
  const clubs = [
    club({ slug: 'a', district: 'Ciutat Vella', neighborhood: 'El Raval' }),
    club({ slug: 'b', district: 'Ciutat Vella', neighborhood: 'El Raval' }),
    club({ slug: 'c', district: 'Ciutat Vella', neighborhood: 'El Raval' }),
    club({ slug: 'd', district: "L'Eixample", neighborhood: 'Sant Antoni' }),
    club({ slug: 'e', district: 'Sants-Montjuïc', neighborhood: 'Poble-sec' }),
  ];
  const hubClubs = clubs.map((entry) => ({
    ...hub(entry.slug, null),
    neighborhood: entry.neighborhood,
    district: entry.district,
    point: entry.mapPoint,
    verifiedPick: false,
    googleReviewCount: null,
  })) as unknown as HubClub[];
  const index = buildHubIndex(hubClubs);
  const order = buildClubOrder([hub('c', 1), hub('a', 2)]);
  const districts = buildHomeDistricts(clubs, index, order, 'en', '/en/spain/barcelona/clubs');

  it('counts clubs per district with the directory area rules', () => {
    const bySlug = Object.fromEntries(districts.map((district) => [district.slug, district.count]));
    expect(bySlug['ciutat-vella']).toBe(3);
    expect(bySlug['eixample']).toBe(1);
    expect(bySlug['sants-montjuic']).toBe(1);
    expect(bySlug['nou-barris']).toBe(0);
  });

  it('links to the area hub when it exists, else to the directory filtered by area', () => {
    const ciutatVella = districts.find((district) => district.slug === 'ciutat-vella')!;
    expect(ciutatVella.href).toBe('/en/spain/barcelona/clubs/ciutat-vella');
    const sants = districts.find((district) => district.slug === 'sants-montjuic')!;
    expect(sants.href).toBe('/en/spain/barcelona/clubs?area=sants-montjuic');
  });

  it('orders the top logos by SCM rank', () => {
    const ciutatVella = districts.find((district) => district.slug === 'ciutat-vella')!;
    expect(ciutatVella.logos.map((logo) => logo.slug)).toEqual(['c', 'a', 'b']);
    expect(ciutatVella.barris[0]).toMatchObject({ label: 'El Raval', count: 3, href: '/en/spain/barcelona/clubs/el-raval' });
  });
});

describe('buildHomeVibes', () => {
  it('counts clubs per tag, links to the tag filter and uses photos of different clubs', () => {
    const clubs = ['a', 'b', 'c', 'd', 'e'].map((slug) => club({ slug, vibeTags: ['chill'] }));
    const photos = new Map(clubs.map((entry) => [entry.slug, [`https://x/${entry.slug}.webp`]]));
    const vibes = buildHomeVibes(clubs, new Map(), photos, '/en/spain/barcelona/clubs');
    expect(vibes).toHaveLength(1);
    expect(vibes[0]).toMatchObject({ key: 'chill', count: 5, href: '/en/spain/barcelona/clubs?tags=chill' });
    expect(new Set(vibes[0].photos.map((photo) => photo.slug)).size).toBe(3);
  });

  it('hides moods with too few clubs', () => {
    const clubs = [club({ slug: 'a', amenities: ['pool_table'] })];
    expect(buildHomeVibes(clubs, new Map(), new Map(), '/x')).toEqual([]);
  });
});

describe('buildHomePicks / buildHeroTour', () => {
  it('gives the verified pick its static photo and no score, and tours clubs with a map point', () => {
    const picks = buildHomePicks(
      [
        { rank: 1, slug: 'club-311', name: 'Club 311', neighborhood: 'Sagrada Familia', score: 99, logoUrl: null, tagline: null, tags: [], verifiedPick: true, instagramUrl: null },
        { rank: 2, slug: 'b', name: 'B', neighborhood: null, score: 96, logoUrl: null, tagline: null, tags: [], verifiedPick: false, instagramUrl: null },
      ],
      new Map([['b', ['https://x/b.webp']]])
    );
    expect(picks[0]).toMatchObject({ photo: CLUB_311_PHOTO, score: null });
    expect(picks[1]).toMatchObject({ photo: 'https://x/b.webp', score: 96 });
    const tour = buildHeroTour(picks, [club({ slug: 'club-311' }), club({ slug: 'b', mapPoint: null })]);
    expect(tour.map((stop) => stop.slug)).toEqual(['club-311']);
  });
});
