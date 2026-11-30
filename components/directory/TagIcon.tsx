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
  Sparkles,
  Sun,
  Trophy,
  Tv,
  Users,
  UtensilsCrossed,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import type { ResolvedTag } from '@/lib/directory/tags';
import { cn } from '@/lib/utils';

/** lucide-react components for the icon names used in lib/directory/tags.ts. */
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

export function TagIcon({ name, className }: { name: string; className?: string }) {
  const Icon = TAG_ICONS[name] ?? Sparkles;
  return <Icon className={className} aria-hidden="true" strokeWidth={1.8} />;
}

/** Icon chip for a resolved vibe/amenity tag. */
export function TagChip({ tag, className }: { tag: ResolvedTag; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex min-h-[2.25rem] items-center gap-2 rounded-full border px-3.5 text-sm font-medium',
        tag.kind === 'vibe' ? 'border-brand/25 bg-brand/[0.08] text-zinc-100' : 'border-white/10 bg-white/[0.04] text-zinc-200',
        className
      )}
    >
      <TagIcon name={tag.icon} className={cn('h-4 w-4 shrink-0', tag.kind === 'vibe' ? 'text-brand' : 'text-zinc-400')} />
      {tag.label}
    </span>
  );
}
