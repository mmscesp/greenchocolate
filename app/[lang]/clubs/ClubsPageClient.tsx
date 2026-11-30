'use client';

import { useCallback, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Info } from 'lucide-react';
import ClubDirectoryMapView from '@/components/clubs/ClubDirectoryMapView';
import type { ClubMapPinMeta } from '@/components/clubs/ClubDirectoryMap';
import { Disclosure, PageHeader, ds } from '@/components/directory/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { getClubs, ClubCard as ClubCardType } from '@/app/actions/clubs';
import { FilterOptions } from '@/lib/types';
import { CollectionPageStructuredData } from '@/components/StructuredData';
import { toAbsoluteUrl } from '@/lib/seo';
import { trackEvent } from '@/lib/analytics';
import { DEFAULT_CITY_MAP_CENTER, type GeoCoordinate } from '@/lib/club-map';
import { cn } from '@/lib/utils';

interface ClubsPageClientProps {
  initialClubs: ClubCardType[];
  neighborhoods: string[];
  amenities: string[];
  vibes: string[];
  cityContext?: {
    cityName: string;
    citySlug: string;
    backHref: string;
    backLabel: string;
    title: string;
    subtitle: string;
    /** SEO H1 pieces ("Barcelona " + "Cannabis Clubs" + " & Social Clubs"), rendered as one plain heading. */
    heading?: { before: string; highlight: string; after: string };
  };
  cityCenter?: GeoCoordinate;
  /** Server-rendered blocks shown under the map explorer (area links). */
  rankedTeaser?: ReactNode;
  /** SCM rank/score per club id: score rings on cards and pin popups. */
  pinMeta?: Record<string, ClubMapPinMeta>;
  /** Ranked page link for the header meta line. */
  rankedHref?: string;
}

const EMPTY_FILTERS: FilterOptions = {
  neighborhood: '',
  amenities: [],
  vibes: [],
  isVerified: false,
  priceRange: [],
  rating: 0,
};

/**
 * City directory: compact header, then the map explorer (full-bleed map + draggable sheet on phones,
 * list + map side by side on desktop), then area links and a collapsed explainer.
 */
export default function ClubsPageClient({
  initialClubs,
  neighborhoods,
  amenities,
  vibes,
  cityContext,
  cityCenter = DEFAULT_CITY_MAP_CENTER,
  rankedTeaser,
  pinMeta,
  rankedHref,
}: ClubsPageClientProps) {
  const { t, language } = useLanguage();
  const tr = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };
  const [clubs, setClubs] = useState<ClubCardType[]>(initialClubs);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>(EMPTY_FILTERS);
  const citySlug = cityContext?.citySlug ?? 'barcelona';

  const handleFiltersChange = useCallback(async (newFilters: FilterOptions) => {
    setFilters(newFilters);
    setLoading(true);
    trackEvent('clubs_directory_filter_change', { city_slug: citySlug, verified_only: newFilters.isVerified });
    try {
      const result = await getClubs({
        citySlug: cityContext?.citySlug,
        neighborhood: newFilters.neighborhood || undefined,
        amenities: newFilters.amenities.length > 0 ? newFilters.amenities : undefined,
        vibes: newFilters.vibes.length > 0 ? newFilters.vibes : undefined,
        priceRange: newFilters.priceRange.length > 0 ? newFilters.priceRange : undefined,
        isVerified: newFilters.isVerified ? true : undefined,
      });
      setClubs(result);
    } catch (error) {
      console.error('Error fetching clubs:', error);
    } finally {
      setLoading(false);
    }
  }, [cityContext?.citySlug, citySlug]);

  const pageSubtitle = cityContext?.subtitle ?? t('clubs.subtitle');
  const cityName = cityContext?.cityName ?? 'Barcelona';
  const title = cityContext?.heading
    ? `${cityContext.heading.before}${cityContext.heading.highlight}${cityContext.heading.after}`.replace(/\s+/g, ' ').trim()
    : cityContext?.title ?? t('clubs.title');

  return (
    <div className="min-h-screen bg-bg-base pb-20 font-sans text-white selection:bg-brand/30 selection:text-white">
      <CollectionPageStructuredData
        schema={{
          name: cityContext?.title ?? t('clubs.title'),
          description: pageSubtitle,
          url: toAbsoluteUrl(cityContext ? `/${language}/spain/${cityContext.citySlug}/clubs` : `/${language}/spain/barcelona/clubs`),
          numberOfItems: clubs.length,
        }}
      />

      <PageHeader
        breadcrumbs={[
          { name: cityName, href: cityContext?.backHref ?? `/${language}/spain/barcelona` },
          { name: tr('clubs.title', 'Clubs') },
        ]}
        title={title}
        lead={pageSubtitle}
        className="pb-0"
        containerClassName="mx-auto w-full max-w-[90rem] px-4 pb-5 pt-24 sm:px-6 sm:pb-6 sm:pt-28 lg:px-8"
        meta={
          rankedHref ? (
            <Link href={rankedHref} className="inline-flex min-h-[2.5rem] items-center gap-1 font-semibold text-brand hover:underline">
              {tr('directory.ranked.teaser_cta', 'See the full ranking')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null
        }
      />

      <div className="mx-auto w-full max-w-[90rem] px-4 sm:px-6 lg:px-8">
        <ClubDirectoryMapView
          clubs={clubs}
          cityCenter={cityCenter}
          filters={filters}
          onFiltersChange={handleFiltersChange}
          neighborhoods={neighborhoods}
          amenities={amenities}
          vibes={vibes}
          loading={loading}
          pinMeta={pinMeta}
        />
      </div>

      <div className={cn(ds.container, 'mt-12 space-y-12 sm:mt-16 sm:space-y-16')}>
        {rankedTeaser}

        <Disclosure
          title={tr('directory.ui.about_directory', 'About this directory')}
          summary={tr('directory.ui.about_directory_summary', 'Verified profiles vs public listings')}
          icon={<Info className="h-5 w-5" aria-hidden="true" />}
          className="max-w-3xl"
        >
          <div className="space-y-4">
            <div>
              <h3 className="text-[15px] font-semibold text-white">{t('clubs.status_explainer.verified.title')}</h3>
              <p className="mt-1">{t('clubs.status_explainer.verified.body')}</p>
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-white">{t('clubs.status_explainer.public.title')}</h3>
              <p className="mt-1">{t('clubs.status_explainer.public.body')}</p>
            </div>
            {cityContext ? <p className="text-zinc-400">{t('city_clubs.lead').replaceAll('{{city}}', cityName)}</p> : null}
          </div>
        </Disclosure>
      </div>
    </div>
  );
}
