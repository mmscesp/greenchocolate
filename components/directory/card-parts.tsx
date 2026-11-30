import {
  Accessibility,
  AirVent,
  Brush,
  CalendarDays,
  CircleDot,
  Coffee,
  Dices,
  Disc3,
  Flame,
  Frame,
  Gamepad2,
  Gem,
  Globe,
  HeartHandshake,
  Laptop,
  MapPin,
  Moon,
  Music,
  Palette,
  PartyPopper,
  Sofa,
  Sun,
  Tag,
  Trophy,
  Tv,
  Users,
  UtensilsCrossed,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import type { ResolvedTag } from '@/lib/directory/tags';
import { SCM_SCORE_MAX } from '@/lib/directory/scm-score';
import { Instagram, ShieldCheck, Star } from '@/lib/icons';
import { cn } from '@/lib/utils';

/**
 * Small, framework-agnostic building blocks for club cards (ranked list, Top-10 strip, clubs list).
 * No hooks, so they render in both server and client components.
 */

const TAG_ICONS: Record<string, LucideIcon> = {
  Accessibility,
  AirVent,
  Brush,
  CalendarDays,
  CircleDot,
  Coffee,
  Dices,
  Disc3,
  Flame,
  Frame,
  Gamepad2,
  Gem,
  Globe,
  HeartHandshake,
  Laptop,
  MapPin,
  Moon,
  Music,
  Palette,
  PartyPopper,
  Sofa,
  Sun,
  Trophy,
  Tv,
  Users,
  UtensilsCrossed,
  Wifi,
};

/** Renders the lucide icon named in lib/directory/tags.ts (falls back to a neutral tag icon). */
export function TagIcon({ name, className }: { name: string; className?: string }) {
  const Icon = TAG_ICONS[name] ?? Tag;
  return <Icon className={className} aria-hidden="true" strokeWidth={1.9} />;
}

interface TagChipsProps {
  tags: readonly Pick<ResolvedTag, 'key' | 'kind' | 'icon' | 'label'>[];
  max?: number;
  /** Keep to one line: chips that would wrap are clipped instead of growing the card. */
  singleLine?: boolean;
  className?: string;
}

export function TagChips({ tags, max = 3, singleLine = true, className }: TagChipsProps) {
  if (tags.length === 0) return null;
  return (
    <ul className={cn('flex flex-wrap gap-1.5', singleLine && 'max-h-[1.625rem] overflow-hidden', className)}>
      {tags.slice(0, max).map((tag) => (
        <li
          key={`${tag.kind}:${tag.key}`}
          className="inline-flex h-[1.625rem] items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 text-[11px] font-medium text-zinc-300"
        >
          <TagIcon name={tag.icon} className="h-3.5 w-3.5 text-brand/90" />
          {tag.label}
        </li>
      ))}
    </ul>
  );
}

interface ScoreRingProps {
  score: number;
  size?: number;
  label: string;
  className?: string;
}

/** SCM Score as a compact progress ring with the number in the middle. */
export function ScoreRing({ score, size = 44, label, className }: ScoreRingProps) {
  const stroke = size >= 52 ? 4 : 3;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, score / SCM_SCORE_MAX));

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-white/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          className="text-brand"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-semibold tabular-nums text-white"
        style={{ fontSize: Math.round(size * 0.32) }}
        aria-hidden="true"
      >
        {score}
      </span>
    </span>
  );
}

/** "SCM Verified" pill, used in place of / above the numeric score for the verified pick. */
export function VerifiedPill({ label, className, size = 'sm' }: { label: string; className?: string; size?: 'sm' | 'md' }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full bg-brand font-bold uppercase text-black',
        size === 'md' ? 'px-3 py-1 text-[11px] tracking-[0.12em]' : 'px-2 py-0.5 text-[10px] tracking-[0.1em]',
        className
      )}
    >
      <ShieldCheck weight="fill" className={size === 'md' ? 'h-3.5 w-3.5' : 'h-3 w-3'} aria-hidden="true" />
      {label}
    </span>
  );
}

interface GoogleRatingProps {
  rating: string;
  count?: string | null;
  label: string;
  className?: string;
}

export function GoogleRatingInline({ rating, count, label, className }: GoogleRatingProps) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap tabular-nums', className)} aria-label={label} title={label}>
      <Star weight="fill" className="h-3.5 w-3.5 text-amber-300/90" aria-hidden="true" />
      <span aria-hidden="true" className="font-semibold text-zinc-200">{rating}</span>
      {count ? <span aria-hidden="true" className="text-zinc-500">({count})</span> : null}
    </span>
  );
}

/**
 * Separate Instagram link for a card whose body is one big link. Sits above the stretched link
 * (relative z-10) so it never triggers the card navigation.
 */
export function InstagramButton({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="nofollow noopener noreferrer"
      aria-label={label}
      title={label}
      className={cn(
        'relative z-10 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition-colors hover:border-brand/40 hover:bg-brand/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
        className
      )}
    >
      <Instagram className="h-[18px] w-[18px]" aria-hidden="true" />
    </a>
  );
}
