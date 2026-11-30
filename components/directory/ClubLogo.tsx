import Image from 'next/image';
import { cn } from '@/lib/utils';

/**
 * Square club logo tile. `logoUrl` points at a pre-rendered square webp (logo already padded and placed
 * on a background that suits it), so this component only frames it. Without a logo it renders a calm
 * monogram tile, never a stock or venue photo.
 */
interface ClubLogoProps {
  name: string;
  logoUrl?: string | null;
  size?: number;
  className?: string;
  priority?: boolean;
}

const MONOGRAM_HUES = [168, 186, 152, 200, 140, 175];

/** Initials used by the monogram tile (also used by map pins). */
export function monogram(name: string): string {
  const words = name
    .replace(/\b(the|club|social|cannabis|weed|bcn|barcelona|asociaci[oó]n|associaci[oó])\b/gi, ' ')
    .split(/[\s\-_.]+/)
    .filter(Boolean);
  const source = words.length ? words : name.split(/\s+/);
  return source
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

/** Stable teal-family hue for a club's monogram tile. */
export function hueFor(name: string): number {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return MONOGRAM_HUES[hash % MONOGRAM_HUES.length];
}

export function ClubLogo({ name, logoUrl, size = 64, className = '', priority = false }: ClubLogoProps) {
  const frame = cn('relative shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/10', className);
  if (logoUrl) {
    return (
      <span className={cn('block', frame)} style={{ width: size, height: size, minWidth: size }}>
        {/* Fixed-size tile: width/height give a compact 1x/2x srcset (a `fill` + `sizes` image lists
            every device width, ~2 KB of HTML per tile across long club lists). */}
        <Image src={logoUrl} alt={`${name} logo`} width={size} height={size} className="h-full w-full object-cover" priority={priority} />
      </span>
    );
  }
  const hue = hueFor(name);
  return (
    <span
      className={cn(frame, 'flex items-center justify-center font-semibold tracking-wide text-white/90')}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.34),
        background: `radial-gradient(120% 120% at 0% 0%, hsl(${hue} 42% 26%), hsl(${hue} 50% 11%))`,
      }}
      aria-label={`${name} logo placeholder`}
      role="img"
    >
      {monogram(name) || name.charAt(0).toUpperCase()}
    </span>
  );
}
