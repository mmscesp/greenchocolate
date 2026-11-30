import { describe, expect, it } from 'vitest';
import {
  CLUB_DESCRIPTION_MAX_LENGTH,
  CLUB_TITLE_MAX_LENGTH,
  buildClubSeoDescription,
  buildClubSeoTitle,
} from '@/lib/seo/club-metadata';

describe('club SEO title template', () => {
  it('keeps the verified-profile wording when the page shows no Google rating (Club 311)', () => {
    expect(buildClubSeoTitle('en', { name: 'Club 311 Barcelona', cityName: 'Barcelona', photoCount: 33 })).toBe(
      'Club 311 Barcelona: 33 Photos, Hours & How to Join'
    );
    expect(buildClubSeoTitle('es', { name: 'Club 311', cityName: 'Barcelona', photoCount: 30 })).toBe(
      'Club 311 Barcelona: 30 fotos, horarios y cómo hacerte socio'
    );
  });

  it('advertises photos + reviews with 5 or more photos', () => {
    expect(
      buildClubSeoTitle('en', { name: 'The Cut Barcelona', cityName: 'Barcelona', photoCount: 11, hasReviews: true })
    ).toBe('The Cut Barcelona: 11 Photos, Reviews & How to Join');
    expect(
      buildClubSeoTitle('es', { name: 'The Cut Barcelona', cityName: 'Barcelona', photoCount: 11, hasReviews: true })
    ).toBe('The Cut Barcelona: Reseñas, 11 Fotos y Cómo Hacerse Socio');
    expect(
      buildClubSeoTitle('de', { name: 'Cube', cityName: 'Barcelona', photoCount: 5, hasReviews: true })
    ).toBe('Cube Barcelona: 5 Fotos, Bewertungen & Mitgliedschaft');
  });

  it('uses the reviews/hours/membership pattern below 5 photos', () => {
    expect(
      buildClubSeoTitle('en', { name: 'Green Room', cityName: 'Barcelona', photoCount: 4, hasReviews: true })
    ).toBe('Green Room Barcelona: Reviews, Hours & Membership');
    expect(
      buildClubSeoTitle('en', { name: 'Green Room', cityName: 'Barcelona', photoCount: 0, hasReviews: true, hasHours: false })
    ).toBe('Green Room Barcelona: Reviews & How to Join');
    expect(
      buildClubSeoTitle('es', { name: 'Green Room', cityName: 'Barcelona', photoCount: 0, hasReviews: true })
    ).toBe('Green Room Barcelona: Reseñas, Horarios y Cómo Hacerse Socio');
    expect(
      buildClubSeoTitle('de', { name: 'RDM', cityName: 'Barcelona', photoCount: 0, hasReviews: true })
    ).toBe('RDM Barcelona: Bewertungen, Öffnungszeiten & Mitgliedschaft');
  });

  it('never promises reviews without a rating', () => {
    expect(buildClubSeoTitle('en', { name: 'Green Room', cityName: 'Barcelona', photoCount: 2 })).toBe(
      'Green Room Barcelona: Hours & How to Join'
    );
  });

  it('does not repeat the city when the name already contains it', () => {
    expect(
      buildClubSeoTitle('en', { name: 'Barcelona Weed Club', cityName: 'Barcelona', photoCount: 5, hasReviews: true })
    ).toBe('Barcelona Weed Club: 5 Photos, Reviews & How to Join');
  });

  it('falls back to shorter variants to stay within 60 characters', () => {
    const title = buildClubSeoTitle('en', {
      name: 'The High Class Barcelona Weed Club',
      cityName: 'Barcelona',
      photoCount: 0,
      hasReviews: true,
    });
    expect(title.length).toBeLessThanOrEqual(CLUB_TITLE_MAX_LENGTH);
    expect(title).toBe('The High Class Barcelona Weed Club: Reviews & How to Join');

    const veryLong = buildClubSeoTitle('es', {
      name: 'Asociación de Usuarios de Cannabis Terapéutico y Lúdico del Barrio Gótico',
      cityName: 'Barcelona',
      photoCount: 12,
      hasReviews: true,
    });
    expect(veryLong.length).toBeLessThanOrEqual(CLUB_TITLE_MAX_LENGTH);
    expect(veryLong.endsWith('…')).toBe(true);
  });
});

describe('club SEO description', () => {
  const club = {
    name: 'Green Room',
    cityName: 'Barcelona',
    neighborhood: 'Gràcia',
    metaDescription: 'Legacy meta description.',
    googleRating: 4.66,
    googleReviewCount: 2100,
    checkedAt: '2026-11-29T23:00:00.000Z',
    hasHours: true,
  };

  it('builds neighbourhood + rating + how to join + checked month', () => {
    expect(buildClubSeoDescription('en', club)).toBe(
      'Green Room, a private cannabis social club in Gràcia, Barcelona. Rated 4.7/5 on Google (2,100 reviews). How to join. Checked Nov 2026.'
    );
    expect(buildClubSeoDescription('es', club)).toContain('Valoración 4,7/5 en Google (2100 reseñas).');
    expect(buildClubSeoDescription('es', club)).toContain('Revisado en nov 2026.');
    expect(buildClubSeoDescription('de', club)).toContain('Geprüft');
  });

  it('ignores legacy / localized meta descriptions in favour of the fact template', () => {
    const result = buildClubSeoDescription('en', {
      ...club,
      localizedContent: { en: { metaDescription: 'English.' } },
    });
    expect(result.startsWith('Green Room, a private cannabis social club in Gràcia, Barcelona.')).toBe(true);
  });

  it('omits rating and checked date when they are unknown', () => {
    expect(
      buildClubSeoDescription('en', { ...club, googleRating: null, googleReviewCount: null, checkedAt: null, hasHours: false })
    ).toBe('Green Room, a private cannabis social club in Gràcia, Barcelona. Membership rules, how to join and map.');
  });

  it('stays within 155 characters and keeps rating + checked date on long names', () => {
    const long = buildClubSeoDescription('en', {
      ...club,
      name: 'Auc Weedoom Cannabis Club / Weed Club',
      neighborhood: 'Antiga Esquerra de l’Eixample',
    });
    expect(long.length).toBeLessThanOrEqual(CLUB_DESCRIPTION_MAX_LENGTH);
    expect(long).toContain('Rated 4.7/5 on Google');
    expect(long).toContain('Checked Nov 2026.');
  });
});
