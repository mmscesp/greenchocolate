import Link from 'next/link';
import { Clock, IdCard, Languages, MapPin, TrainFront } from 'lucide-react';
import ClubCover from '@/components/directory/club-profile/ClubCover';
import {
  AboutSection,
  ActionStack,
  BeforeYouGo,
  CoverIdentity,
  ExploreArea,
  GettingThere,
  GlanceGrid,
  GlanceTile,
  HoursValue,
  LogoCover,
  MetroLine,
  MobileActionBar,
  NearbyClubsRail,
  ScorePill,
  type BeforeYouGoCopy,
  type OpeningHoursView,
} from '@/components/directory/club-profile/ProfileParts';
import { FaqSection } from '@/components/directory/FaqSection';
import RelatedGuides from '@/components/directory/RelatedGuides';
import { ScmScoreBars } from '@/components/directory/ScmScore';
import { TagChip } from '@/components/directory/TagIcon';
import { Breadcrumbs } from '@/components/directory/ui';
import type { Club } from '@/lib/types';
import type { GeoCoordinate } from '@/lib/club-map';
import type { ClubImageMediaItem, ClubMediaItem } from '@/lib/club-media';
import type { NearestMetro } from '@/lib/directory/directory-data';
import type { NearbyClubCard } from '@/lib/directory/nearby-photos';
import { SCM_SCORE_MAX, type FaqItem, type ScmScoreBreakdown } from '@/lib/directory/scm-score';
import type { ResolvedTag } from '@/lib/directory/tags';
import { formatCount, formatRating, type DirectoryTranslator } from '@/lib/directory/translate';
import type { NearbyLandmark } from '@/lib/geo/barcelona-landmarks';
import { sanitizePublicClubCopy, sanitizePublicLocationText } from '@/lib/public-club-safety';
import { toAbsoluteHttpUrl } from '@/lib/url';
import { cn } from '@/lib/utils';

/** Everything the public-listing profile renders beyond the base `Club` (computed in page.tsx). */
export interface PublicListingDetails {
  cityName: string;
  citySlug: string;
  rankedPageHref: string;
  /** First vetted ClubPhoto (hero first); null -> logo-led header. */
  heroImage: string | null;
  /** Vetted ClubPhoto rows only. */
  photos: ClubImageMediaItem[];
  logoUrl: string | null;
  tags: ResolvedTag[];
  nearestMetro: NearestMetro | null;
  openingHours: OpeningHoursView | null;
  directionsUrl: string | null;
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
  /** Public map point (null -> no map). */
  point: GeoCoordinate | null;
  nearby: NearbyClubCard[];
  landmarks: NearbyLandmark[];
  /** Neighbourhood + landmark hubs that list this club. */
  exploreLinks: Array<{ kind: 'area' | 'landmark'; href: string; label: string }>;
  /** How-to-join guide (Barcelona only). */
  guideHref: string | null;
  /** Other public clubs whose name starts with the same distinctive word (Kush, Jungle, …). */
  nameCollisions: Array<{ href: string; name: string; area: string | null }>;
}

interface UnverifiedClubProfileContentProps {
  club: Club;
  mediaItems: ClubMediaItem[];
  lang: string;
  details: PublicListingDetails;
  t: DirectoryTranslator;
}

type SupportedLocale = 'en' | 'es' | 'fr' | 'de';

const copy: Record<SupportedLocale, BeforeYouGoCopy> = {
  en: {
    pendingReview: 'Pending editorial review',
    safetyAndLegalContextTitle: 'Safety and legal context',
    safetyAndLegalContextBody:
      'Cannabis social clubs in Spain operate in a complex legal environment. Public possession or consumption can carry administrative fines, and clubs that behave like public retail venues face materially higher scrutiny. Treat any public listing as a starting point for research, not as a promise of access or legal certainty.',
    startSafelyBody: 'Before relying on any listing, read the public safety and legal context first.',
    openSafetyKit: 'Open Safety Kit',
    barcelonaGuide: 'Barcelona guide',
    howScmVerifies: 'How SCM verifies',
    requestCorrectionBody: 'Operators or readers can request a correction, review, or removal.',
    correctThisListing: 'Correct this listing',
  },
  es: {
    pendingReview: 'Revisión editorial pendiente',
    safetyAndLegalContextTitle: 'Contexto legal y de seguridad',
    safetyAndLegalContextBody:
      'Los cannabis social clubs en España operan en un entorno legal complejo. La posesión o el consumo en espacios públicos pueden conllevar multas administrativas, y los clubes que se comportan como locales de venta abierta afrontan un nivel de escrutinio significativamente mayor. Trata cualquier listado público como un punto de partida para investigar, no como una promesa de acceso o certeza legal.',
    startSafelyBody: 'Antes de confiar en cualquier listado, revisa primero el contexto público de seguridad y legalidad.',
    openSafetyKit: 'Abrir Safety Kit',
    barcelonaGuide: 'Guía de Barcelona',
    howScmVerifies: 'Cómo verifica SCM',
    requestCorrectionBody: 'Operadores o lectores pueden solicitar una corrección, revisión o eliminación.',
    correctThisListing: 'Corregir este listado',
  },
  fr: {
    pendingReview: 'Revue éditoriale en attente',
    safetyAndLegalContextTitle: 'Contexte juridique et sécurité',
    safetyAndLegalContextBody:
      'Les cannabis social clubs en Espagne évoluent dans un cadre juridique complexe. La possession ou la consommation en public peut entraîner des amendes administratives, et les clubs qui se comportent comme des commerces ouverts font face à un niveau de contrôle sensiblement plus élevé. Considérez tout listing public comme un point de départ pour vos recherches, pas comme une promesse d’accès ou de certitude juridique.',
    startSafelyBody: 'Avant de vous fier à un listing, lisez d’abord le contexte public de sécurité et de droit.',
    openSafetyKit: 'Ouvrir le Safety Kit',
    barcelonaGuide: 'Guide de Barcelone',
    howScmVerifies: 'Comment SCM vérifie',
    requestCorrectionBody: 'Les opérateurs comme les lecteurs peuvent demander une correction, une revue ou un retrait.',
    correctThisListing: 'Corriger cette fiche',
  },
  de: {
    pendingReview: 'Redaktionelle Prüfung ausstehend',
    safetyAndLegalContextTitle: 'Sicherheits- und Rechtskontext',
    safetyAndLegalContextBody:
      'Cannabis Social Clubs in Spanien bewegen sich in einem komplexen rechtlichen Umfeld. Öffentlicher Besitz oder Konsum kann zu Verwaltungsstrafen führen, und Clubs mit offenem Verkaufscharakter stehen unter deutlich höherer Kontrolle. Behandle jedes öffentliche Profil als Ausgangspunkt für eigene Recherche, nicht als Zugangsversprechen oder rechtliche Sicherheit.',
    startSafelyBody: 'Bevor du dich auf ein Profil verlässt, lies zuerst den öffentlichen Sicherheits- und Rechtskontext.',
    openSafetyKit: 'Safety Kit öffnen',
    barcelonaGuide: 'Barcelona-Leitfaden',
    howScmVerifies: 'Wie SCM verifiziert',
    requestCorrectionBody: 'Betreiber oder Leser können eine Korrektur, Überprüfung oder Entfernung anfordern.',
    correctThisListing: 'Dieses Profil korrigieren',
  },
};

const resolveLocale = (lang: string): SupportedLocale => (lang === 'es' || lang === 'fr' || lang === 'de' ? lang : 'en');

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

const MAX_NEARBY = 6;
const MAX_LANDMARKS = 2;

export default function UnverifiedClubProfileContent({ club, lang, details, t }: UnverifiedClubProfileContentProps) {
  const c = copy[resolveLocale(lang)];
  const name = club.name;
  const safeNeighborhood = sanitizePublicLocationText(club.neighborhood);
  const safeDistrict = sanitizePublicLocationText(club.district);
  const cityName = details.cityName || 'Barcelona';
  const areaLabel = [safeNeighborhood, safeDistrict && safeDistrict !== safeNeighborhood ? safeDistrict : null].filter(Boolean).join(', ');
  const tagline = details.shortDescription ? sanitizePublicClubCopy(details.shortDescription, safeNeighborhood ?? cityName) : null;
  const aboutText = details.description ? sanitizePublicClubCopy(details.description, safeNeighborhood ?? cityName) : null;
  const statusLine = details.checkedDate
    ? `${t('directory.status.public_listing')} · ${t('directory.status.last_checked', { date: details.checkedDate })}`
    : `${t('directory.status.public_listing')} · ${c.pendingReview}`;
  const actions = {
    instagram: toInstagram(club.socialMedia?.instagram),
    websiteUrl: (club.website ? toAbsoluteHttpUrl(club.website) : null) ?? null,
    directionsUrl: details.directionsUrl,
  };
  const hasActions = Boolean(actions.instagram || actions.websiteUrl || actions.directionsUrl);
  const phone = details.telephone ? { label: details.telephone, href: `tel:${details.telephone.replace(/[^\d+]/g, '')}` } : null;
  const minAge = details.minAge ?? 18;
  const tags = [...details.tags].sort((a, b) => Number(b.kind === 'vibe') - Number(a.kind === 'vibe'));
  const nearby = details.nearby.slice(0, MAX_NEARBY);
  const landmarks = details.landmarks.slice(0, MAX_LANDMARKS);
  const areaLink = details.exploreLinks.find((link) => link.kind === 'area') ?? null;
  const landmarkLink = details.exploreLinks.find((link) => link.kind === 'landmark') ?? null;
  const exploreLinks = [areaLink, landmarkLink].filter((link): link is NonNullable<typeof link> => Boolean(link));
  const rankLabel = details.score ? t('directory.club.rank_in_city', { rank: details.score.rank, city: cityName }) : null;
  const scoreLabel = details.score ? `${t('directory.score.title')}: ${details.score.score}/${SCM_SCORE_MAX}` : '';

  const rating =
    details.googleRating && details.googleReviewCount
      ? (() => {
          const value = formatRating(details.googleRating, lang);
          const count = formatCount(details.googleReviewCount, lang);
          return { value, count, label: t('directory.card.google_aria', { rating: value, count }) };
        })()
      : null;

  const identity = (
    <CoverIdentity
      name={name}
      logoUrl={details.logoUrl}
      area={[safeNeighborhood, cityName].filter(Boolean).join(', ')}
      rating={rating}
      tagline={tagline}
      logoSize={details.photos.length > 0 ? 'md' : 'lg'}
    />
  );
  const scorePill =
    details.score && rankLabel ? (
      <ScorePill score={details.score.score} rankLabel={rankLabel} scoreLabel={scoreLabel} href={details.rankedPageHref} />
    ) : null;

  const glanceCount = 3 + (details.languages.length > 0 ? 1 : 0);

  return (
    <main className="min-h-screen bg-bg-base pb-28 text-white lg:pb-20">
      <header className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 sm:pt-24 lg:px-8">
        <Breadcrumbs
          className="mb-3 sm:mb-4"
          items={[
            { name: cityName, href: `/${lang}/spain/${details.citySlug}/clubs` },
            ...(areaLink && safeNeighborhood ? [{ name: safeNeighborhood, href: areaLink.href }] : []),
            { name },
          ]}
        />
        {details.photos.length > 0 ? (
          <ClubCover
            photos={details.photos.map((photo) => ({ src: photo.src, alt: photo.alt }))}
            overlay={identity}
            topLeft={scorePill}
            labels={{
              showAll: t('directory.club.show_all_photos'),
              close: t('directory.club.close'),
              previous: t('directory.club.previous_photo'),
              next: t('directory.club.next_photo'),
              counter: t('directory.club.photo_counter'),
            }}
          />
        ) : (
          <LogoCover
            idPrefix="cover-map"
            center={details.point}
            dots={nearby.map((entry) => entry.mapPoint)}
            overlay={identity}
            topLeft={scorePill}
          />
        )}
      </header>

      <div className="mx-auto mt-8 grid max-w-6xl gap-10 px-4 sm:mt-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-12 lg:gap-y-14 lg:px-8">
        {/* ── At a glance ─────────────────────────────────────── */}
        <section aria-labelledby="glance-heading" className="min-w-0 lg:col-start-1 lg:row-start-1">
          <h2 id="glance-heading" className="sr-only">
            {t('directory.club.glance_title')}
          </h2>
          <GlanceGrid count={glanceCount}>
            <GlanceTile
              icon={details.nearestMetro ? <TrainFront /> : <MapPin />}
              label={details.nearestMetro ? t('directory.club.metro') : t('directory.facts.neighbourhood')}
            >
              {details.nearestMetro ? (
                <span className="flex flex-wrap items-center gap-1.5">
                  {details.nearestMetro.station}
                  {details.nearestMetro.lines.map((line) => (
                    <MetroLine key={line} line={line} />
                  ))}
                </span>
              ) : (
                areaLabel || cityName
              )}
            </GlanceTile>
            <GlanceTile icon={<Clock />} label={details.openingHours ? t('directory.club.hours_today') : t('directory.club.hours_title')}>
              {details.openingHours ? (
                <HoursValue hours={details.openingHours} t={t} />
              ) : (
                <span className="text-[14px] font-medium text-zinc-300">{t('directory.club.hours_unknown')}</span>
              )}
            </GlanceTile>
            {details.languages.length > 0 ? (
              <GlanceTile icon={<Languages />} label={t('directory.facts.languages')}>
                {details.languages.join(', ')}
              </GlanceTile>
            ) : null}
            <GlanceTile icon={<IdCard />} label={t('directory.club.entry_title')}>
              {t('directory.club.entry_value', { age: minAge })}
              {details.guideHref ? (
                <Link href={details.guideHref} className="mt-0.5 block text-[13px] font-semibold text-brand hover:underline">
                  {t('directory.club.join_guide')}
                </Link>
              ) : null}
            </GlanceTile>
          </GlanceGrid>
          {tags.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label={t('directory.facts.title')}>
              {tags.map((tag) => (
                <li key={`${tag.kind}-${tag.key}`}>
                  <TagChip tag={tag} />
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* ── Aside: actions (desktop) + SCM Score breakdown ──── */}
        {hasActions || details.score?.breakdown ? (
          <aside className={cn(details.score?.breakdown ? 'flex' : 'hidden lg:flex', 'min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start')}>
            {hasActions ? (
              <div className="hidden rounded-[1.75rem] border border-white/[0.08] bg-[#09111a] p-5 lg:block">
                <ActionStack actions={actions} t={t} />
                <p className="mt-4 border-t border-white/[0.06] pt-3 text-xs leading-5 text-zinc-400">{statusLine}</p>
              </div>
            ) : null}
            {details.score?.breakdown ? (
              <section aria-labelledby="score-heading" className="rounded-[1.75rem] border border-white/[0.08] bg-[#09111a] p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id="score-heading" className="text-[15px] font-semibold text-white">
                    {t('directory.score.title')}
                  </h2>
                  <p className="font-serif text-2xl font-bold tabular-nums text-white">
                    {details.score.score}
                    <span className="font-sans text-sm font-semibold text-zinc-500">/{SCM_SCORE_MAX}</span>
                  </p>
                </div>
                <ScmScoreBars breakdown={details.score.breakdown} t={t} className="mt-4" />
                <Link
                  href={`${details.rankedPageHref}#methodology`}
                  className="mt-4 inline-flex min-h-[2.5rem] items-center text-[13px] font-semibold text-brand hover:underline"
                >
                  {t('directory.score.methodology_link')}
                </Link>
              </section>
            ) : null}
          </aside>
        ) : null}

        {/* ── About + getting there ───────────────────────────── */}
        <div className="min-w-0 space-y-14 lg:col-start-1 lg:row-start-2">
          {aboutText ? <AboutSection title={t('directory.about.title', { name })} text={aboutText} t={t} /> : null}
          <GettingThere
            name={name}
            lang={lang}
            t={t}
            center={details.point}
            logoUrl={details.logoUrl}
            landmarks={landmarks}
            dots={nearby.map((entry) => entry.mapPoint)}
            metro={details.nearestMetro}
            address={details.streetAddress ?? [areaLabel, cityName].filter(Boolean).join(', ')}
            phone={phone}
            directionsUrl={details.directionsUrl}
          />
        </div>
      </div>

      <div className="mx-auto mt-16 max-w-6xl space-y-16 px-4 sm:px-6 lg:px-8">
        <NearbyClubsRail clubs={nearby} name={name} lang={lang} t={t} />

        <ExploreArea
          links={exploreLinks}
          t={t}
          footnote={
            details.nameCollisions.length > 0 ? (
              <>
                {t('seo.club.not_confused')}{' '}
                {details.nameCollisions.map((other, index) => (
                  <span key={other.href}>
                    {index > 0 ? ', ' : null}
                    <Link href={other.href} className="font-medium text-zinc-300 underline-offset-2 hover:text-brand hover:underline">
                      {other.name}
                    </Link>
                    {other.area ? ` (${other.area})` : null}
                  </span>
                ))}
                .
              </>
            ) : null
          }
        />

        <div className={cn('max-w-3xl space-y-10')}>
          {/* FAQ (collapsed; matches FAQPage JSON-LD) */}
          <FaqSection title={t('directory.faq.title')} items={details.faq} openFirst={false} />
          <RelatedGuides lang={lang} context={{ kind: 'club' }} maxColumns={2} className="max-w-3xl" />
          <BeforeYouGo
            copy={c}
            t={t}
            links={[
              { href: `/${lang}/safety-kit`, label: c.openSafetyKit },
              { href: details.guideHref ?? `/${lang}/spain/${details.citySlug}/clubs`, label: c.barcelonaGuide },
              { href: `/${lang}/verification`, label: c.howScmVerifies },
            ]}
            correctionHref={`/${lang}/contact?category=listing-correction&club=${club.slug}`}
            statusLine={statusLine}
          />
        </div>
      </div>

      <MobileActionBar actions={actions} t={t} />
    </main>
  );
}

/** Shared with the SCM Verified profile (VerifiedClubProfileContent) for its collapsed "Before you go" block. */
export { copy as beforeYouGoCopy, resolveLocale as resolveProfileLocale };
