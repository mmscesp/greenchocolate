import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import rankedPageCopy from '@/data/import/ranked-page-copy.json';
import { JsonLd } from '@/components/JsonLd';
import DirectoryMap, { type DirectoryMapPin } from '@/components/directory/DirectoryMap';
import { FaqSection } from '@/components/directory/FaqSection';
import { ScmScoreBars } from '@/components/directory/ScmScore';
import { ConciergeLabel } from '@/components/landing/editorial-concierge/typography/ConciergeLabel';
import { EditorialHeading } from '@/components/landing/editorial-concierge/typography/EditorialHeading';
import { DEFAULT_CITY_MAP_CENTER } from '@/lib/club-map';
import { getRankedClubs, getRankedCoverImage, type RankedClub } from '@/lib/directory/directory-data';
import {
  SCM_INDEX_SIZE,
  SCM_SCORE_CATEGORIES,
  SCM_SCORE_MAX,
  STATIC_RANKED_OVERRIDES,
  buildFaqPageJsonLd,
  buildRankedItemListJsonLd,
  sanitizeFaq,
} from '@/lib/directory/scm-score';
import { createDirectoryTranslator, formatCheckedDate, formatCount, formatRating } from '@/lib/directory/translate';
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
import { getLocalizedClubContent } from '@/lib/seo/club-metadata';
import { BARCELONA_RANKED_PAGE_PATH, INDEXED_RANKED_PAGE_LOCALES } from '@/lib/seo/club-indexing';
import { ArrowRight, CheckCircle2, StarIcon, TrophyIcon } from '@/lib/icons';

// ISR, consistent with club profile pages: ranks fill in as the import/enrichment lands.
export const revalidate = 3600;

const RANKED_CITY_SLUG = 'barcelona';
const OG_IMAGE_PATH = '/images/BarcelonaMapBG.webp';
/** Google data for the index was checked on this date (see ranked-page-copy.json). */
const INDEX_CHECKED_ON = '2026-11-29';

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

function getCardDescription(club: RankedClub, lang: Locale): string | null {
  if (club.staticOverride) {
    const override = STATIC_RANKED_OVERRIDES.find((entry) => entry.slug === club.slug);
    const text = override?.shortDescription[lang] ?? override?.shortDescription.en;
    if (text) return text;
  }

  const localized =
    getLocalizedClubContent(club.localizedContent, lang) ?? getLocalizedClubContent(club.localizedContent, 'en');
  return localized?.shortDescription?.trim() || club.shortDescription?.trim() || null;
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

  const [dictionary, rankedClubs] = await Promise.all([getDictionary(lang), getRankedClubs(RANKED_CITY_SLUG)]);
  const t = createDirectoryTranslator(dictionary);
  const copy = getRankedCopy(lang);
  const faq = sanitizeFaq(copy.faq);
  const checkedOn = formatCheckedDate(`${INDEX_CHECKED_ON}T12:00:00Z`, lang);

  const itemListJsonLd = buildRankedItemListJsonLd(
    copy.h1,
    rankedClubs.map((club) => ({ rank: club.rank, name: club.name, url: toAbsoluteUrl(`/${lang}/clubs/${club.slug}`) }))
  );
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: t('nav.home'), path: `/${lang}` },
    { name: 'Barcelona', path: `/${lang}/spain/barcelona` },
    { name: t('directory.ranked.breadcrumb'), path: `/${lang}${BARCELONA_RANKED_PAGE_PATH}` },
  ]);
  const faqJsonLd = buildFaqPageJsonLd(faq);

  const mapPins: DirectoryMapPin[] = rankedClubs.flatMap((club) =>
    club.mapPoint
      ? [{
          id: club.id,
          slug: club.slug,
          name: `#${club.rank} ${club.name}`,
          neighborhood: club.neighborhood,
          district: club.district,
          cityName: club.cityName,
          citySlug: club.citySlug,
          images: [getRankedCoverImage(club)],
          isVerified: club.isVerified,
          verificationStatus: club.verificationStatus,
          listingTier: club.listingTier,
          mapPoint: club.mapPoint,
        }]
      : []
  );

  return (
    <>
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}

      <main className="min-h-screen bg-bg-base pb-24 text-white">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-white/10">
          <div className="absolute inset-0">
            <Image src={OG_IMAGE_PATH} alt="" fill priority sizes="100vw" className="object-cover opacity-40" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,10,14,0.55)_0%,rgba(2,10,14,0.85)_60%,hsl(var(--bg-base))_100%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(0,203,204,0.2),transparent_40%)]" />
          </div>

          <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-28 sm:px-6 lg:px-8 lg:pb-20 lg:pt-36">
            <nav aria-label="Breadcrumb" className="mb-6 text-xs text-zinc-400">
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <Link href={`/${lang}`} className="hover:text-white">{t('nav.home')}</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={`/${lang}/spain/barcelona`} className="hover:text-white">Barcelona</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-zinc-200">{t('directory.ranked.breadcrumb')}</li>
              </ol>
            </nav>
            <ConciergeLabel className="mb-4 block text-brand">{t('directory.ranked.eyebrow')}</ConciergeLabel>
            <EditorialHeading as="h1" size="xl" className="max-w-4xl text-white">
              {copy.h1}
            </EditorialHeading>
            <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-brand">
                {t('directory.ranked.count', { count: rankedClubs.length, total: SCM_INDEX_SIZE })}
              </span>
              {checkedOn ? (
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-zinc-300">
                  {t('directory.ranked.updated', { date: checkedOn })}
                </span>
              ) : null}
              <a href="#methodology" className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-zinc-300 hover:border-brand/40 hover:text-white">
                {copy.methodology.heading}
              </a>
            </div>
            <p className="mt-8 max-w-3xl text-base leading-8 text-zinc-300 md:text-lg">{copy.intro}</p>
          </div>
        </section>

        <div className="mx-auto max-w-6xl space-y-16 px-4 pt-12 sm:px-6 lg:px-8 lg:pt-16">
          {/* Map */}
          {mapPins.length > 0 ? (
            <section aria-labelledby="ranked-map-heading">
              <h2 id="ranked-map-heading" className="font-serif text-2xl font-bold md:text-3xl">
                {t('directory.ranked.map_title')}
              </h2>
              <DirectoryMap
                pins={mapPins}
                cityCenter={DEFAULT_CITY_MAP_CENTER}
                className="mt-6 min-h-[380px] sm:min-h-[480px]"
                mapClassName="min-h-[380px] sm:min-h-[480px]"
              />
            </section>
          ) : null}

          {/* Ranked list */}
          <section aria-labelledby="ranked-list-heading">
            <h2 id="ranked-list-heading" className="font-serif text-2xl font-bold md:text-3xl">
              {t('directory.ranked.list_title')}
            </h2>
            {rankedClubs.length === 0 ? (
              <p className="mt-6 rounded-2xl border border-dashed border-white/15 p-8 text-center text-zinc-400">
                {t('directory.ranked.empty')}
              </p>
            ) : (
              <ol className="mt-6 space-y-4">
                {rankedClubs.map((club, index) => {
                  const href = `/${lang}/clubs/${club.slug}`;
                  const description = getCardDescription(club, lang);
                  const neighborhood = sanitizePublicLocationText(club.neighborhood);
                  const verified = getClubStatusLabel(club) === 'Verified Profile';
                  return (
                    <li
                      key={club.id}
                      id={`rank-${club.rank}`}
                      className="group relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[0.03] transition-colors hover:border-brand/35"
                    >
                      <div className="grid gap-0 sm:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]">
                        <Link href={href} className="relative block aspect-[16/10] bg-bg-surface sm:aspect-auto sm:min-h-[200px]" tabIndex={-1} aria-hidden="true">
                          <Image
                            src={getRankedCoverImage(club)}
                            alt=""
                            fill
                            loading={index < 2 ? 'eager' : 'lazy'}
                            sizes="(min-width: 1024px) 260px, (min-width: 640px) 220px, 100vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          <span className="absolute left-3 top-3 inline-flex h-11 min-w-11 items-center justify-center rounded-full bg-bg-base/85 px-3 font-serif text-lg font-bold text-white shadow-lg backdrop-blur">
                            #{club.rank}
                          </span>
                        </Link>

                        <div className="flex min-w-0 flex-col gap-4 p-5 md:p-6">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="text-xl font-semibold leading-tight">
                                <Link href={href} className="hover:text-brand">
                                  <span className="sr-only">#{club.rank} </span>
                                  {club.name}
                                </Link>
                              </h3>
                              <p className="mt-1 text-sm text-zinc-400">
                                {[neighborhood, club.cityName].filter(Boolean).join(', ')}
                                {verified ? (
                                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-black">
                                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                    {t('directory.ranked.verified_badge')}
                                  </span>
                                ) : null}
                              </p>
                            </div>
                            {club.score !== null ? (
                              <p className="shrink-0 text-right">
                                <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-brand">
                                  {t('directory.score.title')}
                                </span>
                                <span className="font-serif text-3xl font-bold leading-none">
                                  {club.score}
                                  <span className="font-sans text-sm font-semibold text-zinc-500">/{SCM_SCORE_MAX}</span>
                                </span>
                              </p>
                            ) : null}
                          </div>

                          {description ? <p className="line-clamp-2 text-sm leading-6 text-zinc-300">{description}</p> : null}

                          {club.breakdown ? <ScmScoreBars breakdown={club.breakdown} t={t} variant="mini" /> : null}

                          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm">
                            {club.googleRating && club.googleReviewCount ? (
                              <span className="inline-flex items-center gap-1.5 text-zinc-300">
                                <StarIcon weight="fill" className="h-4 w-4 text-brand" aria-hidden="true" />
                                {t('directory.facts.google_rating_value', {
                                  rating: formatRating(club.googleRating, lang),
                                  count: formatCount(club.googleReviewCount, lang),
                                })}
                              </span>
                            ) : (
                              <span />
                            )}
                            <Link href={href} className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline">
                              {t('directory.ranked.view_profile')}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {/* How to choose */}
          <section aria-labelledby="how-to-choose-heading" className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 md:p-10">
            <h2 id="how-to-choose-heading" className="font-serif text-2xl font-bold md:text-3xl">
              {t('directory.ranked.how_to_choose')}
            </h2>
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {copy.howToChoose.map((tip) => (
                <li key={tip} className="flex gap-3 text-sm leading-6 text-zinc-300 md:text-base">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Methodology */}
          <section id="methodology" aria-labelledby="methodology-heading" className="scroll-mt-28 rounded-[2rem] border border-brand/25 bg-gradient-to-br from-brand/[0.1] via-white/[0.02] to-transparent p-6 md:p-10">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-brand">
              <TrophyIcon className="mr-1.5 inline h-4 w-4 align-[-3px]" aria-hidden="true" />
              {t('directory.score.title')}
            </p>
            <h2 id="methodology-heading" className="mt-3 font-serif text-2xl font-bold md:text-3xl">
              {copy.methodology.heading}
            </h2>
            <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
              <p className="text-sm leading-7 text-zinc-300 md:text-base">{copy.methodology.body}</p>
              <dl className="space-y-3 rounded-2xl border border-white/10 bg-bg-base/60 p-5">
                {SCM_SCORE_CATEGORIES.map(({ key, max }) => (
                  <div key={key} className="flex items-baseline justify-between gap-3 text-sm">
                    <dt className="text-zinc-300">{t(`directory.score.category.${key}`)}</dt>
                    <dd className="font-semibold tabular-nums text-white">{max}</dd>
                  </div>
                ))}
                <div className="flex items-baseline justify-between gap-3 border-t border-white/10 pt-3 text-sm">
                  <dt className="font-semibold text-white">{t('directory.score.total')}</dt>
                  <dd className="font-semibold tabular-nums text-brand">{SCM_SCORE_MAX}</dd>
                </div>
              </dl>
            </div>
          </section>

          <FaqSection title={t('directory.faq.title')} items={faq} />

          <section className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
            <p className="text-sm text-zinc-400">{t('directory.ranked.directory_hint')}</p>
            <Link
              href={`/${lang}/spain/barcelona/clubs`}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:border-brand/50"
            >
              {t('directory.ranked.directory_cta')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>

        </div>
      </main>
    </>
  );
}
