import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import DirectoryMap, { type DirectoryMapPin } from '@/components/directory/DirectoryMap';
import { FaqSection } from '@/components/directory/FaqSection';
import { ScmScoreCard } from '@/components/directory/ScmScore';
import type { Club } from '@/lib/types';
import { getClubPrimaryMediaImage, type ClubImageMediaItem, type ClubMediaItem } from '@/lib/club-media';
import type { NearbyClub } from '@/lib/directory/directory-data';
import type { FaqItem, ScmScoreBreakdown } from '@/lib/directory/scm-score';
import { formatCount, formatRating, type DirectoryTranslator } from '@/lib/directory/translate';
import { formatDistance, MAX_WALKING_MINUTES } from '@/lib/geo/distance';
import type { NearbyLandmark } from '@/lib/geo/barcelona-landmarks';
import { getProfileLocationLabel, sanitizePublicClubCopy, sanitizePublicLocationText } from '@/lib/public-club-safety';
import { toAbsoluteHttpUrl } from '@/lib/url';
import {
  ArrowRight,
  ExternalLink,
  FootprintsIcon,
  GlobeIcon,
  Instagram,
  MapPin,
  PhoneIcon,
  Shield,
  StarIcon,
} from '@/lib/icons';

/** Everything the public-listing profile renders beyond the base `Club` (computed in page.tsx). */
export interface PublicListingDetails {
  cityName: string;
  rankedPageHref: string;
  heroImage: string | null;
  photos: ClubImageMediaItem[];
  shortDescription: string | null;
  description: string | null;
  faq: FaqItem[];
  /** Only set when the LocalBusiness JSON-LD also exposes it (visible text must match). */
  streetAddress: string | null;
  telephone: string | null;
  /** Display names (already localized). */
  languages: string[];
  minAge: number | null;
  googleRating: number | null;
  googleReviewCount: number | null;
  checkedDate: string | null;
  score: { rank: number; score: number; breakdown: ScmScoreBreakdown | null } | null;
  mapPins: DirectoryMapPin[];
  nearby: NearbyClub[];
  landmarks: NearbyLandmark[];
}

interface UnverifiedClubProfileContentProps {
  club: Club;
  mediaItems: ClubMediaItem[];
  lang: string;
  details: PublicListingDetails;
  t: DirectoryTranslator;
}

type SupportedLocale = 'en' | 'es' | 'fr' | 'de';


interface UnverifiedClubCopy {
  pendingReview: string;
  heroAlt: string;
  cityName: string;
  publicListingLabel: string;
  publicListingDescription: string;
  heroIntro: string;
  whatScmKnowsTitle: string;
  whatScmKnowsBody: string;
  neighborhoodLabel: string;
  publicDataReviewedLabel: string;
  whatScmHasNotVerifiedTitle: string;
  whatScmHasNotVerifiedBody: string;
  safetyAndLegalContextTitle: string;
  safetyAndLegalContextBody: string;
  legalDisclaimer: string;
  startSafelyTitle: string;
  startSafelyBody: string;
  openSafetyKit: string;
  trustSpineTitle: string;
  barcelonaGuide: string;
  legalGuides: string;
  howScmVerifies: string;
  requestCorrectionTitle: string;
  requestCorrectionBody: string;
  correctThisListing: string;
}

const copy: Record<SupportedLocale, UnverifiedClubCopy> = {
  en: {
    pendingReview: 'Pending editorial review',
    heroAlt: 'Editorial illustration for {{neighborhood}}, Barcelona',
    cityName: 'Barcelona',
    publicListingLabel: 'Public Listing',
    publicListingDescription:
      'A public research listing that has not completed SCM’s on-site verification review. Use it as a starting point, not as a recommendation or promise of access.',
    heroIntro:
      '{{clubName}} appears in SCM as a public profile for {{location}}. This page helps you understand what is publicly known, what remains unchecked, and which safety context to read before you rely on any club listing.',
    whatScmKnowsTitle: 'What SCM knows',
    whatScmKnowsBody:
      'Use this profile to separate basic public signals from verified trust signals. SCM may know the club name, the Barcelona area, and a public map reference when one is available. That helps orientation, but it does not confirm association status, current operations, or member onboarding quality.',
    neighborhoodLabel: 'Neighborhood',
    publicDataReviewedLabel: 'Public data reviewed',
    whatScmHasNotVerifiedTitle: 'What SCM has not verified',
    whatScmHasNotVerifiedBody:
      'SCM has not completed an on-site verification review for this listing. We have not confirmed its association registry status, house rules, controlled-access posture, onboarding process, or current operating conditions.',
    safetyAndLegalContextTitle: 'Safety and legal context',
    safetyAndLegalContextBody:
      'Cannabis social clubs in Spain operate in a complex legal environment. Public possession or consumption can carry administrative fines, and clubs that behave like public retail venues face materially higher scrutiny. Treat any public listing as a starting point for research, not as a promise of access or legal certainty.',
    legalDisclaimer:
      'SCM provides information, not legal advice. The legal landscape for cannabis social clubs in Spain is complex and evolving. Always verify club status independently and consult local legal resources if in doubt.',
    startSafelyTitle: 'Start safely',
    startSafelyBody: 'Before relying on any listing, read the public safety and legal context first.',
    openSafetyKit: 'Open Safety Kit',
    trustSpineTitle: 'Trust spine',
    barcelonaGuide: 'Barcelona guide',
    legalGuides: 'Legal guides',
    howScmVerifies: 'How SCM verifies',
    requestCorrectionTitle: 'Request a correction',
    requestCorrectionBody:
      'Operators or readers can request a correction, review, or removal. SCM reviews listing issues as a priority.',
    correctThisListing: 'Correct this listing',
  },
  es: {
    pendingReview: 'Revisión editorial pendiente',
    heroAlt: 'Ilustración editorial de {{neighborhood}}, Barcelona',
    cityName: 'Barcelona',
    publicListingLabel: 'Listado público',
    publicListingDescription:
      'Un listado público de investigación que aún no ha completado la revisión presencial de SCM. Úsalo como punto de partida, no como recomendación ni promesa de acceso.',
    heroIntro:
      '{{clubName}} aparece en SCM como perfil público de {{location}}. Esta página te ayuda a distinguir qué se sabe públicamente, qué queda sin comprobar y qué contexto de seguridad conviene leer antes de confiar en cualquier listado.',
    whatScmKnowsTitle: 'Lo que SCM sabe',
    whatScmKnowsBody:
      'Usa este perfil para separar señales públicas básicas de señales de confianza verificadas. SCM puede conocer el nombre del club, la zona de Barcelona y una referencia pública de mapa cuando existe. Eso orienta, pero no confirma el estado asociativo, la actividad actual ni la calidad del proceso de admisión.',
    neighborhoodLabel: 'Barrio',
    publicDataReviewedLabel: 'Datos públicos revisados',
    whatScmHasNotVerifiedTitle: 'Lo que SCM no ha verificado',
    whatScmHasNotVerifiedBody:
      'SCM no ha completado una revisión de verificación presencial para este listado. No hemos confirmado su estado en el registro de asociaciones, normas internas, postura de acceso controlado, proceso de admisión ni condiciones operativas actuales.',
    safetyAndLegalContextTitle: 'Contexto legal y de seguridad',
    safetyAndLegalContextBody:
      'Los cannabis social clubs en España operan en un entorno legal complejo. La posesión o el consumo en espacios públicos pueden conllevar multas administrativas, y los clubes que se comportan como locales de venta abierta afrontan un nivel de escrutinio significativamente mayor. Trata cualquier listado público como un punto de partida para investigar, no como una promesa de acceso o certeza legal.',
    legalDisclaimer:
      'SCM ofrece información, no asesoramiento legal. El marco legal de los cannabis social clubs en España es complejo y evoluciona constantemente. Verifica siempre el estado del club por tu cuenta y consulta recursos legales locales si tienes dudas.',
    startSafelyTitle: 'Empieza con seguridad',
    startSafelyBody: 'Antes de confiar en cualquier listado, revisa primero el contexto público de seguridad y legalidad.',
    openSafetyKit: 'Abrir Safety Kit',
    trustSpineTitle: 'Base de confianza',
    barcelonaGuide: 'Guía de Barcelona',
    legalGuides: 'Guías legales',
    howScmVerifies: 'Cómo verifica SCM',
    requestCorrectionTitle: 'Solicitar una corrección',
    requestCorrectionBody:
      'Operadores o lectores pueden solicitar una corrección, revisión o eliminación. SCM prioriza la revisión de incidencias en listados.',
    correctThisListing: 'Corregir este listado',
  },
  fr: {
    pendingReview: 'Revue éditoriale en attente',
    heroAlt: 'Illustration éditoriale pour {{neighborhood}}, Barcelone',
    cityName: 'Barcelone',
    publicListingLabel: 'Listing public',
    publicListingDescription:
      'Un listing public de recherche qui n’a pas encore terminé la vérification sur site de SCM. Utilisez-le comme point de départ, pas comme recommandation ni promesse d’accès.',
    heroIntro:
      '{{clubName}} apparaît sur SCM comme profil public pour {{location}}. Cette page vous aide à distinguer les informations publiques connues, les points non vérifiés et le contexte de sécurité à lire avant de vous fier à un listing.',
    whatScmKnowsTitle: 'Ce que SCM sait',
    whatScmKnowsBody:
      'Utilisez ce profil pour séparer les signaux publics de base des vrais signaux de confiance vérifiés. SCM peut connaître le nom du club, la zone de Barcelone et une référence cartographique publique lorsqu’elle existe. Cela aide à s’orienter, mais ne confirme ni le statut associatif, ni l’activité actuelle, ni la qualité du processus d’admission.',
    neighborhoodLabel: 'Quartier',
    publicDataReviewedLabel: 'Données publiques vérifiées',
    whatScmHasNotVerifiedTitle: 'Ce que SCM n\'a pas vérifié',
    whatScmHasNotVerifiedBody:
      'SCM n\'a pas encore terminé une vérification sur site pour cette fiche. Nous n\'avons pas confirmé son statut au registre des associations, son règlement interne, sa posture d\'accès contrôlé, son processus d\'onboarding ni ses conditions d\'exploitation actuelles.',
    safetyAndLegalContextTitle: 'Contexte juridique et sécurité',
    safetyAndLegalContextBody:
      'Les cannabis social clubs en Espagne évoluent dans un cadre juridique complexe. La possession ou la consommation en public peut entraîner des amendes administratives, et les clubs qui se comportent comme des commerces ouverts font face à un niveau de contrôle sensiblement plus élevé. Considérez tout listing public comme un point de départ pour vos recherches, pas comme une promesse d accès ou de certitude juridique.',
    legalDisclaimer:
      'SCM fournit des informations, pas des conseils juridiques. Le cadre légal des cannabis social clubs en Espagne est complexe et en évolution. Vérifiez toujours le statut du club de façon indépendante et consultez des ressources juridiques locales en cas de doute.',
    startSafelyTitle: 'Commencez en sécurité',
    startSafelyBody: 'Avant de vous fier à un listing, lisez d\'abord le contexte public de sécurité et de droit.',
    openSafetyKit: 'Ouvrir le Safety Kit',
    trustSpineTitle: 'Socle de confiance',
    barcelonaGuide: 'Guide de Barcelone',
    legalGuides: 'Guides juridiques',
    howScmVerifies: 'Comment SCM vérifie',
    requestCorrectionTitle: 'Demander une correction',
    requestCorrectionBody:
      'Les opérateurs comme les lecteurs peuvent demander une correction, une revue ou un retrait. SCM traite les problèmes de listing en priorité.',
    correctThisListing: 'Corriger cette fiche',
  },
  de: {
    pendingReview: 'Redaktionelle Prüfung ausstehend',
    heroAlt: 'Redaktionelle Illustration für {{neighborhood}}, Barcelona',
    cityName: 'Barcelona',
    publicListingLabel: 'Öffentliches Listing',
    publicListingDescription:
      'Ein öffentliches Recherche-Listing ohne abgeschlossene SCM-Prüfung vor Ort. Nutze es als Ausgangspunkt, nicht als Empfehlung oder Zugangsversprechen.',
    heroIntro:
      '{{clubName}} erscheint bei SCM als öffentliches Profil für {{location}}. Diese Seite hilft dir zu verstehen, was öffentlich bekannt ist, was ungeprüft bleibt und welchen Sicherheitskontext du lesen solltest, bevor du dich auf ein Listing verlässt.',
    whatScmKnowsTitle: 'Was SCM weiß',
    whatScmKnowsBody:
      'Nutze dieses Profil, um einfache öffentliche Signale von verifizierten Vertrauenssignalen zu trennen. SCM kennt möglicherweise den Clubnamen, den Bereich in Barcelona und - falls vorhanden - einen öffentlichen Kartenverweis. Das hilft bei der Orientierung, bestätigt aber weder Vereinsstatus, aktuellen Betrieb noch Qualität des Aufnahmeprozesses.',
    neighborhoodLabel: 'Viertel',
    publicDataReviewedLabel: 'Öffentliche Daten geprüft',
    whatScmHasNotVerifiedTitle: 'Was SCM nicht verifiziert hat',
    whatScmHasNotVerifiedBody:
      'SCM hat für diesen Eintrag noch keine Vor-Ort-Verifizierungsprüfung abgeschlossen. Wir haben weder den Status im Vereinsregister, noch Hausregeln, Zugangskontrollen, Aufnahmeprozess oder aktuelle Betriebsbedingungen bestätigt.',
    safetyAndLegalContextTitle: 'Sicherheits- und Rechtskontext',
    safetyAndLegalContextBody:
      'Cannabis Social Clubs in Spanien bewegen sich in einem komplexen rechtlichen Umfeld. Öffentlicher Besitz oder Konsum kann zu Verwaltungsstrafen führen, und Clubs mit offenem Verkaufscharakter stehen unter deutlich höherer Kontrolle. Behandle jedes öffentliche Profil als Ausgangspunkt für eigene Recherche, nicht als Zugangsversprechen oder rechtliche Sicherheit.',
    legalDisclaimer:
      'SCM stellt Informationen bereit, keine Rechtsberatung. Die Rechtslage zu Cannabis Social Clubs in Spanien ist komplex und verändert sich. Prüfe den Clubstatus immer eigenständig und ziehe bei Unsicherheit lokale Rechtsquellen hinzu.',
    startSafelyTitle: 'Sicher starten',
    startSafelyBody: 'Bevor du dich auf ein Profil verlässt, lies zuerst den öffentlichen Sicherheits- und Rechtskontext.',
    openSafetyKit: 'Safety Kit öffnen',
    trustSpineTitle: 'Vertrauensbasis',
    barcelonaGuide: 'Barcelona-Leitfaden',
    legalGuides: 'Rechtsleitfäden',
    howScmVerifies: 'Wie SCM verifiziert',
    requestCorrectionTitle: 'Korrektur anfordern',
    requestCorrectionBody:
      'Betreiber oder Leser können eine Korrektur, Überprüfung oder Entfernung anfordern. SCM priorisiert die Prüfung von Listing-Problemen.',
    correctThisListing: 'Dieses Profil korrigieren',
  },
};


const resolveLocale = (lang: string): SupportedLocale => {
  if (lang === 'es' || lang === 'fr' || lang === 'de') {
    return lang;
  }
  return 'en';
};

function toInstagram(value: unknown): { handle: string; url: string } | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed) || /instagram\.com\//i.test(trimmed)) {
    const url = toAbsoluteHttpUrl(trimmed);
    const handle = url?.match(/instagram\.com\/([A-Za-z0-9._]+)/i)?.[1];
    return url ? { handle: handle ? `@${handle}` : 'Instagram', url } : null;
  }
  const handle = trimmed.replace(/^@/, '').replace(/\/+$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? { handle: `@${handle}`, url: `https://www.instagram.com/${handle}` } : null;
}

function displayHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const cardClass = 'rounded-[2rem] border border-white/10 bg-white/[0.035] p-6 backdrop-blur md:p-8';

export default function UnverifiedClubProfileContent({
  club,
  mediaItems,
  lang,
  details,
  t,
}: UnverifiedClubProfileContentProps) {
  const locale = resolveLocale(lang);
  const c = copy[locale];
  const heroImage = details.heroImage ?? getClubPrimaryMediaImage(mediaItems);
  const safeNeighborhood = sanitizePublicLocationText(club.neighborhood);
  const safeDistrict = sanitizePublicLocationText(club.district);
  const cityName = details.cityName || c.cityName;
  const profileLocation = getProfileLocationLabel({ neighborhood: club.neighborhood, cityName });
  const leadSource =
    details.shortDescription ??
    c.heroIntro.replace('{{clubName}}', club.name).replace('{{location}}', profileLocation);
  const lead = sanitizePublicClubCopy(leadSource, safeNeighborhood ?? cityName);
  const aboutText = details.description ? sanitizePublicClubCopy(details.description, safeNeighborhood ?? cityName) : null;
  const statusLine = details.checkedDate
    ? `${t('directory.status.public_listing')} · ${t('directory.status.last_checked', { date: details.checkedDate })}`
    : `${t('directory.status.public_listing')} · ${c.pendingReview}`;
  const websiteUrl = club.website ? toAbsoluteHttpUrl(club.website) : undefined;
  const instagram = toInstagram(club.socialMedia?.instagram);
  const phoneHref = details.telephone ? `tel:${details.telephone.replace(/[^\d+]/g, '')}` : null;
  const galleryPhotos = details.photos.slice(0, 12);
  const mapsUrl = club.googleMapsUrl ? toAbsoluteHttpUrl(club.googleMapsUrl) : undefined;
  const hasGoogleRating = Boolean(details.googleRating && details.googleReviewCount);

  const facts: Array<{ key: string; label: string; value: React.ReactNode }> = [];
  if (details.streetAddress) {
    facts.push({
      key: 'address',
      label: t('directory.facts.address'),
      value: (
        <span className="inline-flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          {details.streetAddress}
        </span>
      ),
    });
  }
  if (safeNeighborhood || safeDistrict) {
    facts.push({
      key: 'area',
      label: t('directory.facts.neighbourhood'),
      value: [safeNeighborhood, safeDistrict && safeDistrict !== safeNeighborhood ? safeDistrict : null, cityName]
        .filter(Boolean)
        .join(', '),
    });
  }
  if (details.telephone && phoneHref) {
    facts.push({
      key: 'phone',
      label: t('directory.facts.phone'),
      value: (
        <a href={phoneHref} className="inline-flex items-center gap-2 hover:text-brand">
          <PhoneIcon className="h-4 w-4 text-brand" aria-hidden="true" />
          {details.telephone}
        </a>
      ),
    });
  }
  if (websiteUrl) {
    facts.push({
      key: 'website',
      label: t('directory.facts.website'),
      value: (
        <a href={websiteUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 break-all hover:text-brand">
          <GlobeIcon className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          {displayHost(websiteUrl)}
        </a>
      ),
    });
  }
  if (instagram) {
    facts.push({
      key: 'instagram',
      label: t('directory.facts.instagram'),
      value: (
        <a href={instagram.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 hover:text-brand">
          <Instagram className="h-4 w-4 text-brand" aria-hidden="true" />
          {instagram.handle}
        </a>
      ),
    });
  }
  if (details.languages.length > 0) {
    facts.push({ key: 'languages', label: t('directory.facts.languages'), value: details.languages.join(', ') });
  }
  if (details.minAge) {
    facts.push({ key: 'min-age', label: t('directory.facts.min_age'), value: t('directory.facts.min_age_value', { age: details.minAge }) });
  }
  if (hasGoogleRating && details.googleRating && details.googleReviewCount) {
    facts.push({
      key: 'google',
      label: t('directory.facts.google_rating'),
      value: (
        <span>
          <span className="inline-flex items-center gap-1.5">
            <StarIcon weight="fill" className="h-4 w-4 text-brand" aria-hidden="true" />
            {t('directory.facts.google_rating_value', {
              rating: formatRating(details.googleRating, lang),
              count: formatCount(details.googleReviewCount, lang),
            })}
          </span>
          {details.checkedDate ? (
            <span className="block text-xs font-normal text-zinc-500">{t('directory.facts.checked', { date: details.checkedDate })}</span>
          ) : null}
        </span>
      ),
    });
  }

  return (
    <main className="min-h-screen bg-bg-base text-white">
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <Image
            src={heroImage}
            alt={galleryPhotos[0]?.alt ?? c.heroAlt.replace('{{neighborhood}}', safeNeighborhood ?? cityName)}
            fill
            priority
            sizes="100vw"
            className={details.heroImage ? 'object-cover opacity-70' : 'object-cover opacity-55'}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-base via-bg-base/65 to-bg-base/20" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(20,184,166,0.18),transparent_40%)]" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-28 sm:px-6 lg:px-8 lg:pb-16 lg:pt-36">
          <div className="max-w-3xl">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex max-w-full items-center rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-100">
                {statusLine}
              </span>
              {details.score ? (
                <Link
                  href={`${details.rankedPageHref}#methodology`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-xs font-bold text-brand transition-colors hover:bg-brand/25"
                >
                  {t('directory.score.badge', { rank: details.score.rank, score: details.score.score })}
                </Link>
              ) : null}
            </div>
            <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">{club.name}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-zinc-300">
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand" />
                {profileLocation}
              </span>
              {safeDistrict && safeDistrict !== safeNeighborhood ? <span className="text-zinc-500">/ {safeDistrict}</span> : null}
              {hasGoogleRating && details.googleRating && details.googleReviewCount ? (
                <span className="inline-flex items-center gap-1.5">
                  <StarIcon weight="fill" className="h-4 w-4 text-brand" aria-hidden="true" />
                  {formatRating(details.googleRating, lang)}
                  <span className="text-zinc-500">({formatCount(details.googleReviewCount, lang)} Google)</span>
                </span>
              ) : null}
            </div>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-200">{lead}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8 lg:py-12">
        <div className="min-w-0 space-y-8">
          {galleryPhotos.length > 1 ? (
            <section aria-labelledby="gallery-heading">
              <h2 id="gallery-heading" className="sr-only">
                {t('directory.gallery.title')}
              </h2>
              <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
                {galleryPhotos.map((photo, index) => (
                  <figure
                    key={`${photo.src}-${index}`}
                    className={
                      index === 0
                        ? 'relative aspect-[4/3] w-[82%] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-bg-surface sm:col-span-2 sm:row-span-2 sm:aspect-auto sm:w-auto'
                        : 'relative aspect-[4/3] w-[82%] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-bg-surface sm:w-auto'
                    }
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt || t('directory.gallery.photo_alt', { name: club.name, index: index + 1 })}
                      fill
                      loading="lazy"
                      sizes={
                        index === 0
                          ? '(min-width: 1024px) 480px, (min-width: 640px) 66vw, 82vw'
                          : '(min-width: 1024px) 240px, (min-width: 640px) 33vw, 82vw'
                      }
                      className="object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </figure>
                ))}
              </div>
            </section>
          ) : null}

          <article className={cardClass}>
            <h2 className="text-xl font-semibold">{t('directory.about.title', { name: club.name })}</h2>
            <p className="mt-4 whitespace-pre-line leading-7 text-zinc-300">{aboutText ?? c.whatScmKnowsBody}</p>
          </article>

          {details.mapPins.length > 0 ? (
            <section aria-labelledby="location-heading" className={cardClass}>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="location-heading" className="text-xl font-semibold">
                  {t('directory.map.title')}
                </h2>
                {mapsUrl ? (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
                  >
                    {t('directory.map.directions')}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>
              {details.mapPins.length > 1 ? <p className="mt-2 text-sm text-zinc-400">{t('directory.map.nearby_hint')}</p> : null}
              <DirectoryMap
                pins={details.mapPins}
                className="mt-5 min-h-[340px] rounded-[1.5rem] sm:min-h-[420px]"
                mapClassName="min-h-[340px] sm:min-h-[420px]"
              />

              {details.landmarks.length > 0 ? (
                <div className="mt-6">
                  <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-zinc-400">{t('directory.landmarks.title')}</h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-3">
                    {details.landmarks.map((landmark) => (
                      <li key={landmark.id} className="rounded-2xl border border-white/10 bg-bg-base/60 p-4">
                        <p className="font-medium text-white">{landmark.name}</p>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-zinc-400">
                          <FootprintsIcon className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                          {landmark.walkingMinutes <= MAX_WALKING_MINUTES
                            ? `${t('directory.walk_minutes', { minutes: landmark.walkingMinutes })} · ${formatDistance(landmark.distanceMeters, lang)}`
                            : formatDistance(landmark.distanceMeters, lang)}
                        </p>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-zinc-500">{t('directory.landmarks.note')}</p>
                </div>
              ) : null}
            </section>
          ) : null}

          {details.nearby.length > 0 ? (
            <section aria-labelledby="nearby-heading">
              <h2 id="nearby-heading" className="text-xl font-semibold">
                {t('directory.nearby.title')}
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {details.nearby.map((nearbyClub) => {
                  const image = nearbyClub.coverImageUrl ?? nearbyClub.images.find(Boolean) ?? null;
                  return (
                    <li key={nearbyClub.id}>
                      <Link
                        href={`/${lang}/clubs/${nearbyClub.slug}`}
                        className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition-colors hover:border-brand/40 hover:bg-white/[0.06]"
                      >
                        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-bg-surface">
                          {image ? (
                            <Image src={image} alt="" fill loading="lazy" sizes="64px" className="object-cover" />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center">
                              <MapPin className="h-5 w-5 text-brand" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-white group-hover:text-brand">{nearbyClub.name}</span>
                          <span className="block truncate text-sm text-zinc-400">
                            {sanitizePublicLocationText(nearbyClub.neighborhood) ?? cityName}
                          </span>
                          <span className="mt-0.5 block text-xs text-zinc-500">
                            {formatDistance(nearbyClub.distanceMeters, lang)}
                            {nearbyClub.walkingMinutes <= MAX_WALKING_MINUTES
                              ? ` · ${t('directory.walk_minutes', { minutes: nearbyClub.walkingMinutes })}`
                              : ''}
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-brand" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <FaqSection title={t('directory.faq.title')} items={details.faq} />

          <article className="rounded-[2rem] border border-white/10 bg-white/[0.02] p-6 md:p-8">
            <h2 className="text-base font-semibold text-zinc-200">{c.safetyAndLegalContextTitle}</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{c.safetyAndLegalContextBody}</p>
          </article>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {details.score ? (
            <ScmScoreCard
              rank={details.score.rank}
              score={details.score.score}
              breakdown={details.score.breakdown}
              cityName={cityName}
              rankedPageHref={details.rankedPageHref}
              t={t}
            />
          ) : null}

          {facts.length > 0 ? (
            <section aria-labelledby="facts-heading" className="rounded-[2rem] border border-white/10 bg-white/[0.035] p-6">
              <h2 id="facts-heading" className="text-lg font-semibold">
                {t('directory.facts.title')}
              </h2>
              <dl className="mt-4 space-y-4">
                {facts.map((fact) => (
                  <div key={fact.key}>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500">{fact.label}</dt>
                    <dd className="mt-1 text-sm font-medium text-white">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-5 text-zinc-500">{statusLine}</p>
            </section>
          ) : null}

          <div className="rounded-[2rem] border border-brand/25 bg-brand/10 p-6">
            <Shield className="mb-4 h-7 w-7 text-brand" />
            <h2 className="text-lg font-semibold">{c.startSafelyTitle}</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-300">{c.startSafelyBody}</p>
            <Button asChild className="mt-5 w-full rounded-full">
              <Link href={`/${lang}/safety-kit`}>
                {c.openSafetyKit}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/[0.035] p-6">
            <h2 className="text-lg font-semibold">{c.trustSpineTitle}</h2>
            <div className="mt-4 grid gap-2">
              <Button asChild variant="secondary" className="justify-start rounded-full">
                <Link href={details.rankedPageHref}>{t('directory.ranked.cta_short')}</Link>
              </Button>
              <Button asChild variant="secondary" className="justify-start rounded-full">
                <Link href={`/${lang}/spain/barcelona`}>{c.barcelonaGuide}</Link>
              </Button>
              <Button asChild variant="secondary" className="justify-start rounded-full">
                <Link href={`/${lang}/verification`}>{c.howScmVerifies}</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/[0.035] p-6">
            <h2 className="text-lg font-semibold">{c.requestCorrectionTitle}</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{c.requestCorrectionBody}</p>
            <Button asChild variant="secondary" className="mt-5 w-full rounded-full">
              <Link href={`/${lang}/contact?category=listing-correction&club=${club.slug}`}>
                {c.correctThisListing}
              </Link>
            </Button>
          </div>
        </aside>
      </section>
    </main>
  );
}
