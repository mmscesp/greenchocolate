import type { FaqItem } from '@/lib/directory/scm-score';
import { ChevronDown } from '@/lib/icons';
import { cn } from '@/lib/utils';

interface FaqSectionProps {
  title: string;
  items: FaqItem[];
  id?: string;
  className?: string;
}

/**
 * Server-rendered FAQ (native <details>, no client JS). The answers are always in the HTML,
 * so the visible text matches the FAQPage JSON-LD built from the same `items`.
 */
export function FaqSection({ title, items, id = 'faq', className }: FaqSectionProps) {
  if (items.length === 0) return null;

  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={cn('scroll-mt-28', className)}>
      <h2 id={`${id}-heading`} className="font-serif text-2xl font-bold text-white md:text-3xl">
        {title}
      </h2>
      <div className="mt-6 divide-y divide-white/10 overflow-hidden rounded-[1.5rem] border border-white/10 bg-white/[0.03]">
        {items.map((item, index) => (
          <details key={`${index}-${item.q}`} className="group px-5 py-4 md:px-6" open={index === 0}>
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-left text-base font-semibold text-white marker:hidden [&::-webkit-details-marker]:hidden">
              <h3 className="text-base font-semibold leading-6">{item.q}</h3>
              <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-brand transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="mt-3 text-sm leading-7 text-zinc-300 md:text-base">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
