import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BookOpen, Footprints, Landmark } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { ClubLogo } from '@/components/directory/ClubLogo';
import { HubLinkChips } from '@/components/directory/HubPage';
import { buildRelatedHubLinks } from '@/components/directory/hub-builders';
import { getCityHubClubs } from '@/lib/directory/hub-data';
import {
  HUB_CITY_SLUG,
  INDEXED_HUB_LOCALES,
  buildHubIndex,
  howToJoinGuidePath,
  isIndexedHubLocale,
  landmarkHubIndexPath,
  landmarkHubPath,
  selectLandmarkHubClubs,
} from '@/lib/directory/hubs';
import { createDirectoryTranslator } from '@/lib/directory/translate';
import { getDictionary } from '@/lib/dictionary';
import type { Locale } from '@/lib/i18n-config';
import {
  buildBreadcrumbJsonLd,
  buildNoIndexFollowMetadata,
  buildRestrictedLanguageAlternates,
  isLocale,
  toAbsoluteUrl,
} from '@/lib/seo';

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ lang: string; city: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, city } = await params;
  if (!isLocale(lang) || city !== HUB_CITY_SLUG) return {};
  const t = createDirectoryTranslator(await getDictionary(lang));
  const path = landmarkHubIndexPath();
  const canonical = toAbsoluteUrl(`/${lang}${path}`);
  const title = t('seo.near_index.title');
  const description = t('seo.near_index.description');
  return {
    title: { absolute: title },
    description,
    alternates: { canonical, languages: buildRestrictedLanguageAlternates(path, INDEXED_HUB_LOCALES) },
    openGraph: { type: 'website', url: canonical, siteName: 'SocialClubsMaps', title, description },
    ...(isIndexedHubLocale(lang) ? {} : buildNoIndexFollowMetadata()),
  };
}

export default async function NearIndexPage({ params }: PageProps) {
  const { lang: rawLang, city } = await params;
  if (!isLocale(rawLang) || city !== HUB_CITY_SLUG) notFound();
  const lang: Locale = rawLang;

  const [dictionary, clubs] = await Promise.all([getDictionary(lang), getCityHubClubs(city)]);
  const t = createDirectoryTranslator(dictionary);
  const index = buildHubIndex(clubs);
  const related = buildRelatedHubLinks(index, lang, t);

  // Each tile previews the three closest club logos.
  const tiles = index.landmarks.map((entry) => ({
    ...entry,
    href: `/${lang}${landmarkHubPath(entry.config.slug)}`,
    preview: selectLandmarkHubClubs(entry.landmark.point, clubs)
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, 3),
  }));

  const path = `/${lang}${landmarkHubIndexPath()}`;
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('seo.near_index.h1'),
    numberOfItems: tiles.length,
    itemListElement: tiles.map((tile, position) => ({
      '@type': 'ListItem',
      position: position + 1,
      name: t('seo.hub.h1_landmark', { near: tile.config.near[lang] }),
      url: toAbsoluteUrl(tile.href),
    })),
  };
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: t('nav.home'), path: `/${lang}` },
    { name: 'Barcelona', path: `/${lang}/spain/barcelona/clubs` },
    { name: t('seo.hub.breadcrumb_near'), path },
  ]);

  return (
    <>
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <main className="min-h-screen bg-bg-base pb-20 text-white">
        <section className="relative overflow-hidden border-b border-white/[0.06]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,hsl(var(--brand)/0.18),transparent_45%)]" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-24 sm:px-6 sm:pt-28 lg:px-8 lg:pb-8">
            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-zinc-500">
              <ol className="flex flex-wrap items-center gap-1.5">
                <li><Link href={`/${lang}`} className="hover:text-white">{t('nav.home')}</Link></li>
                <li aria-hidden="true">/</li>
                <li><Link href={`/${lang}/spain/barcelona/clubs`} className="hover:text-white">Barcelona</Link></li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-zinc-300">{t('seo.hub.breadcrumb_near')}</li>
              </ol>
            </nav>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-brand">{t('seo.hub.eyebrow_landmark')}</p>
            <h1 className="max-w-3xl font-serif text-[1.9rem] font-bold leading-[1.1] sm:text-5xl">{t('seo.near_index.h1')}</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-zinc-300 sm:text-lg">{t('seo.near_index.subtitle')}</p>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          <h2 className="sr-only">{t('seo.near_index.landmarks_heading')}</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tiles.map((tile) => (
              <li key={tile.config.slug} className="min-w-0">
                <Link
                  href={tile.href}
                  className="group flex h-full items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 transition-colors hover:border-brand/40 hover:bg-white/[0.06]"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-300/15 text-amber-300">
                    <Landmark className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-serif text-lg font-bold text-white group-hover:text-brand">
                      {tile.config.name[lang]}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400">
                      <Footprints className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                      {t('seo.near_index.card_meta', { count: tile.count })}
                    </span>
                    <span className="mt-2 flex -space-x-2" aria-hidden="true">
                      {tile.preview.map((club) => (
                        <ClubLogo key={club.id} name={club.name} logoUrl={club.logoUrl} size={28} className="rounded-lg ring-2 ring-bg-base" />
                      ))}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 group-hover:text-brand" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>

          {related.areas.length > 0 ? (
            <section aria-labelledby="near-areas-heading" className="mt-12">
              <h2 id="near-areas-heading" className="mb-4 font-serif text-xl font-bold sm:text-2xl">
                {t('seo.near_index.areas_heading')}
              </h2>
              <HubLinkChips items={related.areas} />
            </section>
          ) : null}

          <section className="mt-12 flex flex-col items-start gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
            <HubLinkChips items={related.more.filter((item) => !item.href.endsWith(howToJoinGuidePath()))} />
            <Link
              href={`/${lang}${howToJoinGuidePath()}`}
              className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-black"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              {t('seo.hub.guide_cta')}
            </Link>
          </section>
        </div>
      </main>
    </>
  );
}
