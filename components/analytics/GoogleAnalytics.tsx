import { Suspense } from 'react';
import { CONSENT_POLICY_VERSION, CONSENT_STORAGE_KEY } from '@/lib/consent';
import GoogleAnalyticsPageView from './GoogleAnalyticsPageView';

// GA4 measurement ids are G-XXXX; Google tag ids (GT-XXXX) load the same gtag.js.
const GA_MEASUREMENT_ID_PATTERN = /^(?:G|GT)-[A-Z0-9]{4,20}$/;
const GTM_CONTAINER_ID_PATTERN = /^GTM-[A-Z0-9]{4,12}$/;

/** Trims and strips wrapping quotes that are easy to paste into a hosting dashboard. */
function normalizeTagId(value: string | undefined): string | undefined {
  return value?.trim().replace(/^['"]+|['"]+$/g, '').trim().toUpperCase();
}

export function getGaMeasurementId(): string | null {
  const raw = normalizeTagId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
  return raw && GA_MEASUREMENT_ID_PATTERN.test(raw) ? raw : null;
}

export function getGtmContainerId(): string | null {
  const raw = normalizeTagId(process.env.NEXT_PUBLIC_GTM_ID);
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
 * Inline loader (the same pattern as Google's own GTM snippet, so tag detection sees it in the HTML):
 * injects the tag scripts after the window `load` event and the next idle period, so ~180 KB+ of
 * Google JS never competes with first paint, hydration or the hero animations.
 */
export function buildTagLoaderScript(srcs: string[]): string {
  return [
    '(function(){',
    `  var srcs = ${JSON.stringify(srcs)};`,
    '  function inject(){ srcs.forEach(function(src){ var s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); }); }',
    '  function idle(){ if (window.requestIdleCallback) window.requestIdleCallback(inject, {timeout: 3000}); else setTimeout(inject, 1500); }',
    '  if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, {once: true});',
    '})();',
  ].join('\n');
}

/**
 * Google Tag Manager and/or GA4 behind Google Consent Mode v2.
 * - NEXT_PUBLIC_GTM_ID (GTM-XXXX): loads the GTM container; page views are pushed as `scm_page_view`.
 * - NEXT_PUBLIC_GA_MEASUREMENT_ID (G-XXXX): loads GA4 directly via gtag.js.
 * When a GTM container is set, GA4 is expected inside it (its Google tag), so the GA env var is
 * ignored: loading gtag.js directly as well double-counts every page view.
 * Renders nothing when neither id is set/valid.
 */
export default function GoogleAnalytics() {
  const gtmContainerId = getGtmContainerId();
  const measurementId = gtmContainerId ? null : getGaMeasurementId();
  const tagSrcs = [
    gtmContainerId ? `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmContainerId)}` : null,
    measurementId ? `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}` : null,
  ].filter((src): src is string => src !== null);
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
      {/* Server-rendered loader: in the HTML for Google's tag detection, runs after page load. */}
      <script id="google-tag-loader" dangerouslySetInnerHTML={{ __html: buildTagLoaderScript(tagSrcs) }} />
      <Suspense fallback={null}>
        <GoogleAnalyticsPageView measurementId={measurementId} />
      </Suspense>
    </>
  );
}
