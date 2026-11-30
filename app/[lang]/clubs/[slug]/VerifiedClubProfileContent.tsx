import Image from 'next/image';
import Link from 'next/link';
import {
  CircleCheck,
  Clock,
  DoorClosed,
  FileCheck2,
  Footprints,
  Globe,
  IdCard,
  Landmark,
  LockKeyhole,
  Mail,
  MapPin,
  Navigation,
  Play,
  ScrollText,
  Send,
  TrainFront,
  UserCheck,
  Users,
  CalendarDays,
} from 'lucide-react';
import ClubVideoTour from '@/components/clubs/ClubVideoTour';
import { MembershipButton, MembershipModalHost, MobileMembershipBar } from '@/components/clubs/VerifiedMembership';
import { ClubGallery } from '@/components/directory/ClubGallery';
import { ClubLogo } from '@/components/directory/ClubLogo';
import DirectoryMap from '@/components/directory/DirectoryMap';
import { FaqSection } from '@/components/directory/FaqSection';
import { TagChip } from '@/components/directory/TagIcon';
import type { Club } from '@/lib/types';
import { VERIFICATION_CHECK_KEYS, type VerificationCheckKey } from '@/lib/directory/verified-profile';
import { formatRating, type DirectoryTranslator } from '@/lib/directory/translate';
import { formatDistance, MAX_WALKING_MINUTES } from '@/lib/geo/distance';
import { sanitizePublicLocationText } from '@/lib/public-club-safety';
import { ArrowRight, ChevronDown, Instagram, PhoneIcon, Shield, ShieldCheck, StarIcon, WhatsappLogoIcon } from '@/lib/icons';
import { cn } from '@/lib/utils';
import { beforeYouGoCopy, resolveProfileLocale } from './UnverifiedClubProfileContent';
import { shortVerifiedName, type VerifiedProfileDetails } from './verified-details';

interface VerifiedClubProfileContentProps {
  club: Club;
  lang: string;
  details: VerifiedProfileDetails;
  t: DirectoryTranslator;
  /** Image shown in the membership modal. */
  modalImage: string;
}

const HERO_CTA_ID = 'verified-hero-cta';

const sectionTitle = 'font-serif text-2xl font-bold tracking-tight text-white md:text-[1.75rem]';
const eyebrow = 'text-[11px] font-semibold uppercase tracking-[0.16em] text-brand';
const actionBase =
  'inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base';
const ghostAction = cn(actionBase, 'border border-white/15 bg-white/[0.05] text-white hover:border-brand/50');

const CHECK_ICONS: Record<VerificationCheckKey, React.ReactNode> = {
  registry: <FileCheck2 className="h-4 w-4" />,
  rules: <ScrollText className="h-4 w-4" />,
  premises: <DoorClosed className="h-4 w-4" />,
  onboarding: <UserCheck className="h-4 w-4" />,
};

const ABOUT_VISIBLE_WORDS = 70;
const MAX_CHIPS = 4;
const MAX_NEARBY = 4;
const MAX_LANDMARKS = 2;

function splitAbout(text: string): { lead: string; rest: string | null } {
  const words = text.trim().split(/\s+/);
  if (words.length <= ABOUT_VISIBLE_WORDS + 10) return { lead: text.trim(), rest: null };
  const head = words.slice(0, ABOUT_VISIBLE_WORDS).join(' ');
  const sentenceEnd = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  const cut = sentenceEnd > head.length * 0.45 ? sentenceEnd + 1 : head.length;
  return { lead: text.trim().slice(0, cut).trim(), rest: text.trim().slice(cut).trim() || null };
}

function MetroLine({ line }: { line: string }) {
  return (
    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-md bg-white/10 px-1 text-[11px] font-bold text-white">
      {line}
    </span>
  );
}

function FactTile({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 sm:p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">{icon}</span>
      <div className="min-w-0">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</h3>
        <div className="mt-0.5 text-sm font-medium leading-5 text-white">{children}</div>
      </div>
    </div>
  );
}

/** Large verified seal: brand shield on a glowing ring. */
function VerifiedSeal({ size = 56, label }: { size?: number; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className="relative inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-bg-base shadow-[0_0_0_4px_hsl(var(--brand)/0.15),0_12px_32px_hsl(var(--brand)/0.35)]"
      style={{ width: size, height: size }}
    >
      <ShieldCheck weight="fill" style={{ width: size * 0.55, height: size * 0.55 }} aria-hidden="true" />
    </span>
  );
}

export default function VerifiedClubProfileContent({ club, lang, details, t, modalImage }: VerifiedClubProfileContentProps) {
  const c = beforeYouGoCopy[resolveProfileLocale(lang)];
  const name = club.name;
  const shortName = shortVerifiedName(name);
  const cityName = details.cityName || 'Barcelona';
  const safeNeighborhood = sanitizePublicLocationText(club.neighborhood);
  const verifiedLabel = t('directory.card.verified');
  const rankLabel = details.rank ? t('directory.verified.rank_pick', { rank: details.rank, city: cityName }) : t('directory.ranked.verified_pick');
  const checkedLine = details.checkedDate ? t('directory.verified.checked', { date: details.checkedDate }) : null;
  const acceptsApplications = Boolean(club.allowsPreRegistration);
  const ctaLabel = acceptsApplications ? t('directory.verified.cta') : t('directory.verified.cta_unavailable');
  const todayHours = details.openingHours?.days.find((entry) => entry.day === details.openingHours?.today) ?? null;
  const heroPhoto = details.heroPhoto;
  const galleryStart = heroPhoto ? 1 : 0;
  const photoCount = details.photos.length;
  const member = details.memberDetails;
  const chips = [...details.tags].sort((a, b) => Number(b.kind === 'vibe') - Number(a.kind === 'vibe')).slice(0, MAX_CHIPS);
  const nearby = details.nearby.slice(0, MAX_NEARBY);
  const shownPinIds = new Set([club.id, ...nearby.map((entry) => entry.id)]);
  const mapPins = details.mapPins.filter((pin) => shownPinIds.has(pin.id));
  const landmarks = details.landmarks.slice(0, MAX_LANDMARKS);
  const moreLink = details.exploreLinks[0] ?? null;
  const phoneHref = member?.phone ? `tel:${member.phone.replace(/[^\d+]/g, '')}` : null;

  return (
    <main className="min-h-screen bg-bg-base pb-28 text-white sm:pb-20">
      {/* ── Hero ─────────────────────────────────────────────── */}
      <header className="relative mx-auto max-w-6xl px-4 pt-24 sm:px-6 sm:pt-28 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-zinc-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href={`/${lang}/spain/${details.citySlug}`} className="hover:text-white">
                {cityName}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={`/${lang}/spain/${details.citySlug}/clubs`} className="hover:text-white">
                {t('clubs.title')}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="min-w-0 truncate text-zinc-300">
              {name}
            </li>
          </ol>
        </nav>

        <div className="relative aspect-[16/10] overflow-hidden rounded-[1.75rem] border border-brand/25 bg-bg-surface shadow-[0_30px_80px_-30px_hsl(var(--brand)/0.35)] sm:aspect-[21/8]">
          {heroPhoto ? (
            <Image src={heroPhoto.src} alt={heroPhoto.alt} fill priority sizes="(min-width: 1152px) 1104px, 100vw" className="object-cover" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-bg-base/85 via-bg-base/10 to-bg-base/30" />
          {details.video || photoCount > 1 ? (
            <div className="absolute right-3 top-3 flex gap-2 sm:right-5 sm:top-5">
              {details.video ? (
                <a
                  href="#video-tour"
                  className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3.5 text-xs font-semibold text-white backdrop-blur-md transition hover:border-brand/60"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-brand" aria-hidden="true" />
                  {t('directory.verified.video_cta')}
                </a>
              ) : null}
              {photoCount > 1 ? (
                <a
                  href="#gallery"
                  className="hidden min-h-[2.5rem] items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3.5 text-xs font-semibold text-white backdrop-blur-md transition hover:border-brand/60 min-[420px]:inline-flex"
                >
                  {t('directory.verified.gallery_count', { count: photoCount })}
                </a>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="relative -mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:px-6">
          <div className="relative w-fit">
            <ClubLogo
              name={name}
              logoUrl={details.logoUrl}
              size={112}
              priority
              className="rounded-[1.6rem] shadow-[0_18px_50px_rgba(0,0,0,0.55)] ring-4 ring-bg-base"
            />
            <span className="absolute -bottom-2 -right-2 rounded-full ring-4 ring-bg-base">
              <VerifiedSeal size={36} label={verifiedLabel} />
            </span>
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <p className="flex items-center gap-1.5 text-sm font-medium text-zinc-400">
              <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
              {[safeNeighborhood, cityName].filter(Boolean).join(', ')}
            </p>
            <h1 className="mt-1 font-serif text-[2.1rem] font-bold leading-tight tracking-tight text-white md:text-5xl">{name}</h1>
            {details.tagline ? (
              <p className="mt-2 line-clamp-1 text-base text-zinc-300 md:text-lg" title={details.tagline}>
                {details.tagline}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 sm:px-6">
          <Link
            href={details.rankedPageHref}
            className="inline-flex min-h-[2.25rem] items-center gap-2 rounded-full border border-brand/40 bg-brand/15 px-3.5 text-sm font-semibold text-brand transition hover:bg-brand/25"
          >
            <ShieldCheck weight="fill" className="h-4 w-4" aria-hidden="true" />
            {rankLabel}
          </Link>
        </div>

        {/* Actions: membership request first (verified profiles only), then Instagram, website, directions */}
        <div className="mt-5 flex flex-wrap gap-2 sm:px-6">
          <MembershipButton id={HERO_CTA_ID} disabled={!acceptsApplications} className="w-full sm:w-auto">
            <Send className="h-4 w-4" aria-hidden="true" />
            {ctaLabel}
          </MembershipButton>
          {details.instagram ? (
            <a
              href={details.instagram.url}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className={cn(actionBase, 'bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f77737] text-white shadow-[0_10px_30px_rgba(225,48,108,0.25)] hover:brightness-110')}
            >
              <Instagram className="h-5 w-5" aria-hidden="true" />
              {details.instagram.handle}
            </a>
          ) : null}
          {details.whatsappUrl ? (
            <a href={details.whatsappUrl} target="_blank" rel="nofollow noopener noreferrer" className={ghostAction}>
              <WhatsappLogoIcon className="h-4 w-4 text-[#25d366]" aria-hidden="true" />
              WhatsApp
            </a>
          ) : null}
          {details.websiteUrl ? (
            <a href={details.websiteUrl} target="_blank" rel="nofollow noopener noreferrer" className={ghostAction}>
              <Globe className="h-4 w-4 text-brand" aria-hidden="true" />
              {t('directory.club.website')}
            </a>
          ) : null}
          {details.directionsUrl ? (
            <a href={details.directionsUrl} target="_blank" rel="noopener noreferrer" className={ghostAction}>
              <Navigation className="h-4 w-4 text-brand" aria-hidden="true" />
              {t('directory.club.directions')}
            </a>
          ) : null}
        </div>
        <p className="mt-3 max-w-xl text-xs leading-5 text-zinc-500 sm:px-6">{t('directory.verified.disclaimer')}</p>
      </header>

      <div className="mx-auto max-w-6xl space-y-14 px-4 pt-10 sm:px-6 lg:px-8">
        {/* ── Featured: video tour + SCM Verified panel ───────── */}
        <div className={cn('grid grid-cols-1 gap-6 lg:gap-8', details.video && 'lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]')}>
          {details.video ? (
            <section id="video-tour" aria-labelledby="video-heading" className="min-w-0 scroll-mt-28">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <p className={eyebrow}>{t('directory.verified.video_eyebrow')}</p>
                  <h2 id="video-heading" className={cn(sectionTitle, 'mt-1')}>
                    {t('directory.verified.video_title', { name: shortName })}
                  </h2>
                </div>
              </div>
              <ClubVideoTour
                video={details.video}
                clubName={name}
                showHeading={false}
                frameClassName="mx-auto aspect-[4/5] w-full max-w-[30rem] lg:max-w-none"
              />
            </section>
          ) : null}

          <section
            aria-labelledby="verified-heading"
            className="relative flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-brand/30 bg-gradient-to-br from-brand/[0.14] via-white/[0.03] to-transparent p-5 sm:p-7"
          >
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/10 blur-3xl" />
            <div className="relative flex items-center gap-4">
              <VerifiedSeal size={60} label={verifiedLabel} />
              <div className="min-w-0">
                <h2 id="verified-heading" className="font-serif text-2xl font-bold tracking-tight text-white md:text-[1.75rem]">
                  {verifiedLabel}
                </h2>
                {checkedLine ? (
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-zinc-400">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {checkedLine}
                  </p>
                ) : null}
              </div>
            </div>

            <p className="relative mt-5 text-sm leading-6 text-zinc-300">{t('directory.verified.panel_lead', { name: shortName })}</p>
            <ul className="relative mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {VERIFICATION_CHECK_KEYS.map((key) => (
                <li key={key} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-bg-base/40 p-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">{CHECK_ICONS[key]}</span>
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-white">
                      {t(`directory.verified.check_${key}_title`)}
                      <CircleCheck className="h-4 w-4 shrink-0 text-brand" aria-label={t('directory.verified.check_passed')} />
                    </h3>
                    <p className="mt-0.5 text-xs leading-5 text-zinc-400">{t(`directory.verified.check_${key}_body`)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="relative mt-4 text-xs leading-5 text-zinc-500">
              {t('directory.verified.panel_note')}{' '}
              <Link href={details.verificationHref} className="font-semibold text-brand hover:underline">
                {t('directory.verified.panel_link')}
              </Link>
            </p>

          </section>
        </div>

        {/* ── Chips + quick facts ─────────────────────────────── */}
        <section aria-labelledby="facts-heading" className="space-y-4">
          <h2 id="facts-heading" className="sr-only">
            {t('directory.facts.title')}
          </h2>
          {chips.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {chips.map((tag) => (
                <li key={`${tag.kind}-${tag.key}`}>
                  <TagChip tag={tag} />
                </li>
              ))}
            </ul>
          ) : null}

          <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 lg:grid-cols-4">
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
                details.areaLabel || cityName
              )}
            </FactTile>

            <FactTile icon={<Clock className="h-4 w-4" />} label={t('directory.club.hours_title')}>
              {details.openingHours ? (
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 [&::-webkit-details-marker]:hidden">
                    <span>
                      {details.openingHours.everyDay
                        ? t('directory.verified.hours_every_day', { hours: details.openingHours.everyDay })
                        : `${t('directory.club.hours_today')} · ${todayHours?.hours ?? t('directory.club.hours_closed')}`}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <dl className="mt-2 space-y-0.5 text-xs">
                    {details.openingHours.days.map((entry) => (
                      <div
                        key={entry.day}
                        className={cn('flex justify-between gap-3', entry.day === details.openingHours?.today ? 'text-white' : 'text-zinc-400')}
                      >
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

            {details.foundedYear || details.capacity ? (
              <FactTile icon={<Users className="h-4 w-4" />} label={t('directory.verified.club_label')}>
                {details.foundedYear ? t('directory.verified.founded_value', { year: details.foundedYear }) : null}
                {details.capacity ? (
                  <span className={cn('block', details.foundedYear && 'text-xs font-normal text-zinc-400')}>
                    {t('directory.verified.capacity_value', { count: details.capacity })}
                  </span>
                ) : null}
              </FactTile>
            ) : details.languages.length > 0 ? (
              <FactTile icon={<Globe className="h-4 w-4" />} label={t('directory.facts.languages')}>
                {details.languages.join(', ')}
              </FactTile>
            ) : null}

            <FactTile icon={<IdCard className="h-4 w-4" />} label={t('directory.facts.min_age')}>
              {t('directory.verified.entry_value', { age: details.minAge })}
            </FactTile>
          </div>
        </section>

        {/* ── Full gallery (mosaic + lightbox, swipe on mobile) ── */}
        {photoCount > galleryStart ? (
          <section id="gallery" aria-labelledby="gallery-heading" className="scroll-mt-28">
            <div className="mb-4 flex items-end justify-between gap-3">
              <h2 id="gallery-heading" className={sectionTitle}>
                {t('directory.verified.gallery_title', { name: shortName })}
              </h2>
            </div>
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

        {/* ── About + how to join | contact + members-only ────── */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
          <div className="min-w-0 space-y-10">
            {details.about ? (
              <section aria-labelledby="about-heading">
                <h2 id="about-heading" className={sectionTitle}>
                  {t('directory.about.title', { name: shortName })}
                </h2>
                {(() => {
                  const { lead, rest } = splitAbout(details.about);
                  return (
                    <>
                      <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-7 text-zinc-300">{lead}</p>
                      {rest ? (
                        <details className="group mt-2 max-w-2xl">
                          <summary className="inline-flex min-h-[2.5rem] cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-brand [&::-webkit-details-marker]:hidden">
                            {t('directory.club.read_more')}
                            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
                          </summary>
                          <p className="mt-1 whitespace-pre-line text-base leading-7 text-zinc-300">{rest}</p>
                        </details>
                      ) : null}
                    </>
                  );
                })()}
              </section>
            ) : null}

            <section aria-labelledby="join-heading">
              <h2 id="join-heading" className={sectionTitle}>
                {t('directory.club.join_title', { name: shortName })}
              </h2>
              <ol className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { icon: <Send className="h-5 w-5" />, title: t('directory.verified.join_step1_title'), body: t('directory.verified.join_step1_body') },
                  { icon: <IdCard className="h-5 w-5" />, title: t('directory.club.join_step2_title'), body: t('directory.club.join_step2_body', { age: details.minAge }) },
                  { icon: <UserCheck className="h-5 w-5" />, title: t('directory.verified.join_step3_title'), body: t('directory.verified.join_step3_body') },
                ].map((step, index) => (
                  <li key={step.title} className="relative flex gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:block">
                    <span className="absolute right-4 top-4 font-serif text-2xl font-bold text-white/10" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">{step.icon}</span>
                    <div className="min-w-0 pr-6 sm:pr-0">
                      <h3 className="text-sm font-semibold text-white sm:mt-3">{step.title}</h3>
                      <p className="mt-1 text-sm leading-5 text-zinc-400">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              {details.guideHref ? (
                <Link href={details.guideHref} className="mt-4 inline-flex min-h-[2.5rem] items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                  {t('seo.club.guide_link')}
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              ) : null}
            </section>
          </div>

          <aside className="min-w-0 space-y-4 self-start lg:sticky lg:top-28">
            {/* Members-only (gated) details */}
            <section aria-labelledby="members-heading" className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 id="members-heading" className="text-base font-semibold text-white">
                    {t('directory.verified.members_title')}
                  </h2>
                  {member ? <p className="text-xs font-semibold text-brand">{t('directory.verified.members_unlocked')}</p> : null}
                </div>
              </div>
              {member ? (
                <dl className="mt-4 space-y-2.5 text-sm">
                  {member.address ? (
                    <div className="flex items-start gap-2.5">
                      <dt className="sr-only">{t('directory.facts.address')}</dt>
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      <dd className="text-zinc-200">{member.address}</dd>
                    </div>
                  ) : null}
                  {member.phone && phoneHref ? (
                    <div className="flex items-start gap-2.5">
                      <dt className="sr-only">{t('directory.facts.phone')}</dt>
                      <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      <dd>
                        <a href={phoneHref} className="text-zinc-200 hover:text-brand">
                          {member.phone}
                        </a>
                      </dd>
                    </div>
                  ) : null}
                  {member.email ? (
                    <div className="flex items-start gap-2.5">
                      <dt className="sr-only">{t('directory.verified.members_email')}</dt>
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      <dd className="min-w-0 break-all">
                        <a href={`mailto:${member.email}`} className="text-zinc-200 hover:text-brand">
                          {member.email}
                        </a>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : (
                <>
                  <p className="mt-3 text-sm leading-6 text-zinc-400">{t('directory.verified.members_body')}</p>
                  <MembershipButton disabled={!acceptsApplications} className="mt-4 w-full border border-brand/40 bg-brand/10 text-white shadow-none hover:bg-brand/20">
                    {ctaLabel}
                  </MembershipButton>
                </>
              )}
            </section>

          </aside>
        </div>

        {/* ── Location: address, map, two landmarks ───────────── */}
        <section aria-labelledby="location-heading">
          <h2 id="location-heading" className={sectionTitle}>
            {t('directory.club.location_title')}
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-300">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              {member?.address ?? [details.areaLabel, cityName].filter(Boolean).join(', ')}
            </span>
            {!member ? (
              <span className="inline-flex items-center gap-2 text-zinc-500">
                <LockKeyhole className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t('directory.verified.address_locked')}
              </span>
            ) : null}
          </div>

          {mapPins.length > 0 ? (
            <DirectoryMap
              pins={mapPins}
              focusClubId={club.id}
              className="mt-5 min-h-[300px] rounded-[1.5rem] sm:min-h-[400px]"
              mapClassName="min-h-[300px] sm:min-h-[400px]"
            />
          ) : null}

          {landmarks.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label={t('directory.landmarks.title')}>
              {landmarks.map((landmark) => (
                <li
                  key={landmark.id}
                  className="inline-flex min-h-[2.25rem] items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 text-sm text-zinc-300"
                >
                  <Landmark className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  <span className="font-medium text-white">{landmark.name}</span>
                  <span className="text-zinc-500">
                    {landmark.walkingMinutes <= MAX_WALKING_MINUTES
                      ? t('directory.walk_minutes', { minutes: landmark.walkingMinutes })
                      : formatDistance(landmark.distanceMeters, lang)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* ── Nearby clubs: four cards + one way to see more ──── */}
        {nearby.length > 0 ? (
          <section aria-labelledby="nearby-heading">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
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
            <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {nearby.map((nearbyClub) => (
                <li key={nearbyClub.id} className="min-w-0">
                  <Link
                    href={`/${lang}/clubs/${nearbyClub.slug}`}
                    className="group flex min-h-[4.5rem] items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition-colors hover:border-brand/40 hover:bg-white/[0.06]"
                  >
                    <ClubLogo name={nearbyClub.name} logoUrl={nearbyClub.logoUrl} size={56} className="rounded-xl" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-white group-hover:text-brand">{nearbyClub.name}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400">
                        <Footprints className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                        {nearbyClub.walkingMinutes <= MAX_WALKING_MINUTES
                          ? `${t('directory.walk_minutes', { minutes: nearbyClub.walkingMinutes })} · ${formatDistance(nearbyClub.distanceMeters, lang)}`
                          : formatDistance(nearbyClub.distanceMeters, lang)}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                        {nearbyClub.scmRank ? <span className="rounded-full bg-brand/15 px-2 py-0.5 text-brand">#{nearbyClub.scmRank}</span> : null}
                        {nearbyClub.googleRating ? (
                          <span className="inline-flex items-center gap-1 text-zinc-300">
                            <StarIcon weight="fill" className="h-3 w-3 text-amber-300" aria-hidden="true" />
                            {formatRating(nearbyClub.googleRating, lang)}
                          </span>
                        ) : null}
                        {sanitizePublicLocationText(nearbyClub.neighborhood) ? (
                          <span className="truncate font-normal text-zinc-500">{sanitizePublicLocationText(nearbyClub.neighborhood)}</span>
                        ) : null}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 group-hover:text-brand" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* ── FAQ (collapsed; matches FAQPage JSON-LD) ─────────── */}
        <FaqSection title={t('directory.faq.title')} items={details.faq} openFirst={false} className="max-w-3xl" />

        {/* ── Before you go (collapsed long-form context) ─────── */}
        <details className="group max-w-3xl rounded-[1.5rem] border border-white/10 bg-white/[0.02]">
          <summary className="flex min-h-[3.5rem] cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden md:px-6">
            <span className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-brand" aria-hidden="true" />
              <span>
                <span className="block text-base font-semibold text-white">{t('directory.club.before_title')}</span>
                <span className="block text-xs text-zinc-500">{t('directory.club.before_summary')}</span>
              </span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-brand transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="space-y-5 border-t border-white/10 px-5 pb-6 pt-5 text-sm leading-6 text-zinc-400 md:px-6">
            <div>
              <h2 className="text-sm font-semibold text-zinc-200">{c.safetyAndLegalContextTitle}</h2>
              <p className="mt-2">{c.safetyAndLegalContextBody}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { href: `/${lang}/safety-kit`, label: c.openSafetyKit },
                { href: `/${lang}/spain/barcelona`, label: c.barcelonaGuide },
                { href: details.verificationHref, label: c.howScmVerifies },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-full border border-white/12 px-4 text-sm font-medium text-zinc-200 transition hover:border-brand/50 hover:text-white"
                >
                  {item.label}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
            <p className="border-t border-white/10 pt-4">
              {c.requestCorrectionBody}{' '}
              <Link href={`/${lang}/contact?category=listing-correction&club=${club.slug}`} className="font-semibold text-brand hover:underline">
                {c.correctThisListing}
              </Link>
            </p>
            <p className="text-xs text-zinc-500">{[verifiedLabel, checkedLine].filter(Boolean).join(' · ')}</p>
          </div>
        </details>
      </div>

      <MembershipModalHost club={club} clubImage={modalImage} />
      <MobileMembershipBar
        watchId={HERO_CTA_ID}
        title={shortName}
        subtitle={rankLabel}
        label={t('directory.verified.bar_cta')}
        disabled={!acceptsApplications}
      />
    </main>
  );
}
