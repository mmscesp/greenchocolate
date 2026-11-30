import { describe, expect, it } from 'vitest';
import { getInstagramUrlFromSocialMedia, toInstagramProfileUrl } from './instagram';

describe('toInstagramProfileUrl', () => {
  it('normalises handles and profile URLs', () => {
    expect(toInstagramProfileUrl('@rdm.bcn')).toBe('https://www.instagram.com/rdm.bcn/');
    expect(toInstagramProfileUrl('club311barcelona')).toBe('https://www.instagram.com/club311barcelona/');
    expect(toInstagramProfileUrl('https://instagram.com/we_flowers_?hl=es')).toBe('https://www.instagram.com/we_flowers_/');
    expect(toInstagramProfileUrl('www.instagram.com/g13club/')).toBe('https://www.instagram.com/g13club/');
  });

  it('rejects non-profile values', () => {
    expect(toInstagramProfileUrl('')).toBeNull();
    expect(toInstagramProfileUrl('https://evil.example/@club')).toBeNull();
    expect(toInstagramProfileUrl('https://www.instagram.com/p/abc/xyz')).toBeNull();
    expect(toInstagramProfileUrl('not a handle')).toBeNull();
    expect(toInstagramProfileUrl(42)).toBeNull();
  });

  it('reads socialMedia.instagram from the Json column', () => {
    expect(getInstagramUrlFromSocialMedia({ instagram: '@dragonclubbarcelona' })).toBe('https://www.instagram.com/dragonclubbarcelona/');
    expect(getInstagramUrlFromSocialMedia(null)).toBeNull();
    expect(getInstagramUrlFromSocialMedia(['@x'])).toBeNull();
  });
});
