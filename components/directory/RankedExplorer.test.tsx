import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RankedExplorer from './RankedExplorer';
import type { RankedExplorerLabels, RankedListItem } from './ranked-types';

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt, fill: _fill, priority: _priority, ...props }: { alt: string; src: string; fill?: boolean; priority?: boolean }) => <img alt={alt} {...props} />,
}));

vi.mock('@/components/directory/DirectoryMap', () => ({
  default: ({ pins }: { pins: { name: string }[] }) => <div data-testid="map">{pins.length} pins</div>,
}));

const labels: RankedExplorerLabels = {
  topHeading: 'Top picks',
  featureLabel: '#1 in the SCM Index',
  listHeading: 'All ranked clubs',
  filterAll: 'All areas',
  filterArea: 'Filter by area',
  filterTags: 'Filter by vibe',
  filterClear: 'Clear filters',
  filterEmpty: 'No match',
  filterResults: '{{count}} clubs',
  showMap: 'Show map',
  showList: 'Show list',
  mapTitle: 'Map',
  verified: 'SCM Verified',
  verifiedPick: 'SCM Verified pick',
  viewClub: 'View club',
  scoreAria: 'SCM Score {{score}} out of 100',
  instagram: '{{name}} on Instagram',
  scoreTitle: 'SCM Score',
};

function item(rank: number, overrides: Partial<RankedListItem> = {}): RankedListItem {
  return {
    id: `id-${rank}`,
    slug: `club-${rank}`,
    href: `/en/clubs/club-${rank}`,
    name: `Club ${rank}`,
    rank,
    score: 100 - rank,
    verifiedPick: false,
    logoUrl: null,
    coverUrl: null,
    neighborhood: 'El Raval',
    areaKey: rank % 2 ? 'ciutat-vella' : 'eixample',
    areaLabel: rank % 2 ? 'Ciutat Vella' : 'Eixample',
    tagline: `Tagline ${rank}`,
    tags: [],
    rating: '4.9',
    reviewCount: '100',
    ratingLabel: 'Google rating 4.9 from 100 reviews',
    instagramUrl: null,
    mapPin: null,
    ...overrides,
  };
}

const areas = [
  { key: 'ciutat-vella', label: 'Ciutat Vella', count: 3 },
  { key: 'eixample', label: 'Eixample', count: 2 },
];

describe('RankedExplorer', () => {
  it('renders the rank-1 verified pick as the feature card with a separate Instagram link', () => {
    const items = [
      item(1, { name: 'Club 311 Barcelona', verifiedPick: true, coverUrl: '/hero.webp', instagramUrl: 'https://www.instagram.com/club311barcelona/' }),
      item(2),
      item(3),
      item(4),
      item(5),
    ];
    render(<RankedExplorer items={items} areas={areas} tagOptions={[]} labels={labels} />);

    const top = screen.getByRole('region', { name: 'Top picks' });
    const feature = within(top).getAllByRole('article')[0];
    expect(within(feature).getByText('SCM Verified pick')).toBeInTheDocument();
    expect(within(feature).queryByText(/^74$/)).not.toBeInTheDocument();
    expect(within(feature).getByRole('link', { name: /^#1 Club 311 Barcelona$/ })).toHaveAttribute('href', '/en/clubs/club-1');

    const instagram = within(feature).getByRole('link', { name: 'Club 311 Barcelona on Instagram' });
    expect(instagram).toHaveAttribute('target', '_blank');
    expect(instagram.getAttribute('rel')).toContain('nofollow');
    expect(instagram.getAttribute('rel')).toContain('noopener');

    // Podium (#2, #3) in the top section, the rest in the list.
    expect(within(top).getByRole('link', { name: /^#3 Club 3$/ })).toBeInTheDocument();
    const list = screen.getByRole('region', { name: 'All ranked clubs' });
    expect(within(list).getAllByRole('article')).toHaveLength(2);
  });

  it('filters by area client-side and shows a flat list', async () => {
    const user = userEvent.setup();
    render(<RankedExplorer items={[1, 2, 3, 4, 5].map((rank) => item(rank))} areas={areas} tagOptions={[]} labels={labels} />);

    await user.click(screen.getByRole('button', { name: /Eixample/ }));

    expect(screen.queryByRole('region', { name: 'Top picks' })).not.toBeInTheDocument();
    const list = screen.getByRole('region', { name: 'All ranked clubs' });
    expect(within(list).getAllByRole('article')).toHaveLength(2);
    expect(screen.getByText('2 clubs')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('region', { name: 'Top picks' })).toBeInTheDocument();
  });
});
