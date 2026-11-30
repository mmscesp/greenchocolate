import type { DirectoryMapPin } from '@/components/directory/DirectoryMap';
import type { HubCardItem, HubLinkItem } from '@/components/directory/HubPage';
import type { HubClub } from '@/lib/directory/hub-data';
import {
  areaHubPath,
  howToJoinGuidePath,
  landmarkHubIndexPath,
  landmarkHubPath,
  type HubIndex,
  type WithDistance,
} from '@/lib/directory/hubs';
import { getRankedTagline } from '@/lib/directory/ranked-tagline';
import type { FaqItem } from '@/lib/directory/scm-score';
import { resolveClubTags } from '@/lib/directory/tags';
import { formatCount, formatRating, toIntlLocale, type DirectoryTranslator } from '@/lib/directory/translate';
import { formatDistance, MAX_WALKING_MINUTES } from '@/lib/geo/distance';
import type { Locale } from '@/lib/i18n-config';
import { BARCELONA_RANKED_PAGE_PATH } from '@/lib/seo/club-indexing';

/** View-model helpers shared by the landmark hubs, neighbourhood hubs and the hub index. */

/** Import boilerplate that must never show as a card tagline ("… profile in — fill manually. SCM has not …"). */
const PLACEHOLDER_TAGLINE = /fill manually|listed as a public .* club profile|has not completed an on-site/i;

function hubTagline(club: HubClub, lang: Locale): string | null {
  const tagline = getRankedTagline(club, lang);
  return tagline && !PLACEHOLDER_TAGLINE.test(tagline) ? tagline : null;
}

export function toHubCard(
  club: HubClub | WithDistance<HubClub>,
  lang: Locale,
  t: DirectoryTranslator,
  options: { showWalk: boolean }
): HubCardItem {
  const rating = club.googleRating ? formatRating(club.googleRating, lang) : null;
  const reviewCount = club.googleReviewCount ? formatCount(club.googleReviewCount, lang) : null;
  const withDistance = 'distanceMeters' in club ? club : null;
  return {
    id: club.id,
    href: `/${lang}/clubs/${club.slug}`,
    name: club.name,
    logoUrl: club.logoUrl,
    rank: club.rank,
    score: club.score,
    verifiedPick: club.verifiedPick,
    tagline: hubTagline(club, lang),
    tags: resolveClubTags(club, lang, 3),
    rating,
    reviewCount,
    ratingLabel: rating && reviewCount ? t('directory.card.google_aria', { rating, count: reviewCount }) : null,
    walkLabel:
      options.showWalk && withDistance && withDistance.walkingMinutes <= MAX_WALKING_MINUTES
        ? t('seo.hub.walk_estimate', { minutes: withDistance.walkingMinutes })
        : null,
    distanceLabel: options.showWalk && withDistance ? formatDistance(withDistance.distanceMeters, toIntlLocale(lang)) : null,
    metro: options.showWalk ? null : club.nearestMetro,
    instagramUrl: club.instagramUrl,
  };
}

export function toHubPin(club: HubClub): DirectoryMapPin | null {
  if (!club.mapPoint) return null;
  return {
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
    rank: club.rank,
    // Verified pick: badge, never a score number (conductor rule).
    score: club.verifiedPick ? null : club.score,
    googleRating: club.googleRating,
    googleReviewCount: club.googleReviewCount,
  };
}

/** Metro stops named in the listed club profiles, most frequent first. */
export function collectMetroStops(clubs: HubClub[], limit = 5): Array<{ station: string; lines: string[]; count: number }> {
  const stops = new Map<string, { station: string; lines: Set<string>; count: number }>();
  for (const club of clubs) {
    if (!club.nearestMetro) continue;
    const key = club.nearestMetro.station.toLowerCase();
    const entry = stops.get(key) ?? { station: club.nearestMetro.station, lines: new Set<string>(), count: 0 };
    entry.count += 1;
    club.nearestMetro.lines.forEach((line) => entry.lines.add(line));
    stops.set(key, entry);
  }
  return Array.from(stops.values())
    .sort((a, b) => b.count - a.count || a.station.localeCompare(b.station))
    .slice(0, limit)
    .map((entry) => ({ station: entry.station, lines: Array.from(entry.lines).sort(), count: entry.count }));
}

export function formatList(items: string[], lang: Locale, type: 'conjunction' | 'disjunction' = 'conjunction'): string {
  try {
    return new Intl.ListFormat(toIntlLocale(lang), { style: 'long', type }).format(items);
  } catch {
    return items.join(', ');
  }
}

/** FAQ entries every hub shares: the best-ranked club, walk-in policy and metro stops. */
export function buildSharedHubFaq(
  clubs: HubClub[],
  metroStops: Array<{ station: string; lines: string[] }>,
  lang: Locale,
  t: DirectoryTranslator
): FaqItem[] {
  const faq: FaqItem[] = [];
  const top = clubs
    .filter((club) => club.rank !== null && club.score !== null)
    .sort((a, b) => (a.rank as number) - (b.rank as number))[0];
  if (top) {
    faq.push({
      q: t('seo.hub.faq.top_q'),
      // The SCM Verified pick is never described by its score number (conductor rule).
      a: top.verifiedPick
        ? t('seo.hub.faq.top_a_verified', { name: top.name, rank: top.rank as number })
        : t('seo.hub.faq.top_a', { name: top.name, rank: top.rank as number, score: top.score as number }),
    });
  }
  faq.push({ q: t('seo.hub.faq.walkin_q'), a: t('seo.hub.faq.walkin_a') });
  if (metroStops.length > 0) {
    const stops = metroStops
      .slice(0, 3)
      .map((stop) => (stop.lines.length > 0 ? `${stop.station} (${stop.lines.join(', ')})` : stop.station));
    faq.push({ q: t('seo.hub.faq.metro_q'), a: t('seo.hub.faq.metro_a', { stops: formatList(stops, lang) }) });
  }
  return faq;
}

/** Internal links to the other hubs, the ranked page, the city map and the guide. */
export function buildRelatedHubLinks(
  index: HubIndex,
  lang: Locale,
  t: DirectoryTranslator,
  current: { landmark?: string; area?: string } = {}
): { landmarks: HubLinkItem[]; areas: HubLinkItem[]; more: HubLinkItem[] } {
  return {
    landmarks: index.landmarks
      .filter((entry) => entry.config.slug !== current.landmark)
      .map((entry) => ({
        href: `/${lang}${landmarkHubPath(entry.config.slug)}`,
        label: entry.config.name[lang],
        meta: String(entry.count),
      })),
    areas: index.areas
      .filter((entry) => entry.config.slug !== current.area)
      .map((entry) => ({
        href: `/${lang}${areaHubPath(entry.config.slug)}`,
        label: entry.config.name[lang],
        meta: String(entry.count),
      })),
    more: [
      { href: `/${lang}${BARCELONA_RANKED_PAGE_PATH}`, label: t('seo.hub.ranked_cta') },
      { href: `/${lang}/spain/barcelona/clubs`, label: t('seo.hub.directory_cta') },
      { href: `/${lang}${howToJoinGuidePath()}`, label: t('seo.hub.guide_cta') },
      ...(current.landmark ? [{ href: `/${lang}${landmarkHubIndexPath()}`, label: t('seo.hub.all_landmarks') }] : []),
    ],
  };
}
