import { Metadata } from 'next';
import { getClubs } from '@/app/actions/clubs';
import type { DirectoryMapPin } from '@/components/directory/DirectoryMap';
import { toRankedTeaserItems } from '@/components/directory/RankedTeaser';
import DirectoryHome from '@/components/home/DirectoryHome';
import type { DistrictMapItem } from '@/components/home/DistrictMap';
import { getDictionary } from '@/lib/dictionary';
import { getRankedClubs } from '@/lib/directory/directory-data';
import { getCityHubClubs, getClubPhotoUrlsBySlug } from '@/lib/directory/hub-data';
import {
  buildClubOrder,
  buildHeroTour,
  buildHomeDistricts,
  buildHomeLandmarks,
  buildHomePicks,
  buildHomeVibes,
  projectDot,
} from '@/lib/directory/home-view';
import { HUB_CITY_SLUG, buildHubIndex, howToJoinGuidePath } from '@/lib/directory/hubs';
import { STATIC_RANKED_OVERRIDES } from '@/lib/directory/scm-score';
import { createDirectoryTranslator, formatCount } from '@/lib/directory/translate';
import { isLocale, type Locale } from '@/lib/i18n-config';
import { buildLocalizedMetadata } from '@/lib/seo';
import { BARCELONA_RANKED_PAGE_PATH } from '@/lib/seo/club-indexing';

export const revalidate = 3600;

const DIRECTORY_PATH = `/spain/${HUB_CITY_SLUG}/clubs`;
/** The SCM Verified pick + ranks 2-7. */
const TOP_PICKS = 7;
/** Still frame of the hero map (captured from `/en?hero-still`, markers hidden); the live map fades in over it. */
const HERO_POSTER = '/images/home/hero-map-poster.webp';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) {
    return {};
  }

  const titles: Record<string, string> = {
    en: 'Cannabis Clubs in Barcelona: Map & Directory | SocialClubsMaps',
    es: 'Clubs cannábicos en Barcelona: mapa y directorio | SocialClubsMaps',
    fr: 'Cannabis clubs à Barcelone : carte et annuaire | SocialClubsMaps',
    de: 'Cannabis Clubs in Barcelona: Karte & Verzeichnis | SocialClubsMaps',
  };

  const descriptions: Record<string, string> = {
    en: 'Find cannabis social clubs in Barcelona on one map. Search by club or area, see clubs near you and SCM’s independent ranking, with verified profiles marked.',
    es: 'Encuentra clubs cannábicos en Barcelona en un solo mapa. Busca por club o barrio, mira los clubs cerca de ti y el ranking independiente de SCM.',
    fr: 'Trouvez les cannabis social clubs de Barcelone sur une seule carte. Cherchez par club ou quartier, voyez les clubs près de vous et le classement indépendant de SCM.',
    de: 'Finde Cannabis Social Clubs in Barcelona auf einer Karte. Suche nach Club oder Viertel, sieh Clubs in deiner Nähe und das unabhängige SCM-Ranking.',
  };

  const title = titles[lang] || titles.en;
  return {
    ...buildLocalizedMetadata({
      lang,
      path: '',
      title,
      description: descriptions[lang] || descriptions.en,
      imagePath: '/images/BarcelonaMapBG.webp',
    }),
    // Absolute: the title already carries the brand (the layout template would append it twice).
    title: { absolute: title },
  };
}

function toPin(club: Awaited<ReturnType<typeof getClubs>>[number]): DirectoryMapPin | null {
  if (!club.mapPoint) return null;
  return {
    id: club.id,
    slug: club.slug,
    name: club.name,
    neighborhood: club.neighborhood,
    district: club.district,
    cityName: club.cityName,
    citySlug: club.citySlug,
    images: [],
    isVerified: club.isVerified,
    verificationStatus: club.verificationStatus,
    listingTier: club.listingTier,
    mapPoint: club.mapPoint,
    logoUrl: club.logoUrl,
  };
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  const lang: Locale = isLocale(rawLang) ? rawLang : 'en';

  const [dictionary, clubs, rankedClubs, hubClubs] = await Promise.all([
    getDictionary(lang),
    getClubs({ citySlug: HUB_CITY_SLUG }),
    getRankedClubs(HUB_CITY_SLUG),
    getCityHubClubs(HUB_CITY_SLUG),
  ]);
  const t = createDirectoryTranslator(dictionary);
  const directoryHref = `/${lang}${DIRECTORY_PATH}`;
  // One photo per club (hero first): photo cards and vibe collages.
  const photos = await getClubPhotoUrlsBySlug(
    clubs.map((club) => club.slug),
    1
  );

  // The SCM Verified pick (Club 311, a static override) always leads, then the next by SCM rank.
  const pinnedSlugs = new Set(STATIC_RANKED_OVERRIDES.map((override) => override.slug));
  const rankedItems = toRankedTeaserItems(rankedClubs, lang, rankedClubs.length);
  const pickItems = [
    ...rankedItems.filter((item) => pinnedSlugs.has(item.slug)).map((item) => ({ ...item, verifiedPick: true })),
    ...rankedItems.filter((item) => !pinnedSlugs.has(item.slug)).map((item) => ({ ...item, verifiedPick: false })),
  ].slice(0, TOP_PICKS);
  const picks = buildHomePicks(pickItems, photos);

  const index = buildHubIndex(hubClubs);
  const order = buildClubOrder(hubClubs);
  const districts: DistrictMapItem[] = buildHomeDistricts(clubs, index, order, lang, directoryHref).map((district) => ({
    ...district,
    countText: formatCount(district.count, lang),
    countUnit: district.count === 1 ? t('home.directory.club_one') : t('home.directory.club_many'),
    cta: t('home.directory.district_cta', { area: district.name }),
  }));
  const pins = clubs.map(toPin).filter((pin): pin is DirectoryMapPin => pin !== null);
  const dots = clubs.flatMap((club) => (club.mapPoint ? [projectDot(club.mapPoint)] : []));

  return (
    <DirectoryHome
      lang={lang}
      t={t}
      clubCount={clubs.length}
      pins={pins}
      tour={buildHeroTour(picks, clubs)}
      heroPoster={HERO_POSTER}
      picks={picks}
      districts={districts}
      dots={dots}
      landmarks={buildHomeLandmarks(index, hubClubs, lang)}
      vibes={buildHomeVibes(clubs, order, photos, directoryHref)}
      hrefs={{
        directory: directoryHref,
        ranked: `/${lang}${BARCELONA_RANKED_PAGE_PATH}`,
        guide: `/${lang}${howToJoinGuidePath()}`,
        safetyKit: `/${lang}/safety-kit`,
      }}
    />
  );
}
