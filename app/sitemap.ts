import { MetadataRoute } from 'next';
import { getCities } from '@/app/actions/cities';
import { getClubs } from '@/app/actions/clubs';
import { getArticles } from '@/app/actions/articles';
import { i18n, type Locale } from '@/lib/i18n-config';
import { getBaseUrl } from '@/lib/seo';
import {
  BARCELONA_RANKED_PAGE_PATH,
  INDEXED_RANKED_PAGE_LOCALES,
  getClubSitemapLocales,
} from '@/lib/seo/club-indexing';
import { buildClubMediaItems } from '@/lib/club-media';
import { getCityHubClubs, getClubPhotoUrlsBySlug } from '@/lib/directory/hub-data';
import {
  HUB_CITY_SLUG,
  INDEXED_GUIDE_LOCALES,
  INDEXED_HUB_LOCALES,
  areaHubPath,
  buildHubIndex,
  howToJoinGuidePath,
  landmarkHubIndexPath,
  landmarkHubPath,
} from '@/lib/directory/hubs';

// Force dynamic rendering to avoid build-time database calls
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const now = new Date();
  const staticPageConfigs: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '', changeFrequency: 'daily', priority: 1.0 },
    { path: '/spain', changeFrequency: 'weekly', priority: 0.75 },
    { path: '/spain/barcelona', changeFrequency: 'weekly', priority: 0.95 },
    { path: '/spain/barcelona/clubs', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/editorial', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/editorial/legal', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/editorial/etiquette', changeFrequency: 'weekly', priority: 0.75 },
    { path: '/editorial/culture', changeFrequency: 'weekly', priority: 0.65 },
    { path: '/editorial/safety', changeFrequency: 'weekly', priority: 0.82 },
    { path: '/safety-kit', changeFrequency: 'weekly', priority: 0.98 },
    { path: '/verification', changeFrequency: 'monthly', priority: 0.9 },
    { path: '/mission', changeFrequency: 'monthly', priority: 0.72 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.45 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.2 },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.2 },
    { path: '/cookies', changeFrequency: 'yearly', priority: 0.2 },
  ];

  const toLocalizedEntries = (
    path: string,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: number,
    lastModified: Date = now,
    locales: readonly Locale[] = i18n.locales,
    images?: string[]
  ): MetadataRoute.Sitemap => {
    const languages: Record<string, string> = Object.fromEntries(
      locales.map((alternateLocale) => [alternateLocale, `${baseUrl}/${alternateLocale}${path}`])
    );
    const xDefaultLocale = locales.includes(i18n.defaultLocale) ? i18n.defaultLocale : locales[0];
    if (xDefaultLocale) {
      languages['x-default'] = `${baseUrl}/${xDefaultLocale}${path}`;
    }

    return locales.map((locale) => ({
      url: `${baseUrl}/${locale}${path}`,
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages },
      ...(images && images.length > 0 ? { images } : {}),
    }));
  };

  // Fetch dynamic data with error handling
  let cities: Awaited<ReturnType<typeof getCities>> = [];
  let clubs: Awaited<ReturnType<typeof getClubs>> = [];
  let hubClubs: Awaited<ReturnType<typeof getCityHubClubs>> = [];
  let photosBySlug = new Map<string, string[]>();
  const articlesByLocale: Record<string, Awaited<ReturnType<typeof getArticles>>> = Object.fromEntries(
    i18n.locales.map((locale) => [locale, []])
  );

  try {
    const [resolvedCities, resolvedClubs, resolvedHubClubs, ...localizedArticles] = await Promise.all([
      getCities(),
      getClubs(),
      getCityHubClubs(HUB_CITY_SLUG),
      ...i18n.locales.map((locale) => getArticles({ locale })),
    ]);
    cities = resolvedCities;
    clubs = resolvedClubs;
    hubClubs = resolvedHubClubs;
    photosBySlug = await getClubPhotoUrlsBySlug(resolvedClubs.map((club) => club.slug));
    i18n.locales.forEach((locale, index) => {
      articlesByLocale[locale] = localizedArticles[index] || [];
    });
  } catch (error) {
    console.warn('Failed to fetch dynamic data for sitemap:', error);
  }

  const staticRoutes: MetadataRoute.Sitemap = staticPageConfigs.flatMap((page) =>
    toLocalizedEntries(page.path, page.changeFrequency, page.priority)
  );

  const indexableCities = cities.filter((city) => city.slug === 'barcelona');

  const cityRoutes: MetadataRoute.Sitemap = indexableCities.flatMap((city) =>
    toLocalizedEntries(`/spain/${city.slug}`, 'weekly', 0.8)
  );

  const cityGuidesIndexRoutes: MetadataRoute.Sitemap = indexableCities.flatMap((city) =>
    toLocalizedEntries(`/spain/${city.slug}/guides`, 'weekly', 0.65)
  );

  const cityClubsIndexRoutes: MetadataRoute.Sitemap = indexableCities.flatMap((city) =>
    toLocalizedEntries(`/spain/${city.slug}/clubs`, 'weekly', 0.65)
  );

  // Indexability rule lives in lib/seo/club-indexing.ts (en/es only; fr/de are noindex,follow).
  const clubRoutes: MetadataRoute.Sitemap = clubs.flatMap((club) => {
    const locales = getClubSitemapLocales({
      isActive: true, // getClubs() only returns active, non-INACTIVE clubs
      isVerified: club.isVerified,
      verificationStatus: club.verificationStatus,
      seoIndexable: club.seoIndexable,
    });
    if (locales.length === 0) {
      return [];
    }

    const priority = club.verificationStatus === 'FEATURED'
      ? 0.9
      : club.verificationStatus === 'SCM_VERIFIED' || club.isVerified
        ? 0.85
        : 0.7;
    const lastModified = club.publicDataReviewedAt ? new Date(club.publicDataReviewedAt) : now;

    // Image sitemap: vetted ClubPhoto rows, plus the hard-coded verified gallery (Club 311).
    const galleryImages = buildClubMediaItems({
      slug: club.slug,
      name: club.name,
      images: [],
      citySlug: club.citySlug,
      isVerified: club.isVerified,
      verificationStatus: club.verificationStatus,
    })
      .filter((item) => item.kind === 'image' && item.src.startsWith('/images/clubs/'))
      .map((item) => item.src);
    const images = Array.from(new Set([...(photosBySlug.get(club.slug) ?? []), ...galleryImages]))
      .slice(0, 12)
      .map((src) => (src.startsWith('http') ? src : `${baseUrl}${src.startsWith('/') ? src : `/${src}`}`));

    return toLocalizedEntries(`/clubs/${club.slug}`, 'weekly', priority, lastModified, locales, images);
  });

  // Landmark + neighbourhood hubs (en/es/de) and the how-to-join guide (en/es/de/fr).
  const hubIndex = buildHubIndex(hubClubs);
  const hubRoutes: MetadataRoute.Sitemap = [
    ...(hubIndex.landmarks.length > 0
      ? toLocalizedEntries(landmarkHubIndexPath(), 'weekly', 0.8, now, INDEXED_HUB_LOCALES)
      : []),
    ...hubIndex.landmarks.flatMap((entry) =>
      toLocalizedEntries(landmarkHubPath(entry.config.slug), 'weekly', 0.85, now, INDEXED_HUB_LOCALES)
    ),
    ...hubIndex.areas.flatMap((entry) =>
      toLocalizedEntries(areaHubPath(entry.config.slug), 'weekly', 0.8, now, INDEXED_HUB_LOCALES)
    ),
    ...toLocalizedEntries(howToJoinGuidePath(), 'monthly', 0.85, new Date('2026-11-30T12:00:00Z'), INDEXED_GUIDE_LOCALES),
  ];

  // Ranked "Best Cannabis Clubs in Barcelona" page (indexed in en/es/de).
  const rankedPageRoutes: MetadataRoute.Sitemap = toLocalizedEntries(
    BARCELONA_RANKED_PAGE_PATH,
    'weekly',
    0.95,
    now,
    INDEXED_RANKED_PAGE_LOCALES
  );

  const articleRoutes: MetadataRoute.Sitemap = i18n.locales.flatMap((locale) =>
    (articlesByLocale[locale] || [])
      .filter((article) => article.shouldIndex)
      .map((article) => {
        const lastModified = article.updatedAt || article.lastReviewed || article.lastVerified || article.publishedAt;

        return {
          url: `${baseUrl}/${locale}/editorial/${article.slug}`,
          lastModified: lastModified ? new Date(lastModified) : now,
          changeFrequency: 'monthly' as const,
          priority: 0.65,
        };
      })
  );

  const eventRoutes: MetadataRoute.Sitemap = [];

  const allEntries = [
    ...staticRoutes,
    ...cityRoutes,
    ...cityGuidesIndexRoutes,
    ...cityClubsIndexRoutes,
    ...rankedPageRoutes,
    ...hubRoutes,
    ...clubRoutes,
    ...articleRoutes,
    ...eventRoutes,
  ];

  const dedupedEntries = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of allEntries) {
    const existing = dedupedEntries.get(entry.url);
    if (!existing) {
      dedupedEntries.set(entry.url, entry);
      continue;
    }

    const existingLastModified = existing.lastModified ? new Date(existing.lastModified).getTime() : 0;
    const candidateLastModified = entry.lastModified ? new Date(entry.lastModified).getTime() : 0;
    if (candidateLastModified > existingLastModified) {
      dedupedEntries.set(entry.url, entry);
    }
  }

  return Array.from(dedupedEntries.values());
}
