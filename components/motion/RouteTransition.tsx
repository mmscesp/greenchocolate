'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';

interface RouteTransitionProps {
  children: React.ReactNode;
}

/**
 * Remounts the page per pathname and fades the new page in after a client navigation (CSS only;
 * globals.css neutralises it for reduced motion). The first page load is never animated, so the
 * server-rendered content paints immediately (LCP).
 */
export default function RouteTransition({ children }: RouteTransitionProps) {
  const pathname = usePathname();
  const [initialPathname] = useState(pathname);
  const shouldAnimate = pathname !== initialPathname;

  return (
    <div key={pathname} className={shouldAnimate ? 'animate-in fade-in slide-in-from-bottom-3 duration-300' : undefined}>
      {children}
    </div>
  );
}
