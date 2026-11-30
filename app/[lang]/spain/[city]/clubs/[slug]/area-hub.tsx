import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import RelatedGuides from '@/components/directory/RelatedGuides';
import { HubPage, type HubChip } from '@/components/directory/HubPage';
import {
  buildRelatedHubLinks,
  buildSharedHubFaq,
  collectMetroStops,
  formatList,
  toHubCard,
  toHubPin,
} from '@/components/directory/hub-builders';
import { getCityHubClubs } from '@/lib/directory/hub-data';
import {
  HUB_CITY_SLUG,
  HUB_MIN_CLUBS,
  INDEXED_HUB_LOCALES,
  areaHubPath,
  buildHubIndex,
  getAreaHubConfig,
  howToJoinGuidePath,
  isIndexedHubLocale,
  selectAreaHubClubs,
} from '@/lib/directory/hubs';
import { buildFaqPageJsonLd } from '@/lib/directory/scm-score';
import { createDirectoryTranslator, formatCheckedDate } from '@/lib/directory/translate';
import { getDictionary } from '@/lib/dictionary';
import type { Locale } from '@/lib/i18n-config';
import {
  buildBreadcrumbJsonLd,
  buildNoIndexFollowMetadata,
  buildRestrictedLanguageAlternates,
  toAbsoluteUrl,
} from '@/lib/seo';
import { buildAreaHubDescription, buildAreaHubTitle, latestCheckedAt } from '@/lib/seo/hub-metadata';

/**
 * Neighbourhood hub (/[lang]/spain/barcelona/clubs/{area}). Served from the existing
 * clubs/[slug] route: area slugs never end in "-barcelona", club slugs always do.
 */

const OG_IMAGE_PATH = '/images/BarcelonaMapBG.webp';
const OG_LOCALE: Record<Locale, string> = { en: 'en_US', es: 'es_ES', de: 'de_DE', fr: 'fr_FR' };

export function isAreaHubSlug(city: string, slug: string): boolean {
  return city === HUB_CITY_SLUG && getAreaHubConfig(slug) !== null;
}

async function loadAreaHub(city: string, slug: string) {
  if (city !== HUB_CITY_SLUG) return null;
  const config = getAreaHubConfig(slug);
  if (!config) return null;
  const clubs = await getCityHubClubs(city);
  const selection = selectAreaHubClubs(config, clubs).clubs;
  if (selection.length < HUB_MIN_CLUBS) return null;
  const checkedAt = latestCheckedAt(selection.map((club) => club.publicDataReviewedAt));
  const year = checkedAt ? new Date(checkedAt).getUTCFullYear() : new Date().getUTCFullYear();
  return { config, clubs, selection, checkedAt, year };
}

export async function buildAreaHubMetadata(lang: Locale, city: string, slug: string): Promise<Metadata> {
  const hub = await loadAreaHub(city, slug);
  if (!hub) return { title: 'Not Found | SocialClubsMaps', ...buildNoIndexFollowMetadata() };

  const input = { inPhrase: hub.config.inPhrase[lang], count: hub.selection.length, year: hub.year, checkedAt: hub.checkedAt };
  const title = buildAreaHubTitle(lang, input);
  const description = buildAreaHubDescription(lang, input);
  const path = areaHubPath(hub.config.slug);
  const canonical = toAbsoluteUrl(`/${lang}${path}`);
  const imageUrl = toAbsoluteUrl(OG_IMAGE_PATH);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical, languages: buildRestrictedLanguageAlternates(path, INDEXED_HUB_LOCALES) },
    openGraph: {
      type: 'website',
      url: canonical,
      siteName: 'SocialClubsMaps',
      title,
      description,
      locale: OG_LOCALE[lang],
      images: [{ url: imageUrl, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [imageUrl] },
    ...(isIndexedHubLocale(lang) ? {} : buildNoIndexFollowMetadata()),
  };
}

export async function AreaHubView({ lang, city, slug }: { lang: Locale; city: string; slug: string }) {
  const hub = await loadAreaHub(city, slug);
  if (!hub) notFound();

  const t = createDirectoryTranslator(await getDictionary(lang));
  const { config, clubs, selection } = hub;
  const index = buildHubIndex(clubs);
  const inPhrase = config.inPhrase[lang];
  const h1 = t('seo.hub.h1_area', { in: inPhrase });
  const rankedCount = selection.filter((club) => club.rank !== null).length;
  const metroStops = collectMetroStops(selection);
  const checkedLabel = formatCheckedDate(hub.checkedAt, lang);
  const chips: HubChip[] = checkedLabel ? [{ icon: 'checked', label: t('seo.hub.checked', { date: checkedLabel }) }] : [];

  const names = selection.slice(0, 6).map((club) => club.name);
  const faq = [
    {
      q: t('seo.hub.faq.count_area_q', { in: inPhrase }),
      a: t('seo.hub.faq.count_area_a', {
        count: selection.length,
        in: inPhrase,
        names: selection.length > names.length ? `${names.join(', ')}…` : formatList(names, lang),
      }),
    },
    ...buildSharedHubFaq(selection, metroStops, lang, t),
  ];

  const path = `/${lang}${areaHubPath(config.slug)}`;
  const breadcrumbs = [
    { name: t('nav.home'), href: `/${lang}` },
    { name: t('seo.hub.breadcrumb_clubs'), href: `/${lang}/spain/barcelona/clubs` },
    { name: config.name[lang] },
  ];
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: h1,
    numberOfItems: selection.length,
    itemListElement: selection.map((club, position) => ({
      '@type': 'ListItem',
      position: position + 1,
      name: club.name,
      url: toAbsoluteUrl(`/${lang}/clubs/${club.slug}`),
    })),
  };
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs.map((crumb) => ({ name: crumb.name, path: crumb.href ?? path })));
  const faqJsonLd = buildFaqPageJsonLd(faq);

  return (
    <>
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}
      <HubPage
        t={t}
        breadcrumbs={breadcrumbs}
        eyebrow={t('seo.hub.eyebrow_area')}
        h1={h1}
        answer={
          rankedCount > 0
            ? t('seo.hub.answer_area', { count: selection.length, ranked: rankedCount })
            : t('seo.hub.answer_area_unranked', { count: selection.length })
        }
        chips={chips}
        listHeading={t('seo.hub.list_heading_area')}
        cards={selection.map((club) => toHubCard(club, lang, t, { showWalk: false }))}
        mapPins={selection.flatMap((club) => toHubPin(club) ?? [])}
        metroStops={metroStops}
        tips={[t('seo.hub.tip_id'), t('seo.hub.tip_promoters'), t('seo.hub.tip_public')]}
        faq={faq}
        aboutText={t('seo.hub.more_area', { in: inPhrase })}
        guide={{ href: `/${lang}${howToJoinGuidePath()}`, label: t('seo.hub.guide_cta') }}
        related={buildRelatedHubLinks(index, lang, t, { area: config.slug })}
        guides={<RelatedGuides lang={lang} context={{ kind: 'hub', hub: 'area', slug: config.slug }} maxColumns={2} />}
      />
    </>
  );
}
