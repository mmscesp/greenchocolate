import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import RelatedGuides from '@/components/directory/RelatedGuides';
import { HubPage, type HubChip } from '@/components/directory/HubPage';
import {
  buildRelatedHubLinks,
  buildSharedHubFaq,
  collectMetroStops,
  toHubCard,
  toHubPin,
} from '@/components/directory/hub-builders';
import { getCityHubClubs } from '@/lib/directory/hub-data';
import {
  HUB_CITY_SLUG,
  HUB_MIN_CLUBS,
  INDEXED_HUB_LOCALES,
  LANDMARK_HUBS,
  buildHubIndex,
  getHubLandmark,
  getLandmarkHubConfig,
  howToJoinGuidePath,
  isIndexedHubLocale,
  landmarkHubIndexPath,
  landmarkHubPath,
  selectLandmarkHubClubs,
} from '@/lib/directory/hubs';
import { buildFaqPageJsonLd } from '@/lib/directory/scm-score';
import { createDirectoryTranslator, formatCheckedDate, toIntlLocale } from '@/lib/directory/translate';
import { getDictionary } from '@/lib/dictionary';
import { formatDistance } from '@/lib/geo/distance';
import type { Locale } from '@/lib/i18n-config';
import {
  buildBreadcrumbJsonLd,
  buildNoIndexFollowMetadata,
  buildRestrictedLanguageAlternates,
  isLocale,
  toAbsoluteUrl,
} from '@/lib/seo';
import { buildLandmarkHubDescription, buildLandmarkHubTitle, latestCheckedAt } from '@/lib/seo/hub-metadata';

export const revalidate = 3600;

const OG_IMAGE_PATH = '/images/BarcelonaMapBG.webp';
const OG_LOCALE: Record<Locale, string> = { en: 'en_US', es: 'es_ES', de: 'de_DE', fr: 'fr_FR' };

interface PageProps {
  params: Promise<{ lang: string; city: string; landmark: string }>;
}

export function generateStaticParams() {
  return LANDMARK_HUBS.map((hub) => ({ city: HUB_CITY_SLUG, landmark: hub.slug }));
}

async function loadHub(city: string, slug: string) {
  if (city !== HUB_CITY_SLUG) return null;
  const config = getLandmarkHubConfig(slug);
  const landmark = config ? getHubLandmark(config) : null;
  if (!config || !landmark) return null;
  const clubs = await getCityHubClubs(city);
  const selection = selectLandmarkHubClubs(landmark.point, clubs);
  if (selection.length < HUB_MIN_CLUBS) return null;
  const checkedAt = latestCheckedAt(selection.map((club) => club.publicDataReviewedAt));
  const year = checkedAt ? new Date(checkedAt).getUTCFullYear() : new Date().getUTCFullYear();
  return { config, landmark, clubs, selection, checkedAt, year };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, city, landmark: slug } = await params;
  if (!isLocale(lang)) return {};
  const hub = await loadHub(city, slug);
  if (!hub) return { title: 'Not Found | SocialClubsMaps', ...buildNoIndexFollowMetadata() };

  const input = {
    near: hub.config.near[lang],
    landmarkName: hub.config.name[lang],
    count: hub.selection.length,
    year: hub.year,
    checkedAt: hub.checkedAt,
  };
  const title = buildLandmarkHubTitle(lang, input);
  const description = buildLandmarkHubDescription(lang, input);
  const path = landmarkHubPath(hub.config.slug);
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

export default async function LandmarkHubPage({ params }: PageProps) {
  const { lang: rawLang, city, landmark: slug } = await params;
  if (!isLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const hub = await loadHub(city, slug);
  if (!hub) notFound();

  const t = createDirectoryTranslator(await getDictionary(lang));
  const { config, landmark, clubs, selection } = hub;
  const index = buildHubIndex(clubs);
  const reference = landmark.names[lang] ?? landmark.names.en;
  const h1 = t('seo.hub.h1_landmark', { near: config.near[lang] });
  const maxMinutes = Math.max(...selection.map((club) => club.walkingMinutes));
  const closest = [...selection].sort((a, b) => a.distanceMeters - b.distanceMeters)[0];
  const metroStops = collectMetroStops(selection);
  const checkedLabel = formatCheckedDate(hub.checkedAt, lang);

  const chips: HubChip[] = [
    { icon: 'landmark', label: t('seo.hub.measured_from', { reference }) },
    ...(checkedLabel ? [{ icon: 'checked' as const, label: t('seo.hub.checked', { date: checkedLabel }) }] : []),
  ];

  const faq = [
    {
      q: t('seo.hub.faq.count_q', { near: config.near[lang] }),
      a: t('seo.hub.faq.count_a', {
        count: selection.length,
        closest: closest.name,
        distance: formatDistance(closest.distanceMeters, toIntlLocale(lang)),
        minutes: closest.walkingMinutes,
      }),
    },
    ...buildSharedHubFaq(selection, metroStops, lang, t),
    { q: t('seo.hub.faq.walking_q'), a: t('seo.hub.faq.walking_a', { reference }) },
  ];

  const path = `/${lang}${landmarkHubPath(config.slug)}`;
  const breadcrumbs = [
    { name: t('nav.home'), href: `/${lang}` },
    { name: 'Barcelona', href: `/${lang}/spain/barcelona/clubs` },
    { name: t('seo.hub.breadcrumb_near'), href: `/${lang}${landmarkHubIndexPath()}` },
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
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    breadcrumbs.map((crumb) => ({ name: crumb.name, path: crumb.href ?? path }))
  );
  const faqJsonLd = buildFaqPageJsonLd(faq);

  return (
    <>
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}
      <HubPage
        t={t}
        breadcrumbs={breadcrumbs}
        eyebrow={t('seo.hub.eyebrow_landmark')}
        h1={h1}
        answer={t('seo.hub.answer_landmark', { count: selection.length, minutes: maxMinutes })}
        chips={chips}
        listHeading={t('seo.hub.list_heading_landmark')}
        cards={selection.map((club) => toHubCard(club, lang, t, { showWalk: true }))}
        mapPins={selection.flatMap((club) => toHubPin(club) ?? [])}
        landmark={{ lat: landmark.point.lat, lng: landmark.point.lng, label: reference }}
        metroStops={metroStops}
        tips={[t('seo.hub.tip_id'), t('seo.hub.tip_promoters'), t('seo.hub.tip_public'), t('seo.hub.tip_estimate')]}
        faq={faq}
        aboutText={t('seo.hub.more_landmark', { reference })}
        guide={{ href: `/${lang}${howToJoinGuidePath()}`, label: t('seo.hub.guide_cta') }}
        related={buildRelatedHubLinks(index, lang, t, { landmark: config.slug })}
        guides={<RelatedGuides lang={lang} context={{ kind: 'hub', hub: 'landmark', slug: config.slug }} maxColumns={2} />}
      />
    </>
  );
}
