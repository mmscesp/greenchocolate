import type { ClubCard } from '@/app/actions/clubs';
import {
  DEFAULT_DIRECTORY_STATE,
  buildAreaTree,
  countActiveFilters,
  countTags,
  filterClubs,
  findAreaLabel,
  orderClubs,
  parseDirectoryParams,
  pickQuickTags,
  serializeDirectoryState,
} from './directory-filters';

const base: ClubCard = {
  id: 'x',
  name: 'Club',
  slug: 'club',
  shortDescription: null,
  description: '',
  neighborhood: 'Gràcia',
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
  district: 'Gràcia',
  googlePlaceId: null,
  googleMapsUrl: null,
  googleRatingSnapshot: null,
  googleReviewCountSnapshot: null,
  publicDataReviewedAt: null,
  metaTitle: null,
  metaDescription: null,
  capacity: null,
  foundedYear: null,
  mapPoint: { lat: 41.4, lng: 2.15, precision: 'exact' },
};

const club = (patch: Partial<ClubCard>): ClubCard => ({ ...base, ...patch });

const clubs: ClubCard[] = [
  club({ id: '311', name: 'Club 311 Barcelona', isVerified: true, verificationStatus: 'SCM_VERIFIED', district: 'Eixample', neighborhood: 'Sagrada Familia', vibeTags: ['social'] }),
  club({ id: 'a', name: 'Alpha', district: "L'Eixample", neighborhood: 'Sagrada Família', googleRatingSnapshot: 4.9, googleReviewCountSnapshot: 100, amenities: ['pool_table'] }),
  club({ id: 'b', name: 'Bravo', district: 'Ciutat Vella', neighborhood: 'El Raval', googleRatingSnapshot: 5, googleReviewCountSnapshot: 50, vibeTags: ['chill'], mapPoint: { lat: 41.38, lng: 2.168, precision: 'exact' } }),
  club({ id: 'c', name: 'Charlie', district: null, neighborhood: 'Can Claris (Badalona)', vibeTags: ['chill', 'social'] }),
];

describe('directory URL state', () => {
  it('parses deep links, including the legacy `search` param and unknown tags', () => {
    const state = parseDirectoryParams(new URLSearchParams('search=Gr%C3%A0cia&area=El%20Raval&verified=1&tags=chill,nope&sort=rating&near=1&view=map'));
    expect(state).toEqual({ q: 'Gràcia', area: 'el-raval', verified: true, top: false, tags: ['chill'], sort: 'rating', view: 'map', near: true });
  });

  it('round-trips and keeps foreign params', () => {
    const state = { ...DEFAULT_DIRECTORY_STATE, q: 'gracia', area: 'eixample', top: true, tags: ['chill', 'social'] };
    const search = serializeDirectoryState(state, new URLSearchParams('utm_source=home&search=old'));
    expect(search).toBe('?utm_source=home&q=gracia&area=eixample&top=1&tags=chill%2Csocial');
    expect(parseDirectoryParams(new URLSearchParams(search))).toEqual(state);
    expect(serializeDirectoryState(DEFAULT_DIRECTORY_STATE)).toBe('');
  });

  it('counts only narrowing filters', () => {
    expect(countActiveFilters({ ...DEFAULT_DIRECTORY_STATE, sort: 'rating', view: 'map', near: true })).toBe(0);
    expect(countActiveFilters({ ...DEFAULT_DIRECTORY_STATE, q: 'x', verified: true, tags: ['a', 'b'] })).toBe(4);
  });
});

describe('areas', () => {
  it('merges spelling variants of a district and barri, and groups clubs outside the districts', () => {
    const tree = buildAreaTree(clubs);
    const eixample = tree.find((district) => district.slug === 'eixample');
    expect(eixample).toMatchObject({ label: 'Eixample', count: 2 });
    expect(eixample?.barris).toEqual([{ slug: 'sagrada-familia', label: 'Sagrada Família', count: 2 }]);
    expect(tree.at(-1)).toMatchObject({ slug: 'nearby-towns', label: null, count: 1 });
    expect(findAreaLabel(tree, 'el-raval')).toEqual({ label: 'El Raval', kind: 'barri' });
  });

  it('filters by district or barri slug', () => {
    expect(filterClubs(clubs, { ...DEFAULT_DIRECTORY_STATE, area: 'eixample' }, { locale: 'en' }).map((item) => item.id)).toEqual(['311', 'a']);
    expect(filterClubs(clubs, { ...DEFAULT_DIRECTORY_STATE, area: 'el-raval' }, { locale: 'en' }).map((item) => item.id)).toEqual(['b']);
  });
});

describe('filtering and ordering', () => {
  it('search is accent-insensitive and matches areas and tag labels', () => {
    const ids = (q: string) => filterClubs(clubs, { ...DEFAULT_DIRECTORY_STATE, q }, { locale: 'en' }).map((item) => item.id);
    expect(ids('sagrada familia')).toEqual(['311', 'a']);
    expect(ids('raval')).toEqual(['b']);
    expect(ids('pool table')).toEqual(['a']);
    expect(ids('tranquilo')).toEqual([]);
  });

  it('verified, top 10 and tags (all must match)', () => {
    const run = (patch: Partial<typeof DEFAULT_DIRECTORY_STATE>) =>
      filterClubs(clubs, { ...DEFAULT_DIRECTORY_STATE, ...patch }, { locale: 'en', ranks: { '311': 1, b: 12 } }).map((item) => item.id);
    expect(run({ verified: true })).toEqual(['311']);
    expect(run({ top: true })).toEqual(['311']);
    expect(run({ tags: ['chill', 'social'] })).toEqual(['c']);
  });

  it('keeps the verified pick first when sorting by rating; distance is pure distance', () => {
    expect(orderClubs(clubs, 'rating', null).map(({ club: item }) => item.id)).toEqual(['311', 'b', 'a', 'c']);
    const near = orderClubs(clubs, 'distance', { lat: 41.3801, lng: 2.1681 });
    expect(near[0].club.id).toBe('b');
    expect(near[0].meters).toBeLessThan(50);
    // Without a location, "distance" falls back to the server order.
    expect(orderClubs(clubs, 'distance', null).map(({ club: item }) => item.id)).toEqual(['311', 'a', 'b', 'c']);
  });

  it('quick tags come from the data', () => {
    const counts = countTags(clubs);
    expect(counts.get('chill')).toBe(2);
    expect(pickQuickTags(counts, 3, 2)).toEqual(['chill', 'social']);
  });
});
