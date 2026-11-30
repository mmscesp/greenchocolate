'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { CONSENT_EVENT_NAME, applyStoredGoogleConsent } from '@/lib/consent';

/**
 * Sends a GA4 page_view on every App Router navigation (gtag is configured with
 * send_page_view: false). Consent Mode decides whether cookies are used.
 */
export default function GoogleAnalyticsPageView({ measurementId }: { measurementId: string | null }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? '';

  // Keep gtag's consent state in sync with the SCM consent manager.
  useEffect(() => {
    applyStoredGoogleConsent();
    window.addEventListener(CONSENT_EVENT_NAME, applyStoredGoogleConsent);
    return () => window.removeEventListener(CONSENT_EVENT_NAME, applyStoredGoogleConsent);
  }, []);

  useEffect(() => {
    if (!pathname) return;

    const pagePath = search ? `${pathname}?${search}` : pathname;
    // Defer one tick so document.title reflects the new route's metadata.
    const timer = window.setTimeout(() => {
      const pageLocation = `${window.location.origin}${pagePath}`;
      // GTM: a custom event that container tags (e.g. a GA4 event tag) can trigger on.
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'scm_page_view', page_path: pagePath, page_location: pageLocation, page_title: document.title });
      // Direct GA4 (only when NEXT_PUBLIC_GA_MEASUREMENT_ID is set).
      if (measurementId && typeof window.gtag === 'function') {
        window.gtag('event', 'page_view', {
          send_to: measurementId,
          page_path: pagePath,
          page_location: pageLocation,
          page_title: document.title,
        });
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [measurementId, pathname, search]);

  return null;
}
