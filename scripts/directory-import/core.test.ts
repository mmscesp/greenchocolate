import { describe, expect, it } from 'vitest';
import {
  addressesMatch,
  buildTemplateContent,
  cleanAddressForGeocoding,
  coreName,
  FORBIDDEN_PUBLIC_COPY,
  hasStreetAddress,
  listingGate,
  mapScoreBreakdown,
  namesExactlyMatch,
  namesSimilar,
  normalizeAddress,
  normalizeInstagram,
  normalizePhone,
  richGate,
  shortStreetAddress,
} from './core';

describe('directory import core', () => {
  it('normalizes names and drops generic tokens', () => {
    expect(coreName('Bcn Kush Weed Club')).toBe('kush');
    expect(coreName('Cannabis Club Barcelona')).toBe('');
    expect(namesExactlyMatch(['Terpy BCN', 'Terpy Flavors Gallery'], ['Terpy Flavors Gallery'])).toBe(true);
    expect(namesExactlyMatch(['Dragon Weed Club'], ['Dragon club'])).toBe(true);
  });

  it('treats generic-only names as not similar', () => {
    expect(namesSimilar(['Barcelona Weed Club'], ['Weed Shop Barcelona'])).toBe(false);
    expect(namesSimilar(['WEEDOM'], ['Auc Weedoom Cannabis Club / Weed Club'])).toBe(true);
    expect(namesSimilar(['ChillZone'], ['Chill Zone (Cannabis & Weed Club)'])).toBe(true);
    expect(namesSimilar(['Bulldog'], ['The Corner Social Club'])).toBe(false);
  });

  it('parses and matches street addresses', () => {
    expect(normalizeAddress('C/ del Bruc, 58-60')).toEqual({ street: 'bruc', numbers: ['58', '59', '60'] });
    expect(addressesMatch('C/ del Bruc, 58-60', 'Carrer del Bruc, 60')).toBe(true);
    expect(addressesMatch('C/ de Muntaner, 10', 'C/ de Muntaner, 10 bis')).toBe(false);
    expect(addressesMatch("C/ d'Aragó, 189", "Carrer d'Aragó, 189, Eixample, 08011 Barcelona")).toBe(true);
    expect(hasStreetAddress('Barcelona (address on request)')).toBe(false);
    expect(hasStreetAddress('El Born')).toBe(false);
    expect(hasStreetAddress('Carrer de Lepant, 311')).toBe(true);
  });

  it('prepares addresses for geocoding', () => {
    expect(shortStreetAddress('Carrer del Rec, 62, Ciutat Vella, 08003 Barcelona')).toBe('Carrer del Rec, 62');
    expect(cleanAddressForGeocoding('C/ de Floridablanca, 134')).toEqual({ street: 'Carrer de Floridablanca', number: '134' });
    expect(cleanAddressForGeocoding('Carrer de Casanova, 201, Bajos')).toEqual({ street: 'Carrer de Casanova', number: '201' });
  });

  it('maps SSD score keys', () => {
    expect(mapScoreBreakdown({ google: 40, rep: 25, fac: 14, comm: 9, access: 8 })).toEqual({
      google: 40,
      reputation: 25,
      facilities: 14,
      community: 9,
      access: 8,
    });
    expect(mapScoreBreakdown({ google: 40 })).toBeNull();
  });

  it('normalizes contact fields', () => {
    expect(normalizePhone('930 49 14 94')).toBe('+34 930 49 14 94');
    expect(normalizePhone('+34 658 82 42 74')).toBe('+34 658 82 42 74');
    expect(normalizeInstagram('@club_311')).toBe('@club_311');
    expect(normalizeInstagram('https://instagram.com/terpybcn/')).toBe('@terpybcn');
  });

  it('applies the listing and rich gates', () => {
    const signals = { website: true, instagram: false, hasGoogleRating: true, googleReviewCount: 50 };
    const base = { suspicious: false, possibleDuplicate: false, hasCoordinates: true, hasAddress: true, signals };
    expect(listingGate(base).pass).toBe(true);
    expect(listingGate({ ...base, signals: { ...signals, website: false, instagram: true } }).pass).toBe(true);
    expect(listingGate({ ...base, suspicious: true }).pass).toBe(false);
    expect(listingGate({ ...base, possibleDuplicate: true }).pass).toBe(false);
    expect(listingGate({ ...base, hasAddress: false }).pass).toBe(false);
    expect(listingGate({ ...base, signals: { ...signals, googleReviewCount: 49 } }).reasons).toContain('only 49 Google reviews (<50)');
    expect(listingGate({ ...base, signals: { ...signals, website: false } }).reasons).toContain('no website or Instagram');
    expect(richGate({ hasCoordinates: true, photoCount: 3, hasEditorialContent: true, suspicious: false, listingGatePass: false }).pass).toBe(true);
    const rich = { hasCoordinates: true, photoCount: 2, hasEditorialContent: true, suspicious: false, listingGatePass: false };
    expect(richGate(rich).pass).toBe(true);
    expect(richGate({ ...rich, photoCount: 1 }).pass).toBe(false);
    expect(richGate({ ...rich, photoCount: 0, hasEditorialContent: false, listingGatePass: true }).pass).toBe(true);
    expect(richGate({ ...rich, hasEditorialContent: false }).pass).toBe(false);
    expect(richGate({ ...rich, suspicious: true, listingGatePass: true }).pass).toBe(false);
    expect(richGate({ ...rich, hasCoordinates: false }).pass).toBe(false);
  });

  it('builds deterministic, factual EN+ES templates without forbidden terms', () => {
    const facts = {
      name: 'Example Club',
      neighbourhood: 'El Raval',
      district: 'Ciutat Vella',
      address: 'Carrer de la Lluna, 27',
      rating: 4.9,
      reviewCount: 1234,
      checkedOn: '2026-11-29',
      phone: true,
      website: true,
      instagram: '@example',
      languages: ['es', 'en'],
      minAge: 18,
      amenities: [],
    };
    const a = buildTemplateContent(facts);
    const b = buildTemplateContent(facts);
    expect(a).toEqual(b);
    expect(a.en.description).toContain('Carrer de la Lluna, 27');
    expect(a.en.description).toContain('1,234');
    expect(a.es.description).toContain('1.234');
    expect(a.en.metaDescription.length).toBeLessThanOrEqual(160);
    const allText = JSON.stringify(a);
    expect(FORBIDDEN_PUBLIC_COPY.test(allText)).toBe(false);
  });
});
