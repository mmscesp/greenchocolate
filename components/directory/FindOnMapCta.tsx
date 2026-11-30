import Link from 'next/link';
import { ArrowRight, MapPinned } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FindOnMapCtaProps {
  href: string;
  title: string;
  body: string;
  cta: string;
  className?: string;
}

/**
 * One quiet band that sends readers from editorial content back to the directory map.
 * Hooks-free and server-safe, so it renders in both the editorial index (server) and article
 * pages (client).
 */
export function FindOnMapCta({ href, title, body, cta, className }: FindOnMapCtaProps) {
  return (
    <aside
      className={cn(
        'relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-brand/25 bg-brand/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(28rem_10rem_at_100%_0%,hsl(var(--brand)/0.14),transparent_70%)]"
      />
      <span className="relative flex min-w-0 items-start gap-3.5">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-black">
          <MapPinned className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block font-serif text-xl font-bold leading-tight text-white">{title}</span>
          <span className="mt-1 block text-[14px] leading-6 text-zinc-300">{body}</span>
        </span>
      </span>
      <Link
        href={href}
        className="relative inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-black transition-colors hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        {cta}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </aside>
  );
}
