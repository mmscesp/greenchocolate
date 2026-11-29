import { Suspense } from 'react';
import Script from 'next/script';
import { CONSENT_POLICY_VERSION, CONSENT_STORAGE_KEY } from '@/lib/consent';
import GoogleAnalyticsPageView from './GoogleAnalyticsPageView';

const GA_MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/;

export function getGaMeasurementId(): string | null {
  const raw = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim().toUpperCase();
  return raw && GA_MEASUREMENT_ID_PATTERN.test(raw) ? raw : null;
}

/**
 * Builds the inline bootstrap: Consent Mode v2 defaults (all denied) are queued BEFORE
 * gtag.js loads, the visitor's stored SCM consent choice is restored synchronously, then
 * GA4 is configured without an automatic page_view (sent by GoogleAnalyticsPageView).
 */
export function buildGtagBootstrapScript(measurementId: string): string {
  const id = JSON.stringify(measurementId);
  const storageKey = JSON.stringify(CONSENT_STORAGE_KEY);
  const policyVersion = JSON.stringify(CONSENT_POLICY_VERSION);

  return [
    'window.dataLayer = window.dataLayer || [];',
    'function gtag(){window.dataLayer.push(arguments);}',
    'window.gtag = gtag;',
    "gtag('consent', 'default', {analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500});",
    'try {',
    `  var scmConsent = JSON.parse(window.localStorage.getItem(${storageKey}) || 'null');`,
    `  if (scmConsent && scmConsent.version === ${policyVersion} && scmConsent.categories) {`,
    "    var scmAds = scmConsent.categories.marketing === true ? 'granted' : 'denied';",
    "    gtag('consent', 'update', {analytics_storage: scmConsent.categories.measurement === true ? 'granted' : 'denied', ad_storage: scmAds, ad_user_data: scmAds, ad_personalization: scmAds});",
    '  }',
    '} catch (e) {}',
    "gtag('js', new Date());",
    `gtag('config', ${id}, {send_page_view: false});`,
  ].join('\n');
}

/** GA4 + Google Consent Mode v2. Renders nothing when NEXT_PUBLIC_GA_MEASUREMENT_ID is unset/invalid. */
export default function GoogleAnalytics() {
  const measurementId = getGaMeasurementId();
  if (!measurementId) {
    return null;
  }

  return (
    <>
      {/* Plain inline script: server-rendered, so it runs during HTML parse, before hydration and before gtag.js. */}
      <script
        id="ga4-consent-bootstrap"
        dangerouslySetInnerHTML={{ __html: buildGtagBootstrapScript(measurementId) }}
      />
      <Script
        id="ga4-gtag-js"
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
        strategy="afterInteractive"
      />
      <Suspense fallback={null}>
        <GoogleAnalyticsPageView measurementId={measurementId} />
      </Suspense>
    </>
  );
}
