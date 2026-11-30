import type { DirectoryMapPin } from '@/components/directory/DirectoryMap';
import type { ResolvedTag } from '@/lib/directory/tags';

/** Serialisable ranked-club card data (server page -> RankedExplorer client component). */
export interface RankedListItem {
  id: string;
  slug: string;
  href: string;
  name: string;
  rank: number;
  score: number | null;
  /** Static-override / SCM Verified entry: shows the "SCM Verified" badge above the score. */
  verifiedPick: boolean;
  logoUrl: string | null;
  /** Only set for the verified pick (its own vetted cover). Other cards never use venue photos. */
  coverUrl: string | null;
  neighborhood: string | null;
  areaKey: string | null;
  areaLabel: string | null;
  tagline: string | null;
  /** All resolved tags (cards show up to 3; filters use every key). */
  tags: ResolvedTag[];
  rating: string | null;
  reviewCount: string | null;
  ratingLabel: string | null;
  instagramUrl: string | null;
  mapPin: DirectoryMapPin | null;
}

export interface RankedFilterOption {
  key: string;
  label: string;
  count: number;
  icon?: string;
}

export interface RankedExplorerLabels {
  topHeading: string;
  /** Eyebrow on the rank-1 card when it is not the verified pick. */
  featureLabel: string;
  listHeading: string;
  filterAll: string;
  filterArea: string;
  filterTags: string;
  filterClear: string;
  filterEmpty: string;
  /** Contains {{count}}. */
  filterResults: string;
  showMap: string;
  showList: string;
  mapTitle: string;
  verified: string;
  verifiedPick: string;
  viewClub: string;
  /** Contains {{score}}. */
  scoreAria: string;
  /** Contains {{name}}. */
  instagram: string;
  scoreTitle: string;
}
