import { describe, expect, it } from 'vitest';
import {
  STATIC_RANKED_OVERRIDES,
  buildFaqPageJsonLd,
  buildRankedItemListJsonLd,
  formatLanguageName,
  parseScmScoreBreakdown,
  sanitizeFaq,
} from './scm-score';

describe('parseScmScoreBreakdown', () => {
  it('accepts the contract shape and clamps to category maxima', () => {
    expect(parseScmScoreBreakdown({ google: 33, reputation: 22, facilities: 14, community: 8, access: 8 })).toEqual({
      google: 33,
      reputation: 22,
      facilities: 14,
      community: 8,
      access: 8,
    });
    expect(parseScmScoreBreakdown({ google: 99, reputation: 22, facilities: 14, community: 8, access: -1 })).toMatchObject({
      google: 40,
      access: 0,
    });
  });

  it('rejects incomplete or malformed values', () => {
    expect(parseScmScoreBreakdown(null)).toBeNull();
    expect(parseScmScoreBreakdown([])).toBeNull();
    expect(parseScmScoreBreakdown({ google: 33, rep: 14 })).toBeNull();
  });
});

describe('STATIC_RANKED_OVERRIDES', () => {
  it('keeps Club 311 at rank 32 with a breakdown that sums to its score', () => {
    const club311 = STATIC_RANKED_OVERRIDES.find((entry) => entry.slug === 'club-311-barcelona');
    expect(club311?.rank).toBe(32);
    const sum = Object.values(club311!.breakdown).reduce((acc, value) => acc + value, 0);
    expect(sum).toBe(club311!.score);
  });
});

describe('formatLanguageName', () => {
  it('renders lowercase codes as language names', () => {
    expect(formatLanguageName('ca', 'en')).toBe('Catalan');
    expect(formatLanguageName('en', 'es')).toBe('Inglés');
    expect(formatLanguageName('es', 'de')).toBe('Spanisch');
  });
});

describe('FAQ + ItemList JSON-LD', () => {
  it('drops malformed FAQ entries and mirrors the text', () => {
    const faq = sanitizeFaq([{ q: ' Where? ', a: ' Here. ' }, { q: '', a: 'x' }, { foo: 1 }]);
    expect(faq).toEqual([{ q: 'Where?', a: 'Here.' }]);
    expect(buildFaqPageJsonLd(faq)).toMatchObject({
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Where?', acceptedAnswer: { '@type': 'Answer', text: 'Here.' } }],
    });
    expect(buildFaqPageJsonLd([])).toBeNull();
  });

  it('uses the SCM rank as ListItem position', () => {
    const jsonLd = buildRankedItemListJsonLd('Best', [
      { rank: 7, name: 'A', url: 'https://x/a' },
      { rank: 32, name: 'Club 311', url: 'https://x/c' },
    ]);
    expect(jsonLd.itemListElement).toEqual([
      { '@type': 'ListItem', position: 7, name: 'A', url: 'https://x/a' },
      { '@type': 'ListItem', position: 32, name: 'Club 311', url: 'https://x/c' },
    ]);
  });
});
