import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCityBySlug } from '@/app/actions/cities';
import { getClubs, type ClubCard } from '@/app/actions/clubs';
import ClubsPageClient from '@/app/[lang]/clubs/ClubsPageClient';
import { JsonLd } from '@/components/JsonLd';
import { getDictionary } from '@/lib/dictionary';
import type { Locale } from '@/lib/i18n-config';
import { sanitizePublicLocationText } from '@/lib/public-club-safety';
import { getCityIndexPolicy, getCityLandingPath } from '@/lib/seo-policy';
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildItemListJsonLd, buildLocalizedMetadata, buildNoIndexFollowMetadata, isLocale } from '@/lib/seo';
import { BARCELONA_RANKED_PAGE_PATH, isClubIndexable } from '@/lib/seo/club-indexing';
import { getRankedClubs } from '@/lib/directory/directory-data';
import { createDirectoryTranslator } from '@/lib/directory/translate';
import { HubLinkChips } from '@/components/directory/HubPage';
import { SectionHeading } from '@/components/directory/ui';
import { buildRelatedHubLinks } from '@/components/directory/hub-builders';
import { getCityHubClubs } from '@/lib/directory/hub-data';
import { HUB_CITY_SLUG, buildHubIndex } from '@/lib/directory/hubs';

interface PageProps {
  params: Promise<{ lang: string; city: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { lang, city } = await params;
  if (!isLocale(lang)) {
    return {};
  }

  const cityPolicy = getCityIndexPolicy(city);
  const cityDetail = await getCityBySlug(city);
  const cityName = cityDetail?.name || city;
  const dictionary = await getDictionary(lang);
  const t = (key: string): string => (typeof dictionary[key] === 'string' ? dictionary[key] : key);
  const format = (key: string, vars: Record<string, string>) => {
    const template = t(key);
    return Object.entries(vars).reduce(
      (acc, [name, value]) => acc.replaceAll(`{{${name}}}`, value),
      template
    );
  };

  return {
    ...buildLocalizedMetadata({
      lang,
      path: `/spain/${city}/clubs`,
      // Carries both "Cannabis Clubs" and "Social Clubs" (EN) / native ES phrasing (SEO research #1-#3).
      title: format('seo.city_hub.meta_title', { city: cityName }),
      description: cityPolicy.index
        ? format('seo.city_hub.meta_description', { city: cityName })
        : 'City club archive for future cannabis social club research. This page is not indexed until SCM has verified city depth.',
      keywords: [
        `${cityName} cannabis social clubs`,
        `${cityName} social clubs`,
        `cannabis club ${cityName}`,
        `${cityName} cannabis social club profiles`,
        'verified cannabis club profiles',
        'public club listings Spain',
        'SCM verification standard',
      ],
      imagePath: '/images/BarcelonaMapBG.webp',
    }),
    // Absolute: the title is length-budgeted without the site suffix.
    title: { absolute: format('seo.city_hub.meta_title', { city: cityName }) },
    ...(cityPolicy.index ? {} : buildNoIndexFollowMetadata()),
  };
}

/**
 * The directory hydrates with every club of the city, so only the fields its client components
 * read are serialised (the long description, SEO meta copy and legacy image lists are server-only
 * here, and the card tagline is kept for the page locale only).
 */
function toDirectoryClientClub(club: ClubCard, lang: string): ClubCard {
  const tagline = (isLocale(lang) ? club.taglines?.[lang] : undefined) ?? club.taglines?.en;
  // Every field here is serialised into the page's HTML for each club (~146): only send what the
  // directory UI reads. The Google / audit / SEO fields are server-side only and are left out entirely
  // (a `null` still costs its key name 146 times); the client never reads them.
  const {
    googleMapsUrl: _googleMapsUrl,
    googlePlaceId: _googlePlaceId,
    publicDataReviewedAt: _publicDataReviewedAt,
    priceRange: _priceRange,
    capacity: _capacity,
    foundedYear: _foundedYear,
    metaTitle: _metaTitle,
    metaDescription: _metaDescription,
    seoIndexable: _seoIndexable,
    ...clientFields
  } = club;
  return {
    ...clientFields,
    description: '',
    images: [],
    taglines: tagline ? { [isLocale(lang) ? lang : 'en']: tagline } : {},
    // The omitted fields are typed as required on ClubCard but never read by the client directory.
  } as unknown as ClubCard;
}

export default async function CityClubsPage({ params }: PageProps) {
  const { lang, city } = await params;
  const dictionary = await getDictionary(lang as Locale);
  const t = (key: string): string => (typeof dictionary[key] === 'string' ? dictionary[key] : key);
  const format = (key: string, vars: Record<string, string>) => {
    const template = t(key);
    return Object.entries(vars).reduce(
      (acc, [name, value]) => acc.replaceAll(`{{${name}}}`, value),
      template
    );
  };

  const [cityDetail, clubs, rankedClubs, hubClubs] = await Promise.all([
    getCityBySlug(city),
    getClubs({ citySlug: city }),
    city === 'barcelona' ? getRankedClubs('barcelona') : Promise.resolve([]),
    city === HUB_CITY_SLUG ? getCityHubClubs(city) : Promise.resolve([]),
  ]);

  if (!cityDetail) {
    notFound();
  }

  const neighborhoods = Array.from(
    new Set(clubs.map((club) => sanitizePublicLocationText(club.neighborhood)).filter((value): value is string => Boolean(value)))
  ).sort((a, b) => a.localeCompare(b));
  const amenities = Array.from(new Set(clubs.flatMap((club) => club.amenities))).sort((a, b) => a.localeCompare(b));
  const vibes = Array.from(new Set(clubs.flatMap((club) => club.vibeTags))).sort((a, b) => a.localeCompare(b));

  const dt = createDirectoryTranslator(dictionary);
  const hubLinks = hubClubs.length > 0 ? buildRelatedHubLinks(buildHubIndex(hubClubs), lang as Locale, dt) : null;
  const heading = {
    before: format('seo.city_hub.h1_before', { city: cityDetail.name }),
    highlight: format('seo.city_hub.h1_highlight', { city: cityDetail.name }),
    after: format('seo.city_hub.h1_after', { city: cityDetail.name }),
  };

  const collectionJsonLd = buildCollectionPageJsonLd({
    name: `${heading.before}${heading.highlight}${heading.after}`.trim(),
    description: format('city_clubs.lead', { city: cityDetail.name }),
    path: `/${lang}/spain/${city}/clubs`,
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: `/${lang}` },
    { name: 'Spain', path: `/${lang}/spain` },
    // The live city's /spain/<city> page 308s here, so the directory is the city crumb.
    ...(getCityLandingPath(city) === `/spain/${city}`
      ? [{ name: cityDetail.name, path: `/${lang}/spain/${city}` }, { name: 'Clubs', path: `/${lang}/spain/${city}/clubs` }]
      : [{ name: cityDetail.name, path: `/${lang}/spain/${city}/clubs` }]),
  ]);
  const itemListJsonLd = buildItemListJsonLd(
    clubs.filter((club) => isClubIndexable(club)).map((club) => ({
      name: club.name,
      path: `/${lang}/clubs/${club.slug}`,
      description: club.shortDescription || club.description,
    }))
  );

  return (
    <>
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={itemListJsonLd} />
      <ClubsPageClient
        initialClubs={clubs.map((club) => toDirectoryClientClub(club, lang))}
        neighborhoods={neighborhoods}
        amenities={amenities}
        vibes={vibes}
        cityContext={{
          cityName: cityDetail.name,
          citySlug: city,
          backHref: `/${lang}${getCityLandingPath(city) === `/spain/${city}` ? `/spain/${city}` : '/spain'}`,
          backLabel: format('city_clubs.back_to_city', { city: cityDetail.name }),
          title: format('city_clubs.title', { city: cityDetail.name }),
          subtitle: format('directory.ui.directory_lead', { city: cityDetail.name }),
          heading,
        }}
        cityCenter={{
          lat: cityDetail.latitude ?? 41.3851,
          lng: cityDetail.longitude ?? 2.1734,
        }}
        pinMeta={Object.fromEntries(
          rankedClubs.map((club) => [club.id, { rank: club.rank, score: club.staticOverride ? null : club.score }])
        )}
        rankedHref={rankedClubs.length > 0 ? `/${lang}${BARCELONA_RANKED_PAGE_PATH}` : undefined}
        rankedTeaser={
          hubLinks && (hubLinks.landmarks.length > 0 || hubLinks.areas.length > 0) ? (
            // Keyed: this server element is rendered inside a client children list (React key warning otherwise).
            <section key="city-hubs" aria-labelledby="city-hubs-heading">
              <SectionHeading id="city-hubs-heading">{dt('seo.city_hub.explore_heading')}</SectionHeading>
              <div className="space-y-3">
                <HubLinkChips items={hubLinks.landmarks} />
                <HubLinkChips items={hubLinks.areas} />
                {/* The ranked page is already linked from the header; keep only the guide here. */}
                <HubLinkChips items={hubLinks.more.filter((item) => item.href.includes('/guides/'))} />
              </div>
            </section>
          ) : null
        }
      />
    </>
  );
}
