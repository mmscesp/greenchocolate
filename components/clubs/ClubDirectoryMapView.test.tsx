import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ClubCard } from '@/app/actions/clubs';
import ClubDirectoryMapView from './ClubDirectoryMapView';

vi.mock('./ClubDirectoryMap', () => ({
  default: ({ clubs }: { clubs: ClubCard[] }) => <div data-testid="map">{clubs.length} pins</div>,
}));

vi.mock('@/lib/analytics', () => ({ trackEvent: vi.fn() }));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

const base: ClubCard = {
  id: 'x',
  name: 'Club',
  slug: 'club',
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
  mapPoint: { lat: 41.38, lng: 2.17, precision: 'exact' },
};

const clubs: ClubCard[] = [
  { ...base, id: '311', name: 'Club 311 Barcelona', slug: 'club-311-barcelona', isVerified: true, verificationStatus: 'SCM_VERIFIED', district: 'Eixample', neighborhood: 'Sagrada Familia' },
  { ...base, id: 'b', name: 'Raval Lounge', slug: 'raval-lounge', vibeTags: ['chill'] },
];

const renderView = () =>
  render(
    <ClubDirectoryMapView
      clubs={clubs}
      cityCenter={{ lat: 41.3851, lng: 2.1734 }}
      pinMeta={{ '311': { rank: 1, score: null }, b: { rank: 2, score: 90 } }}
      header={{ title: 'Barcelona Cannabis Clubs & Social Clubs', lead: 'Every club on one map.' }}
      listFooter={<p>About this directory</p>}
    />
  );

const listNames = () => within(screen.getByRole('list', { name: 'Club list' })).queryAllByRole('heading', { level: 2 }).map((node) => node.textContent);

describe('ClubDirectoryMapView', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('renders one H1, the verified pick first, and the long-form content after the list', () => {
    renderView();
    expect(screen.getByRole('heading', { level: 1, name: 'Barcelona Cannabis Clubs & Social Clubs' })).toBeInTheDocument();
    expect(listNames()).toEqual(['Club 311 Barcelona', 'Raval Lounge']);
    expect(screen.getByText('About this directory')).toBeInTheDocument();
  });

  it('applies deep-link filters from the URL (`?search=` legacy name, `?verified=1`)', () => {
    window.history.replaceState(null, '', '/?search=raval');
    renderView();
    expect(screen.getByRole('searchbox')).toHaveValue('raval');
    expect(listNames()).toEqual(['Raval Lounge']);
  });

  it('writes chip filters to the URL and shows a recoverable empty state', async () => {
    const user = userEvent.setup();
    renderView();
    const chips = screen.getByRole('group', { name: 'Filters' });
    await user.click(within(chips).getByRole('button', { name: 'Verified' }));
    expect(window.location.search).toBe('?verified=1');
    expect(listNames()).toEqual(['Club 311 Barcelona']);

    window.history.pushState(null, '', '/?verified=1&tags=chill');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(listNames()).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Remove Chill' }));
    expect(listNames()).toEqual(['Club 311 Barcelona']);
  });
});
