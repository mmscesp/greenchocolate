'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SnapRailProps {
  children: ReactNode;
  labels: { previous: string; next: string; region: string };
  /** Extra classes on the scrolling list (gap, padding). */
  listClassName?: string;
  className?: string;
  /** Left side of the control row under the rail (e.g. a "see all" link). */
  footer?: ReactNode;
}

/**
 * Horizontal snap carousel: native swipe on touch, arrow buttons on wide screens. Children are
 * the `<li>` items (server-rendered). Buttons disable at either end.
 */
export default function SnapRail({ children, labels, listClassName, className, footer }: SnapRailProps) {
  const listRef = useRef<HTMLUListElement | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    setEdges({ start: list.scrollLeft <= 4, end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update();
    const list = listRef.current;
    if (!list) return;
    list.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      list.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [update]);

  const scroll = (direction: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollBy({ left: direction * list.clientWidth * 0.85, behavior: reduce ? 'auto' : 'smooth' });
  };

  const button =
    'inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.04] text-white transition-colors hover:border-white/30 hover:bg-white/[0.08] disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

  return (
    <div className={cn('relative', className)} role="region" aria-label={labels.region}>
      <ul
        ref={listRef}
        className={cn(
          'flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          listClassName
        )}
      >
        {children}
      </ul>
      <div className={cn('mt-3 min-h-[2.75rem] items-center justify-between gap-4', footer ? 'flex' : 'hidden sm:flex')}>
        <div className="min-w-0">{footer}</div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button type="button" className={button} onClick={() => scroll(-1)} disabled={edges.start} aria-label={labels.previous}>
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" className={button} onClick={() => scroll(1)} disabled={edges.end} aria-label={labels.next}>
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
