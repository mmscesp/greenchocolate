import Link from 'next/link';
import {
  CalendarDays,
  CircleCheck,
  Clock,
  DoorClosed,
  FileCheck2,
  Globe,
  IdCard,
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
} from 'lucide-react';
import ClubVideoTour from '@/components/clubs/ClubVideoTour';
import { MembershipButton, MembershipModalHost, MobileMembershipBar } from '@/components/clubs/VerifiedMembership';
import ClubCover from '@/components/directory/club-profile/ClubCover';
import {
  AboutSection,
  BeforeYouGo,
  CoverIdentity,
  ExploreArea,
  GettingThere,
  GlanceGrid,
  GlanceTile,
  HoursValue,
  LogoCover,
  MetroLine,
  NearbyClubsRail,
  actionGhost,
  profileFocus,
  profileSectionTitle,
} from '@/components/directory/club-profile/ProfileParts';
import { ClubGallery } from '@/components/directory/ClubGallery';
import { FaqSection } from '@/components/directory/FaqSection';
import RelatedGuides from '@/components/directory/RelatedGuides';
import { TagChip } from '@/components/directory/TagIcon';
import { Breadcrumbs } from '@/components/directory/ui';
import { VerifiedStamp } from '@/components/home/HomeSections';
import type { Club } from '@/lib/types';
import { VERIFICATION_CHECK_KEYS, type VerificationCheckKey } from '@/lib/directory/verified-profile';
import type { DirectoryTranslator } from '@/lib/directory/translate';
import { sanitizePublicLocationText } from '@/lib/public-club-safety';
import { Instagram, PhoneIcon, ShieldCheck, WhatsappLogoIcon } from '@/lib/icons';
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
/** Photos the md+ hero mosaic shows (lead + two stacked); the "Inside" gallery continues after them. */
const HERO_PHOTOS = 3;
const MAX_NEARBY = 6;
const MAX_LANDMARKS = 2;

const CHECK_ICONS: Record<VerificationCheckKey, React.ReactNode> = {
  registry: <FileCheck2 className="h-4 w-4" />,
  rules: <ScrollText className="h-4 w-4" />,
  premises: <DoorClosed className="h-4 w-4" />,
  onboarding: <UserCheck className="h-4 w-4" />,
};

const glassPill = 'inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3.5 text-[13px] font-semibold text-white backdrop-blur-md';

/** Large verified seal: brand shield on a glowing ring. */
function VerifiedSealLarge({ size = 56, label }: { size?: number; label: string }) {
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
  const shortRankLabel = details.rank ? t('directory.club.rank_in_city', { rank: details.rank, city: cityName }) : t('directory.ranked.verified_pick');
  const checkedLine = details.checkedDate ? t('directory.verified.checked', { date: details.checkedDate }) : null;
  const acceptsApplications = Boolean(club.allowsPreRegistration);
  const ctaLabel = acceptsApplications ? t('directory.verified.cta') : t('directory.verified.cta_unavailable');
  const photoCount = details.photos.length;
  const member = details.memberDetails;
  const tags = [...details.tags].sort((a, b) => Number(b.kind === 'vibe') - Number(a.kind === 'vibe'));
  const nearby = details.nearby.slice(0, MAX_NEARBY);
  const landmarks = details.landmarks.slice(0, MAX_LANDMARKS);
  const areaLink = details.exploreLinks.find((link) => link.kind === 'area') ?? null;
  const landmarkLink = details.exploreLinks.find((link) => link.kind === 'landmark') ?? null;
  const exploreLinks = [areaLink, landmarkLink].filter((link): link is NonNullable<typeof link> => Boolean(link));
  const phoneHref = member?.phone ? `tel:${member.phone.replace(/[^\d+]/g, '')}` : null;
  const channels = [
    details.instagram
      ? { key: 'instagram', href: details.instagram.url, label: 'Instagram', icon: <Instagram className="h-4 w-4 text-[#e1306c]" aria-hidden="true" />, rel: 'nofollow noopener noreferrer' }
      : null,
    details.whatsappUrl
      ? { key: 'whatsapp', href: details.whatsappUrl, label: 'WhatsApp', icon: <WhatsappLogoIcon className="h-4 w-4 text-[#25d366]" aria-hidden="true" />, rel: 'nofollow noopener noreferrer' }
      : null,
    details.websiteUrl
      ? { key: 'website', href: details.websiteUrl, label: t('directory.club.website'), icon: <Globe className="h-4 w-4 text-brand" aria-hidden="true" />, rel: 'nofollow noopener noreferrer' }
      : null,
    details.directionsUrl
      ? { key: 'directions', href: details.directionsUrl, label: t('directory.club.directions'), icon: <Navigation className="h-4 w-4 text-brand" aria-hidden="true" />, rel: 'noopener noreferrer' }
      : null,
  ].filter((channel): channel is NonNullable<typeof channel> => Boolean(channel));

  const overlay = (
    <>
      <CoverIdentity
        name={name}
        logoUrl={details.logoUrl}
        area={[safeNeighborhood, cityName].filter(Boolean).join(', ')}
        tagline={details.tagline}
        logoSize={photoCount > 0 ? 'md' : 'lg'}
      />
      <div className="mt-5 flex items-center gap-2">
        <MembershipButton id={HERO_CTA_ID} disabled={!acceptsApplications} className="min-w-0 flex-1 sm:flex-none">
          <Send className="h-4 w-4" aria-hidden="true" />
          {ctaLabel}
        </MembershipButton>
        {details.video ? (
          <a
            href="#video-tour"
            aria-label={t('directory.verified.video_cta')}
            className={cn(glassPill, 'h-12 w-12 shrink-0 justify-center px-0 text-sm sm:w-auto sm:px-5', profileFocus)}
          >
            <Play className="h-4 w-4 fill-current text-brand" aria-hidden="true" />
            <span className="hidden sm:inline">{t('directory.verified.video_cta')}</span>
          </a>
        ) : null}
      </div>
    </>
  );
  const rankPill = (
    <Link href={details.rankedPageHref} className={cn(glassPill, 'hover:border-brand/60', profileFocus)}>
      <ShieldCheck weight="fill" className="h-4 w-4 text-brand" aria-hidden="true" />
      {shortRankLabel}
    </Link>
  );
  const stamp = (
    <span className="hidden sm:block">
      <VerifiedStamp label={verifiedLabel} />
    </span>
  );

  const hasClubTile = Boolean(details.foundedYear || details.capacity);
  const glanceCount = 3 + (hasClubTile || details.languages.length > 0 ? 1 : 0);

  return (
    <main className="min-h-screen bg-bg-base pb-28 text-white sm:pb-20">
      <header className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 sm:pt-24 lg:px-8">
        <Breadcrumbs
          className="mb-3 sm:mb-4"
          items={[
            { name: cityName, href: `/${lang}/spain/${details.citySlug}/clubs` },
            ...(areaLink && safeNeighborhood ? [{ name: safeNeighborhood, href: areaLink.href }] : []),
            { name },
          ]}
        />
        {photoCount > 0 ? (
          <ClubCover
            photos={details.photos.map((photo) => ({ src: photo.src, alt: photo.alt }))}
            overlay={overlay}
            topLeft={rankPill}
            topRight={stamp}
            labels={{
              showAll: t('directory.club.show_all_photos'),
              close: t('directory.club.close'),
              previous: t('directory.club.previous_photo'),
              next: t('directory.club.next_photo'),
              counter: t('directory.club.photo_counter'),
            }}
          />
        ) : (
          <LogoCover idPrefix="cover-map" center={details.point} dots={nearby.map((entry) => entry.mapPoint)} overlay={overlay} topLeft={rankPill} topRight={stamp} />
        )}
        <p className="mt-3 text-xs leading-5 text-zinc-500">{t('directory.verified.disclaimer')}</p>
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
                details.areaLabel || cityName
              )}
            </GlanceTile>
            <GlanceTile icon={<Clock />} label={t('directory.club.hours_title')}>
              {details.openingHours ? (
                <HoursValue
                  hours={details.openingHours}
                  summary={details.openingHours.everyDay ? t('directory.verified.hours_every_day', { hours: details.openingHours.everyDay }) : null}
                  t={t}
                />
              ) : (
                <span className="text-[14px] font-medium text-zinc-300">{t('directory.club.hours_unknown')}</span>
              )}
            </GlanceTile>
            {hasClubTile ? (
              <GlanceTile icon={<Users />} label={t('directory.verified.club_label')}>
                {details.foundedYear ? t('directory.verified.founded_value', { year: details.foundedYear }) : null}
                {details.capacity ? (
                  <span className={cn('block', details.foundedYear && 'text-[13px] font-normal text-zinc-400')}>
                    {t('directory.verified.capacity_value', { count: details.capacity })}
                  </span>
                ) : null}
              </GlanceTile>
            ) : details.languages.length > 0 ? (
              <GlanceTile icon={<Globe />} label={t('directory.facts.languages')}>
                {details.languages.join(', ')}
              </GlanceTile>
            ) : null}
            <GlanceTile icon={<IdCard />} label={t('directory.club.entry_title')}>
              {t('directory.verified.entry_value', { age: details.minAge })}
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

        {/* ── Aside: members-only details + channels ──────────── */}
        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <section aria-labelledby="members-heading" className="rounded-[1.75rem] border border-brand/25 bg-gradient-to-br from-brand/[0.1] via-[#09111a] to-[#09111a] p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <LockKeyhole className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="members-heading" className="text-[15px] font-semibold text-white">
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
                <MembershipButton disabled={!acceptsApplications} className="mt-4 w-full">
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {ctaLabel}
                </MembershipButton>
              </>
            )}
            {channels.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-4">
                {channels.map((channel) => (
                  <a
                    key={channel.key}
                    href={channel.href}
                    target="_blank"
                    rel={channel.rel}
                    className={cn(actionGhost, 'h-11 px-3 text-[13px]', channels.length % 2 === 1 && channel.key === 'instagram' && 'col-span-2')}
                  >
                    {channel.icon}
                    <span className="truncate">{channel.label}</span>
                  </a>
                ))}
              </div>
            ) : null}
          </section>
        </aside>

        {/* ── Video + verification, about, joining, getting there ── */}
        <div className="min-w-0 space-y-14 lg:col-start-1 lg:row-start-2">
          <div className={cn('grid grid-cols-1 gap-6', details.video && 'md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]')}>
            {details.video ? (
              <section id="video-tour" aria-labelledby="video-heading" className="min-w-0 scroll-mt-28">
                <h2 id="video-heading" className={cn(profileSectionTitle, 'mb-4')}>
                  {t('directory.verified.video_title', { name: shortName })}
                </h2>
                <ClubVideoTour video={details.video} clubName={name} showHeading={false} frameClassName="mx-auto aspect-[4/5] w-full max-w-[30rem] md:max-w-none" />
              </section>
            ) : null}

            <section
              aria-labelledby="verified-heading"
              className="relative flex min-w-0 flex-col self-end overflow-hidden rounded-[1.75rem] border border-brand/30 bg-gradient-to-br from-brand/[0.14] via-white/[0.03] to-transparent p-5 sm:p-6"
            >
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/10 blur-3xl" />
              <div className="relative flex items-center gap-4">
                <VerifiedSealLarge size={56} label={verifiedLabel} />
                <div className="min-w-0">
                  <h2 id="verified-heading" className="font-serif text-2xl font-bold tracking-tight text-white">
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
              <ul className={cn('relative mt-4 grid grid-cols-1 gap-2.5', !details.video && 'sm:grid-cols-2')}>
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

          {details.about ? <AboutSection title={t('directory.about.title', { name: shortName })} text={details.about} t={t} /> : null}

          <section aria-labelledby="join-heading">
            <h2 id="join-heading" className={profileSectionTitle}>
              {t('directory.club.join_title', { name: shortName })}
            </h2>
            <ol className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { icon: <Send className="h-5 w-5" />, title: t('directory.verified.join_step1_title'), body: t('directory.verified.join_step1_body') },
                { icon: <IdCard className="h-5 w-5" />, title: t('directory.club.join_step2_title'), body: t('directory.club.join_step2_body', { age: details.minAge }) },
                { icon: <UserCheck className="h-5 w-5" />, title: t('directory.verified.join_step3_title'), body: t('directory.verified.join_step3_body') },
              ].map((step, index) => (
                <li key={step.title} className="relative flex gap-3.5 rounded-2xl border border-white/[0.08] bg-[#09111a] p-4 sm:block">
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
              <Link href={details.guideHref} className="mt-3 inline-flex min-h-[2.75rem] items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                {t('seo.club.guide_link')}
              </Link>
            ) : null}
          </section>

          <GettingThere
            name={shortName}
            lang={lang}
            t={t}
            center={details.point}
            logoUrl={details.logoUrl}
            landmarks={landmarks}
            dots={nearby.map((entry) => entry.mapPoint)}
            metro={details.nearestMetro}
            address={member?.address ?? [details.areaLabel, cityName].filter(Boolean).join(', ')}
            addressNote={
              member ? null : (
                <span className="inline-flex items-center gap-1.5">
                  <LockKeyhole className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {t('directory.verified.address_locked')}
                </span>
              )
            }
            directionsUrl={details.directionsUrl}
          />
        </div>
      </div>

      <div className="mx-auto mt-16 max-w-6xl space-y-16 px-4 sm:px-6 lg:px-8">
        {/* ── Inside: the rest of the curated gallery (md+; phones swipe the hero) ── */}
        {photoCount > HERO_PHOTOS ? (
          <section id="gallery" aria-labelledby="gallery-heading" className="hidden scroll-mt-28 md:block">
            <h2 id="gallery-heading" className={cn(profileSectionTitle, 'mb-5')}>
              {t('directory.verified.gallery_title', { name: shortName })}
            </h2>
            <ClubGallery
              photos={details.photos.map((photo) => ({ src: photo.src, alt: photo.alt }))}
              startAt={HERO_PHOTOS}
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

        <NearbyClubsRail clubs={nearby} name={shortName} lang={lang} t={t} />
        <ExploreArea links={exploreLinks} t={t} />

        <div className="max-w-3xl space-y-10">
          {/* FAQ (collapsed; matches FAQPage JSON-LD) */}
          <FaqSection title={t('directory.faq.title')} items={details.faq} openFirst={false} />
          <RelatedGuides lang={lang} context={{ kind: 'club' }} maxColumns={2} className="max-w-3xl" />
          <BeforeYouGo
            copy={c}
            t={t}
            links={[
              { href: `/${lang}/safety-kit`, label: c.openSafetyKit },
              { href: details.guideHref ?? `/${lang}/spain/${details.citySlug}/clubs`, label: c.barcelonaGuide },
              { href: details.verificationHref, label: c.howScmVerifies },
            ]}
            correctionHref={`/${lang}/contact?category=listing-correction&club=${club.slug}`}
            statusLine={[verifiedLabel, checkedLine].filter(Boolean).join(' · ')}
          />
        </div>
      </div>

      <MembershipModalHost club={club} clubImage={modalImage} />
      <MobileMembershipBar watchId={HERO_CTA_ID} title={shortName} subtitle={rankLabel} label={t('directory.verified.bar_cta')} disabled={!acceptsApplications} />
    </main>
  );
}
