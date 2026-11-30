import Link from 'next/link';
import { LocateFixed, Map as MapIcon, Search } from 'lucide-react';
import type { DirectoryMapPin } from '@/components/directory/DirectoryMap';
import BarcelonaSprite from '@/components/home/BarcelonaSprite';
import CountUp from '@/components/home/CountUp';
import DistrictMap, { type DistrictMapItem } from '@/components/home/DistrictMap';
import HomeMapPreview from '@/components/home/HomeMapPreview';
import RelatedGuides from '@/components/directory/RelatedGuides';
import { BeforeYouGoSection, LandmarksSection, SectionHeader, TopPicksSection, TrustLine, VibesSection } from '@/components/home/HomeSections';
import type { HomeLandmark, HomeMapDot, HomePick, HomeTourStop, HomeVibe } from '@/lib/directory/home-view';
import { toIntlLocale, type DirectoryTranslator } from '@/lib/directory/translate';

export interface DirectoryHomeProps {
  lang: string;
  t: DirectoryTranslator;
  clubCount: number;
  pins: DirectoryMapPin[];
  tour: HomeTourStop[];
  heroPoster: string | null;
  picks: HomePick[];
  districts: DistrictMapItem[];
  dots: HomeMapDot[];
  landmarks: HomeLandmark[];
  vibes: HomeVibe[];
  hrefs: { directory: string; ranked: string; guide: string; safetyKit: string };
}

/**
 * Directory-first homepage. The hero is the live map of Barcelona on a slow camera tour of the top
 * clubs, with search, "Open the map" and "Near me" on top. Below: top picks, the district map,
 * landmarks with walking rings, vibe collections and "before you go". Server component; the hero
 * map, district map, count and carousels hydrate.
 */
export default function DirectoryHome({
  lang,
  t,
  clubCount,
  pins,
  tour,
  heroPoster,
  picks,
  districts,
  dots,
  landmarks,
  vibes,
  hrefs,
}: DirectoryHomeProps) {
  const nearHref = `${hrefs.directory}?near=1`;
  const rise = 'motion-safe:animate-[scm-rise_.8s_cubic-bezier(.2,.7,.2,1)_both]';

  return (
    <div className="bg-bg-base font-sans text-white">
      <BarcelonaSprite dots={dots} />

      {/* 1. Hero: the live map is the stage. One screen on every device. */}
      <section aria-labelledby="home-hero-heading" className="relative isolate h-[100svh] min-h-[37rem] overflow-hidden lg:max-h-[64rem] lg:min-h-[40rem]">
        <HomeMapPreview
          lang={lang}
          pins={pins}
          tour={tour}
          poster={heroPoster}
          labels={{ verified: t('directory.card.verified'), rank: t('home.directory.tour_rank') }}
          className="absolute inset-0"
        />

        {/* Scrims: navbar legibility on top; copy legibility bottom (phones) / left (desktop); fade into the page. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#05090f]/90 to-transparent" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(0deg,hsl(var(--bg-base))_0%,hsl(var(--bg-base)/0.94)_34%,hsl(var(--bg-base)/0.35)_58%,transparent_74%)] lg:bg-[linear-gradient(90deg,hsl(var(--bg-base)/0.97)_0%,hsl(var(--bg-base)/0.86)_30%,hsl(var(--bg-base)/0.2)_56%,transparent_70%)]"
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden h-40 bg-gradient-to-t from-bg-base to-transparent lg:block" />

        <div className="pointer-events-none relative z-20 mx-auto flex h-full w-full max-w-7xl flex-col justify-end px-4 pb-[max(1.75rem,calc(env(safe-area-inset-bottom)+0.75rem))] sm:px-6 lg:justify-center lg:px-10 lg:pb-0 lg:pt-16">
          <div className="pointer-events-auto w-full max-w-[34rem]">
            <p className={`inline-flex h-8 items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#08111b]/70 pl-3 pr-3.5 text-[13px] font-semibold text-zinc-200 backdrop-blur-md ${rise}`}>
              <span aria-hidden="true" className="relative inline-flex h-2 w-2">
                <span className="absolute inset-0 rounded-full bg-brand motion-safe:animate-[scm-ping_2s_ease-out_infinite]" />
                <span className="relative h-2 w-2 rounded-full bg-brand" />
              </span>
              <span>
                <CountUp value={clubCount} locale={toIntlLocale(lang)} className="text-white" /> {t('home.directory.live_count')}
              </span>
            </p>

            <h1
              id="home-hero-heading"
              className="mt-4 max-w-[11ch] font-serif text-[2.875rem] font-black leading-[0.95] tracking-[-0.025em] text-white [text-wrap:balance] sm:text-[4rem] lg:mt-6 lg:text-[5.25rem]"
            >
              {t('home.directory.h1')}
            </h1>
            <p className={`mt-3 max-w-[26rem] text-[15px] leading-6 text-zinc-300 [text-wrap:pretty] sm:text-[17px] sm:leading-7 lg:mt-5 ${rise} [animation-delay:120ms]`}>
              {t('home.directory.hero_sub')}
            </p>

            <div
              className={`mt-5 rounded-[1.75rem] border border-white/[0.1] bg-[#08111b]/85 p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] sm:bg-[#08111b]/60 sm:backdrop-blur-xl lg:mt-8 ${rise} [animation-delay:220ms]`}
            >
              <form action={hrefs.directory} method="get" role="search" className="relative">
                <label htmlFor="home-club-search" className="sr-only">
                  {t('home.directory.search_label')}
                </label>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
                <input
                  id="home-club-search"
                  type="search"
                  name="search"
                  maxLength={80}
                  autoComplete="off"
                  enterKeyHint="search"
                  placeholder={t('home.directory.search_placeholder')}
                  className="h-14 w-full rounded-[1.25rem] border border-white/[0.08] bg-white/[0.06] pl-12 pr-[6.75rem] text-base text-white outline-none transition-colors placeholder:text-zinc-400 hover:border-white/20 focus:border-brand/70 focus:bg-white/[0.09]"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 inline-flex h-10 -translate-y-1/2 items-center rounded-xl bg-white/[0.12] px-4 text-sm font-semibold text-white transition-colors hover:bg-white/[0.2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {t('home.directory.search_submit')}
                </button>
              </form>
              <div data-testid="hero-desktop-cta-group" className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  href={hrefs.directory}
                  className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-[1.25rem] bg-brand px-4 text-[15px] font-semibold text-black transition-colors hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <MapIcon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                  {t('home.directory.open_map')}
                </Link>
                <Link
                  href={nearHref}
                  className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-[1.25rem] border border-white/[0.14] bg-white/[0.05] px-4 text-[15px] font-semibold text-white transition-colors hover:border-white/30 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <LocateFixed className="h-[1.125rem] w-[1.125rem] text-brand" aria-hidden="true" />
                  {t('directory.ui.near_me')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl space-y-20 px-4 pb-20 pt-10 sm:space-y-28 sm:px-6 sm:pt-16 lg:px-8">
        {/* 2. Top picks: the SCM Verified pick, then ranks 2-7. */}
        <TopPicksSection picks={picks} lang={lang} t={t} rankedHref={hrefs.ranked} />

        {/* 3. Districts: the city as a map, shaded by clubs. */}
        <section aria-labelledby="home-districts-heading">
          <SectionHeader id="home-districts-heading" title={t('home.directory.districts_title')} lead={t('home.directory.districts_lead')} />
          <DistrictMap
            lang={lang}
            districts={districts}
            labels={{
              list: t('home.directory.districts_list'),
              empty: t('home.directory.district_empty'),
              sea: t('home.directory.sea'),
              north: t('home.directory.north'),
              credit: t('home.directory.map_credit'),
            }}
          />
        </section>

        {/* 4. Landmarks: walking rings. */}
        <LandmarksSection landmarks={landmarks} lang={lang} t={t} />

        {/* 5. Vibes. */}
        <VibesSection vibes={vibes} lang={lang} t={t} />

        {/* 6. Before you go + trust line. */}
        <div className="space-y-10">
          <BeforeYouGoSection t={t} hrefs={{ safetyKit: hrefs.safetyKit, guide: hrefs.guide }} />
          {/* 7. Guides: the four most useful reads. */}
          <RelatedGuides lang={lang} context={{ kind: 'home' }} variant="home" className="pt-6 sm:pt-10" />
          <TrustLine text={t('home.directory.trust_line')} />
        </div>
      </div>
    </div>
  );
}
