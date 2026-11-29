import type { NextRequest } from 'next/server';
import { match as matchLocale } from '@formatjs/intl-localematcher';
import Negotiator from 'negotiator';
import { i18n, isLocale } from '@/lib/i18n-config';

export const CANONICAL_HOST = 'www.socialclubsmaps.com';
const NON_CANONICAL_PRODUCTION_HOSTS = new Set(['socialclubsmaps.com']);

/**
 * Returns the locale to redirect a locale-less request to.
 * - NEXT_LOCALE cookie wins.
 * - No Accept-Language header (e.g. Googlebot) → default locale (en).
 * - Otherwise negotiate between the supported locales, falling back to en.
 */
export function getLocale(request: Pick<NextRequest, 'cookies' | 'headers'>): string {
  // 1. Check cookie
  const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value;
  if (cookieLocale && isLocale(cookieLocale)) {
    return cookieLocale;
  }

  // 2. Only negotiate when the client actually sent Accept-Language.
  const acceptLanguage = request.headers.get('accept-language')?.trim();
  if (!acceptLanguage) {
    return i18n.defaultLocale;
  }

  const languages = new Negotiator({ headers: { 'accept-language': acceptLanguage } })
    .languages()
    .filter((language) => language !== '*');
  if (languages.length === 0) {
    return i18n.defaultLocale;
  }

  const locales = [...i18n.locales];

  try {
    return matchLocale(languages, locales, i18n.defaultLocale);
  } catch {
    return i18n.defaultLocale;
  }
}

/**
 * Production host canonicalisation fallback (Netlify redirects in netlify.toml normally
 * handle this first). Returns the canonical https://www URL for apex / plain-http requests
 * on the production domain, or null when the request is already canonical (or local/preview).
 */
export function getCanonicalHostRedirectUrl(request: Pick<NextRequest, 'headers' | 'nextUrl'>): URL | null {
  const rawHost = (request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '').toLowerCase();
  const host = rawHost.split(',')[0].trim().replace(/:\d+$/, '');
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim().toLowerCase();

  const isApex = NON_CANONICAL_PRODUCTION_HOSTS.has(host);
  const isInsecureCanonical = host === CANONICAL_HOST && forwardedProto === 'http';
  if (!isApex && !isInsecureCanonical) {
    return null;
  }

  const target = new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, `https://${CANONICAL_HOST}`);
  return target;
}
