import { describe, expect, it } from 'vitest';
import {
  getClubSitemapLocales,
  isClubIndexable,
  isClubPageIndexable,
  readSeoIndexable,
} from '@/lib/seo/club-indexing';

describe('club indexing rule', () => {
  const base = { isActive: true, isVerified: false, verificationStatus: 'UNVERIFIED', seoIndexable: false };

  it('indexes imported public listings when seoIndexable is set', () => {
    expect(isClubIndexable({ ...base, seoIndexable: true })).toBe(true);
  });

  it('indexes verified clubs regardless of seoIndexable', () => {
    expect(isClubIndexable({ ...base, isVerified: true })).toBe(true);
    expect(isClubIndexable({ ...base, verificationStatus: 'SCM_VERIFIED' })).toBe(true);
    expect(isClubIndexable({ ...base, verificationStatus: 'FEATURED' })).toBe(true);
  });

  it('does not index thin unverified listings', () => {
    expect(isClubIndexable(base)).toBe(false);
    expect(isClubIndexable({ ...base, verificationStatus: 'PENDING_REVIEW' })).toBe(false);
  });

  it('never indexes inactive clubs', () => {
    expect(isClubIndexable({ ...base, seoIndexable: true, isActive: false })).toBe(false);
    expect(isClubIndexable({ ...base, isVerified: true, verificationStatus: 'INACTIVE' })).toBe(false);
  });

  it('indexes club pages only in en and es', () => {
    const club = { ...base, seoIndexable: true };
    expect(isClubPageIndexable(club, 'en')).toBe(true);
    expect(isClubPageIndexable(club, 'es')).toBe(true);
    expect(isClubPageIndexable(club, 'fr')).toBe(false);
    expect(isClubPageIndexable(club, 'de')).toBe(false);
    expect(getClubSitemapLocales(club)).toEqual(['en', 'es']);
    expect(getClubSitemapLocales(base)).toEqual([]);
  });

  it('reads seoIndexable defensively', () => {
    expect(readSeoIndexable({ seoIndexable: true })).toBe(true);
    expect(readSeoIndexable({ seoIndexable: 'yes' })).toBe(false);
    expect(readSeoIndexable({})).toBe(false);
    expect(readSeoIndexable(null)).toBe(false);
  });
});
