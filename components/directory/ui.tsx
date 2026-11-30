import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronDown, Footprints, MapPin, TrainFront } from 'lucide-react';
import { ClubLogo } from '@/components/directory/ClubLogo';
import { ScoreRing } from '@/components/directory/card-parts';
import { ShieldCheck, Star } from '@/lib/icons';
import { cn } from '@/lib/utils';

/**
 * SCM public directory design system: the one place for type, spacing, surfaces and the club card
 * anatomy used by the directory list, ranked page, Top-10 strip, hubs, nearby clubs and map popups.
 *
 * Type (max 4 sizes per surface): display + title are serif (H1/H2 only); name 15px, meta 13px and
 * micro 12px are sans. Spacing follows Tailwind's 4px scale: cards p-3 / p-4, card gaps 2-3,
 * sections 12 / 16. Radii: pills = full, cards + panels + map = 2xl, logo tiles = xl.
 * Surfaces: hairline border white/8, fill white/3; only floating overlays (popups, sheet, map
 * controls) cast a shadow. One accent: teal. SCM Verified = solid teal seal, SCM Score = teal ring.
 * Hooks-free, so everything renders in server and client components.
 */
export const ds = {
  container: 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8',
  display: 'font-serif text-[1.875rem] font-bold leading-[1.1] tracking-[-0.01em] text-white sm:text-[2.5rem]',
  title: 'font-serif text-xl font-bold leading-tight text-white sm:text-2xl',
  lead: 'text-[15px] leading-6 text-zinc-300 sm:text-base sm:leading-7',
  body: 'text-[15px] leading-7 text-zinc-300',
  name: 'text-[15px] font-semibold leading-5 text-white',
  meta: 'text-[13px] leading-5 text-zinc-400',
  micro: 'text-xs font-medium leading-4 text-zinc-400',
  card: 'rounded-2xl border border-white/[0.08] bg-white/[0.03]',
  cardInteractive:
    'rounded-2xl border border-white/[0.08] bg-white/[0.03] transition-colors duration-150 hover:border-white/[0.18] hover:bg-white/[0.05]',
  overlay:
    'rounded-2xl border border-white/[0.1] bg-[#0c131d]/95 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)] backdrop-blur-xl',
  focus: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base',
  chip: 'inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors',
  chipIdle: 'border-white/[0.12] bg-white/[0.04] text-zinc-200 hover:border-white/25 hover:text-white',
  chipActive: 'border-brand bg-brand text-black',
  btnPrimary:
    'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-black transition-colors hover:bg-brand-light',
  btnSecondary:
    'inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.04] px-5 text-sm font-semibold text-white transition-colors hover:border-white/30 hover:bg-white/[0.08]',
  textLink: 'inline-flex min-h-[2.5rem] items-center gap-1.5 text-sm font-semibold text-brand hover:underline',
} as const;

/* ------------------------------------------------------------------------------------------------
 * Page scaffolding
 * ---------------------------------------------------------------------------------------------- */

export interface Crumb {
  name: string;
  href?: string;
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('text-xs text-zinc-400', className)}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((crumb, index) => (
          <li key={`${index}-${crumb.name}`} className="flex min-w-0 items-center gap-1.5">
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {crumb.href ? (
              <Link href={crumb.href} className="-my-3 py-3 hover:text-white focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                {crumb.name}
              </Link>
            ) : (
              <span aria-current="page" className="truncate text-zinc-200">
                {crumb.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Compact page header shared by the directory, ranked page, hubs and guide: crumbs, H1, one lead line, one meta line. */
export function PageHeader({
  breadcrumbs,
  title,
  lead,
  meta,
  children,
  className,
  containerClassName,
}: {
  breadcrumbs?: Crumb[];
  title: ReactNode;
  lead?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
  className?: string;
  containerClassName?: string;
}) {
  return (
    <header className={cn('relative overflow-hidden', className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_22rem_at_85%_-10%,hsl(var(--brand)/0.14),transparent_70%)]"
      />
      <div className={cn('relative pb-6 pt-24 sm:pb-8 sm:pt-28', containerClassName ?? ds.container)}>
        {breadcrumbs && breadcrumbs.length > 0 ? <Breadcrumbs items={breadcrumbs} className="mb-4" /> : null}
        <h1 className={cn(ds.display, 'max-w-3xl')}>{title}</h1>
        {lead ? <p className={cn(ds.lead, 'mt-3 max-w-2xl')}>{lead}</p> : null}
        {meta ? <div className={cn(ds.meta, 'mt-3 flex flex-wrap items-center gap-x-4 gap-y-1')}>{meta}</div> : null}
        {children}
      </div>
    </header>
  );
}

export function SectionHeading({ id, children, action, className }: { id?: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-4', className)}>
      <h2 id={id} className={ds.title}>
        {children}
      </h2>
      {action}
    </div>
  );
}

/** Collapsed, crawlable long-form block (SEO copy, methodology, "before you go"). */
export function Disclosure({
  title,
  summary,
  icon,
  children,
  className,
  headingLevel = 'h2',
}: {
  title: ReactNode;
  summary?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  headingLevel?: 'h2' | 'h3';
}) {
  const Heading = headingLevel;
  return (
    <details className={cn('group rounded-2xl border border-white/[0.08] bg-white/[0.02]', className)}>
      <summary className="flex min-h-[3.25rem] cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-4 py-3 marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-3">
          {icon ? <span className="shrink-0 text-brand">{icon}</span> : null}
          <span className="min-w-0">
            <Heading className="text-[15px] font-semibold leading-5 text-white">{title}</Heading>
            {summary ? <span className="mt-0.5 block text-[13px] leading-5 text-zinc-400">{summary}</span> : null}
          </span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-white/[0.08] px-4 pb-5 pt-4 text-[15px] leading-7 text-zinc-300 sm:px-5">{children}</div>
    </details>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Club card anatomy
 * ---------------------------------------------------------------------------------------------- */

/** Solid teal seal for the SCM Verified pick; same footprint as the score ring so trailing slots align. */
export function VerifiedSeal({ label, size = 40, className }: { label: string; size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full bg-brand text-black shadow-[0_0_0_4px_hsl(var(--brand)/0.15)]',
        className
      )}
      style={{ width: size, height: size }}
    >
      <ShieldCheck weight="fill" style={{ width: Math.round(size * 0.5), height: Math.round(size * 0.5) }} aria-hidden="true" />
    </span>
  );
}

/** Sentence-case "SCM Verified" badge for headers and the feature card (one per surface, never next to a seal). */
export function VerifiedBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-brand pl-2 pr-3 text-[13px] font-semibold text-black',
        className
      )}
    >
      <ShieldCheck weight="fill" className="h-4 w-4" aria-hidden="true" />
      {label}
    </span>
  );
}

/** Trailing trust mark: verified seal for the verified pick, otherwise the SCM Score ring (or nothing). */
export function TrustMark({
  score,
  verified,
  verifiedLabel,
  scoreLabel,
  size = 40,
}: {
  score?: number | null;
  verified?: boolean;
  verifiedLabel: string;
  scoreLabel?: (score: number) => string;
  size?: number;
}) {
  if (verified) return <VerifiedSeal label={verifiedLabel} size={size} />;
  if (typeof score === 'number') {
    return <ScoreRing score={score} size={size} label={scoreLabel ? scoreLabel(score) : String(score)} />;
  }
  return null;
}

/** Small rank number on the logo's corner: the only place a rank is shown on a card. */
export function RankBadge({ rank, className }: { rank: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'absolute -left-1.5 -top-1.5 inline-flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-full border border-white/15 bg-[#0b1220] px-1 text-[11px] font-bold tabular-nums leading-none text-white shadow',
        className
      )}
    >
      {rank}
    </span>
  );
}

export type MetaItem =
  | { kind: 'area'; text: string }
  | { kind: 'walk'; text: string; strong?: boolean }
  | { kind: 'metro'; text: string; lines?: string[] }
  | { kind: 'rating'; rating: string; count?: string | null; label: string }
  | { kind: 'text'; text: string; tone?: 'brand' | 'muted' };

/** One meta line (max two items): area / walk / metro, plus the Google rating. Icons, no separators. */
export function ClubMeta({ items, className }: { items: MetaItem[]; className?: string }) {
  const visible = items.slice(0, 2);
  if (visible.length === 0) return null;
  return (
    <span className={cn('flex min-w-0 items-center gap-x-3 text-[13px] leading-5 text-zinc-400', className)}>
      {visible.map((item, index) => {
        switch (item.kind) {
          case 'area':
            return (
              <span key={index} className="inline-flex min-w-0 items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                <span className="truncate">{item.text}</span>
              </span>
            );
          case 'walk':
            return (
              <span key={index} className={cn('inline-flex min-w-0 items-center gap-1', item.strong && 'font-semibold text-zinc-200')}>
                <Footprints className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                <span className="truncate">{item.text}</span>
              </span>
            );
          case 'metro':
            return (
              <span key={index} className="inline-flex min-w-0 items-center gap-1">
                <TrainFront className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                <span className="truncate">{item.text}</span>
                {(item.lines ?? []).slice(0, 2).map((line) => (
                  <span key={line} className="rounded bg-white/10 px-1 text-[11px] font-semibold leading-4 text-zinc-200">
                    {line}
                  </span>
                ))}
              </span>
            );
          case 'rating':
            return (
              <span key={index} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap tabular-nums" title={item.label}>
                <Star weight="fill" className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span className="sr-only">{item.label}</span>
                <span aria-hidden="true" className="font-semibold text-zinc-200">
                  {item.rating}
                </span>
                {item.count ? (
                  <span aria-hidden="true" className="text-zinc-400">
                    ({item.count})
                  </span>
                ) : null}
              </span>
            );
          default:
            return (
              <span key={index} className={cn('truncate', item.tone === 'brand' ? 'font-semibold text-brand' : 'text-zinc-400')}>
                {item.text}
              </span>
            );
        }
      })}
    </span>
  );
}

export interface ClubCardLabels {
  verified: string;
  scoreAria: (score: number) => string;
}

export interface ClubRowCardProps {
  href: string;
  name: string;
  logoUrl: string | null;
  meta?: MetaItem[];
  tagline?: string | null;
  rank?: number | null;
  score?: number | null;
  verified?: boolean;
  labels: ClubCardLabels;
  /** Extra, usually empty: chips live on club pages, not in dense lists. */
  footer?: ReactNode;
  /** List <-> map sync: highlighted from the map, and reports its own hover/focus. */
  highlighted?: boolean;
  onHoverChange?: (hovered: boolean) => void;
  size?: 'sm' | 'md';
  headingLevel?: 'h2' | 'h3';
  /** Screen-reader rank prefix in the link name ("#3 Name"). */
  srRank?: boolean;
  className?: string;
  /** data attribute for scroll-into-view from the map. */
  dataId?: string;
}

/** The one club card: logo · name · meta · one-line tagline · score ring or verified seal. The whole card is a link. */
export function ClubRowCard({
  href,
  name,
  logoUrl,
  meta = [],
  tagline,
  rank,
  score,
  verified = false,
  labels,
  footer,
  highlighted = false,
  onHoverChange,
  size = 'md',
  headingLevel = 'h3',
  srRank = true,
  className,
  dataId,
}: ClubRowCardProps) {
  const Heading = headingLevel;
  const logoSize = size === 'sm' ? 48 : 56;
  return (
    <article
      data-club-card={dataId}
      onMouseEnter={onHoverChange ? () => onHoverChange(true) : undefined}
      onMouseLeave={onHoverChange ? () => onHoverChange(false) : undefined}
      onFocus={onHoverChange ? () => onHoverChange(true) : undefined}
      onBlur={onHoverChange ? () => onHoverChange(false) : undefined}
      className={cn(
        'group relative flex items-center gap-3 p-3 sm:gap-4',
        ds.cardInteractive,
        verified && 'border-brand/35 bg-brand/[0.06] hover:border-brand/60 hover:bg-brand/[0.09]',
        highlighted && 'border-brand/70 bg-white/[0.06] ring-1 ring-brand/40',
        className
      )}
    >
      <span className="relative shrink-0">
        <ClubLogo name={name} logoUrl={logoUrl} size={logoSize} className="rounded-xl" />
        {rank ? <RankBadge rank={rank} /> : null}
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <Heading className={cn(ds.name, 'truncate transition-colors group-hover:text-brand')}>
          <Link
            href={href}
            className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand"
          >
            {rank && srRank ? (
              <>
                <span className="sr-only">#{rank}</span>{' '}
              </>
            ) : null}
            {name}
          </Link>
        </Heading>
        <ClubMeta items={meta} />
        {tagline ? <span className="line-clamp-1 text-[13px] leading-5 text-zinc-300/90">{tagline}</span> : null}
        {footer}
      </span>

      <TrustMark score={score} verified={verified} verifiedLabel={labels.verified} scoreLabel={labels.scoreAria} size={size === 'sm' ? 36 : 40} />
    </article>
  );
}
