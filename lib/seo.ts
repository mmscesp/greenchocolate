import type { Metadata } from 'next';
import { i18n, type Locale } from '@/lib/i18n-config';
export { isLocale } from '@/lib/i18n-config';

export const DEFAULT_BASE_URL = 'https://www.socialclubsmaps.com';
const CANONICAL_APEX_HOST = 'socialclubsmaps.com';
const DEFAULT_OG_IMAGE_PATH = '/images/SCM_Logo_SVG.svg';

const OG_LOCALE_BY_LANG: Record<Locale, string> = {
  es: 'es_ES',
  en: 'en_US',
  fr: 'fr_FR',
  de: 'de_DE',
};

interface BuildLocalizedMetadataOptions {
  lang: Locale;
  path: string;
  title: string;
  description: string;
  type?: 'website' | 'article';
  imagePath?: string;
  keywords?: string[];
  noindex?: boolean;
}

function normalizePath(path: string): string {
  if (!path || path === '/') {
    return '';
  }

  return path.startsWith('/') ? path : `/${path}`;
}

function buildLocalizedPath(lang: Locale, path: string): string {
  return `/${lang}${normalizePath(path)}`;
}

function normalizeBaseUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  // Any variant of the production domain (apex, http, www) collapses to the canonical host.
  const hostname = parsed.hostname.toLowerCase();
  if (hostname === CANONICAL_APEX_HOST || hostname === `www.${CANONICAL_APEX_HOST}`) {
    return DEFAULT_BASE_URL;
  }

  if (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:') {
    return null;
  }

  return parsed.origin;
}

export function getBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!envUrl) {
    return DEFAULT_BASE_URL;
  }

  return normalizeBaseUrl(envUrl) ?? DEFAULT_BASE_URL;
}

export function toAbsoluteUrl(path: string): string {
  return `${getBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

export function buildLanguageAlternates(path: string): Record<string, string> {
  const localizedAlternates = Object.fromEntries(
    i18n.locales.map((locale) => [locale, toAbsoluteUrl(buildLocalizedPath(locale, path))])
  );

  return {
    ...localizedAlternates,
    'x-default': toAbsoluteUrl(buildLocalizedPath(i18n.defaultLocale, path)),
  };
}

export function buildAvailableLanguageAlternates(path: string, availableLocales: Locale[]): Record<string, string> {
  const uniqueLocales = i18n.locales.filter((locale) => availableLocales.includes(locale));
  const localizedAlternates = Object.fromEntries(
    uniqueLocales.map((locale) => [locale, toAbsoluteUrl(buildLocalizedPath(locale, path))])
  );

  return {
    ...localizedAlternates,
    'x-default': toAbsoluteUrl(buildLocalizedPath(i18n.defaultLocale, path)),
  };
}

/**
 * hreflang alternates restricted to the given locales, with x-default pointing at the
 * default locale (en) when it is part of the set, otherwise at the first listed locale.
 */
export function buildRestrictedLanguageAlternates(path: string, locales: readonly Locale[]): Record<string, string> {
  const uniqueLocales = i18n.locales.filter((locale) => locales.includes(locale));
  const xDefaultLocale = uniqueLocales.includes(i18n.defaultLocale) ? i18n.defaultLocale : uniqueLocales[0] ?? i18n.defaultLocale;

  return {
    ...Object.fromEntries(uniqueLocales.map((locale) => [locale, toAbsoluteUrl(buildLocalizedPath(locale, path))])),
    'x-default': toAbsoluteUrl(buildLocalizedPath(xDefaultLocale, path)),
  };
}

export function buildNoIndexMetadata(): Metadata {
  return {
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        'max-image-preview': 'none',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
  };
}

export function buildNoIndexFollowMetadata(): Metadata {
  return {
    robots: {
      index: false,
      follow: true,
      googleBot: {
        index: false,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
  };
}

export function buildLocalizedMetadata({
  lang,
  path,
  title,
  description,
  type = 'website',
  imagePath = DEFAULT_OG_IMAGE_PATH,
  keywords,
  noindex = false,
}: BuildLocalizedMetadataOptions): Metadata {
  const localizedPath = buildLocalizedPath(lang, path);
  const canonical = toAbsoluteUrl(localizedPath);
  const imageUrl = toAbsoluteUrl(imagePath);

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical,
      languages: buildLanguageAlternates(path),
    },
    openGraph: {
      type,
      locale: OG_LOCALE_BY_LANG[lang],
      url: canonical,
      siteName: 'SocialClubsMaps',
      title,
      description,
      images: [
        {
          url: imageUrl,
          alt: 'SocialClubsMaps',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
      creator: '@socialclubsmaps',
    },
    ...(noindex ? buildNoIndexMetadata() : {}),
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildCollectionPageJsonLd({
  name,
  description,
  path,
}: {
  name: string;
  description: string;
  path: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: toAbsoluteUrl(path),
    isPartOf: {
      '@type': 'WebSite',
      name: 'SocialClubsMaps',
      url: getBaseUrl(),
    },
  };
}

export function buildItemListJsonLd(items: Array<{ name: string; path: string; description?: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: toAbsoluteUrl(item.path),
      name: item.name,
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}

export function buildSiteNavigationJsonLd(locale: Locale) {
  const navItems = [
    { name: 'Safety Kit', path: `/${locale}/safety-kit` },
    { name: 'Barcelona Directory', path: `/${locale}/spain/barcelona/clubs` },
    { name: 'Best Clubs in Barcelona', path: `/${locale}/spain/barcelona/best-cannabis-clubs` },
    { name: 'Legal Guides', path: `/${locale}/editorial/legal` },
    { name: 'Verification Standard', path: `/${locale}/verification` },
    { name: 'Editorial Guides', path: `/${locale}/editorial` },
  ];

  return {
    '@context': 'https://schema.org',
    '@type': 'SiteNavigationElement',
    name: navItems.map((item) => item.name),
    url: navItems.map((item) => toAbsoluteUrl(item.path)),
  };
}
