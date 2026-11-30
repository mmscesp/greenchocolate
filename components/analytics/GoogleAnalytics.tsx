import { Suspense } from 'react';
import Script from 'next/script';
import { CONSENT_POLICY_VERSION, CONSENT_STORAGE_KEY } from '@/lib/consent';
import GoogleAnalyticsPageView from './GoogleAnalyticsPageView';

const GA_MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/;
const GTM_CONTAINER_ID_PATTERN = /^GTM-[A-Z0-9]{4,12}$/;

export function getGaMeasurementId(): string | null {
  const raw = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim().toUpperCase();
  return raw && GA_MEASUREMENT_ID_PATTERN.test(raw) ? raw : null;
}

export function getGtmContainerId(): string | null {
  const raw = process.env.NEXT_PUBLIC_GTM_ID?.trim().toUpperCase();
  return raw && GTM_CONTAINER_ID_PATTERN.test(raw) ? raw : null;
}

/**
 * Builds the inline bootstrap: Consent Mode v2 defaults (all denied) are queued BEFORE
 * gtag.js / gtm.js load, the visitor's stored SCM consent choice is restored synchronously,
 * then (when a GA4 id is set) GA4 is configured without an automatic page_view (sent by
 * GoogleAnalyticsPageView). With a GTM container, the `gtm.start` event is queued last.
 */
export function buildGtagBootstrapScript(measurementId: string | null, gtmContainerId: string | null = null): string {
  const storageKey = JSON.stringify(CONSENT_STORAGE_KEY);
  const policyVersion = JSON.stringify(CONSENT_POLICY_VERSION);

  const lines = [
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
  ];
  if (measurementId) {
    lines.push("gtag('js', new Date());", `gtag('config', ${JSON.stringify(measurementId)}, {send_page_view: false});`);
  }
  if (gtmContainerId) {
    lines.push("window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});");
  }
  return lines.join('\n');
}

/**
 * Google Tag Manager and/or GA4 behind Google Consent Mode v2.
 * - NEXT_PUBLIC_GTM_ID (GTM-XXXX): loads the GTM container; page views are pushed as `scm_page_view`.
 * - NEXT_PUBLIC_GA_MEASUREMENT_ID (G-XXXX): loads GA4 directly via gtag.js.
 * Use ONE place for GA4: either set the GA env var, or add a GA4 tag inside GTM — not both,
 * otherwise page views are counted twice. Renders nothing when neither id is set/valid.
 */
export default function GoogleAnalytics() {
  const measurementId = getGaMeasurementId();
  const gtmContainerId = getGtmContainerId();
  if (!measurementId && !gtmContainerId) {
    return null;
  }

  return (
    <>
      {/* Plain inline script: server-rendered, so it runs during HTML parse, before hydration and before gtag.js/gtm.js. */}
      <script
        id="ga4-consent-bootstrap"
        dangerouslySetInnerHTML={{ __html: buildGtagBootstrapScript(measurementId, gtmContainerId) }}
      />
      {gtmContainerId ? (
        <Script
          id="gtm-container-js"
          src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmContainerId)}`}
          strategy="afterInteractive"
        />
      ) : null}
      {measurementId ? (
        <Script
          id="ga4-gtag-js"
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
          strategy="afterInteractive"
        />
      ) : null}
      <Suspense fallback={null}>
        <GoogleAnalyticsPageView measurementId={measurementId} />
      </Suspense>
    </>
  );
}
