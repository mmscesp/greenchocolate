'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** Media-query match; false on the server and first paint (no hydration mismatch). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (callback: () => void) => {
      if (typeof window.matchMedia !== 'function') return () => undefined;
      const media = window.matchMedia(query);
      media.addEventListener('change', callback);
      return () => media.removeEventListener('change', callback);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => (typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false),
    () => false
  );
}

export const DESKTOP_QUERY = '(min-width: 1024px)';

/** Same semantics as framer-motion's useReducedMotion (false on the server / first paint). */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
