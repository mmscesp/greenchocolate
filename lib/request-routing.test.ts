import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { getCanonicalHostRedirectUrl, getLocale } from '@/lib/request-routing';

function makeRequest(url: string, headers: Record<string, string> = {}) {
  return new NextRequest(url, { headers });
}

describe('locale negotiation', () => {
  it('defaults to en when there is no Accept-Language header (e.g. Googlebot)', () => {
    expect(getLocale(makeRequest('https://www.socialclubsmaps.com/'))).toBe('en');
  });

  it('negotiates supported locales when Accept-Language is present', () => {
    const at = (value: string) => getLocale(makeRequest('https://www.socialclubsmaps.com/', { 'accept-language': value }));
    expect(at('es-ES,es;q=0.9')).toBe('es');
    expect(at('de-DE,de;q=0.9,en;q=0.5')).toBe('de');
    expect(at('fr')).toBe('fr');
    expect(at('it-IT,it;q=0.9')).toBe('en');
    expect(at('*')).toBe('en');
  });

  it('prefers the NEXT_LOCALE cookie', () => {
    expect(
      getLocale(makeRequest('https://www.socialclubsmaps.com/', { cookie: 'NEXT_LOCALE=es', 'accept-language': 'de' }))
    ).toBe('es');
  });
});

describe('canonical host redirect', () => {
  it('redirects the apex host to https://www preserving path and query', () => {
    const target = getCanonicalHostRedirectUrl(
      makeRequest('https://socialclubsmaps.com/en/clubs/x?a=1', { host: 'socialclubsmaps.com' })
    );
    expect(target?.toString()).toBe('https://www.socialclubsmaps.com/en/clubs/x?a=1');
  });

  it('redirects plain http on the canonical host', () => {
    const target = getCanonicalHostRedirectUrl(
      makeRequest('http://www.socialclubsmaps.com/en', { host: 'www.socialclubsmaps.com', 'x-forwarded-proto': 'http' })
    );
    expect(target?.toString()).toBe('https://www.socialclubsmaps.com/en');
  });

  it('leaves canonical, local and preview hosts alone', () => {
    expect(
      getCanonicalHostRedirectUrl(
        makeRequest('https://www.socialclubsmaps.com/en', { host: 'www.socialclubsmaps.com', 'x-forwarded-proto': 'https' })
      )
    ).toBeNull();
    expect(getCanonicalHostRedirectUrl(makeRequest('http://localhost:3000/en', { host: 'localhost:3000' }))).toBeNull();
    expect(
      getCanonicalHostRedirectUrl(
        makeRequest('https://deploy-preview-1--scm.netlify.app/en', { host: 'deploy-preview-1--scm.netlify.app' })
      )
    ).toBeNull();
  });
});
