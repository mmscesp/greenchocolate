'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Info } from 'lucide-react';
import ClubDirectoryMapView from '@/components/clubs/ClubDirectoryMapView';
import type { ClubMapPinMeta } from '@/components/clubs/ClubDirectoryMap';
import { Disclosure } from '@/components/directory/ui';
import { useLanguage } from '@/hooks/useLanguage';
import type { ClubCard as ClubCardType } from '@/app/actions/clubs';
import { CollectionPageStructuredData } from '@/components/StructuredData';
import { toAbsoluteUrl } from '@/lib/seo';
import { DEFAULT_CITY_MAP_CENTER, type GeoCoordinate } from '@/lib/club-map';

const BARCELONA_READING = [
  { href: '/editorial/barcelona-club-reality-what-most-people-get-wrong', titleKey: 'city.barcelona.reading.reality.title' },
  { href: '/editorial/barcelona-club-red-flags', titleKey: 'city.barcelona.reading.red_flags.title' },
  { href: '/editorial/barcelona-membership-rules-2026', titleKey: 'city.barcelona.reading.membership.title' },
  { href: '/editorial/why-barcelona-clubs-are-under-pressure-2026', titleKey: 'city.barcelona.reading.pressure.title' },
] as const;

interface ClubsPageClientProps {
  initialClubs: ClubCardType[];
  /** Kept for callers; areas and tags are now derived from the clubs themselves. */
  neighborhoods?: string[];
  amenities?: string[];
  vibes?: string[];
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
  /** Server-rendered blocks shown after the list (area links). */
  rankedTeaser?: ReactNode;
  /** SCM rank/score per club id: score rings on cards, halos on pins, Top 10 chip. */
  pinMeta?: Record<string, ClubMapPinMeta>;
  /** Ranked page link in the title strip. */
  rankedHref?: string;
}

/**
 * City directory: a map app above the fold (title strip, filter bar, list + map), with the
 * crawlable long-form blocks (area links, "About this directory") at the end of the list.
 */
export default function ClubsPageClient({
  initialClubs,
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

  const pageSubtitle = cityContext?.subtitle ?? t('clubs.subtitle');
  const cityName = cityContext?.cityName ?? 'Barcelona';
  const title = cityContext?.heading
    ? `${cityContext.heading.before}${cityContext.heading.highlight}${cityContext.heading.after}`.replace(/\s+/g, ' ').trim()
    : cityContext?.title ?? t('clubs.title');

  return (
    <div className="min-h-screen bg-bg-base font-sans text-white selection:bg-brand/30 selection:text-white">
      <CollectionPageStructuredData
        schema={{
          name: cityContext?.title ?? t('clubs.title'),
          description: pageSubtitle,
          url: toAbsoluteUrl(cityContext ? `/${language}/spain/${cityContext.citySlug}/clubs` : `/${language}/spain/barcelona/clubs`),
          numberOfItems: initialClubs.length,
        }}
      />

      <ClubDirectoryMapView
        clubs={initialClubs}
        cityCenter={cityCenter}
        pinMeta={pinMeta}
        header={{ title, lead: pageSubtitle, rankedHref }}
        listFooter={
          <>
            {rankedTeaser}
            <Disclosure
              title={tr('directory.ui.about_directory', 'About this directory')}
              summary={tr('directory.ui.about_directory_summary', 'Verified profiles vs public listings')}
              icon={<Info className="h-5 w-5" aria-hidden="true" />}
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
                {/* Reading list moved here from the retired /spain/barcelona landing page (now a 308 to this directory). */}
                {cityContext?.citySlug === 'barcelona' ? (
                  <div>
                    <h3 className="text-[15px] font-semibold text-white">{t('city.barcelona.reading.eyebrow')}</h3>
                    <ul className="mt-2 space-y-1">
                      {BARCELONA_READING.map((guide) => (
                        <li key={guide.href}>
                          <Link href={`/${language}${guide.href}`} prefetch={false} className="inline-flex min-h-[2.5rem] items-center text-brand underline-offset-4 hover:underline">
                            {t(guide.titleKey)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </Disclosure>
          </>
        }
      />
    </div>
  );
}
