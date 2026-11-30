import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import rankedPageCopy from '@/data/import/ranked-page-copy.json';
import { JsonLd } from '@/components/JsonLd';
import type { DirectoryMapPin } from '@/components/directory/DirectoryMap';
import RankedExplorer from '@/components/directory/RankedExplorer';
import type { RankedFilterOption, RankedListItem } from '@/components/directory/ranked-types';
import { FaqSection } from '@/components/directory/FaqSection';
import RelatedGuides from '@/components/directory/RelatedGuides';
import { Disclosure, PageHeader, SectionHeading, ds } from '@/components/directory/ui';
import { getRankedClubs, getRankedCoverImage, type RankedClub } from '@/lib/directory/directory-data';
import {
  SCM_SCORE_CATEGORIES,
  SCM_SCORE_MAX,
  buildFaqPageJsonLd,
  buildRankedItemListJsonLd,
  sanitizeFaq,
} from '@/lib/directory/scm-score';
import { getRankedTagline } from '@/lib/directory/ranked-tagline';
import { resolveClubTags } from '@/lib/directory/tags';
import {
  createDirectoryTranslator,
  formatCheckedDate,
  formatCount,
  formatRating,
  type DirectoryTranslator,
} from '@/lib/directory/translate';
import { getDictionary } from '@/lib/dictionary';
import type { Locale } from '@/lib/i18n-config';
import { getClubStatusLabel, sanitizePublicLocationText } from '@/lib/public-club-safety';
import {
  buildBreadcrumbJsonLd,
  buildNoIndexFollowMetadata,
  buildRestrictedLanguageAlternates,
  isLocale,
  toAbsoluteUrl,
} from '@/lib/seo';
import { BARCELONA_RANKED_PAGE_PATH, INDEXED_RANKED_PAGE_LOCALES } from '@/lib/seo/club-indexing';
import { ArrowRight, CalendarCheck, CheckCircle2, ListNumbers } from '@/lib/icons';
import { cn } from '@/lib/utils';
import { HubLinkChips } from '@/components/directory/HubPage';
import { buildRelatedHubLinks } from '@/components/directory/hub-builders';
import { getCityHubClubs } from '@/lib/directory/hub-data';
import { buildHubIndex } from '@/lib/directory/hubs';

// ISR, consistent with club profile pages: ranks fill in as the import/enrichment lands.
export const revalidate = 3600;

const RANKED_CITY_SLUG = 'barcelona';
const OG_IMAGE_PATH = '/images/BarcelonaMapBG.webp';
/** Google data for the index was checked on this date (see ranked-page-copy.json). */
const INDEX_CHECKED_ON = '2026-11-29';
/** Methodology bar segments, strongest category first. */
const METHOD_TONES = ['bg-brand', 'bg-brand/75', 'bg-brand/60', 'bg-brand/40', 'bg-brand/25'];

type RankedCopyLocale = keyof typeof rankedPageCopy;
type RankedCopy = (typeof rankedPageCopy)[RankedCopyLocale];

interface PageProps {
  params: Promise<{ lang: string; city: string }>;
}

function isIndexedRankedLocale(lang: string): lang is (typeof INDEXED_RANKED_PAGE_LOCALES)[number] {
  return (INDEXED_RANKED_PAGE_LOCALES as readonly string[]).includes(lang);
}

/** en/es/de have their own copy; fr renders the English copy and is noindex,follow. */
function getRankedCopy(lang: string): RankedCopy {
  return lang in rankedPageCopy ? rankedPageCopy[lang as RankedCopyLocale] : rankedPageCopy.en;
}

/** Groups spellings such as "L'Eixample" / "Eixample" under one area-filter key. */
function areaKeyOf(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^(l['’]\s*|el\s+|la\s+)/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function toListItem(club: RankedClub, lang: Locale, t: DirectoryTranslator): RankedListItem {
  const href = `/${lang}/clubs/${club.slug}`;
  const district = sanitizePublicLocationText(club.district);
  const verifiedPick = club.staticOverride || getClubStatusLabel(club) === 'Verified Profile';
  const rating = club.googleRating ? formatRating(club.googleRating, lang) : null;
  const reviewCount = club.googleReviewCount ? formatCount(club.googleReviewCount, lang) : null;

  const mapPin: DirectoryMapPin | null = club.mapPoint
    ? {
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
        score: club.score,
        googleRating: club.googleRating,
        googleReviewCount: club.googleReviewCount,
      }
    : null;

  return {
    id: club.id,
    slug: club.slug,
    href,
    name: club.name,
    rank: club.rank,
    score: club.score,
    verifiedPick,
    logoUrl: club.logoUrl,
    // Only the verified pick shows a venue photo (its own vetted cover); every other card uses the logo tile.
    coverUrl: verifiedPick ? getRankedCoverImage(club) : null,
    neighborhood: sanitizePublicLocationText(club.neighborhood),
    areaKey: district ? areaKeyOf(district) : null,
    areaLabel: district,
    tagline: getRankedTagline(club, lang),
    tags: resolveClubTags(club, lang),
    rating,
    reviewCount,
    ratingLabel: rating && reviewCount ? t('directory.card.google_aria', { rating, count: reviewCount }) : null,
    instagramUrl: club.instagramUrl,
    mapPin,
  };
}

/** Area chips: districts with 2+ ranked clubs (most common spelling wins), biggest first. */
function buildAreaOptions(items: RankedListItem[]): RankedFilterOption[] {
  const groups = new Map<string, { count: number; labels: Map<string, number> }>();
  for (const item of items) {
    if (!item.areaKey || !item.areaLabel) continue;
    const group = groups.get(item.areaKey) ?? { count: 0, labels: new Map<string, number>() };
    group.count += 1;
    group.labels.set(item.areaLabel, (group.labels.get(item.areaLabel) ?? 0) + 1);
    groups.set(item.areaKey, group);
  }
  return Array.from(groups.entries())
    .map(([key, group]) => ({
      key,
      count: group.count,
      label: Array.from(group.labels.entries()).sort((a, b) => b[1] - a[1])[0][0],
    }))
    .filter((option) => option.count >= 2)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** Vibe/amenity chips that actually occur on at least two ranked clubs (max 8). */
function buildTagOptions(items: RankedListItem[]): RankedFilterOption[] {
  const counts = new Map<string, RankedFilterOption>();
  for (const item of items) {
    for (const tag of item.tags) {
      const key = `${tag.kind}:${tag.key}`;
      const entry = counts.get(key) ?? { key, label: tag.label, icon: tag.icon, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  return Array.from(counts.values())
    .filter((option) => option.count >= 2)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 8);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, city } = await params;
  if (!isLocale(lang) || city !== RANKED_CITY_SLUG) {
    return {};
  }

  const copy = getRankedCopy(lang);
  const canonical = toAbsoluteUrl(`/${lang}${BARCELONA_RANKED_PAGE_PATH}`);
  const imageUrl = toAbsoluteUrl(OG_IMAGE_PATH);

  return {
    title: { absolute: copy.title },
    description: copy.metaDescription,
    alternates: {
      canonical,
      languages: buildRestrictedLanguageAlternates(BARCELONA_RANKED_PAGE_PATH, INDEXED_RANKED_PAGE_LOCALES),
    },
    openGraph: {
      type: 'article',
      url: canonical,
      siteName: 'SocialClubsMaps',
      title: copy.title,
      description: copy.metaDescription,
      locale: lang === 'es' ? 'es_ES' : lang === 'de' ? 'de_DE' : lang === 'fr' ? 'fr_FR' : 'en_US',
      images: [{ url: imageUrl, alt: copy.h1 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: copy.title,
      description: copy.metaDescription,
      images: [imageUrl],
    },
    ...(isIndexedRankedLocale(lang) ? {} : buildNoIndexFollowMetadata()),
  };
}

export default async function BestCannabisClubsPage({ params }: PageProps) {
  const { lang: rawLang, city } = await params;
  if (!isLocale(rawLang) || city !== RANKED_CITY_SLUG) {
    notFound();
  }
  const lang: Locale = rawLang;

  const [dictionary, rankedClubs, hubClubs] = await Promise.all([
    getDictionary(lang),
    getRankedClubs(RANKED_CITY_SLUG),
    getCityHubClubs(RANKED_CITY_SLUG),
  ]);
  const t = createDirectoryTranslator(dictionary);
  // Internal links to every landmark / neighbourhood hub and the how-to-join guide.
  const hubLinks = buildRelatedHubLinks(buildHubIndex(hubClubs), lang, t);
  const copy = getRankedCopy(lang);
  const faq = sanitizeFaq(copy.faq);
  const checkedOn = formatCheckedDate(`${INDEX_CHECKED_ON}T12:00:00Z`, lang);

  // Display order = rank order from getRankedClubs; the rank-1 entry renders as the feature card.
  const items = rankedClubs.map((club) => toListItem(club, lang, t));
  const areaOptions = buildAreaOptions(items);
  const tagOptions = buildTagOptions(items);

  const itemListJsonLd = buildRankedItemListJsonLd(
    copy.h1,
    items.map((item, index) => ({ rank: index + 1, name: item.name, url: toAbsoluteUrl(item.href) }))
  );
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: t('nav.home'), path: `/${lang}` },
    { name: 'Barcelona', path: `/${lang}/spain/barcelona/clubs` },
    { name: t('directory.ranked.breadcrumb'), path: `/${lang}${BARCELONA_RANKED_PAGE_PATH}` },
  ]);
  const faqJsonLd = buildFaqPageJsonLd(faq);
  const [first, second, third] = items;

  return (
    <>
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}

      <main className="min-h-screen bg-bg-base pb-28 text-white lg:pb-20">
        <PageHeader
          breadcrumbs={[
            { name: t('nav.home'), href: `/${lang}` },
            { name: 'Barcelona', href: `/${lang}/spain/barcelona/clubs` },
            { name: t('directory.ranked.breadcrumb') },
          ]}
          title={copy.h1}
          lead={t('directory.ranked.subtitle')}
          containerClassName="mx-auto w-full max-w-7xl px-4 pb-6 pt-24 sm:px-6 sm:pb-8 sm:pt-28 lg:px-8"
          meta={
            <>
              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-200">
                <ListNumbers className="h-4 w-4 text-brand" aria-hidden="true" />
                {t('directory.ranked.stat_ranked', { count: items.length })}
              </span>
              {checkedOn ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                  {t('directory.ranked.stat_checked', { date: checkedOn })}
                </span>
              ) : null}
              <a href="#methodology" className="inline-flex min-h-[2.5rem] items-center gap-1 font-semibold text-brand hover:underline">
                {t('directory.ranked.stat_method')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </>
          }
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {items.length === 0 ? (
            <p className={cn(ds.card, 'p-8 text-center text-zinc-400')}>{t('directory.ranked.empty')}</p>
          ) : (
            <RankedExplorer
              items={items}
              areas={areaOptions}
              tagOptions={tagOptions}
              labels={{
                topHeading: t('directory.ranked.top_heading'),
                featureLabel: t('directory.ranked.feature_label'),
                listHeading: t('directory.ranked.list_heading'),
                filterAll: t('directory.ranked.filter_all'),
                filterArea: t('directory.ranked.filter_area'),
                filterTags: t('directory.ranked.filter_tags'),
                filterClear: t('directory.ranked.filter_clear'),
                filterEmpty: t('directory.ranked.filter_empty'),
                filterResults: t('directory.ranked.filter_results'),
                showMap: t('directory.ranked.show_map'),
                showList: t('directory.ranked.show_list'),
                mapTitle: t('directory.ranked.map_title'),
                verified: t('directory.card.verified'),
                verifiedPick: t('directory.ranked.verified_pick'),
                viewClub: t('directory.card.view_club'),
                scoreAria: t('directory.card.score_aria'),
                instagram: t('directory.card.instagram'),
                scoreTitle: t('directory.score.title'),
              }}
            />
          )}

          <div className="mt-16 max-w-3xl space-y-12">
            {/* Methodology: one visual bar + legend; the full text stays crawlable but collapsed. */}
            <section id="methodology" aria-labelledby="methodology-heading" className="scroll-mt-28">
              <SectionHeading id="methodology-heading">{t('directory.ranked.method_heading')}</SectionHeading>
              <div className={cn(ds.card, 'p-4 sm:p-5')}>
                <p className={ds.meta}>{t('directory.ranked.method_lead', { max: SCM_SCORE_MAX })}</p>
                <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-white/5" aria-hidden="true">
                  {SCM_SCORE_CATEGORIES.map(({ key, max }, index) => (
                    <span
                      key={key}
                      className={cn('h-full border-r-2 border-bg-base last:border-r-0', METHOD_TONES[index])}
                      style={{ width: `${(max / SCM_SCORE_MAX) * 100}%` }}
                    />
                  ))}
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-5">
                  {SCM_SCORE_CATEGORIES.map(({ key, max }, index) => (
                    <div key={key} className="flex min-w-0 items-center gap-2 text-[13px]">
                      <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', METHOD_TONES[index])} aria-hidden="true" />
                      <dt className="leading-tight text-zinc-300">{t(`directory.score.category.${key}`)}</dt>
                      <dd className="ml-auto shrink-0 font-semibold tabular-nums text-white sm:ml-0">{max}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <Disclosure title={t('directory.ranked.method_more')} headingLevel="h3" className="mt-2">
                <span className="sr-only">{copy.methodology.heading}</span>
                <p>{copy.methodology.body}</p>
              </Disclosure>
            </section>

            {/* About + how to choose: crawlable, collapsed */}
            <Disclosure title={t('directory.ranked.about_title')}>
              <div className="space-y-3">
                <p>
                  {t('directory.ranked.about_1', { count: items.length })}
                  {first && second && third
                    ? ` ${t('directory.ranked.about_top', { first: first.name, second: second.name, third: third.name })}`
                    : null}
                </p>
                <p>{t('directory.ranked.about_2')}</p>
              </div>
              <h3 className="mt-5 text-[15px] font-semibold text-white">{t('directory.ranked.how_to_choose')}</h3>
              <ul className="mt-3 space-y-2.5">
                {copy.howToChoose.map((tip) => (
                  <li key={tip} className="flex gap-2.5">
                    <CheckCircle2 className="mt-1.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Disclosure>

            {/* FAQ: collapsed; answers stay in the HTML and match the FAQPage JSON-LD */}
            <FaqSection title={t('directory.ranked.faq_heading')} items={faq} openFirst={false} />

            <RelatedGuides lang={lang} context={{ kind: 'ranked' }} maxColumns={2} />

            {hubLinks.landmarks.length > 0 || hubLinks.areas.length > 0 ? (
              <section aria-labelledby="ranked-hubs-heading">
                <SectionHeading id="ranked-hubs-heading">{t('seo.ranked.hubs_heading')}</SectionHeading>
                <div className="space-y-3">
                  <HubLinkChips items={hubLinks.landmarks} />
                  <HubLinkChips items={hubLinks.areas} />
                  <HubLinkChips items={hubLinks.more.filter((item) => !item.href.endsWith(BARCELONA_RANKED_PAGE_PATH) && !item.href.endsWith('/clubs'))} />
                </div>
              </section>
            ) : null}

            <section className="flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-8 sm:flex-row sm:items-center">
              <p className={ds.meta}>{t('directory.ranked.directory_hint')}</p>
              <Link href={`/${lang}/spain/barcelona/clubs`} className={cn(ds.btnSecondary, 'shrink-0')}>
                {t('directory.ranked.directory_cta')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
