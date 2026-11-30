import { revalidateTag, unstable_cache } from 'next/cache';

/**
 * Shared data cache for the public club read models (home, directory, ranked page, hubs, club pages).
 *
 * The data changes rarely (imports, admin edits), so reads are served from Next's data cache and
 * refreshed at most hourly; admin / club-panel writes call `invalidatePublicClubData()` so edits
 * show up immediately. Cached functions must THROW on failure (never return an empty fallback),
 * so a transient DB error is never cached for an hour - callers keep their own try/catch fallback.
 */
export const PUBLIC_CLUB_DATA_TAG = 'public-club-data';
export const PUBLIC_DATA_REVALIDATE_SECONDS = 3600;

function isMissingIncrementalCache(error: unknown): boolean {
  return error instanceof Error && error.message.includes('incrementalCache missing');
}

/**
 * Wraps a public read in `unstable_cache` (tagged with PUBLIC_CLUB_DATA_TAG). Outside a Next.js
 * request/build (scripts, unit tests) it transparently calls the function directly.
 * Arguments and the return value must be JSON-serialisable (no Date/Map).
 */
export function cachePublicQuery<Args extends unknown[], Result>(
  fn: (...args: Args) => Promise<Result>,
  keyParts: string[]
): (...args: Args) => Promise<Result> {
  const cached = unstable_cache(fn, keyParts, {
    revalidate: PUBLIC_DATA_REVALIDATE_SECONDS,
    tags: [PUBLIC_CLUB_DATA_TAG],
  });

  return async (...args: Args) => {
    try {
      return await cached(...args);
    } catch (error) {
      if (isMissingIncrementalCache(error)) {
        return fn(...args);
      }
      throw error;
    }
  };
}

/** Expire every cached public club read (call after admin / club-panel writes). */
export function invalidatePublicClubData(): void {
  try {
    revalidateTag(PUBLIC_CLUB_DATA_TAG, { expire: 0 });
  } catch (error) {
    // Outside a request (scripts) there is nothing to invalidate.
    console.warn('invalidatePublicClubData skipped:', error instanceof Error ? error.message : error);
  }
}
