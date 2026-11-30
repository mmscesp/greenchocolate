import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BookOpen, CalendarCheck, CheckCircle2, IdCard, XCircle } from 'lucide-react';
import guideCopy from '@/data/guides/how-to-join-a-cannabis-club.json';
import { JsonLd } from '@/components/JsonLd';
import { FaqSection } from '@/components/directory/FaqSection';
import { HubLinkChips } from '@/components/directory/HubPage';
import { PageHeader, ds } from '@/components/directory/ui';
import { cn } from '@/lib/utils';
import { buildRelatedHubLinks, formatList } from '@/components/directory/hub-builders';
import { getCityHubClubs, getRankedAgePolicyStats, type AgePolicyStats } from '@/lib/directory/hub-data';
import {
  HUB_CITY_SLUG,
  INDEXED_GUIDE_LOCALES,
  buildHubIndex,
  howToJoinGuidePath,
} from '@/lib/directory/hubs';
import { buildFaqPageJsonLd, sanitizeFaq, type FaqItem } from '@/lib/directory/scm-score';
import { createDirectoryTranslator, formatCheckedDate, type DirectoryTranslator } from '@/lib/directory/translate';
import { getDictionary } from '@/lib/dictionary';
import type { Locale } from '@/lib/i18n-config';
import { buildBreadcrumbJsonLd, buildRestrictedLanguageAlternates, isLocale, toAbsoluteUrl } from '@/lib/seo';
import { BARCELONA_RANKED_PAGE_PATH } from '@/lib/seo/club-indexing';

export const revalidate = 3600;

/** Content review date of this guide (mirrored in Article.dateModified and the visible "Updated" line). */
const GUIDE_UPDATED_ON = '2026-11-30';
const GUIDE_PUBLISHED_ON = '2026-11-30';
const OG_IMAGE_PATH = '/images/BarcelonaMapBG.webp';
const OG_LOCALE: Record<Locale, string> = { en: 'en_US', es: 'es_ES', de: 'de_DE', fr: 'fr_FR' };

type GuideCopy = (typeof guideCopy)['en'];

interface PageProps {
  params: Promise<{ lang: string; city: string }>;
}

function getCopy(lang: Locale): GuideCopy {
  return (guideCopy as Record<string, GuideCopy>)[lang] ?? guideCopy.en;
}

const fill = (template: string, vars: Record<string, string | number>) =>
  Object.entries(vars).reduce((acc, [key, value]) => acc.replaceAll(`{{${key}}}`, String(value)), template);

/** "Of the 47 clubs … 39 admit adults from 18; the others set 21 (7) or 19 (1)." (data-driven) */
function buildAgeAnswer(copy: GuideCopy, stats: AgePolicyStats, lang: Locale): string {
  if (stats.total === 0 || stats.byAge.length === 0) return copy.ageFallback;
  const [common, ...rest] = [...stats.byAge].sort((a, b) => b.count - a.count || a.age - b.age);
  const others =
    rest.length > 0
      ? fill(copy.ageOthers, {
          list: formatList(
            rest.map((entry) => fill(copy.ageItem, { age: entry.age, count: entry.count })),
            lang,
            'disjunction'
          ),
        })
      : '';
  return fill(copy.ageAnswer, { total: stats.total, common: common.count, commonAge: common.age, others })
    .replace(/;\s*\./, '.')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildFaq(copy: GuideCopy, ageAnswer: string): FaqItem[] {
  return sanitizeFaq(copy.faq.map((item) => ({ q: item.q, a: fill(item.a, { ageAnswer }) })));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, city } = await params;
  if (!isLocale(lang) || city !== HUB_CITY_SLUG) return {};
  const copy = getCopy(lang);
  const path = howToJoinGuidePath();
  const canonical = toAbsoluteUrl(`/${lang}${path}`);
  const imageUrl = toAbsoluteUrl(OG_IMAGE_PATH);
  return {
    title: { absolute: copy.title },
    description: copy.metaDescription,
    alternates: { canonical, languages: buildRestrictedLanguageAlternates(path, INDEXED_GUIDE_LOCALES) },
    openGraph: {
      type: 'article',
      url: canonical,
      siteName: 'SocialClubsMaps',
      title: copy.title,
      description: copy.metaDescription,
      locale: OG_LOCALE[lang],
      images: [{ url: imageUrl, alt: copy.h1 }],
      modifiedTime: `${GUIDE_UPDATED_ON}T12:00:00Z`,
    },
    twitter: { card: 'summary_large_image', title: copy.title, description: copy.metaDescription, images: [imageUrl] },
  };
}

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className={ds.title}>
      {children}
    </h2>
  );
}

export default async function HowToJoinGuidePage({ params }: PageProps) {
  const { lang: rawLang, city } = await params;
  if (!isLocale(rawLang) || city !== HUB_CITY_SLUG) notFound();
  const lang: Locale = rawLang;

  const [dictionary, ageStats, clubs] = await Promise.all([
    getDictionary(lang),
    getRankedAgePolicyStats(city),
    getCityHubClubs(city),
  ]);
  const t: DirectoryTranslator = createDirectoryTranslator(dictionary);
  const copy = getCopy(lang);
  const ageAnswer = buildAgeAnswer(copy, ageStats, lang);
  const faq = buildFaq(copy, ageAnswer);
  const updated = formatCheckedDate(`${GUIDE_UPDATED_ON}T12:00:00Z`, lang);
  const related = buildRelatedHubLinks(buildHubIndex(clubs), lang, t);
  const path = `/${lang}${howToJoinGuidePath()}`;

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: copy.h1,
    description: copy.metaDescription,
    inLanguage: lang,
    datePublished: `${GUIDE_PUBLISHED_ON}T12:00:00Z`,
    dateModified: `${GUIDE_UPDATED_ON}T12:00:00Z`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': toAbsoluteUrl(path) },
    image: [toAbsoluteUrl(OG_IMAGE_PATH)],
    author: { '@type': 'Organization', name: 'SocialClubsMaps', url: toAbsoluteUrl(`/${lang}`) },
    publisher: {
      '@type': 'Organization',
      name: 'SocialClubsMaps',
      logo: { '@type': 'ImageObject', url: toAbsoluteUrl('/images/SCM_Logo_OG.png') },
    },
  };
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: t('nav.home'), path: `/${lang}` },
    { name: 'Barcelona', path: `/${lang}/spain/barcelona` },
    { name: t('seo.guide.breadcrumb_guides'), path: `/${lang}/spain/barcelona/guides` },
    { name: t('seo.guide.breadcrumb'), path },
  ]);
  const faqJsonLd = buildFaqPageJsonLd(faq);

  return (
    <>
      <JsonLd data={articleJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}

      <main className="min-h-screen bg-bg-base pb-20 text-white">
        <PageHeader
          breadcrumbs={[
            { name: t('nav.home'), href: `/${lang}` },
            { name: 'Barcelona', href: `/${lang}/spain/barcelona` },
            { name: t('seo.guide.breadcrumb_guides'), href: `/${lang}/spain/barcelona/guides` },
            { name: t('seo.guide.breadcrumb') },
          ]}
          title={copy.h1}
          lead={copy.subtitle}
          containerClassName="mx-auto w-full max-w-4xl px-4 pb-6 pt-24 sm:px-6 sm:pb-8 sm:pt-28"
          meta={
            updated ? (
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                <time dateTime={GUIDE_UPDATED_ON}>{t('seo.guide.updated', { date: updated })}</time>
              </span>
            ) : null
          }
        >
          {/* Short answer: the snippet target */}
          <div className="mt-6 rounded-2xl border border-brand/30 bg-brand/[0.07] p-4 sm:p-5">
            <p className="text-[13px] font-semibold text-brand">{t('seo.guide.answer_label')}</p>
            <p className="mt-1.5 text-[15px] leading-7 text-zinc-100 sm:text-base">{copy.answer}</p>
          </div>
        </PageHeader>

        <div className="mx-auto max-w-4xl space-y-14 px-4 pt-8 sm:px-6">
          {/* Steps */}
          <section aria-labelledby="guide-steps">
            <SectionTitle id="guide-steps">{t('seo.guide.steps_heading')}</SectionTitle>
            <ol className="mt-5 space-y-3">
              {copy.steps.map((step, index) => (
                <li key={step.title} className={cn(ds.card, 'flex gap-4 p-4')}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-black" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-white">{step.title}</h3>
                    <p className="mt-1 text-[15px] leading-6 text-zinc-300">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* What to bring + age policy facts */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section aria-labelledby="guide-bring" className={cn(ds.card, 'p-4 sm:p-5')}>
              <SectionTitle id="guide-bring">{t('seo.guide.bring_heading')}</SectionTitle>
              <ul className="mt-4 space-y-3">
                {copy.bring.map((item) => (
                  <li key={item} className="flex gap-3 text-[15px] leading-6 text-zinc-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="guide-age" className={cn(ds.card, 'p-4 sm:p-5')}>
              <SectionTitle id="guide-age">{t('seo.guide.age_heading')}</SectionTitle>
              {ageStats.byAge.length > 0 ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {ageStats.byAge.map((entry) => (
                    <li
                      key={entry.age}
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.03] px-3.5 text-sm text-zinc-200"
                    >
                      <IdCard className="h-4 w-4 text-brand" aria-hidden="true" />
                      {entry.count === 1 ? t('seo.guide.age_chip_one', { age: entry.age }) : t('seo.guide.age_chip', { age: entry.age, count: entry.count })}
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-4 text-sm leading-6 text-zinc-400">{ageAnswer}</p>
            </section>
          </div>

          {/* Decision table (generic routes, not per-club claims) */}
          <section aria-labelledby="guide-routes">
            <SectionTitle id="guide-routes">{t('seo.guide.routes_heading')}</SectionTitle>
            <div className="mt-5 grid grid-cols-1 gap-3 md:hidden">
              {copy.routes.map((route) => (
                <article key={route.route} className={cn(ds.card, 'p-4')}>
                  <h3 className="font-semibold text-white">{route.route}</h3>
                  <dl className="mt-2 space-y-2 text-sm leading-6">
                    <div><dt className="text-xs font-medium text-zinc-500">{t('seo.guide.routes_col_how')}</dt><dd className="text-zinc-300">{route.how}</dd></div>
                    <div><dt className="text-xs font-medium text-zinc-500">{t('seo.guide.routes_col_best')}</dt><dd className="text-zinc-300">{route.best}</dd></div>
                    <div><dt className="text-xs font-medium text-zinc-500">{t('seo.guide.routes_col_watch')}</dt><dd className="text-amber-200/90">{route.watch}</dd></div>
                  </dl>
                </article>
              ))}
            </div>
            <div className="mt-5 hidden overflow-hidden rounded-2xl border border-white/[0.08] md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/[0.04] text-[13px] text-zinc-400">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">{t('seo.guide.routes_col_route')}</th>
                    <th scope="col" className="px-4 py-3 font-semibold">{t('seo.guide.routes_col_how')}</th>
                    <th scope="col" className="px-4 py-3 font-semibold">{t('seo.guide.routes_col_best')}</th>
                    <th scope="col" className="px-4 py-3 font-semibold">{t('seo.guide.routes_col_watch')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {copy.routes.map((route) => (
                    <tr key={route.route} className="align-top">
                      <th scope="row" className="px-4 py-3 font-semibold text-white">{route.route}</th>
                      <td className="px-4 py-3 leading-6 text-zinc-300">{route.how}</td>
                      <td className="px-4 py-3 leading-6 text-zinc-300">{route.best}</td>
                      <td className="px-4 py-3 leading-6 text-amber-200/90">{route.watch}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-zinc-500">{t('seo.guide.routes_note')}</p>
          </section>

          {/* Common mistakes */}
          <section aria-labelledby="guide-mistakes">
            <SectionTitle id="guide-mistakes">{t('seo.guide.mistakes_heading')}</SectionTitle>
            <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {copy.mistakes.map((mistake) => (
                <li key={mistake} className={cn(ds.card, 'flex gap-3 p-3.5 text-[15px] leading-6 text-zinc-300')}>
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                  <span>{mistake}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Find a club: internal links to the ranked page and every hub */}
          <section aria-labelledby="guide-find" className={cn(ds.card, 'p-4 sm:p-5')}>
            <SectionTitle id="guide-find">{t('seo.guide.find_heading')}</SectionTitle>
            <Link
              href={`/${lang}${BARCELONA_RANKED_PAGE_PATH}`}
              className={cn(ds.btnPrimary, 'mt-4')}
            >
              {t('seo.hub.ranked_cta')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {related.landmarks.length > 0 ? (
              <>
                <h3 className="mb-3 mt-6 text-[15px] font-semibold text-white">{t('seo.hub.related_landmarks')}</h3>
                <HubLinkChips items={related.landmarks} />
              </>
            ) : null}
            {related.areas.length > 0 ? (
              <>
                <h3 className="mb-3 mt-6 text-[15px] font-semibold text-white">{t('seo.hub.related_areas')}</h3>
                <HubLinkChips items={related.areas} />
              </>
            ) : null}
          </section>

          <FaqSection title={t('seo.guide.faq_heading')} items={faq} openFirst={false} />

          {/* Further reading: the editorial donors stay live and are linked, not replaced */}
          <section aria-labelledby="guide-reading" className="border-t border-white/10 pt-8">
            <h2 id="guide-reading" className="text-[15px] font-semibold text-white">
              {t('seo.guide.reading_heading')}
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {copy.links.map((link) => (
                <li key={link.slug}>
                  <Link
                    href={`/${lang}/editorial/${link.slug}`}
                    className={cn(ds.cardInteractive, 'flex min-h-[3rem] items-center gap-3 px-4 text-sm font-medium text-zinc-200 hover:text-white')}
                  >
                    <BookOpen className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </>
  );
}
