import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Brush,
  CircleDot,
  DoorClosed,
  MapPin,
  Megaphone,
  Moon,
  Palette,
  Scale,
  ShieldCheck,
  Sofa,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { ScoreRing } from '@/components/directory/card-parts';
import { ClubLogo } from '@/components/directory/ClubLogo';
import SnapRail from '@/components/home/SnapRail';
import type { HomeLandmark, HomeLogo, HomePick, HomeVibe, HomeVibeIcon } from '@/lib/directory/home-view';
import { formatCount, type DirectoryTranslator } from '@/lib/directory/translate';
import { cn } from '@/lib/utils';

/** Server-rendered homepage sections below the hero (see DirectoryHome). */

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base';

export function SectionHeader({ id, title, lead, className }: { id: string; title: string; lead?: string; className?: string }) {
  return (
    <div className={cn('mb-6 max-w-2xl pr-0 sm:mb-8', className)}>
      <h2 id={id} className="font-serif text-[2rem] font-bold leading-[1.05] tracking-[-0.015em] text-white sm:text-[2.75rem]">
        {title}
      </h2>
      {lead ? <p className="mt-2 text-[15px] leading-6 text-zinc-400 sm:text-base">{lead}</p> : null}
    </div>
  );
}

/** Overlapping logo avatars ("+12" for the rest). */
function LogoStack({ logos, more, size = 30 }: { logos: HomeLogo[]; more: number; size?: number }) {
  return (
    <span className="flex items-center">
      {logos.map((logo, index) => (
        <span key={logo.slug} className={cn('rounded-[0.6rem] ring-2 ring-[#09111a]', index > 0 && '-ml-2')}>
          <ClubLogo name={logo.name} logoUrl={logo.logoUrl} size={size} className="rounded-[0.55rem] ring-0" />
        </span>
      ))}
      {more > 0 ? <span className="ml-2 text-[13px] font-semibold tabular-nums text-zinc-400">+{more}</span> : null}
    </span>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Top picks: the SCM Verified pick as a feature, then ranks 2-7 as photo cards on a rail.
 * ---------------------------------------------------------------------------------------------- */

/** Rotating stamp: "SCM Verified" set around a seal (a seal, never a score). */
export function VerifiedStamp({ label }: { label: string }) {
  const text = `${label} • ${label} • ${label} • `;
  return (
    <span role="img" aria-label={label} className="relative inline-flex h-[6.5rem] w-[6.5rem] shrink-0 items-center justify-center sm:h-32 sm:w-32">
      <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full motion-safe:animate-[scm-spin_40s_linear_infinite]" aria-hidden="true">
        <defs>
          <path id="stamp-circle" d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" />
        </defs>
        <circle cx="60" cy="60" r="58" fill="hsl(var(--bg-base) / 0.55)" stroke="hsl(var(--brand) / 0.55)" strokeWidth="1" />
        <text fontSize="10.5" fontWeight="600" letterSpacing="1.6" fill="hsl(var(--brand))" className="font-sans">
          <textPath href="#stamp-circle" textLength="285">
            {text}
          </textPath>
        </text>
      </svg>
      <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand text-black shadow-[0_0_0_6px_hsl(var(--brand)/0.18)] sm:h-14 sm:w-14">
        <ShieldCheck className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
      </span>
    </span>
  );
}

function FeaturePick({ pick, lang, t }: { pick: HomePick; lang: string; t: DirectoryTranslator }) {
  return (
    <Link
      href={`/${lang}/clubs/${pick.slug}`}
      className={cn('group relative block overflow-hidden rounded-[1.75rem] border border-white/[0.08] bg-[#0b121b]', focusRing)}
    >
      <div className="relative aspect-[4/5] w-full sm:aspect-[16/9] lg:aspect-[21/9]">
        {pick.photo ? (
          <Image
            src={pick.photo}
            alt=""
            fill
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="object-cover object-[60%_50%] transition-transform duration-[1.6s] ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : null}
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgba(6,10,16,0.96)_0%,rgba(6,10,16,0.55)_45%,rgba(6,10,16,0.1)_75%)] sm:bg-[linear-gradient(90deg,rgba(6,10,16,0.95)_0%,rgba(6,10,16,0.7)_38%,rgba(6,10,16,0)_70%)]" />
      </div>
      <div className="absolute right-4 top-4 sm:right-8 sm:top-8">
        <VerifiedStamp label={t('directory.card.verified')} />
      </div>
      <div className="absolute inset-x-0 bottom-0 p-5 sm:inset-y-0 sm:right-auto sm:flex sm:max-w-[30rem] sm:flex-col sm:justify-end sm:p-10">
        <div className="flex items-center gap-3">
          <ClubLogo name={pick.name} logoUrl={pick.logoUrl} size={52} className="rounded-xl" />
          {pick.area ? (
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-300">
              <MapPin className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {pick.area}
            </span>
          ) : null}
        </div>
        <h3 className="mt-4 font-serif text-[2.5rem] font-black leading-[0.95] tracking-[-0.02em] text-white sm:text-[3.5rem]">{pick.name}</h3>
        {pick.tagline ? <p className="mt-3 line-clamp-2 max-w-sm text-[15px] sm:line-clamp-3 leading-6 text-zinc-300">{pick.tagline}</p> : null}
        <span className="mt-5 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black transition-colors group-hover:bg-brand-light">
          {t('home.directory.view_profile')}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

function PickCard({ pick, lang, t }: { pick: HomePick; lang: string; t: DirectoryTranslator }) {
  return (
    <Link href={`/${lang}/clubs/${pick.slug}`} className={cn('group relative block overflow-hidden rounded-3xl bg-[#0b121b]', focusRing)}>
      <div className="relative aspect-[4/5] w-full">
        {pick.photo ? (
          <Image
            src={pick.photo}
            alt=""
            fill
            sizes="(min-width: 640px) 18rem, 74vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05] motion-reduce:transition-none"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_40%,hsl(var(--brand)/0.18),transparent_65%)]">
            <ClubLogo name={pick.name} logoUrl={pick.logoUrl} size={120} className="rounded-3xl" />
          </span>
        )}
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgba(6,10,16,0.97)_0%,rgba(6,10,16,0.6)_38%,rgba(6,10,16,0)_62%)]" />
      </div>
      <span
        aria-hidden="true"
        className="absolute left-4 top-2 font-serif text-[4.5rem] font-black leading-none text-white/95 [text-shadow:0_4px_30px_rgba(0,0,0,0.6)]"
      >
        {pick.rank}
      </span>
      <span className="sr-only">{t('home.directory.rank_aria', { rank: pick.rank })}</span>
      {typeof pick.score === 'number' ? (
        <span className="absolute right-3 top-3 rounded-full bg-[#060a10]/70 p-1 backdrop-blur-md">
          <ScoreRing score={pick.score} size={44} label={t('directory.card.score_aria', { score: pick.score })} />
        </span>
      ) : null}
      <span className="absolute inset-x-0 bottom-0 block p-4">
        <span className="flex items-center gap-3">
          <ClubLogo name={pick.name} logoUrl={pick.logoUrl} size={40} className="rounded-lg" />
          <span className="min-w-0">
            <span className="block truncate text-[16px] font-semibold leading-5 text-white">{pick.name}</span>
            {pick.area ? <span className="block truncate text-[13px] leading-5 text-zinc-400">{pick.area}</span> : null}
          </span>
        </span>
        {pick.tagline ? <span className="mt-2.5 block truncate text-[13px] leading-5 text-zinc-300">{pick.tagline}</span> : null}
      </span>
    </Link>
  );
}

export function TopPicksSection({
  picks,
  lang,
  t,
  rankedHref,
}: {
  picks: HomePick[];
  lang: string;
  t: DirectoryTranslator;
  rankedHref: string;
}) {
  if (picks.length === 0) return null;
  const feature = picks.find((pick) => pick.verifiedPick) ?? null;
  const rest = picks.filter((pick) => pick !== feature);
  return (
    <section aria-labelledby="home-picks-heading">
      <SectionHeader id="home-picks-heading" title={t('home.directory.picks_title')} lead={t('home.directory.picks_lead')} />
      {feature ? <FeaturePick pick={feature} lang={lang} t={t} /> : null}
      {rest.length > 0 ? (
        <SnapRail
          className="mt-4 sm:mt-6"
          labels={{ previous: t('home.directory.previous'), next: t('home.directory.next'), region: t('home.directory.picks_title') }}
          listClassName="-mx-4 gap-3 px-4 pb-2 scroll-px-4 sm:mx-0 sm:gap-4 sm:px-0 sm:scroll-px-0"
          footer={
            <Link href={rankedHref} className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
              {t('directory.ranked.teaser_cta')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        >
          {rest.map((pick) => (
            <li key={pick.slug} className="w-[74%] max-w-[20rem] shrink-0 snap-start sm:w-[18rem]">
              <PickCard pick={pick} lang={lang} t={t} />
            </li>
          ))}
        </SnapRail>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Landmarks: a map snippet per landmark with its walking ring and the clubs inside it.
 * ---------------------------------------------------------------------------------------------- */

function LandmarkSnippet({ landmark }: { landmark: HomeLandmark }) {
  const r = landmark.radius;
  const height = r * 2.7;
  const width = (height * 4) / 3;
  const x = landmark.center.x - width / 2;
  const y = landmark.center.y - height / 2;
  const circumference = 2 * Math.PI * r;
  return (
    <svg viewBox={`${x} ${y} ${width} ${height}`} className="block h-full w-full" aria-hidden="true" focusable="false">
      <rect x={x} y={y} width={width} height={height} fill="#060b12" />
      <use href="#bcn-land" fill="hsl(214 30% 10%)" stroke="#060b12" strokeWidth={r * 0.03} />
      <use href="#bcn-barris" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={r * 0.012} />
      <use href="#bcn-dots" fill="rgba(226,232,240,0.28)" />
      <circle cx={landmark.center.x} cy={landmark.center.y} r={r} fill="hsl(var(--brand) / 0.07)" />
      <circle
        cx={landmark.center.x}
        cy={landmark.center.y}
        r={r}
        fill="none"
        stroke="hsl(var(--brand))"
        strokeOpacity={0.75}
        strokeWidth={r * 0.022}
        strokeDasharray={`${circumference / 48} ${circumference / 96}`}
        className="origin-center transition-[stroke-dashoffset] duration-[1.2s] ease-out [transform-box:fill-box] group-hover:[stroke-dashoffset:-60] motion-reduce:transition-none"
      />
      <g className="origin-center transition-transform duration-500 ease-out [transform-box:fill-box] group-hover:scale-110 motion-reduce:transition-none">
        {landmark.inside.map((dot, index) => (
          <circle key={index} cx={dot.x} cy={dot.y} r={r * 0.045} fill="hsl(172 100% 72%)" stroke="#060b12" strokeWidth={r * 0.012} />
        ))}
      </g>
      <g transform={`translate(${landmark.center.x} ${landmark.center.y})`}>
        <rect x={-r * 0.07} y={-r * 0.07} width={r * 0.14} height={r * 0.14} transform="rotate(45)" fill="hsl(38 85% 58%)" stroke="#060b12" strokeWidth={r * 0.02} />
      </g>
    </svg>
  );
}

export function LandmarksSection({ landmarks, lang, t }: { landmarks: HomeLandmark[]; lang: string; t: DirectoryTranslator }) {
  if (landmarks.length === 0) return null;
  return (
    <section aria-labelledby="home-landmarks-heading">
      <SectionHeader id="home-landmarks-heading" title={t('home.directory.landmarks_title')} lead={t('home.directory.landmarks_lead')} />
      <SnapRail
        labels={{ previous: t('home.directory.previous'), next: t('home.directory.next'), region: t('home.directory.landmarks_title') }}
        listClassName="-mx-4 gap-3 px-4 pb-2 scroll-px-4 sm:mx-0 sm:gap-4 sm:px-0 sm:scroll-px-0"
      >
        {landmarks.map((landmark) => (
          <li key={landmark.slug} className="w-[78%] max-w-[20rem] shrink-0 snap-start sm:w-[17.5rem]">
            <Link
              href={landmark.href}
              className={cn(
                'group block h-full overflow-hidden rounded-3xl border border-white/[0.08] bg-[#09111a] transition-colors duration-200 hover:border-brand/40',
                focusRing
              )}
            >
              <span className="block aspect-[4/3] w-full overflow-hidden border-b border-white/[0.06]">
                <LandmarkSnippet landmark={landmark} />
              </span>
              <span className="block p-4">
                <span className="block font-serif text-[1.375rem] font-bold leading-tight text-white">{landmark.name}</span>
                <span className="mt-1 block text-[13px] leading-5 text-zinc-400">
                  {t('home.directory.landmark_count', { count: formatCount(landmark.count, lang), minutes: landmark.minutes })}
                </span>
                <span className="mt-3 flex items-center justify-between">
                  <LogoStack logos={landmark.logos} more={Math.max(0, landmark.count - landmark.logos.length)} />
                  <ArrowRight className="h-4 w-4 text-zinc-500 transition-all group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </SnapRail>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Vibes: a fanned stack of three club photos per mood; the fan opens on hover.
 * ---------------------------------------------------------------------------------------------- */

const VIBE_ICONS: Record<HomeVibeIcon, LucideIcon> = {
  sofa: Sofa,
  users: Users,
  palette: Palette,
  brush: Brush,
  pool: CircleDot,
  moon: Moon,
};

/** Resting and opened transforms for the three photos (left, right, front). */
const FAN = [
  'left-[8%] -rotate-[9deg] group-hover:-translate-x-[14%] group-hover:-rotate-[14deg]',
  'right-[8%] rotate-[8deg] group-hover:translate-x-[14%] group-hover:rotate-[13deg]',
  'left-1/2 -translate-x-1/2 rotate-0 group-hover:-translate-y-[6%]',
];

export function VibesSection({ vibes, lang, t }: { vibes: HomeVibe[]; lang: string; t: DirectoryTranslator }) {
  if (vibes.length === 0) return null;
  return (
    <section aria-labelledby="home-vibes-heading">
      <SectionHeader id="home-vibes-heading" title={t('home.directory.vibes_title')} lead={t('home.directory.vibes_lead')} />
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-3 lg:gap-y-10">
        {vibes.map((vibe) => {
          const Icon = VIBE_ICONS[vibe.icon];
          return (
            <li key={vibe.key}>
              <Link href={vibe.href} className={cn('group block rounded-3xl', focusRing)}>
                <span className="relative block h-[9.5rem] overflow-visible rounded-3xl bg-[radial-gradient(70%_70%_at_50%_60%,hsl(var(--brand)/0.12),transparent_70%)] sm:h-[13rem]">
                  {vibe.photos.map((photo, index) => (
                    <span
                      key={photo.slug}
                      className={cn(
                        'absolute top-[10%] block aspect-[3/4] h-[80%] overflow-hidden rounded-2xl border-[3px] border-[#0d1620] bg-[#0d1620] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.9)] transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none',
                        FAN[index]
                      )}
                    >
                      <Image src={photo.url} alt="" fill sizes="(min-width: 1024px) 10rem, 30vw" className="object-cover" />
                    </span>
                  ))}
                </span>
                <span className="mt-3 flex items-start gap-2.5 px-1">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/[0.12] text-brand">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-serif text-[1.125rem] font-bold leading-6 text-white group-hover:underline sm:text-[1.375rem] sm:leading-7">
                      {t(`home.directory.vibe.${vibe.key}`)}
                    </span>
                    <span className="block text-[13px] tabular-nums leading-5 text-zinc-400">
                      {t('directory.ui.clubs_count', { count: formatCount(vibe.count, lang) })}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Before you go: three rules as stops on a metro line.
 * ---------------------------------------------------------------------------------------------- */

export function BeforeYouGoSection({ t, hrefs }: { t: DirectoryTranslator; hrefs: { safetyKit: string; guide: string } }) {
  const stops: Array<{ icon: LucideIcon; text: string }> = [
    { icon: DoorClosed, text: t('home.directory.before_walkin') },
    { icon: Megaphone, text: t('home.directory.before_fixers') },
    { icon: Scale, text: t('home.directory.before_public') },
  ];
  return (
    <section aria-labelledby="home-before-heading" className="relative overflow-hidden rounded-[1.75rem] border border-white/[0.08] bg-[#09111a] px-5 py-8 sm:px-10 sm:py-12">
      <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/[0.08] blur-3xl" />
      <SectionHeader id="home-before-heading" title={t('home.directory.before_title')} lead={t('home.directory.before_lead')} className="sm:pr-0" />
      <ol className="relative grid gap-7 pl-14 sm:grid-cols-3 sm:gap-8 sm:pl-0 sm:pt-16">
        {/* The line: vertical on phones, horizontal from sm up. */}
        <span aria-hidden="true" className="absolute bottom-3 left-[1.3rem] top-3 w-[5px] rounded-full bg-brand sm:bottom-auto sm:left-0 sm:right-0 sm:top-[1.3rem] sm:h-[5px] sm:w-auto" />
        {stops.map(({ icon: Icon, text }) => (
          <li key={text} className="relative">
            <span
              aria-hidden="true"
              className="absolute -left-14 top-0 inline-flex h-[2.875rem] w-[2.875rem] items-center justify-center rounded-full border-[5px] border-brand bg-[#09111a] text-white sm:-top-16 sm:left-0"
            >
              <Icon className="h-[1.125rem] w-[1.125rem]" />
            </span>
            <p className="pt-2.5 text-[16px] font-medium leading-6 text-zinc-100 sm:pt-0 sm:text-[17px] sm:leading-7">{text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-1 sm:mt-10">
        <Link href={hrefs.safetyKit} className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
          {t('home.directory.safety_kit')}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link href={hrefs.guide} className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-sm font-semibold text-zinc-300 hover:text-white hover:underline">
          {t('seo.hub.guide_cta')}
        </Link>
      </div>
    </section>
  );
}

export function TrustLine({ text }: { text: string }) {
  return (
    <p className="mx-auto flex max-w-2xl items-start justify-center gap-3 text-center text-[13px] leading-6 text-zinc-400 sm:text-[14px]">
      <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
      <span className="text-left sm:text-center">{text}</span>
    </p>
  );
}
