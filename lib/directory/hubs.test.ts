import { describe, expect, it } from 'vitest';
import {
  AREA_HUBS,
  LANDMARK_HUBS,
  buildHubIndex,
  distinctiveNameToken,
  findNameCollisions,
  getAreaHubConfig,
  getClubHubLinks,
  getHubLandmark,
  normalizePlaceText,
  selectAreaHubClubs,
  selectLandmarkHubClubs,
  type HubClubInput,
} from '@/lib/directory/hubs';

const SAGRADA = { lat: 41.40363, lng: 2.17436 };

function club(slug: string, overrides: Partial<HubClubInput> = {}): HubClubInput {
  return {
    slug,
    neighborhood: null,
    district: null,
    point: null,
    rank: null,
    verifiedPick: false,
    googleReviewCount: null,
    ...overrides,
  };
}

// Real coordinates from the directory (rounded).
const clubs: HubClubInput[] = [
  club('club-311-barcelona', { neighborhood: 'Sagrada Familia', district: "L'Eixample", point: { lat: 41.40657, lng: 2.17369 }, rank: 1, verifiedPick: true }),
  club('g13-weed-barcelona-barcelona', { neighborhood: 'Fort Pienc', district: 'Eixample', point: { lat: 41.39853, lng: 2.17503 }, rank: 24 }),
  club('la-sagrada-maria-club-barcelona', { neighborhood: 'Sagrada Família', district: 'Eixample', point: { lat: 41.40466, lng: 2.17718 } }),
  club('mano-verde-barcelona', { neighborhood: 'Fort Pienc', district: 'Eixample', point: { lat: 41.397, lng: 2.18069 }, rank: 26 }),
  club('la-orquesta-barcelona', { neighborhood: 'Fort Pienc', district: 'Eixample', point: { lat: 41.39756, lng: 2.18428 }, rank: 46 }),
  club('terpy-flavors-gallery-barcelona', { neighborhood: 'El Raval', district: 'Ciutat Vella', point: { lat: 41.38374, lng: 2.16511 }, rank: 2 }),
  club('dr-dou-social-club-barcelona', { neighborhood: 'El Raval', district: 'Ciutat Vella', point: { lat: 41.3828, lng: 2.16861 }, rank: 16 }),
  club('cookies-weed-club-barcelona', { neighborhood: 'El Raval', district: 'Ciutat Vella', point: { lat: 41.37768, lng: 2.17182 }, rank: 30 }),
  // Labelled El Born but geocoded ~3.5 km north: a data mismatch.
  club('belveda-barcelona', { neighborhood: 'El Born', district: 'Ciutat Vella', point: { lat: 41.41606, lng: 2.17585 } }),
  club('circulo-barcelona', { neighborhood: 'El Born', district: 'Ciutat Vella', point: { lat: 41.38419, lng: 2.18414 }, rank: 8 }),
  club('no-coordinates', { neighborhood: 'Sants' }),
];

describe('landmark hubs', () => {
  it('lists clubs within 1 km sorted by distance, with the verified pick first', () => {
    const result = selectLandmarkHubClubs(SAGRADA, clubs);
    expect(result.map((entry) => entry.slug)).toEqual([
      'club-311-barcelona',
      'la-sagrada-maria-club-barcelona',
      'g13-weed-barcelona-barcelona',
      'mano-verde-barcelona',
    ]);
    expect(result.every((entry) => entry.distanceMeters <= 1000)).toBe(true);
    expect(result[1].walkingMinutes).toBeGreaterThan(0);
  });

  it('maps every hub to a known landmark', () => {
    for (const hub of LANDMARK_HUBS) {
      expect(getHubLandmark(hub), hub.slug).not.toBeNull();
    }
  });
});

describe('area hubs', () => {
  it('normalises Catalan spellings', () => {
    expect(normalizePlaceText("Antiga Esquerra de l'Eixample")).toBe('antiga esquerra de l eixample');
    expect(normalizePlaceText('El Gòtic')).toBe('el gotic');
  });

  it('merges Eixample sub-barris and keeps the verified pick first', () => {
    const eixample = selectAreaHubClubs(getAreaHubConfig('eixample')!, clubs);
    expect(eixample.clubs[0].slug).toBe('club-311-barcelona');
    expect(eixample.clubs.map((entry) => entry.slug)).toContain('mano-verde-barcelona');
  });

  it('orders by SCM rank, unranked last', () => {
    const fortPienc = selectAreaHubClubs(getAreaHubConfig('fort-pienc')!, clubs);
    expect(fortPienc.clubs.map((entry) => entry.slug)).toEqual([
      'g13-weed-barcelona-barcelona',
      'mano-verde-barcelona',
      'la-orquesta-barcelona',
    ]);
  });

  it('drops clubs whose coordinates contradict their neighbourhood label', () => {
    const born = selectAreaHubClubs(getAreaHubConfig('el-born')!, clubs);
    expect(born.excluded).toEqual([]); // fewer than 3 located members: no trustworthy centre
    const ciutatVella = selectAreaHubClubs(getAreaHubConfig('ciutat-vella')!, clubs);
    expect(ciutatVella.excluded.map((entry) => entry.slug)).toEqual(['belveda-barcelona']);
  });

  it('has unique slugs that do not look like club slugs', () => {
    const slugs = [...AREA_HUBS.map((hub) => hub.slug), ...LANDMARK_HUBS.map((hub) => hub.slug)];
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of AREA_HUBS.map((hub) => hub.slug)) {
      expect(slug.endsWith('-barcelona')).toBe(false);
    }
  });
});

describe('hub index and club links', () => {
  it('only lists hubs with at least 3 clubs', () => {
    const index = buildHubIndex(clubs);
    expect(index.landmarks.map((entry) => entry.config.slug)).toContain('sagrada-familia');
    expect(index.areas.map((entry) => entry.config.slug)).toEqual(
      expect.arrayContaining(['el-raval', 'fort-pienc', 'eixample', 'ciutat-vella'])
    );
    expect(index.areas.map((entry) => entry.config.slug)).not.toContain('el-born');
  });

  it('links a club to its barri hub before the district hub, and to nearby landmark hubs', () => {
    const links = getClubHubLinks('g13-weed-barcelona-barcelona', clubs);
    expect(links.areas.map((area) => area.slug)).toEqual(['fort-pienc', 'eixample']);
    expect(links.landmarks[0].config.slug).toBe('sagrada-familia');
  });
});

describe('name collisions', () => {
  it('finds clubs that share their first distinctive word', () => {
    expect(distinctiveNameToken('Bcn Kush Weed Club')).toBe('kush');
    expect(distinctiveNameToken('Kush House BCN Social Club')).toBe('kush');
    expect(distinctiveNameToken('The Cut Barcelona')).toBe('cut');
    expect(distinctiveNameToken('Smoke Weed Barcelona')).toBeNull();

    const kushClubs = [
      { slug: 'a', name: 'Bcn Kush Weed Club' },
      { slug: 'b', name: 'Kush House BCN Social Club' },
      { slug: 'c', name: 'Kush Weed Coffeeshop' },
      { slug: 'd', name: 'Dragon club' },
    ];
    expect(findNameCollisions(kushClubs[0], kushClubs).map((entry) => entry.slug)).toEqual(['b', 'c']);
    expect(findNameCollisions(kushClubs[3], kushClubs)).toEqual([]);
  });
});
