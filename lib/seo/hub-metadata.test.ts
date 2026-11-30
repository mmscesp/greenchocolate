import { describe, expect, it } from 'vitest';
import { AREA_HUBS, LANDMARK_HUBS } from '@/lib/directory/hubs';
import type { Locale } from '@/lib/i18n-config';
import {
  HUB_DESCRIPTION_MAX_LENGTH,
  HUB_TITLE_MAX_LENGTH,
  buildAreaHubDescription,
  buildAreaHubTitle,
  buildLandmarkHubDescription,
  buildLandmarkHubTitle,
  latestCheckedAt,
} from '@/lib/seo/hub-metadata';

const LOCALES: Locale[] = ['en', 'es', 'de', 'fr'];

describe('landmark hub metadata', () => {
  it('builds the Sagrada Família title and description', () => {
    const input = { near: 'near Sagrada Família', landmarkName: 'Sagrada Família', count: 11, year: 2026, checkedAt: '2026-11-29T23:00:00Z' };
    expect(buildLandmarkHubTitle('en', input)).toBe('Cannabis Clubs Near Sagrada Família (2026): Walking Map');
    expect(buildLandmarkHubDescription('en', input)).toBe(
      '11 cannabis clubs within 1 km of Sagrada Família, Barcelona, sorted by walking time. Map, SCM Score, Google ratings and how to join. Checked Nov 2026.'
    );
  });

  it('keeps every configured landmark within the length budgets in every locale', () => {
    for (const hub of LANDMARK_HUBS) {
      for (const lang of LOCALES) {
        const input = { near: hub.near[lang], landmarkName: hub.name[lang], count: 25, year: 2026, checkedAt: '2026-11-29' };
        expect(buildLandmarkHubTitle(lang, input).length, `${hub.slug}/${lang}`).toBeLessThanOrEqual(HUB_TITLE_MAX_LENGTH);
        expect(buildLandmarkHubDescription(lang, input).length).toBeLessThanOrEqual(HUB_DESCRIPTION_MAX_LENGTH);
      }
    }
  });
});

describe('area hub metadata', () => {
  it('includes the club count and year', () => {
    expect(buildAreaHubTitle('en', { inPhrase: 'in Sant Antoni', count: 10, year: 2026 })).toBe(
      'Cannabis Clubs in Sant Antoni, Barcelona (10 Clubs, 2026)'
    );
    expect(buildAreaHubTitle('es', { inPhrase: 'en el Raval', count: 5, year: 2026 })).toBe(
      'Clubs Cannábicos en el Raval, Barcelona (5 clubs, 2026)'
    );
  });

  it('keeps every configured area within the length budgets in every locale', () => {
    for (const hub of AREA_HUBS) {
      for (const lang of LOCALES) {
        const input = { inPhrase: hub.inPhrase[lang], count: 31, year: 2026, checkedAt: '2026-11-29' };
        expect(buildAreaHubTitle(lang, input).length, `${hub.slug}/${lang}`).toBeLessThanOrEqual(HUB_TITLE_MAX_LENGTH);
        expect(buildAreaHubDescription(lang, input).length).toBeLessThanOrEqual(HUB_DESCRIPTION_MAX_LENGTH);
      }
    }
  });
});

describe('latestCheckedAt', () => {
  it('returns the most recent valid date', () => {
    expect(latestCheckedAt([null, '2026-06-08T00:00:00Z', 'nope', '2026-11-29T23:00:00Z'])).toBe('2026-11-29T23:00:00.000Z');
    expect(latestCheckedAt([null, undefined])).toBeNull();
  });
});
