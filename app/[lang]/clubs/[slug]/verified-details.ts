import type { DirectoryMapPin } from '@/components/directory/DirectoryMap';
import type { getClubBySlug } from '@/app/actions/clubs';
import type { ClubImageMediaItem, ClubMediaItem, ClubVideoMediaItem } from '@/lib/club-media';
import { getClubProfileExtras, getNearbyClubs, type NearbyClub, type NearestMetro } from '@/lib/directory/directory-data';
import { getCityHubClubs } from '@/lib/directory/hub-data';
import { HUB_CITY_SLUG, areaHubPath, buildHubIndex, getClubHubLinks, howToJoinGuidePath, landmarkHubPath } from '@/lib/directory/hubs';
import { formatRanges, formatWeekDay, getMadridWeekDay, parseOpeningHours, type OpeningDay, type WeekDay } from '@/lib/directory/opening-hours';
import { STATIC_RANKED_OVERRIDES, formatLanguageName, sanitizeFaq, type FaqItem } from '@/lib/directory/scm-score';
import { resolveClubTags, type ResolvedTag } from '@/lib/directory/tags';
import { createDirectoryTranslator, formatCheckedDate, toIntlLocale } from '@/lib/directory/translate';
import { getVerifiedProfileStatic, normalizeVerifiedTags } from '@/lib/directory/verified-profile';
import { getNearestBarcelonaLandmarks, type NearbyLandmark } from '@/lib/geo/barcelona-landmarks';
import type { Locale } from '@/lib/i18n-config';
import { sanitizePublicClubCopy, sanitizePublicLocationText } from '@/lib/public-club-safety';
import { BARCELONA_RANKED_PAGE_PATH } from '@/lib/seo/club-indexing';
import { getLocalizedClubContent } from '@/lib/seo/club-metadata';
import { toAbsoluteHttpUrl } from '@/lib/url';

type ClubDetail = NonNullable<Awaited<ReturnType<typeof getClubBySlug>>>;

/** Everything the SCM Verified profile renders (computed server-side in page.tsx). */
export interface VerifiedProfileDetails {
  cityName: string;
  citySlug: string;
  rankedPageHref: string;
  verificationHref: string;
  /** SCM rank (Club 311 is pinned #1 via STATIC_RANKED_OVERRIDES). */
  rank: number | null;
  checkedDate: string | null;
  logoUrl: string | null;
  heroPhoto: ClubImageMediaItem | null;
  /** All gallery photos (hero included, index 0). */
  photos: ClubImageMediaItem[];
  video: ClubVideoMediaItem | null;
  tags: ResolvedTag[];
  nearestMetro: NearestMetro | null;
  areaLabel: string;
  openingHours: { today: WeekDay; days: Array<{ day: WeekDay; label: string; hours: string | null }>; everyDay: string | null } | null;
  openingDays: OpeningDay[] | null;
  directionsUrl: string | null;
  tagline: string | null;
  about: string | null;
  faq: FaqItem[];
  languages: string[];
  minAge: number;
  foundedYear: number | null;
  capacity: number | null;
  instagram: { handle: string; url: string } | null;
  websiteUrl: string | null;
  whatsappUrl: string | null;
  /** Member-only details, only set when the viewer has FULL access (approved membership). */
  memberDetails: { address: string | null; phone: string | null; email: string | null } | null;
  mapPins: DirectoryMapPin[];
  nearby: NearbyClub[];
  landmarks: NearbyLandmark[];
  exploreLinks: Array<{ href: string; label: string }>;
  guideHref: string | null;
}

function toInstagram(value: unknown): { handle: string; url: string } | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed) || /instagram\.com\//i.test(trimmed)) {
    const url = toAbsoluteHttpUrl(trimmed);
    const handle = url?.match(/instagram\.com\/([A-Za-z0-9._]+)/i)?.[1];
    return url ? { handle: handle ? `@${handle}` : 'Instagram', url } : null;
  }
  const handle = trimmed.replace(/^@/, '').replace(/\/+$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? { handle: `@${handle}`, url: `https://www.instagram.com/${handle}` } : null;
}

/** "Club 311 Barcelona" -> "Club 311" for headings and FAQ copy. */
export function shortVerifiedName(name: string): string {
  const trimmed = name
    .replace(/\s*[|–—-]\s.*$/, '')
    .replace(/\s+(barcelona|bcn)$/i, '')
    .trim();
  return trimmed.length >= 3 ? trimmed : name;
}

export async function buildVerifiedProfileDetails({
  lang,
  clubDetail,
  mediaItems,
  dictionary,
  hasFullAccess,
  memberContact,
}: {
  lang: Locale;
  clubDetail: ClubDetail;
  mediaItems: ClubMediaItem[];
  dictionary: Record<string, unknown>;
  hasFullAccess: boolean;
  memberContact: { email: string | null; phone: string | null };
}): Promise<VerifiedProfileDetails> {
  const t = createDirectoryTranslator(dictionary);
  const has = (key: string) => typeof dictionary[key] === 'string' && (dictionary[key] as string).trim().length > 0;
  const name = clubDetail.name;
  const shortName = shortVerifiedName(name);
  const staticData = getVerifiedProfileStatic(clubDetail.slug);
  const override = STATIC_RANKED_OVERRIDES.find((entry) => entry.slug === clubDetail.slug);
  const extras = await getClubProfileExtras(clubDetail.id);

  const safeNeighborhood = sanitizePublicLocationText(clubDetail.neighborhood);
  const safeDistrict = sanitizePublicLocationText(clubDetail.district);
  const areaLabel = [safeNeighborhood, safeDistrict && safeDistrict !== safeNeighborhood ? safeDistrict : null].filter(Boolean).join(', ');
  const copyLocation = safeNeighborhood ?? clubDetail.cityName;

  // Media: hand-curated gallery (lib/club-media.ts) — hero first, then every photo; the video is featured separately.
  const images = mediaItems.filter((item): item is ClubImageMediaItem => item.kind === 'image');
  const photos = images.map((photo, index) => ({
    ...photo,
    // Camera-file alts ("gallery photo MAT00483") are replaced by a readable, localized alt.
    alt: !photo.alt?.trim() || /gallery photo (img|mat)/i.test(photo.alt) ? t('directory.gallery.photo_alt', { name, index: index + 1 }) : photo.alt,
  }));
  const video = (mediaItems.find((item) => item.kind === 'video') as ClubVideoMediaItem | undefined) ?? null;

  const normalizedTags = normalizeVerifiedTags({ vibeTags: extras?.vibeTags ?? clubDetail.vibeTags, amenities: extras?.amenities ?? clubDetail.amenities });
  const tags = resolveClubTags(
    {
      vibeTags: [...normalizedTags.vibeTags, ...(staticData.extraVibes ?? [])],
      amenities: [...normalizedTags.amenities, ...(staticData.extraAmenities ?? [])],
    },
    lang
  );

  const openingDays = parseOpeningHours(extras?.openingHours ?? clubDetail.openingHours);
  const intlLocale = toIntlLocale(lang);
  const dayEntries = openingDays?.map((entry) => ({
    day: entry.day,
    label: formatWeekDay(entry.day, intlLocale),
    hours: entry.ranges.length > 0 ? formatRanges(entry.ranges) : null,
  }));
  const sameEveryDay =
    dayEntries && dayEntries.length === 7 && dayEntries.every((entry) => entry.hours && entry.hours === dayEntries[0].hours)
      ? dayEntries[0].hours
      : null;

  const mapPoint = clubDetail.mapPoint;
  const [nearby, hubClubs] = await Promise.all([
    mapPoint ? getNearbyClubs(mapPoint, clubDetail.id, 6) : Promise.resolve([]),
    clubDetail.citySlug === HUB_CITY_SLUG ? getCityHubClubs(clubDetail.citySlug) : Promise.resolve([]),
  ]);
  const hubLinks = getClubHubLinks(clubDetail.slug, hubClubs, buildHubIndex(hubClubs));
  const landmarks = mapPoint && clubDetail.citySlug === 'barcelona' ? getNearestBarcelonaLandmarks(mapPoint, lang, 3) : [];
  const rank = override?.rank ?? extras?.scmRank ?? null;
  const logoUrl = extras?.logoUrl ?? clubDetail.logoUrl ?? null;

  const mapPins: DirectoryMapPin[] = mapPoint
    ? [
        {
          id: clubDetail.id,
          slug: clubDetail.slug,
          name,
          neighborhood: clubDetail.neighborhood,
          district: clubDetail.district,
          cityName: clubDetail.cityName,
          citySlug: clubDetail.citySlug,
          images: photos[0] ? [photos[0].src] : [],
          logoUrl,
          rank,
          score: null,
          googleRating: null,
          isVerified: true,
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

  const localized = getLocalizedClubContent(clubDetail.localizedContent, lang) ?? getLocalizedClubContent(clubDetail.localizedContent, 'en');
  const taglineKey = `directory.verified.${clubDetail.slug}.tagline`;
  const aboutKey = `directory.verified.${clubDetail.slug}.about`;
  const rawTagline = has(taglineKey) ? t(taglineKey) : localized?.shortDescription?.trim() || clubDetail.shortDescription?.trim() || null;
  const rawAbout = has(aboutKey) ? t(aboutKey) : localized?.description?.trim() || clubDetail.description?.trim() || null;
  const minAge = extras?.minAge ?? 18;
  const faqVars = { name: shortName, area: [areaLabel, clubDetail.cityName].filter(Boolean).join(', '), age: minAge };
  const faq = localized?.faq?.length
    ? sanitizeFaq(localized.faq)
    : sanitizeFaq(
        (['join', 'where', 'verified'] as const).map((id) => ({
          q: t(`directory.verified.faq_${id}_q`, faqVars),
          a: t(`directory.verified.faq_${id}_a`, faqVars),
        }))
      );

  const checkedSource = clubDetail.publicDataReviewedAt ?? (override ? `${override.checkedOn}T12:00:00Z` : null);
  const directionsUrl =
    (clubDetail.googleMapsUrl ? toAbsoluteHttpUrl(clubDetail.googleMapsUrl) : null) ??
    (mapPoint ? `https://www.google.com/maps/search/?api=1&query=${mapPoint.lat.toFixed(6)},${mapPoint.lng.toFixed(6)}` : null);

  return {
    cityName: clubDetail.cityName,
    citySlug: clubDetail.citySlug,
    rankedPageHref: `/${lang}${BARCELONA_RANKED_PAGE_PATH}`,
    verificationHref: `/${lang}/verification`,
    rank,
    checkedDate: formatCheckedDate(checkedSource, lang),
    logoUrl,
    heroPhoto: photos[0] ?? null,
    photos,
    video,
    tags,
    nearestMetro: extras?.nearestMetro ?? staticData.nearestMetro ?? null,
    areaLabel,
    openingHours: dayEntries ? { today: getMadridWeekDay(), days: dayEntries, everyDay: sameEveryDay } : null,
    openingDays,
    directionsUrl,
    tagline: rawTagline ? sanitizePublicClubCopy(rawTagline, copyLocation) : null,
    about: rawAbout ? sanitizePublicClubCopy(rawAbout, copyLocation) : null,
    faq,
    languages: (extras?.languages ?? []).map((code) => formatLanguageName(code, lang)).filter(Boolean),
    minAge,
    foundedYear: clubDetail.foundedYear ?? null,
    capacity: clubDetail.capacity ?? null,
    instagram: toInstagram(clubDetail.socialMedia?.instagram),
    websiteUrl: clubDetail.website ? toAbsoluteHttpUrl(clubDetail.website) ?? null : null,
    whatsappUrl: staticData.whatsappUrl ?? null,
    memberDetails: hasFullAccess
      ? {
          address: clubDetail.addressDisplay?.trim() || null,
          phone: memberContact.phone?.trim() || null,
          email: memberContact.email?.trim() || null,
        }
      : null,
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
  };
}
