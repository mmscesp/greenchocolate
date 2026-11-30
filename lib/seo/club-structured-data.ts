import { toAbsoluteHttpUrl } from '@/lib/url';
import { sanitizePublicClubCopy, sanitizePublicLocationText } from '@/lib/public-club-safety';

/**
 * LocalBusiness + BreadcrumbList JSON-LD for club profile pages.
 *
 * Deliberately NO aggregateRating: Google ignores / penalises self-serving or third-party
 * (e.g. Google Maps) ratings in LocalBusiness markup.
 *
 * Only pass fields the page itself exposes publicly (e.g. a gated street address or phone
 * number must be left undefined for anonymous visitors).
 */
export interface ClubLocalBusinessInput {
  name: string;
  url: string;
  description?: string | null;
  shortDescription?: string | null;
  cityName?: string | null;
  neighborhood?: string | null;
  streetAddress?: string | null;
  postalCode?: string | null;
  geo?: { lat: number; lng: number } | null;
  telephone?: string | null;
  website?: string | null;
  socialMedia?: Record<string, string> | null;
  images?: Array<string | null | undefined>;
  /** Absolute logo URL (public listings). */
  logo?: string | null;
  /** schema.org OpeningHoursSpecification entries; only pass hours the page shows. */
  openingHoursSpecification?: Array<Record<string, string>>;
  statusLabel?: string;
}

function isUsableCoordinate(geo?: { lat: number; lng: number } | null): geo is { lat: number; lng: number } {
  return Boolean(
    geo &&
      Number.isFinite(geo.lat) &&
      Number.isFinite(geo.lng) &&
      !(geo.lat === 0 && geo.lng === 0) &&
      Math.abs(geo.lat) <= 90 &&
      Math.abs(geo.lng) <= 180
  );
}

function toInstagramUrl(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/instagram\.com\//i.test(trimmed)) return toAbsoluteHttpUrl(trimmed);
  const handle = trimmed.replace(/^@/, '').replace(/\/+$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? `https://www.instagram.com/${handle}` : null;
}

function cleanPhone(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return /\d{6,}/.test(trimmed.replace(/[\s().-]/g, '')) ? trimmed : null;
}

export function buildClubLocalBusinessJsonLd(input: ClubLocalBusinessInput): Record<string, unknown> {
  const cityName = sanitizePublicLocationText(input.cityName) ?? 'Barcelona';
  const neighborhood = sanitizePublicLocationText(input.neighborhood);
  const streetAddress = sanitizePublicLocationText(input.streetAddress);
  const descriptionSource = input.shortDescription?.trim() || input.description?.trim();
  const description = descriptionSource ? sanitizePublicClubCopy(descriptionSource, neighborhood ?? cityName) : undefined;

  const sameAs = Array.from(
    new Set(
      [
        input.website ? toAbsoluteHttpUrl(input.website) : null,
        toInstagramUrl(input.socialMedia?.instagram),
      ].filter((value): value is string => Boolean(value))
    )
  );
  const images = Array.from(new Set((input.images ?? []).filter((value): value is string => Boolean(value))));
  const telephone = cleanPhone(input.telephone);

  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${input.url}#club`,
    name: input.name,
    url: input.url,
    ...(description ? { description } : {}),
    ...(images.length > 0 ? { image: images.length === 1 ? images[0] : images } : {}),
    ...(input.logo ? { logo: input.logo } : {}),
    address: {
      '@type': 'PostalAddress',
      ...(streetAddress ? { streetAddress } : {}),
      addressLocality: cityName,
      ...(input.postalCode?.trim() ? { postalCode: input.postalCode.trim() } : {}),
      addressRegion: cityName === 'Barcelona' ? 'Catalonia' : undefined,
      addressCountry: 'ES',
    },
    ...(isUsableCoordinate(input.geo)
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: Number(input.geo.lat.toFixed(6)),
            longitude: Number(input.geo.lng.toFixed(6)),
          },
        }
      : {}),
    ...(neighborhood ? { areaServed: { '@type': 'Place', name: `${neighborhood}, ${cityName}` } } : {}),
    ...(telephone ? { telephone } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(input.openingHoursSpecification && input.openingHoursSpecification.length > 0
      ? { openingHoursSpecification: input.openingHoursSpecification }
      : {}),
    ...(input.statusLabel
      ? {
          additionalProperty: [
            {
              '@type': 'PropertyValue',
              name: 'SCM profile status',
              value: input.statusLabel,
            },
          ],
        }
      : {}),
  };
}

export function buildClubBreadcrumbJsonLd(items: Array<{ name: string; url: string }>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
