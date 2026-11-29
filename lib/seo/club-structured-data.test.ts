import { describe, expect, it } from 'vitest';
import { buildClubLocalBusinessJsonLd } from '@/lib/seo/club-structured-data';

describe('club LocalBusiness JSON-LD', () => {
  it('outputs name, address, geo, url, telephone, sameAs and image without ratings', () => {
    const jsonLd = buildClubLocalBusinessJsonLd({
      name: 'Green Room',
      url: 'https://www.socialclubsmaps.com/en/clubs/green-room',
      shortDescription: 'A calm lounge club.',
      cityName: 'Barcelona',
      neighborhood: 'Gràcia',
      streetAddress: 'Carrer de Verdi 1',
      geo: { lat: 41.4036, lng: 2.1565 },
      telephone: '+34 600 000 000',
      website: 'greenroom.example',
      socialMedia: { instagram: '@greenroom.bcn' },
      images: ['https://www.socialclubsmaps.com/a.webp', 'https://www.socialclubsmaps.com/a.webp', undefined],
      statusLabel: 'Public Listing',
    });

    expect(jsonLd).toMatchObject({
      '@type': 'LocalBusiness',
      name: 'Green Room',
      url: 'https://www.socialclubsmaps.com/en/clubs/green-room',
      telephone: '+34 600 000 000',
      image: 'https://www.socialclubsmaps.com/a.webp',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Carrer de Verdi 1',
        addressLocality: 'Barcelona',
        addressCountry: 'ES',
      },
      geo: { '@type': 'GeoCoordinates', latitude: 41.4036, longitude: 2.1565 },
      sameAs: ['https://greenroom.example', 'https://www.instagram.com/greenroom.bcn'],
    });
    expect(jsonLd).not.toHaveProperty('aggregateRating');
  });

  it('omits gated or invalid fields', () => {
    const jsonLd = buildClubLocalBusinessJsonLd({
      name: 'Club 311',
      url: 'https://www.socialclubsmaps.com/en/clubs/club-311-barcelona',
      cityName: 'Barcelona',
      neighborhood: 'fill manually',
      streetAddress: null,
      geo: { lat: 0, lng: 0 },
      telephone: null,
    });

    expect(jsonLd).not.toHaveProperty('geo');
    expect(jsonLd).not.toHaveProperty('telephone');
    expect(jsonLd).not.toHaveProperty('sameAs');
    expect((jsonLd.address as Record<string, unknown>).streetAddress).toBeUndefined();
  });
});
