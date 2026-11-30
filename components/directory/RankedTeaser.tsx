import Link from 'next/link';
import { ClubRowCard, SectionHeading, type MetaItem } from '@/components/directory/ui';
import type { RankedClub } from '@/lib/directory/directory-data';
import { getRankedTagline } from '@/lib/directory/ranked-tagline';
import { resolveClubTags, type ResolvedTag } from '@/lib/directory/tags';
import type { DirectoryTranslator } from '@/lib/directory/translate';
import type { Locale } from '@/lib/i18n-config';
import { getClubStatusLabel, sanitizePublicLocationText } from '@/lib/public-club-safety';
import { ArrowRight } from '@/lib/icons';

export interface RankedTeaserItem {
  rank: number;
  slug: string;
  name: string;
  neighborhood: string | null;
  score: number | null;
  logoUrl: string | null;
  tagline: string | null;
  /** Kept for API compatibility; dense lists show no chips. */
  tags: ResolvedTag[];
  verifiedPick: boolean;
  /** Kept for API compatibility; Instagram lives on the club page. */
  instagramUrl: string | null;
  googleRating?: number | null;
  googleReviewCount?: number | null;
}

/** Maps ranked clubs (already in display order) to teaser items. */
export function toRankedTeaserItems(clubs: RankedClub[], lang: Locale, limit = 10): RankedTeaserItem[] {
  return clubs.slice(0, limit).map((club) => ({
    rank: club.rank,
    slug: club.slug,
    name: club.name,
    neighborhood: sanitizePublicLocationText(club.neighborhood),
    score: club.score,
    logoUrl: club.logoUrl,
    tagline: getRankedTagline(club, lang),
    tags: resolveClubTags(club, lang, 2),
    verifiedPick: club.staticOverride || getClubStatusLabel(club) === 'Verified Profile',
    instagramUrl: club.instagramUrl,
    googleRating: club.googleRating,
    googleReviewCount: club.googleReviewCount,
  }));
}

interface RankedTeaserProps {
  lang: string;
  rankedPageHref: string;
  items: RankedTeaserItem[];
  t: DirectoryTranslator;
}

/** "Top 10" strip linking into the ranked page (server component): the shared club card, two columns on desktop. */
export function RankedTeaser({ lang, rankedPageHref, items, t }: RankedTeaserProps) {
  if (items.length === 0) return null;
  const ratingFormat = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const countFormat = new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 });

  return (
    <section aria-labelledby="ranked-teaser-heading">
      <SectionHeading
        id="ranked-teaser-heading"
        action={
          <Link href={rankedPageHref} className="inline-flex min-h-[2.5rem] shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline">
            {t('directory.ranked.teaser_cta')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      >
        {t('directory.ranked.teaser_title')}
      </SectionHeading>

      <ol className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-5 sm:gap-x-4 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
        {items.map((item) => {
          const meta: MetaItem[] = [];
          if (item.neighborhood) meta.push({ kind: 'area', text: item.neighborhood });
          if (item.googleRating) {
            const rating = ratingFormat.format(item.googleRating);
            meta.push({
              kind: 'rating',
              rating,
              count: item.googleReviewCount ? countFormat.format(item.googleReviewCount) : null,
              label: t('directory.card.google_aria', { rating, count: item.googleReviewCount ?? 0 }),
            });
          }
          return (
            <li key={item.slug} className="w-[85%] max-w-[22rem] shrink-0 snap-start sm:w-auto sm:max-w-none">
              <ClubRowCard
                href={`/${lang}/clubs/${item.slug}`}
                name={item.name}
                logoUrl={item.logoUrl}
                rank={item.rank}
                meta={meta}
                tagline={item.tagline}
                score={item.verifiedPick ? null : item.score}
                verified={item.verifiedPick}
                labels={{
                  verified: t('directory.card.verified'),
                  scoreAria: (score) => t('directory.card.score_aria', { score }),
                }}
                className="h-full"
              />
            </li>
          );
        })}
      </ol>
    </section>
  );
}
