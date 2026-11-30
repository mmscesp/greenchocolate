import type { FaqItem } from '@/lib/directory/scm-score';
import { ChevronDown } from '@/lib/icons';
import { cn } from '@/lib/utils';

interface FaqSectionProps {
  title: string;
  items: FaqItem[];
  id?: string;
  className?: string;
  /** Open the first answer by default (true); club pages keep every answer collapsed. */
  openFirst?: boolean;
}

/**
 * Server-rendered FAQ (native <details>, no client JS). The answers are always in the HTML,
 * so the visible text matches the FAQPage JSON-LD built from the same `items`.
 */
export function FaqSection({ title, items, id = 'faq', className, openFirst = true }: FaqSectionProps) {
  if (items.length === 0) return null;

  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={cn('scroll-mt-28', className)}>
      <h2 id={`${id}-heading`} className="font-serif text-xl font-bold leading-tight text-white sm:text-2xl">
        {title}
      </h2>
      <div className="mt-4 divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]">
        {items.map((item, index) => (
          <details key={`${index}-${item.q}`} className="group" open={openFirst && index === 0}>
            <summary className="flex min-h-[3.25rem] cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-left text-white marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand sm:px-5 [&::-webkit-details-marker]:hidden">
              <span className="text-[15px] font-semibold leading-6">{item.q}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="px-4 pb-4 text-[15px] leading-7 text-zinc-300 sm:px-5">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
