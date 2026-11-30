import { describe, expect, it } from 'vitest';
import { GUIDE_SLUGS, HOW_TO_JOIN, getRelatedGuideCandidates, pickRelatedGuides } from '@/lib/directory/related-guides';

const all = (slugs: string[], translated = true) => slugs.map((slug) => ({ slug, translated }));

describe('getRelatedGuideCandidates', () => {
  it('leads the club page with how-to-join, first visit, scams and legal basics', () => {
    expect(getRelatedGuideCandidates({ kind: 'club' }).slice(0, 4)).toEqual([
      HOW_TO_JOIN,
      GUIDE_SLUGS.firstVisit,
      GUIDE_SLUGS.scams,
      GUIDE_SLUGS.legal,
    ]);
  });

  it('puts the ranking explainer first on the ranked page', () => {
    expect(getRelatedGuideCandidates({ kind: 'ranked' })[0]).toBe(GUIDE_SLUGS.ranking);
  });

  it('picks area-relevant guides for hubs, always with how-to-join', () => {
    const arrival = getRelatedGuideCandidates({ kind: 'hub', hub: 'landmark', slug: 'sants-station' });
    expect(arrival[0]).toBe(GUIDE_SLUGS.arriving);
    expect(arrival).toContain(HOW_TO_JOIN);

    const oldTown = getRelatedGuideCandidates({ kind: 'hub', hub: 'area', slug: 'el-raval' });
    expect(oldTown[0]).toBe(GUIDE_SLUGS.scams);
    expect(new Set(oldTown).size).toBe(oldTown.length);
  });

  it('never suggests the guide page on the guide page itself', () => {
    expect(getRelatedGuideCandidates({ kind: 'guide' })).not.toContain(HOW_TO_JOIN);
  });
});

describe('pickRelatedGuides', () => {
  it('skips missing slugs and keeps the candidate order', () => {
    expect(pickRelatedGuides(['a', 'missing', 'b', 'c'], all(['c', 'b', 'a']), 2)).toEqual(['a', 'b']);
  });

  it('prefers translated guides and only fills with fallbacks', () => {
    const available = [...all(['a'], false), ...all(['b', 'c'])];
    expect(pickRelatedGuides(['a', 'b', 'c'], available, 2)).toEqual(['b', 'c']);
    expect(pickRelatedGuides(['a', 'b', 'c'], available, 3)).toEqual(['a', 'b', 'c']);
  });
});
