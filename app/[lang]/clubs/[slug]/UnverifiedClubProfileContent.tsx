import Image from 'next/image';
import Link from 'next/link';
import { Clock, Globe, IdCard, Languages, Landmark, MapPin, Navigation, TrainFront } from 'lucide-react';
import { ClubGallery } from '@/components/directory/ClubGallery';
import { ClubLogo } from '@/components/directory/ClubLogo';
import DirectoryMap, { type DirectoryMapPin } from '@/components/directory/DirectoryMap';
import { FaqSection } from '@/components/directory/FaqSection';
import { ScmScoreBars } from '@/components/directory/ScmScore';
import { TagChip } from '@/components/directory/TagIcon';
import { Breadcrumbs, ClubMeta, ClubRowCard, Disclosure, TrustMark, ds, type MetaItem } from '@/components/directory/ui';
import type { Club } from '@/lib/types';
import type { ClubImageMediaItem, ClubMediaItem } from '@/lib/club-media';
import type { NearbyClub, NearestMetro } from '@/lib/directory/directory-data';
import type { WeekDay } from '@/lib/directory/opening-hours';
import { SCM_SCORE_MAX, type FaqItem, type ScmScoreBreakdown } from '@/lib/directory/scm-score';
import type { ResolvedTag } from '@/lib/directory/tags';
import { formatCount, formatRating, type DirectoryTranslator } from '@/lib/directory/translate';
import { formatDistance, MAX_WALKING_MINUTES } from '@/lib/geo/distance';
import type { NearbyLandmark } from '@/lib/geo/barcelona-landmarks';
import { sanitizePublicClubCopy, sanitizePublicLocationText } from '@/lib/public-club-safety';
import { toAbsoluteHttpUrl } from '@/lib/url';
import { ArrowRight, ChevronDown, Instagram, PhoneIcon, Shield } from '@/lib/icons';
import { cn } from '@/lib/utils';

/** Everything the public-listing profile renders beyond the base `Club` (computed in page.tsx). */
export interface PublicListingDetails {
  cityName: string;
  citySlug: string;
  rankedPageHref: string;
  /** First vetted ClubPhoto (hero first); null -> branded logo header. */
  heroImage: string | null;
  /** Vetted ClubPhoto rows only. */
  photos: ClubImageMediaItem[];
  logoUrl: string | null;
  tags: ResolvedTag[];
  nearestMetro: NearestMetro | null;
  openingHours: { today: WeekDay; days: Array<{ day: WeekDay; label: string; hours: string | null }> } | null;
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
  mapPins: DirectoryMapPin[];
  nearby: NearbyClub[];
  landmarks: NearbyLandmark[];
  /** Neighbourhood + landmark hubs that list this club. */
  exploreLinks: Array<{ href: string; label: string }>;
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

/** Copy for the collapsed "Before you go" block (kept from the previous long-form sections). */
interface BeforeYouGoCopy {
  pendingReview: string;
  safetyAndLegalContextTitle: string;
  safetyAndLegalContextBody: string;
  startSafelyBody: string;
  openSafetyKit: string;
  barcelonaGuide: string;
  howScmVerifies: string;
  requestCorrectionBody: string;
  correctThisListing: string;
}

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

const ABOUT_VISIBLE_WORDS = 70;
const MAX_CHIPS = 4;
const MAX_NEARBY = 4;
const MAX_LANDMARKS = 2;

/** Splits copy into a visible lead (≤ 70 words, ends on a sentence when possible) and the rest. */
function splitAbout(text: string): { lead: string; rest: string | null } {
  const words = text.trim().split(/\s+/);
  if (words.length <= ABOUT_VISIBLE_WORDS + 10) return { lead: text.trim(), rest: null };
  const head = words.slice(0, ABOUT_VISIBLE_WORDS).join(' ');
  const sentenceEnd = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  const cut = sentenceEnd > head.length * 0.45 ? sentenceEnd + 1 : head.length;
  return { lead: text.trim().slice(0, cut).trim(), rest: text.trim().slice(cut).trim() || null };
}

const sectionTitle = 'font-serif text-xl font-bold leading-tight text-white sm:text-2xl';
const actionBase =
  'inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base';

function MetroLine({ line }: { line: string }) {
  return (
    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-md bg-white/10 px-1 text-[11px] font-bold text-white">
      {line}
    </span>
  );
}

/** Quick fact: small icon + label, one value line. Same tile anatomy everywhere on the page; 2x2 on phones. */
function FactTile({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 sm:p-4">
      <h3 className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
        <span className="shrink-0 text-brand [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>
        <span className="truncate">{label}</span>
      </h3>
      <div className="mt-1.5 text-[15px] font-medium leading-5 text-white">{children}</div>
    </div>
  );
}

export default function UnverifiedClubProfileContent({ club, lang, details, t }: UnverifiedClubProfileContentProps) {
  const locale = resolveLocale(lang);
  const c = copy[locale];
  const safeNeighborhood = sanitizePublicLocationText(club.neighborhood);
  const safeDistrict = sanitizePublicLocationText(club.district);
  const cityName = details.cityName || 'Barcelona';
  const areaLabel = [safeNeighborhood, safeDistrict && safeDistrict !== safeNeighborhood ? safeDistrict : null].filter(Boolean).join(', ');
  const name = club.name;
  const tagline = details.shortDescription ? sanitizePublicClubCopy(details.shortDescription, safeNeighborhood ?? cityName) : null;
  const aboutText = details.description ? sanitizePublicClubCopy(details.description, safeNeighborhood ?? cityName) : null;
  const statusLine = details.checkedDate
    ? `${t('directory.status.public_listing')} · ${t('directory.status.last_checked', { date: details.checkedDate })}`
    : `${t('directory.status.public_listing')} · ${c.pendingReview}`;
  const websiteUrl = club.website ? toAbsoluteHttpUrl(club.website) : undefined;
  const instagram = toInstagram(club.socialMedia?.instagram);
  const phoneHref = details.telephone ? `tel:${details.telephone.replace(/[^\d+]/g, '')}` : null;
  const hasGoogleRating = Boolean(details.googleRating && details.googleReviewCount);
  const heroPhoto = details.heroImage ? details.photos.find((photo) => photo.src === details.heroImage) ?? null : null;
  const galleryStart = heroPhoto ? 1 : 0;
  const todayHours = details.openingHours?.days.find((entry) => entry.day === details.openingHours?.today) ?? null;
  const minAge = details.minAge ?? 18;
  const chips = [...details.tags].sort((a, b) => Number(b.kind === 'vibe') - Number(a.kind === 'vibe')).slice(0, MAX_CHIPS);
  const nearby = details.nearby.slice(0, MAX_NEARBY);
  const shownPinIds = new Set([club.id, ...nearby.map((entry) => entry.id)]);
  const mapPins = details.mapPins.filter((pin) => shownPinIds.has(pin.id));
  const landmarks = details.landmarks.slice(0, MAX_LANDMARKS);
  const moreLink = details.exploreLinks[0] ?? null;
  const scoreLabel = details.score ? `${t('directory.score.title')}: ${details.score.score}/${SCM_SCORE_MAX}` : null;

  const metaItems: MetaItem[] = [{ kind: 'area', text: [safeNeighborhood, cityName].filter(Boolean).join(', ') }];
  if (hasGoogleRating && details.googleRating && details.googleReviewCount) {
    const rating = formatRating(details.googleRating, lang);
    const count = formatCount(details.googleReviewCount, lang);
    metaItems.push({
      kind: 'rating',
      rating,
      count,
      label: t('directory.card.google_aria', { rating, count }),
    });
  }

  return (
    <main className="min-h-screen bg-bg-base pb-20 text-white">
      {/* ── Above the fold: logo, name, area + rating, tagline, score, actions, facts, join line ── */}
      <header className="relative mx-auto max-w-6xl px-4 pt-24 sm:px-6 sm:pt-28 lg:px-8">
        <Breadcrumbs
          className="mb-4"
          items={[
            { name: cityName, href: `/${lang}/spain/${details.citySlug}` },
            { name: t('clubs.title'), href: `/${lang}/spain/${details.citySlug}/clubs` },
            { name },
          ]}
        />

        {heroPhoto ? (
          <div className="relative -mx-4 aspect-[16/9] overflow-hidden bg-bg-surface sm:mx-0 sm:aspect-[21/8] sm:rounded-2xl sm:border sm:border-white/[0.08]">
            <Image src={heroPhoto.src} alt={heroPhoto.alt} fill priority sizes="(min-width: 1152px) 1104px, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-bg-base/70 via-transparent to-transparent" />
          </div>
        ) : null}

        <div className={cn('relative flex items-start gap-4 sm:gap-5', heroPhoto ? '-mt-10 sm:-mt-12 sm:px-5' : 'mt-2')}>
          <ClubLogo
            name={name}
            logoUrl={details.logoUrl}
            size={88}
            priority
            className={cn('rounded-2xl', heroPhoto && 'shadow-[0_14px_40px_rgba(0,0,0,0.55)] ring-4 ring-bg-base')}
          />
          <div className={cn('min-w-0 flex-1', heroPhoto && 'pt-11 sm:pt-14')}>
            <h1 className="font-serif text-[1.75rem] font-bold leading-[1.1] tracking-[-0.01em] text-white sm:text-[2.5rem]">{name}</h1>
            <ClubMeta items={metaItems} className="mt-2 flex-wrap gap-y-1" />
          </div>
        </div>

        {tagline ? (
          <p className="mt-4 text-[15px] leading-6 text-zinc-300 sm:text-base" title={tagline}>
            {tagline}
          </p>
        ) : null}

        {details.score ? (
          <details className="group mt-3 max-w-md">
            <summary
              aria-label={`${scoreLabel}, ${t('directory.club.rank_in_city', { rank: details.score.rank, city: cityName })}`}
              className="inline-flex min-h-[2.75rem] cursor-pointer list-none items-center gap-2.5 rounded-full pr-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden"
            >
              <TrustMark score={details.score.score} verifiedLabel="" scoreLabel={() => scoreLabel ?? ''} size={36} />
              {t('directory.club.rank_in_city', { rank: details.score.rank, city: cityName })}
              <ChevronDown className="h-4 w-4 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className={cn(ds.card, 'mt-2 p-4')}>
              {details.score.breakdown ? <ScmScoreBars breakdown={details.score.breakdown} t={t} /> : null}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-white/[0.08] pt-2 text-xs">
                <Link href={details.rankedPageHref} className={cn(ds.textLink, 'text-xs')}>
                  {t('directory.ranked.teaser_cta')}
                </Link>
                <Link href={`${details.rankedPageHref}#methodology`} className="inline-flex min-h-[2.5rem] items-center text-zinc-400 hover:text-white">
                  {t('directory.score.methodology_link')}
                </Link>
              </div>
            </div>
          </details>
        ) : null}

        {/* Actions: Instagram first (how clubs answer), then website + directions */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {instagram ? (
            <a
              href={instagram.url}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className={cn(actionBase, 'col-span-2 bg-brand text-black hover:bg-brand-light')}
            >
              <Instagram className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">{instagram.handle}</span>
            </a>
          ) : null}
          {websiteUrl ? (
            <a
              href={websiteUrl}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className={cn(actionBase, 'border border-white/[0.14] bg-white/[0.04] text-white hover:border-white/30', !details.directionsUrl && 'col-span-2')}
            >
              <Globe className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              {t('directory.club.website')}
            </a>
          ) : null}
          {details.directionsUrl ? (
            <a
              href={details.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(actionBase, 'border border-white/[0.14] bg-white/[0.04] text-white hover:border-white/30', !websiteUrl && 'col-span-2')}
            >
              <Navigation className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              {t('directory.club.directions')}
            </a>
          ) : null}
        </div>

        {/* Quick facts */}
        <section aria-labelledby="facts-heading" className="mt-6">
          <h2 id="facts-heading" className="sr-only">
            {t('directory.facts.title')}
          </h2>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 [&>*:last-child:nth-child(odd)]:col-span-2 lg:[&>*:last-child:nth-child(odd)]:col-span-1">
            <FactTile
              icon={details.nearestMetro ? <TrainFront className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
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
            </FactTile>

            <FactTile icon={<Clock className="h-4 w-4" />} label={details.openingHours ? t('directory.club.hours_today') : t('directory.club.hours_title')}>
              {details.openingHours ? (
                <details className="group">
                  <summary className="flex min-h-[1.5rem] cursor-pointer list-none items-center gap-1.5 [&::-webkit-details-marker]:hidden">
                    <span className="tabular-nums">{todayHours?.hours ?? t('directory.club.hours_closed')}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <dl className="mt-2 space-y-0.5 text-[13px]">
                    {details.openingHours.days.map((entry) => (
                      <div key={entry.day} className={cn('flex justify-between gap-3', entry.day === details.openingHours?.today ? 'text-white' : 'text-zinc-400')}>
                        <dt>{entry.label}</dt>
                        <dd className="tabular-nums">{entry.hours ?? t('directory.club.hours_closed')}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              ) : (
                <span className="text-zinc-300">{t('directory.club.hours_unknown')}</span>
              )}
            </FactTile>

            {details.languages.length > 0 ? (
              <FactTile icon={<Languages className="h-4 w-4" />} label={t('directory.facts.languages')}>
                {details.languages.join(', ')}
              </FactTile>
            ) : null}
          </div>
        </section>

        {/* How to join: one line (generic rules) + the guide. */}
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-5 text-zinc-400">
          <span className="inline-flex items-center gap-2">
            <IdCard className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            {t('directory.club.join_line', { age: minAge })}
          </span>
          {details.guideHref ? (
            <Link href={details.guideHref} className="inline-flex min-h-[2.5rem] items-center gap-1 font-semibold text-brand hover:underline">
              {t('directory.club.join_guide')}
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          ) : null}
        </p>
      </header>

      <div className="mx-auto max-w-6xl space-y-14 px-4 pt-10 sm:px-6 lg:px-8">
        {/* ── Chips: max 4, vibes first ──────────────────────── */}
        {chips.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label={t('directory.facts.title')}>
            {chips.map((tag) => (
              <li key={`${tag.kind}-${tag.key}`}>
                <TagChip tag={tag} className="min-h-[2.25rem] px-3 text-[13px]" />
              </li>
            ))}
          </ul>
        ) : null}

        {/* ── Gallery (real photos only) ───────────────────────── */}
        {details.photos.length > galleryStart ? (
          <section aria-labelledby="gallery-heading">
            <h2 id="gallery-heading" className="sr-only">
              {t('directory.gallery.title')}
            </h2>
            <ClubGallery
              photos={details.photos.map((photo) => ({ src: photo.src, alt: photo.alt }))}
              startAt={galleryStart}
              labels={{
                showAll: t('directory.club.show_all_photos'),
                close: t('directory.club.close'),
                previous: t('directory.club.previous_photo'),
                next: t('directory.club.next_photo'),
                counter: t('directory.club.photo_counter'),
              }}
            />
          </section>
        ) : null}

        {/* ── About ───────────────────────────────────────────── */}
        {aboutText ? (
          <section aria-labelledby="about-heading">
            <h2 id="about-heading" className={sectionTitle}>
              {t('directory.about.title', { name })}
            </h2>
            {(() => {
              const { lead, rest } = splitAbout(aboutText);
              return (
                <>
                  <p className="mt-3 max-w-2xl whitespace-pre-line text-[15px] leading-7 text-zinc-300">{lead}</p>
                  {rest ? (
                    <details className="group mt-1 max-w-2xl">
                      <summary className={cn(ds.textLink, 'cursor-pointer list-none [&::-webkit-details-marker]:hidden')}>
                        {t('directory.club.read_more')}
                        <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
                      </summary>
                      <p className="mt-1 whitespace-pre-line text-[15px] leading-7 text-zinc-300">{rest}</p>
                    </details>
                  ) : null}
                </>
              );
            })()}
          </section>
        ) : null}

        {/* ── Location: address, map, two landmarks ───────────── */}
        <section aria-labelledby="location-heading">
          <h2 id="location-heading" className={sectionTitle}>
            {t('directory.club.location_title')}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] text-zinc-300">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              {details.streetAddress ?? [areaLabel, cityName].filter(Boolean).join(', ')}
            </span>
            {details.telephone && phoneHref ? (
              <a href={phoneHref} className="inline-flex min-h-[2.5rem] items-center gap-2 hover:text-brand">
                <PhoneIcon className="h-4 w-4 text-brand" aria-hidden="true" />
                {details.telephone}
              </a>
            ) : null}
          </div>

          {mapPins.length > 0 ? (
            <DirectoryMap
              pins={mapPins}
              focusClubId={club.id}
              className="mt-4 min-h-[300px] sm:min-h-[400px]"
              mapClassName="min-h-[300px] sm:min-h-[400px]"
            />
          ) : null}

          {landmarks.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label={t('directory.landmarks.title')}>
              {landmarks.map((landmark) => (
                <li key={landmark.id} className="inline-flex h-10 items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.03] px-3.5 text-sm text-zinc-300">
                  <Landmark className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  <span className="font-medium text-white">{landmark.name}</span>
                  <span className="text-zinc-400">
                    {landmark.walkingMinutes <= MAX_WALKING_MINUTES
                      ? t('directory.walk_minutes', { minutes: landmark.walkingMinutes })
                      : formatDistance(landmark.distanceMeters, lang)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          {details.nameCollisions.length > 0 ? (
            <p className="mt-4 text-xs leading-5 text-zinc-400">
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
            </p>
          ) : null}
        </section>

        {/* ── Nearby clubs: four cards + one way to see more ──── */}
        {nearby.length > 0 ? (
          <section aria-labelledby="nearby-heading">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
              <h2 id="nearby-heading" className={sectionTitle}>
                {t('directory.club.nearby_short')}
              </h2>
              {moreLink ? (
                <Link href={moreLink.href} className="inline-flex min-h-[2.5rem] items-center gap-1 text-sm font-semibold text-brand hover:underline">
                  {moreLink.label}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
            <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {nearby.map((nearbyClub) => {
                const walk =
                  nearbyClub.walkingMinutes <= MAX_WALKING_MINUTES
                    ? t('directory.walk_minutes', { minutes: nearbyClub.walkingMinutes })
                    : formatDistance(nearbyClub.distanceMeters, lang);
                const nearbyMeta: MetaItem[] = [{ kind: 'walk', text: walk, strong: true }];
                if (nearbyClub.googleRating) {
                  const rating = formatRating(nearbyClub.googleRating, lang);
                  nearbyMeta.push({ kind: 'rating', rating, label: `Google ${rating}` });
                }
                const nearbyVerified = nearbyClub.isVerified || nearbyClub.verificationStatus === 'SCM_VERIFIED';
                return (
                  <li key={nearbyClub.id} className="min-w-0">
                    <ClubRowCard
                      href={`/${lang}/clubs/${nearbyClub.slug}`}
                      name={nearbyClub.name}
                      logoUrl={nearbyClub.logoUrl}
                      rank={nearbyClub.scmRank}
                      meta={nearbyMeta}
                      tagline={sanitizePublicLocationText(nearbyClub.neighborhood)}
                      score={nearbyVerified ? null : nearbyClub.scmScore}
                      verified={nearbyVerified}
                      size="sm"
                      labels={{
                        verified: t('directory.card.verified'),
                        scoreAria: (score) => t('directory.card.score_aria', { score }),
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {/* ── FAQ (collapsed; matches FAQPage JSON-LD) ─────────── */}
        <FaqSection title={t('directory.faq.title')} items={details.faq} openFirst={false} className="max-w-3xl" />

        {/* ── Before you go (collapsed long-form context) ─────── */}
        <Disclosure
          title={t('directory.club.before_title')}
          summary={t('directory.club.before_summary')}
          icon={<Shield className="h-5 w-5" aria-hidden="true" />}
          className="max-w-3xl"
        >
          <div className="space-y-5 text-[15px] leading-7 text-zinc-400">
            <div>
              <h3 className="text-[15px] font-semibold text-zinc-200">{c.safetyAndLegalContextTitle}</h3>
              <p className="mt-2">{c.safetyAndLegalContextBody}</p>
            </div>
            <p>{c.startSafelyBody}</p>
            <div className="flex flex-wrap gap-2">
              {[
                { href: `/${lang}/safety-kit`, label: c.openSafetyKit },
                { href: `/${lang}/spain/barcelona`, label: c.barcelonaGuide },
                { href: `/${lang}/verification`, label: c.howScmVerifies },
              ].map((item) => (
                <Link key={item.href} href={item.href} className={cn(ds.chip, ds.chipIdle, 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand')}>
                  {item.label}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
            <p className="border-t border-white/[0.08] pt-4">
              {c.requestCorrectionBody}{' '}
              <Link href={`/${lang}/contact?category=listing-correction&club=${club.slug}`} className="font-semibold text-brand hover:underline">
                {c.correctThisListing}
              </Link>
            </p>
            <p className="text-xs text-zinc-400">{statusLine}</p>
          </div>
        </Disclosure>
      </div>
    </main>
  );
}

/** Shared with the SCM Verified profile (VerifiedClubProfileContent) for its collapsed "Before you go" block. */
export { copy as beforeYouGoCopy, resolveLocale as resolveProfileLocale };
