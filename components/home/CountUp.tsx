'use client';

import { useEffect, useRef } from 'react';

/**
 * A number that ticks up to its value once on load. The final value is server-rendered (no layout
 * shift, crawlable); the tick only runs with motion allowed. Width is reserved with tabular figures.
 */
export default function CountUp({ value, locale, className }: { value: number; locale: string; className?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || value <= 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const format = new Intl.NumberFormat(locale);
    const from = Math.round(value * 0.35);
    const duration = 1400;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = format.format(Math.round(from + (value - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      node.textContent = format.format(value);
    };
  }, [locale, value]);

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: 'tabular-nums', display: 'inline-block', minWidth: `${String(value).length}ch` }}>
      {new Intl.NumberFormat(locale).format(value)}
    </span>
  );
}
