import { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import CityPageClient from './CityPageClient';
import { buildLocalizedMetadata, buildNoIndexFollowMetadata, isLocale } from '@/lib/seo';
import { LIVE_CITY_SLUG, getCityLandingPath } from '@/lib/seo-policy';

const CITY_LABELS: Record<string, string> = {
  barcelona: 'Barcelona',
  madrid: 'Madrid',
  valencia: 'Valencia',
  tenerife: 'Tenerife',
  sevilla: 'Seville',
  malaga: 'Malaga',
};

/**
 * `/[lang]/spain/[city]`.
 *
 * The live city (Barcelona) has a full directory at `/[lang]/spain/barcelona/clubs`, which replaced
 * this landing page: it now answers with a single-hop 308. Its reading list moved into the
 * directory's "About this directory" disclosure. Cities without a directory keep the noindex
 * coming-soon page below.
 */
function redirectLiveCity(lang: string, city: string): void {
  if (city.toLowerCase() === LIVE_CITY_SLUG) {
    permanentRedirect(`/${isLocale(lang) ? lang : 'en'}${getCityLandingPath(city)}`);
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; city: string }> }): Promise<Metadata> {
  const { lang, city } = await params;
  redirectLiveCity(lang, city);
  if (!isLocale(lang)) {
    return {};
  }
  const citySlug = city.toLowerCase();

  const cityNames: Record<string, Record<string, string>> = {
    madrid: { es: 'Madrid', en: 'Madrid', fr: 'Madrid', de: 'Madrid' },
    valencia: { es: 'Valencia', en: 'Valencia', fr: 'Valence', de: 'Valencia' },
    sevilla: { es: 'Sevilla', en: 'Seville', fr: 'Séville', de: 'Sevilla' },
    malaga: { es: 'Málaga', en: 'Málaga', fr: 'Málaga', de: 'Málaga' },
  };

  const cityName = cityNames[citySlug]?.[lang] || cityNames[citySlug]?.en || citySlug;

  const titles: Record<string, string> = {
    es: `Cannabis Social Clubs en ${cityName} | Directorio Verificado | SocialClubsMaps`,
    en: `Cannabis Social Clubs in ${cityName} | Club Directory | SocialClubsMaps`,
    fr: `Clubs Sociaux Cannabis à ${cityName} | Annuaire Vérifié | SocialClubsMaps`,
    de: `Cannabis Social Clubs in ${cityName} | Verifiziertes Verzeichnis | SocialClubsMaps`,
  };

  const descriptions: Record<string, string> = {
    es: `Explora cannabis social clubs en ${cityName}. Directorio verificado con clubes verificados, vecindarios y guías locales. Pre-regístrate para membresía.`,
    en: `Explore cannabis social club profiles in ${cityName}. Compare verified profiles and clearly labeled public listings before you make plans.`,
    fr: `Explorez les clubs sociaux cannabis à ${cityName}. Annuaire vérifié avec clubs, quartiers et guides locaux. Pré-inscription au membership.`,
    de: `Erkunden Sie Cannabis-Social-Clubs in ${cityName}. Verifiziertes Verzeichnis mit Clubs, Vierteln und lokalen Leitfäden. Vorregistrierung für Mitgliedschaft.`,
  };

  return {
    ...buildLocalizedMetadata({
      lang,
      path: `/spain/${citySlug}`,
      title: titles[lang] || titles.en,
      description: descriptions[lang] || descriptions.en,
      keywords: [
        `cannabis social clubs ${cityName}`,
        `${cityName} cannabis clubs`,
        'cannabis Spain',
        'marijuana clubs',
        'cannabis directory',
      ],
    }),
    ...buildNoIndexFollowMetadata(),
  };
}

interface CityPageProps {
  params: Promise<{ lang: string; city: string }>;
}

export default async function CityPage({ params }: CityPageProps) {
  const { lang, city } = await params;
  redirectLiveCity(lang, city);
  const citySlug = city.toLowerCase();

  return <CityPageClient lang={lang} cityName={CITY_LABELS[citySlug] || citySlug} country="Spain" />;
}
