import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import VerifiedClubProfileContent from './VerifiedClubProfileContent';
import { buildVerifiedProfileDetails } from './verified-details';
import UnverifiedClubProfileContent, { type PublicListingDetails } from './UnverifiedClubProfileContent';
import { getClubBySlug, getClubs } from '@/app/actions/clubs';
import { getClubDetailsWithAccess } from '@/app/actions/gated-content';
import { JsonLd } from '@/components/JsonLd';
import { Club } from '@/lib/types';
import { getDictionary } from '@/lib/dictionary';
import { type Locale } from '@/lib/i18n-config';
import { getClubImageGallery } from '@/lib/image-fallbacks';
import { buildClubMediaItems, clubPhotosToMediaItems, getClubPrimaryMediaImage, type ClubImageMediaItem } from '@/lib/club-media';
import { getClubProfileExtras, getNearbyClubs, type ClubProfileExtras } from '@/lib/directory/directory-data';
import { formatRanges, formatWeekDay, getMadridWeekDay, parseOpeningHours, toOpeningHoursSpecification } from '@/lib/directory/opening-hours';
import { resolveClubTags } from '@/lib/directory/tags';
import { buildFaqPageJsonLd, formatLanguageName, sanitizeFaq } from '@/lib/directory/scm-score';
import { createDirectoryTranslator, formatCheckedDate, toIntlLocale } from '@/lib/directory/translate';
import { getNearestBarcelonaLandmarks } from '@/lib/geo/barcelona-landmarks';
import { getCityHubClubs } from '@/lib/directory/hub-data';
import {
  HUB_CITY_SLUG,
  areaHubPath,
  buildHubIndex,
  findNameCollisions,
  getClubHubLinks,
  howToJoinGuidePath,
  landmarkHubPath,
} from '@/lib/directory/hubs';
import { toSchemaImageUrl } from '@/lib/structured-data';
import { toAbsoluteHttpUrl } from '@/lib/url';
import { buildNoIndexFollowMetadata, buildRestrictedLanguageAlternates, isLocale, toAbsoluteUrl } from '@/lib/seo';
import { BARCELONA_RANKED_PAGE_PATH, INDEXED_CLUB_LOCALES, isClubPageIndexable } from '@/lib/seo/club-indexing';
import { buildClubSeoDescription, buildClubSeoTitle, getLocalizedClubContent } from '@/lib/seo/club-metadata';
import { getClubSeoPhotoCount } from '@/lib/seo/club-photo-count';
import { buildClubBreadcrumbJsonLd, buildClubLocalBusinessJsonLd } from '@/lib/seo/club-structured-data';
import {
  getClubStatusLabel,
  getProfileLocationLabel,
  sanitizePublicClubCopy,
  sanitizePublicLocationText,
} from '@/lib/public-club-safety';

// ISR: Revalidate every hour
export const revalidate = 3600;

interface ClubPageProps {
  params: Promise<{
    lang: string;
    slug: string;
  }>;
}

// Generate static params for all clubs at build time
export async function generateStaticParams() {
  try {
    const clubs = await getClubs();
    return clubs.map((club) => ({
      slug: club.slug,
    }));
  } catch (error) {
    console.warn('Failed to fetch clubs during build, using empty params');
    return [];
  }
}

export async function generateMetadata({ params }: ClubPageProps): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) {
    return {};
  }
  const dictionary = await getDictionary(lang as Locale);
  const t = (key: string): string => (typeof dictionary[key] === 'string' ? dictionary[key] : key);
  const clubDetail = await getClubBySlug(slug);

  if (!clubDetail) {
    return {
      title: `${t('clubs.detail.not_found_title')} | SocialClubsMaps`,
      description: t('clubs.detail.not_found_description'),
    };
  }

  const mediaItems = buildClubMediaItems({
    slug: clubDetail.slug,
    name: clubDetail.name,
    images: clubDetail.images,
    citySlug: clubDetail.citySlug,
    neighborhood: clubDetail.neighborhood,
    district: clubDetail.district,
    isVerified: clubDetail.isVerified,
    verificationStatus: clubDetail.verificationStatus,
  });
  const primaryImage = getClubPrimaryMediaImage(mediaItems);
  const absolutePrimaryImage = toSchemaImageUrl(primaryImage) ?? toAbsoluteUrl('/images/SCM_Logo_OG.png');
  const safeNeighborhood = sanitizePublicLocationText(clubDetail.neighborhood);
  const fallbackLocation = safeNeighborhood ?? sanitizePublicLocationText(clubDetail.cityName) ?? 'Barcelona';
  const photoCount = getClubSeoPhotoCount({
    slug: clubDetail.slug,
    name: clubDetail.name,
    clubPhotoCount: clubDetail.photoCount,
  });
  // Verified profiles (Club 311) do not render the Google rating, so neither title nor meta promises it.
  const showsGoogleRating =
    !clubDetail.isVerified && Boolean(clubDetail.googleRatingSnapshot && clubDetail.googleReviewCountSnapshot);
  const hasHours = parseOpeningHours(clubDetail.openingHours) !== null;
  const title = buildClubSeoTitle(lang, {
    name: clubDetail.name,
    cityName: clubDetail.cityName,
    photoCount,
    hasReviews: showsGoogleRating,
    hasHours,
  });
  const description = sanitizePublicClubCopy(
    buildClubSeoDescription(lang, {
      name: clubDetail.name,
      cityName: clubDetail.cityName,
      neighborhood: safeNeighborhood,
      metaDescription: clubDetail.metaDescription,
      localizedContent: clubDetail.localizedContent,
      googleRating: showsGoogleRating ? clubDetail.googleRatingSnapshot : null,
      googleReviewCount: showsGoogleRating ? clubDetail.googleReviewCountSnapshot : null,
      checkedAt: clubDetail.publicDataReviewedAt,
      hasHours,
    }),
    fallbackLocation
  );
  const canonical = toAbsoluteUrl(`/${lang}/clubs/${clubDetail.slug}`);
  const indexable = isClubPageIndexable(
    {
      isActive: true, // getClubBySlug only returns active, non-INACTIVE clubs
      isVerified: clubDetail.isVerified,
      verificationStatus: clubDetail.verificationStatus,
      seoIndexable: clubDetail.seoIndexable,
    },
    lang
  );

  return {
    // Absolute: the CTR template is already length-budgeted (<= 60 chars) without the site suffix.
    title: { absolute: title },
    description,
    keywords: [
      `${clubDetail.name} cannabis social club`,
      `${clubDetail.cityName} cannabis club`,
      'cannabis social club profile Spain',
      'cannabis social club research Spain',
      ...(safeNeighborhood ? [`${safeNeighborhood} cannabis social club`] : []),
    ],
    openGraph: {
      title,
      description,
      url: canonical,
      images: [absolutePrimaryImage],
      type: 'website',
      siteName: 'SocialClubsMaps',
      locale: lang === 'es' ? 'es_ES' : lang === 'en' ? 'en_US' : lang === 'fr' ? 'fr_FR' : 'de_DE',
    },
    alternates: {
      canonical,
      // Club pages are only indexed in en/es: hreflang lists en, es + x-default (en).
      languages: buildRestrictedLanguageAlternates(`/clubs/${clubDetail.slug}`, INDEXED_CLUB_LOCALES),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absolutePrimaryImage],
    },
    ...(indexable ? {} : buildNoIndexFollowMetadata()),
  };
}

export default async function ClubPage({ params }: ClubPageProps) {
  const { lang, slug } = await params;
  const dictionary = await getDictionary(lang as Locale);
  const t = (key: string): string => (typeof dictionary[key] === 'string' ? dictionary[key] : key);
  const clubDetail = await getClubBySlug(slug);

  if (!clubDetail) {
    notFound();
  }

  const clubImages = getClubImageGallery(clubDetail.images, clubDetail.citySlug);
  // Public listings get the richer directory profile (ClubPhoto gallery, SCM Score, facts, map).
  // Verified profiles (e.g. Club 311) keep their existing data path untouched.
  const extras = clubDetail.isVerified ? null : await getClubProfileExtras(clubDetail.id);
  const mediaItems = buildClubMediaItems({
    slug: clubDetail.slug,
    name: clubDetail.name,
    images: clubImages,
    photos: extras?.photos,
    citySlug: clubDetail.citySlug,
    neighborhood: clubDetail.neighborhood,
    district: clubDetail.district,
    isVerified: clubDetail.isVerified,
    verificationStatus: clubDetail.verificationStatus,
  });
  const primaryImage = getClubPrimaryMediaImage(mediaItems);
  const absolutePrimaryImage = toSchemaImageUrl(primaryImage) ?? toAbsoluteUrl('/images/SCM_Logo_OG.png');
  const gatedClub = clubDetail.isVerified ? await getClubDetailsWithAccess(clubDetail.id) : null;
  const hasFullAccess = gatedClub?.accessLevel === 'FULL';

  // Map ClubDetail to Club type expected by ClubProfileContent
  const club: Club = {
    id: clubDetail.id,
    name: clubDetail.name,
    slug: clubDetail.slug,
    isVerified: clubDetail.isVerified,
    verificationStatus: clubDetail.verificationStatus as Club['verificationStatus'],
    listingTier: clubDetail.listingTier as Club['listingTier'],
    district: clubDetail.district || undefined,
    googlePlaceId: clubDetail.googlePlaceId || undefined,
    googleMapsUrl: clubDetail.googleMapsUrl || undefined,
    googleRatingSnapshot: clubDetail.googleRatingSnapshot || undefined,
    googleReviewCountSnapshot: clubDetail.googleReviewCountSnapshot || undefined,
    publicDataReviewedAt: clubDetail.publicDataReviewedAt ? new Date(clubDetail.publicDataReviewedAt) : undefined,
    neighborhood: clubDetail.neighborhood,
    images: clubImages,
    description: clubDetail.description,
    amenities: clubDetail.amenities,
    vibeTags: clubDetail.vibeTags,
    openingHours: clubDetail.openingHours,
    allowsPreRegistration: clubDetail.allowsPreRegistration,
    coordinates: hasFullAccess ? clubDetail.coordinates : undefined,
    address: hasFullAccess ? clubDetail.addressDisplay : undefined,
    contactEmail: hasFullAccess ? gatedClub?.club?.contactEmail || '' : '',
    phoneNumber: hasFullAccess ? gatedClub?.club?.phoneNumber || '' : '',
    website: clubDetail.website || undefined,
    socialMedia: clubDetail.socialMedia || undefined,
    rating: clubDetail.rating || undefined,
    reviewCount: clubDetail.reviewCount || undefined,
    priceRange: clubDetail.priceRange as '$' | '$$' | '$$$',
    capacity: clubDetail.capacity,
    foundedYear: clubDetail.foundedYear,
    cityId: '',
    addressDisplay: hasFullAccess ? clubDetail.addressDisplay : getProfileLocationLabel(clubDetail),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const clubUrl = toAbsoluteUrl(`/${lang}/clubs/${club.slug}`);
  const isPublicListing = !(club.isVerified || clubDetail.verificationStatus === 'SCM_VERIFIED' || clubDetail.verificationStatus === 'FEATURED');
  // Only expose in JSON-LD what is public: verified clubs gate street address / phone behind access;
  // public listings are built from public (Google Business) data.
  const canExposeContactDetails = hasFullAccess || isPublicListing;
  const localBusinessInput = {
    name: club.name,
    url: clubUrl,
    description: club.description,
    shortDescription: clubDetail.shortDescription,
    cityName: clubDetail.cityName,
    neighborhood: club.neighborhood,
    streetAddress: canExposeContactDetails ? clubDetail.addressDisplay : null,
    geo: clubDetail.mapPoint ? { lat: clubDetail.mapPoint.lat, lng: clubDetail.mapPoint.lng } : null,
    telephone: canExposeContactDetails ? clubDetail.phoneNumber : null,
    website: clubDetail.website,
    socialMedia: clubDetail.socialMedia,
    images: [
      absolutePrimaryImage,
      ...mediaItems
        .filter((item) => item.kind === 'image')
        .slice(0, 6)
        .map((item) => toSchemaImageUrl(item.src)),
    ],
    statusLabel: getClubStatusLabel(club),
  };

  const breadcrumbJsonLd = buildClubBreadcrumbJsonLd([
    { name: t('nav.home'), url: toAbsoluteUrl(`/${lang}`) },
    { name: clubDetail.cityName, url: toAbsoluteUrl(`/${lang}/spain/${clubDetail.citySlug}`) },
    { name: t('clubs.title'), url: toAbsoluteUrl(`/${lang}/spain/${clubDetail.citySlug}/clubs`) },
    { name: club.name, url: clubUrl },
  ]);

  if (club.isVerified) {
    // SCM Verified profile (Club 311): same visual language as public listings, plus video, full gallery,
    // verification panel and the membership pre-registration flow. Gated contact stays behind FULL access.
    const verified = await buildVerifiedProfileDetails({
      lang: lang as Locale,
      clubDetail,
      mediaItems,
      dictionary,
      hasFullAccess,
      memberContact: { email: club.contactEmail || null, phone: club.phoneNumber || null },
    });
    const verifiedFaqJsonLd = buildFaqPageJsonLd(verified.faq);
    const verifiedLogo = verified.logoUrl ? toSchemaImageUrl(verified.logoUrl) ?? null : null;
    return (
      <>
        <JsonLd
          data={buildClubLocalBusinessJsonLd({
            ...localBusinessInput,
            logo: verifiedLogo,
            images: [verifiedLogo, ...localBusinessInput.images],
            openingHoursSpecification: verified.openingDays ? toOpeningHoursSpecification(verified.openingDays) : undefined,
          })}
        />
        <JsonLd data={breadcrumbJsonLd} />
        {verifiedFaqJsonLd ? <JsonLd data={verifiedFaqJsonLd} /> : null}
        <VerifiedClubProfileContent
          club={club}
          lang={lang}
          details={verified}
          t={createDirectoryTranslator(dictionary)}
          modalImage={primaryImage}
        />
      </>
    );
  }

  const details = await buildPublicListingDetails({
    lang: lang as Locale,
    clubDetail,
    extras,
    dictionary,
    streetAddress: canExposeContactDetails ? clubDetail.addressDisplay : null,
    telephone: canExposeContactDetails ? clubDetail.phoneNumber : null,
  });
  const faqJsonLd = buildFaqPageJsonLd(details.faq);
  const publicOpeningDays = parseOpeningHours(extras?.openingHours);
  const publicListingJsonLd = buildClubLocalBusinessJsonLd({
    ...localBusinessInput,
    logo: details.logoUrl ? toSchemaImageUrl(details.logoUrl) ?? null : null,
    images: [
      details.logoUrl ? toSchemaImageUrl(details.logoUrl) : null,
      ...details.photos.slice(0, 8).map((photo) => toSchemaImageUrl(photo.src)),
      ...(details.photos.length === 0 && !details.logoUrl ? [absolutePrimaryImage] : []),
    ],
    openingHoursSpecification: publicOpeningDays ? toOpeningHoursSpecification(publicOpeningDays) : undefined,
  });

  return (
    <>
      <JsonLd data={publicListingJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}
      <UnverifiedClubProfileContent
        club={club}
        mediaItems={mediaItems}
        lang={lang}
        details={details}
        t={createDirectoryTranslator(dictionary)}
      />
    </>
  );
}

const PHONE_DIGITS_PATTERN = /\d{6,}/;

/** Mirrors lib/seo/club-structured-data `cleanPhone`: visible phone == JSON-LD telephone. */
function toPublicPhone(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return PHONE_DIGITS_PATTERN.test(trimmed.replace(/[\s().-]/g, '')) ? trimmed : null;
}

async function buildPublicListingDetails({
  lang,
  clubDetail,
  extras,
  dictionary,
  streetAddress,
  telephone,
}: {
  lang: Locale;
  clubDetail: NonNullable<Awaited<ReturnType<typeof getClubBySlug>>>;
  extras: ClubProfileExtras | null;
  dictionary: Record<string, unknown>;
  streetAddress: string | null;
  telephone: string | null;
}): Promise<PublicListingDetails> {
  const t = createDirectoryTranslator(dictionary);
  const localized =
    getLocalizedClubContent(clubDetail.localizedContent, lang) ??
    getLocalizedClubContent(clubDetail.localizedContent, 'en');

  // Only vetted ClubPhoto rows are shown (hero first); clubs without photos get a logo header.
  const photos: ClubImageMediaItem[] = clubPhotosToMediaItems(extras?.photos).map((photo, index) => ({
    ...photo,
    alt: photo.alt?.trim() || t('directory.gallery.photo_alt', { name: clubDetail.name, index: index + 1 }),
  }));
  const heroImage = photos[0]?.src ?? null;
  const logoUrl = extras?.logoUrl ?? clubDetail.logoUrl ?? null;

  const mapPoint = clubDetail.mapPoint;
  const [nearby, hubClubs] = await Promise.all([
    mapPoint ? getNearbyClubs(mapPoint, clubDetail.id, 6) : Promise.resolve([]),
    clubDetail.citySlug === HUB_CITY_SLUG ? getCityHubClubs(clubDetail.citySlug) : Promise.resolve([]),
  ]);
  // Internal links: neighbourhood hub(s) + 1-2 nearest landmark hubs that list this club (SEO brief item 6).
  const hubLinks = getClubHubLinks(clubDetail.slug, hubClubs, buildHubIndex(hubClubs));
  const selfInHubs = hubClubs.find((candidate) => candidate.slug === clubDetail.slug);
  const collisions = selfInHubs ? findNameCollisions(selfInHubs, hubClubs) : [];
  const landmarks = mapPoint && clubDetail.citySlug === 'barcelona' ? getNearestBarcelonaLandmarks(mapPoint, lang, 3) : [];

  const mapPins = mapPoint
    ? [
        {
          id: clubDetail.id,
          slug: clubDetail.slug,
          name: clubDetail.name,
          neighborhood: clubDetail.neighborhood,
          district: clubDetail.district,
          cityName: clubDetail.cityName,
          citySlug: clubDetail.citySlug,
          images: heroImage ? [heroImage] : [],
          logoUrl,
          rank: extras?.scmRank ?? null,
          score: extras?.scmScore ?? null,
          googleRating: clubDetail.googleRatingSnapshot,
          isVerified: clubDetail.isVerified,
          verificationStatus: clubDetail.verificationStatus,
          listingTier: clubDetail.listingTier,
          mapPoint,
        },
        ...nearby.map((nearbyClub) => ({
          id: nearbyClub.id,
          slug: nearbyClub.slug,
          name: nearbyClub.name,
          neighborhood: nearbyClub.neighborhood,
          cityName: clubDetail.cityName,
          citySlug: clubDetail.citySlug,
          images: [],
          logoUrl: nearbyClub.logoUrl,
          rank: nearbyClub.scmRank,
          score: nearbyClub.scmScore,
          googleRating: nearbyClub.googleRating,
          isVerified: nearbyClub.isVerified,
          verificationStatus: nearbyClub.verificationStatus,
          mapPoint: nearbyClub.mapPoint,
        })),
      ]
    : [];

  const score =
    extras?.scmRank && extras.scmScore !== null && extras.scmScore !== undefined
      ? { rank: extras.scmRank, score: extras.scmScore, breakdown: extras.scmScoreBreakdown }
      : null;

  const openingDays = parseOpeningHours(extras?.openingHours);
  const today = getMadridWeekDay();
  const intlLocale = toIntlLocale(lang);
  const directionsUrl =
    (clubDetail.googleMapsUrl ? toAbsoluteHttpUrl(clubDetail.googleMapsUrl) : null) ??
    (mapPoint ? `https://www.google.com/maps/search/?api=1&query=${mapPoint.lat.toFixed(6)},${mapPoint.lng.toFixed(6)}` : null);

  return {
    cityName: clubDetail.cityName,
    citySlug: clubDetail.citySlug,
    rankedPageHref: `/${lang}${BARCELONA_RANKED_PAGE_PATH}`,
    heroImage,
    logoUrl,
    tags: resolveClubTags({ vibeTags: extras?.vibeTags, amenities: extras?.amenities }, lang),
    nearestMetro: extras?.nearestMetro ?? null,
    openingHours: openingDays
      ? {
          today,
          days: openingDays.map((entry) => ({
            day: entry.day,
            label: formatWeekDay(entry.day, intlLocale),
            hours: entry.ranges.length > 0 ? formatRanges(entry.ranges) : null,
          })),
        }
      : null,
    directionsUrl,
    photos,
    shortDescription: localized?.shortDescription?.trim() || clubDetail.shortDescription?.trim() || null,
    description: localized?.description?.trim() || clubDetail.description?.trim() || null,
    faq: sanitizeFaq(localized?.faq),
    streetAddress: sanitizePublicLocationText(streetAddress),
    telephone: toPublicPhone(telephone),
    languages: (extras?.languages ?? []).map((code) => formatLanguageName(code, lang)).filter(Boolean),
    minAge: extras?.minAge ?? null,
    googleRating: clubDetail.googleRatingSnapshot,
    googleReviewCount: clubDetail.googleReviewCountSnapshot,
    checkedDate: formatCheckedDate(clubDetail.publicDataReviewedAt, lang),
    score,
    mapPins,
    nearby,
    landmarks,
    exploreLinks: [
      ...hubLinks.areas.map((area) => ({
        href: `/${lang}${areaHubPath(area.slug)}`,
        label: t('seo.club.area_link', { in: area.inPhrase[lang] }),
      })),
      ...hubLinks.landmarks.map(({ config }) => ({
        href: `/${lang}${landmarkHubPath(config.slug)}`,
        label: t('seo.club.landmark_link', { near: config.near[lang] }),
      })),
    ],
    guideHref: clubDetail.citySlug === HUB_CITY_SLUG ? `/${lang}${howToJoinGuidePath()}` : null,
    nameCollisions: collisions.map((other) => ({
      href: `/${lang}/clubs/${other.slug}`,
      name: other.name,
      area: sanitizePublicLocationText(other.neighborhood),
    })),
  };
}

