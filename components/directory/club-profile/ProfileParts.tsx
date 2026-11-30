import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Footprints, Globe, Landmark, MapPin, Navigation, TrainFront } from 'lucide-react';
import { ScoreRing } from '@/components/directory/card-parts';
import { ClubLogo } from '@/components/directory/ClubLogo';
import { Disclosure, VerifiedSeal } from '@/components/directory/ui';
import SnapRail from '@/components/home/SnapRail';
import type { GeoCoordinate } from '@/lib/club-map';
import type { NearestMetro } from '@/lib/directory/directory-data';
import type { NearbyClubCard } from '@/lib/directory/nearby-photos';
import type { WeekDay } from '@/lib/directory/opening-hours';
import { formatRating, type DirectoryTranslator } from '@/lib/directory/translate';
import { formatDistance, MAX_WALKING_MINUTES } from '@/lib/geo/distance';
import type { NearbyLandmark } from '@/lib/geo/barcelona-landmarks';
import { sanitizePublicLocationText } from '@/lib/public-club-safety';
import { ChevronDown, Instagram, PhoneIcon, Shield, StarIcon } from '@/lib/icons';
import { cn } from '@/lib/utils';
import { ClubMapSnippet } from './ClubMapSnippet';

/**
 * Server-rendered building blocks shared by the public-listing and SCM Verified club profiles,
 * in the homepage's visual language (cinematic photo, serif display, teal accent, snap rails).
 */

export const profileFocus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base';
export const profileSectionTitle = 'font-serif text-[1.75rem] font-bold leading-[1.05] tracking-[-0.015em] text-white sm:text-[2.25rem]';
const glass = 'border border-white/15 bg-black/50 backdrop-blur-md';

export const walkLabel = (t: DirectoryTranslator, minutes: number, meters: number, lang: string) =>
  minutes <= MAX_WALKING_MINUTES ? t('directory.walk_minutes', { minutes }) : formatDistance(meters, lang);

/* ------------------------------------------------------------------------------------------------
 * Hero
 * ---------------------------------------------------------------------------------------------- */

/** Logo + H1 + one meta line + one tagline line, laid over the hero. */
export function CoverIdentity({
  name,
  logoUrl,
  area,
  rating,
  tagline,
  logoSize = 'md',
}: {
  name: string;
  logoUrl: string | null;
  area: string | null;
  rating?: { value: string; count: string | null; label: string } | null;
  tagline?: string | null;
  logoSize?: 'md' | 'lg';
}) {
  const long = name.length > 24;
  return (
    <div className="max-w-3xl">
      <ClubLogo
        name={name}
        logoUrl={logoUrl}
        size={logoSize === 'lg' ? 104 : 72}
        priority
        className="rounded-2xl shadow-[0_18px_50px_rgba(0,0,0,0.6)] ring-2 ring-white/15"
      />
      <h1
        className={cn(
          'mt-4 font-serif font-black leading-[0.98] tracking-[-0.02em] text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.45)] [overflow-wrap:anywhere]',
          long ? 'text-[2rem] sm:text-[2.75rem] lg:text-[3.25rem]' : 'text-[2.5rem] sm:text-[3.5rem] lg:text-[4.25rem]'
        )}
      >
        {name}
      </h1>
      {area || rating ? (
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] font-medium text-zinc-200 sm:text-[15px]">
          {area ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              {area}
            </span>
          ) : null}
          {rating ? (
            <span className="inline-flex items-center gap-1.5 tabular-nums" title={rating.label}>
              <StarIcon weight="fill" className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span className="sr-only">{rating.label}</span>
              <span aria-hidden="true" className="font-semibold text-white">
                {rating.value}
              </span>
              {rating.count ? (
                <span aria-hidden="true" className="text-zinc-400">
                  ({rating.count})
                </span>
              ) : null}
            </span>
          ) : null}
        </p>
      ) : null}
      {tagline ? (
        <p className="mt-2 line-clamp-2 max-w-xl text-[15px] leading-6 text-zinc-300 sm:line-clamp-1 sm:text-base" title={tagline}>
          {tagline}
        </p>
      ) : null}
    </div>
  );
}

/** Glass pill on the hero: SCM Score ring + city rank, links to the ranking. */
export function ScorePill({ score, rankLabel, scoreLabel, href }: { score: number; rankLabel: string; scoreLabel: string; href: string }) {
  return (
    <Link
      href={href}
      className={cn('inline-flex h-12 items-center gap-2.5 rounded-full py-1 pl-1 pr-4 text-sm font-semibold text-white transition-colors hover:border-brand/60', glass, profileFocus)}
    >
      <ScoreRing score={score} size={40} label={scoreLabel} />
      {rankLabel}
    </Link>
  );
}

/** Hero for clubs without vetted photos: logo-led, on a quiet map of the club's streets. */
export function LogoCover({
  idPrefix,
  center,
  dots,
  overlay,
  topLeft,
  topRight,
}: {
  idPrefix: string;
  center: GeoCoordinate | null;
  dots: GeoCoordinate[];
  overlay: ReactNode;
  topLeft?: ReactNode;
  topRight?: ReactNode;
}) {
  return (
    <div className="relative -mx-4 h-[30rem] overflow-hidden bg-[#060b12] sm:mx-0 sm:h-[28rem] sm:rounded-[1.75rem] sm:border sm:border-white/[0.08] lg:h-[30rem]">
      {center ? <ClubMapSnippet idPrefix={idPrefix} center={center} dots={dots} variant="backdrop" className="opacity-90" /> : null}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_42%,transparent_0%,rgba(6,10,16,0.55)_70%),linear-gradient(0deg,rgba(6,10,16,0.97)_0%,rgba(6,10,16,0.75)_34%,rgba(6,10,16,0)_68%)]"
      />
      {topLeft ? <div className="absolute left-4 top-4 sm:left-5 sm:top-5">{topLeft}</div> : null}
      {topRight ? <div className="absolute right-4 top-4 sm:right-5 sm:top-5">{topRight}</div> : null}
      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 lg:p-8">{overlay}</div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * At a glance
 * ---------------------------------------------------------------------------------------------- */

export function MetroLine({ line }: { line: string }) {
  return (
    <span className="inline-flex h-5 min-w-[1.375rem] items-center justify-center rounded-md bg-white/[0.12] px-1 text-[11px] font-bold text-white">
      {line}
    </span>
  );
}

export function GlanceTile({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#09111a] p-4">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/10 text-brand [&>svg]:h-[1.125rem] [&>svg]:w-[1.125rem]">{icon}</span>
      <h3 className="mt-3 text-[13px] font-medium leading-5 text-zinc-400">{label}</h3>
      <div className="mt-0.5 text-[15px] font-semibold leading-6 text-white">{children}</div>
    </div>
  );
}

export function GlanceGrid({ children, count }: { children: ReactNode; count: number }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-2 sm:gap-3 [&>*:last-child:nth-child(odd)]:col-span-2',
        count >= 4 ? 'sm:grid-cols-4' : count === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
        'sm:[&>*:last-child:nth-child(odd)]:col-span-1'
      )}
    >
      {children}
    </div>
  );
}

export interface OpeningHoursView {
  today: WeekDay;
  days: Array<{ day: WeekDay; label: string; hours: string | null }>;
}

/** Today's hours; the week folds out underneath. */
export function HoursValue({ hours, summary, t }: { hours: OpeningHoursView; summary?: string | null; t: DirectoryTranslator }) {
  const today = hours.days.find((entry) => entry.day === hours.today) ?? null;
  return (
    <details className="group">
      <summary className="-my-1 flex min-h-[2rem] cursor-pointer list-none items-center gap-1.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
        <span className="tabular-nums">{summary ?? today?.hours ?? t('directory.club.hours_closed')}</span>
        <ChevronDown className="h-3.5 w-3.5 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <dl className="mt-2 space-y-0.5 text-[13px] font-normal">
        {hours.days.map((entry) => (
          <div key={entry.day} className={cn('flex justify-between gap-3', entry.day === hours.today ? 'text-white' : 'text-zinc-400')}>
            <dt>{entry.label}</dt>
            <dd className="tabular-nums">{entry.hours ?? t('directory.club.hours_closed')}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

const ABOUT_VISIBLE_WORDS = 70;

/** Splits copy into a visible lead (≤ 70 words, ends on a sentence when possible) and the rest. */
function splitAbout(text: string): { lead: string; rest: string | null } {
  const words = text.trim().split(/\s+/);
  if (words.length <= ABOUT_VISIBLE_WORDS + 10) return { lead: text.trim(), rest: null };
  const head = words.slice(0, ABOUT_VISIBLE_WORDS).join(' ');
  const sentenceEnd = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  const cut = sentenceEnd > head.length * 0.45 ? sentenceEnd + 1 : head.length;
  return { lead: text.trim().slice(0, cut).trim(), rest: text.trim().slice(cut).trim() || null };
}

export function AboutSection({ title, text, t, children }: { title: string; text: string; t: DirectoryTranslator; children?: ReactNode }) {
  const { lead, rest } = splitAbout(text);
  return (
    <section aria-labelledby="about-heading">
      <h2 id="about-heading" className={profileSectionTitle}>
        {title}
      </h2>
      <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-7 text-zinc-300 sm:text-[17px] sm:leading-8">{lead}</p>
      {rest ? (
        <details className="group mt-1 max-w-2xl">
          <summary className="inline-flex min-h-[2.75rem] cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-brand [&::-webkit-details-marker]:hidden">
            {t('directory.club.read_more')}
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="mt-1 whitespace-pre-line text-base leading-7 text-zinc-300">{rest}</p>
        </details>
      ) : null}
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Actions
 * ---------------------------------------------------------------------------------------------- */

export interface ProfileActions {
  instagram: { handle: string; url: string } | null;
  websiteUrl: string | null;
  directionsUrl: string | null;
}

const actionBase = cn('inline-flex h-12 min-w-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors', profileFocus);
export const actionPrimary = cn(actionBase, 'bg-brand text-black hover:bg-brand-light');
export const actionGhost = cn(actionBase, 'border border-white/[0.14] bg-white/[0.04] text-white hover:border-white/30 hover:bg-white/[0.08]');

/** Desktop action stack (aside): Instagram first (how clubs answer), then website + directions. */
export function ActionStack({ actions, t, className }: { actions: ProfileActions; t: DirectoryTranslator; className?: string }) {
  const { instagram, websiteUrl, directionsUrl } = actions;
  if (!instagram && !websiteUrl && !directionsUrl) return null;
  return (
    <div className={cn('grid grid-cols-2 gap-2', className)}>
      {instagram ? (
        <a href={instagram.url} target="_blank" rel="nofollow noopener noreferrer" className={cn(actionPrimary, 'col-span-2')}>
          <Instagram className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="truncate">{instagram.handle}</span>
        </a>
      ) : null}
      {websiteUrl ? (
        <a href={websiteUrl} target="_blank" rel="nofollow noopener noreferrer" className={cn(actionGhost, !directionsUrl && 'col-span-2')}>
          <Globe className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          {t('directory.club.website')}
        </a>
      ) : null}
      {directionsUrl ? (
        <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className={cn(actionGhost, !websiteUrl && 'col-span-2')}>
          <Navigation className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          {t('directory.club.directions')}
        </a>
      ) : null}
    </div>
  );
}

/** Phones: the same three actions pinned to the bottom of the screen. */
export function MobileActionBar({ actions, t }: { actions: ProfileActions; t: DirectoryTranslator }) {
  const { instagram, websiteUrl, directionsUrl } = actions;
  if (!instagram && !websiteUrl && !directionsUrl) return null;
  const iconButton = cn(
    'inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.06] px-4 text-sm font-semibold text-white',
    profileFocus
  );
  return (
    <nav
      aria-label={t('directory.club.actions_label')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#060a10]/90 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto flex max-w-xl items-center gap-2">
        {instagram ? (
          <a href={instagram.url} target="_blank" rel="nofollow noopener noreferrer" className={cn(actionPrimary, 'flex-1')}>
            <Instagram className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">{instagram.handle}</span>
          </a>
        ) : null}
        {directionsUrl ? (
          <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className={cn(iconButton, !instagram && 'flex-1')}>
            <Navigation className="h-4 w-4 text-brand" aria-hidden="true" />
            {t('directory.club.directions')}
          </a>
        ) : null}
        {websiteUrl ? (
          <a
            href={websiteUrl}
            target="_blank"
            rel="nofollow noopener noreferrer"
            aria-label={t('directory.club.website')}
            className={cn(iconButton, 'w-12 px-0', !instagram && !directionsUrl && 'flex-1 px-4')}
          >
            <Globe className="h-5 w-5 text-brand" aria-hidden="true" />
            {!instagram && !directionsUrl ? t('directory.club.website') : null}
          </a>
        ) : null}
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Getting there
 * ---------------------------------------------------------------------------------------------- */

export function GettingThere({
  name,
  lang,
  t,
  center,
  logoUrl,
  landmarks,
  dots,
  metro,
  address,
  addressNote,
  phone,
  directionsUrl,
}: {
  name: string;
  lang: string;
  t: DirectoryTranslator;
  center: GeoCoordinate | null;
  logoUrl: string | null;
  landmarks: NearbyLandmark[];
  dots: GeoCoordinate[];
  metro: NearestMetro | null;
  address: string;
  /** e.g. "Exact address shared after approval" (verified profile). */
  addressNote?: ReactNode;
  phone?: { label: string; href: string } | null;
  directionsUrl: string | null;
}) {
  const shown = landmarks.slice(0, 2);
  const map = center ? (
    <ClubMapSnippet
      idPrefix="getting-there"
      variant="card"
      center={center}
      dots={dots}
      landmarks={shown.map((landmark) => ({
        id: landmark.id,
        name: landmark.name,
        point: landmark.point,
        walkLabel: walkLabel(t, landmark.walkingMinutes, landmark.distanceMeters, lang),
      }))}
      ringLabel={t('directory.walk_minutes', { minutes: 10 })}
      pin={<ClubLogo name={name} logoUrl={logoUrl} size={44} className="rounded-xl ring-2 ring-brand" />}
    />
  ) : null;

  return (
    <section aria-labelledby="getting-there-heading">
      <h2 id="getting-there-heading" className={profileSectionTitle}>
        {t('directory.club.getting_there', { name })}
      </h2>
      <div className={cn('mt-5 overflow-hidden rounded-[1.75rem] border border-white/[0.08] bg-[#09111a]', map && 'md:grid md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]')}>
        {map ? (
          directionsUrl ? (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={-1}
              aria-hidden="true"
              className="group relative block border-b border-white/[0.06] md:border-b-0 md:border-r"
            >
              {map}
              <span className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-black shadow-[0_10px_30px_rgba(0,0,0,0.5)] transition-colors group-hover:bg-brand-light">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </a>
          ) : (
            <div className="relative border-b border-white/[0.06] md:border-b-0 md:border-r">{map}</div>
          )
        ) : null}

        <div className="flex flex-col p-5 sm:p-6">
          <p className="flex items-start gap-3 text-[15px] font-medium leading-6 text-white">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
            <span className="min-w-0">
              {address}
              {addressNote ? <span className="mt-0.5 block text-[13px] font-normal text-zinc-400">{addressNote}</span> : null}
            </span>
          </p>
          <ul className="mt-4 space-y-3 border-t border-white/[0.06] pt-4 text-[15px] leading-6">
            {metro ? (
              <li className="flex items-center gap-3">
                <TrainFront className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                <span className="sr-only">{t('directory.club.metro')}:</span>
                <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-white">
                  {metro.station}
                  {metro.lines.map((line) => (
                    <MetroLine key={line} line={line} />
                  ))}
                </span>
              </li>
            ) : null}
            {shown.map((landmark) => (
              <li key={landmark.id} className="flex items-center gap-3">
                <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center">
                  <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-[hsl(38_85%_58%)]" />
                </span>
                <span className="min-w-0 flex-1 truncate text-zinc-200">{landmark.name}</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[13px] tabular-nums text-zinc-400">
                  <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
                  {walkLabel(t, landmark.walkingMinutes, landmark.distanceMeters, lang)}
                </span>
              </li>
            ))}
            {phone ? (
              <li>
                <a href={phone.href} className="inline-flex min-h-[2.5rem] items-center gap-3 text-zinc-200 hover:text-brand">
                  <PhoneIcon className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                  {phone.label}
                </a>
              </li>
            ) : null}
          </ul>
          {directionsUrl ? (
            <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className={cn(actionGhost, 'mt-5 w-full md:mt-auto')}>
              <Navigation className="h-4 w-4 text-brand" aria-hidden="true" />
              {t('directory.club.open_maps')}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Nearby clubs + explore the area
 * ---------------------------------------------------------------------------------------------- */

function NearbyCard({ club, lang, t }: { club: NearbyClubCard; lang: string; t: DirectoryTranslator }) {
  const verified = club.isVerified || club.verificationStatus === 'SCM_VERIFIED';
  const area = sanitizePublicLocationText(club.neighborhood);
  return (
    <Link href={`/${lang}/clubs/${club.slug}`} className={cn('group relative block overflow-hidden rounded-3xl border border-white/[0.06] bg-[#0b121b]', profileFocus)}>
      <span className="relative block aspect-[4/5] w-full">
        {club.photo ? (
          <Image
            src={club.photo}
            alt=""
            fill
            loading="lazy"
            sizes="(min-width: 640px) 15rem, 68vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05] motion-reduce:transition-none"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_40%,hsl(var(--brand)/0.16),transparent_65%)]">
            <ClubLogo name={club.name} logoUrl={club.logoUrl} size={104} className="rounded-3xl" />
          </span>
        )}
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgba(6,10,16,0.97)_0%,rgba(6,10,16,0.55)_36%,rgba(6,10,16,0)_60%)]" />
      </span>
      <span className={cn('absolute left-3 top-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-white', glass)}>
        <Footprints className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
        {walkLabel(t, club.walkingMinutes, club.distanceMeters, lang)}
      </span>
      {verified ? (
        <span className="absolute right-3 top-3">
          <VerifiedSeal label={t('directory.card.verified')} size={36} />
        </span>
      ) : typeof club.scmScore === 'number' ? (
        <span className="absolute right-3 top-3 rounded-full bg-[#060a10]/70 p-0.5 backdrop-blur-md">
          <ScoreRing score={club.scmScore} size={38} label={t('directory.card.score_aria', { score: club.scmScore })} />
        </span>
      ) : null}
      <span className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-4">
        <ClubLogo name={club.name} logoUrl={club.logoUrl} size={40} className="rounded-lg" />
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold leading-5 text-white">{club.name}</span>
          <span className="mt-0.5 flex items-center gap-2 text-[13px] leading-5 text-zinc-400">
            {club.scmRank ? <span className="font-semibold text-zinc-200">#{club.scmRank}</span> : null}
            {club.googleRating ? (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <StarIcon weight="fill" className="h-3 w-3 text-amber-300" aria-hidden="true" />
                {formatRating(club.googleRating, lang)}
              </span>
            ) : null}
            {area ? <span className="truncate">{area}</span> : null}
          </span>
        </span>
      </span>
    </Link>
  );
}

export function NearbyClubsRail({ clubs, name, lang, t }: { clubs: NearbyClubCard[]; name: string; lang: string; t: DirectoryTranslator }) {
  if (clubs.length === 0) return null;
  const title = t('directory.club.nearby_title', { name });
  return (
    <section aria-labelledby="nearby-heading">
      <h2 id="nearby-heading" className={cn(profileSectionTitle, 'mb-5')}>
        {title}
      </h2>
      <SnapRail
        labels={{ previous: t('home.directory.previous'), next: t('home.directory.next'), region: title }}
        listClassName="-mx-4 gap-3 px-4 pb-2 scroll-px-4 sm:mx-0 sm:gap-4 sm:px-0 sm:scroll-px-0"
      >
        {clubs.map((club) => (
          <li key={club.id} className="w-[68%] max-w-[17rem] shrink-0 snap-start sm:w-[15rem]">
            <NearbyCard club={club} lang={lang} t={t} />
          </li>
        ))}
      </SnapRail>
    </section>
  );
}

/** One elegant way onward: the club's area hub + its nearest landmark hub. */
export function ExploreArea({
  links,
  t,
  footnote,
}: {
  links: Array<{ href: string; label: string; kind: 'area' | 'landmark' }>;
  t: DirectoryTranslator;
  footnote?: ReactNode;
}) {
  if (links.length === 0 && !footnote) return null;
  return (
    <section aria-labelledby="explore-heading">
      <h2 id="explore-heading" className={profileSectionTitle}>
        {t('directory.club.explore_title')}
      </h2>
      {links.length > 0 ? (
        <ul className={cn('mt-5 grid gap-3', links.length > 1 && 'sm:grid-cols-2')}>
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={cn(
                  'group flex min-h-[5.5rem] items-center gap-4 rounded-3xl border border-white/[0.08] bg-[#09111a] p-5 transition-colors hover:border-brand/40',
                  profileFocus
                )}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                  {link.kind === 'area' ? <MapPin className="h-5 w-5" aria-hidden="true" /> : <Landmark className="h-5 w-5" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1 font-serif text-[1.25rem] font-bold leading-6 text-white sm:text-[1.375rem]">{link.label}</span>
                <ArrowRight className="h-5 w-5 shrink-0 text-zinc-500 transition-all group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {footnote ? <p className="mt-4 text-[13px] leading-5 text-zinc-400">{footnote}</p> : null}
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Before you go (collapsed long-form context)
 * ---------------------------------------------------------------------------------------------- */

export interface BeforeYouGoCopy {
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

export function BeforeYouGo({
  copy,
  t,
  links,
  correctionHref,
  statusLine,
}: {
  copy: BeforeYouGoCopy;
  t: DirectoryTranslator;
  links: Array<{ href: string; label: string }>;
  correctionHref: string;
  statusLine: string;
}) {
  return (
    <Disclosure
      title={t('directory.club.before_title')}
      summary={t('directory.club.before_summary')}
      icon={<Shield className="h-5 w-5" aria-hidden="true" />}
    >
      <div className="space-y-5 text-[15px] leading-7 text-zinc-400">
        <div>
          <h3 className="text-[15px] font-semibold text-zinc-200">{copy.safetyAndLegalContextTitle}</h3>
          <p className="mt-2">{copy.safetyAndLegalContextBody}</p>
        </div>
        <p>{copy.startSafelyBody}</p>
        <div className="flex flex-wrap gap-2">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-full border border-white/[0.12] px-4 text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white',
                profileFocus
              )}
            >
              {item.label}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ))}
        </div>
        <p className="border-t border-white/[0.08] pt-4">
          {copy.requestCorrectionBody}{' '}
          <Link href={correctionHref} className="font-semibold text-brand hover:underline">
            {copy.correctThisListing}
          </Link>
        </p>
        <p className="text-xs text-zinc-400">{statusLine}</p>
      </div>
    </Disclosure>
  );
}
