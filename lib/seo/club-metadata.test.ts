import { describe, expect, it } from 'vitest';
import { buildClubSeoDescription, buildClubSeoTitle } from '@/lib/seo/club-metadata';

describe('club SEO title template', () => {
  it('advertises photo count when there are at least 3 photos', () => {
    expect(buildClubSeoTitle('en', { name: 'Club 311', cityName: 'Barcelona', photoCount: 30 })).toBe(
      'Club 311 Barcelona: 30 Photos, Hours & How to Join'
    );
    expect(buildClubSeoTitle('es', { name: 'Club 311', cityName: 'Barcelona', photoCount: 30 })).toBe(
      'Club 311 Barcelona: 30 fotos, horarios y cómo hacerte socio'
    );
  });

  it('omits the photo part below 3 photos', () => {
    expect(buildClubSeoTitle('en', { name: 'Green Room', cityName: 'Barcelona', photoCount: 2 })).toBe(
      'Green Room Barcelona: Hours & How to Join'
    );
  });

  it('does not repeat the city when the name already contains it', () => {
    expect(buildClubSeoTitle('en', { name: 'Barcelona Green Club', cityName: 'Barcelona', photoCount: 0 })).toBe(
      'Barcelona Green Club: Hours & How to Join'
    );
  });

  it('falls back to shorter variants to stay within 60 characters', () => {
    const title = buildClubSeoTitle('en', {
      name: 'Asociación Cannábica Terapéutica del Raval',
      cityName: 'Barcelona',
      photoCount: 12,
    });
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title).toBe('Asociación Cannábica Terapéutica del Raval Barcelona');

    const veryLong = buildClubSeoTitle('es', {
      name: 'Asociación de Usuarios de Cannabis Terapéutico y Lúdico del Barrio Gótico',
      cityName: 'Barcelona',
      photoCount: 12,
    });
    expect(veryLong.length).toBeLessThanOrEqual(60);
  });
});

describe('club SEO description', () => {
  const club = {
    name: 'Green Room',
    cityName: 'Barcelona',
    neighborhood: 'Gràcia',
    metaDescription: 'Legacy meta description.',
    googleRating: 4.66,
    googleReviewCount: 210,
  };

  it('prefers the localized meta description', () => {
    expect(
      buildClubSeoDescription('es', {
        ...club,
        localizedContent: { es: { metaDescription: 'Descripción en español.' }, en: { metaDescription: 'English.' } },
      })
    ).toBe('Descripción en español.');
  });

  it('falls back to the legacy meta description', () => {
    expect(buildClubSeoDescription('en', { ...club, localizedContent: { es: { metaDescription: 'ES' } } })).toBe(
      'Legacy meta description.'
    );
  });

  it('falls back to a neighbourhood + rating template', () => {
    expect(buildClubSeoDescription('en', { ...club, metaDescription: null })).toBe(
      'Green Room is a cannabis social club in Gràcia, Barcelona, rated 4.7/5 from 210 Google reviews. See photos, opening hours and how to join.'
    );
    expect(
      buildClubSeoDescription('es', { ...club, metaDescription: null, googleRating: null, googleReviewCount: null })
    ).toBe('Green Room es un club social cannábico en Gràcia, Barcelona. Fotos, horarios y cómo hacerte socio.');
  });
});
