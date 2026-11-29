import { ANALYTICS_SESSION_STORAGE_KEY, canUseMeasurement } from '@/lib/consent';

export type AnalyticsValue = string | number | boolean | null | undefined;
export type AnalyticsPayload = Record<string, AnalyticsValue>;

let analyticsContext: AnalyticsPayload = {};

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  }
}

function toGtagParams(payload: Record<string, unknown>): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (key === 'event' || key === 'timestamp' || key === 'session_id') continue;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      params[key] = value;
    }
  }
  return params;
}

export function trackEvent(event: string, payload: AnalyticsPayload = {}): void {
  if (typeof window === 'undefined') return;
  if (!canUseMeasurement()) return;

  const sessionId = getAnalyticsSessionId();
  if (!sessionId) return;
  const pagePath = window.location.pathname;

  const eventPayload: Record<string, unknown> = {
    event,
    ...analyticsContext,
    session_id: sessionId,
    page_path: pagePath,
    ...payload,
    timestamp: Date.now(),
  };

  if (window.dataLayer) {
    window.dataLayer.push(eventPayload);
  }

  // GA4 (gtag.js) when configured; consent-gated above, Consent Mode handles storage.
  if (typeof window.gtag === 'function') {
    window.gtag('event', event, toGtagParams(eventPayload));
  }

  window.dispatchEvent(
    new CustomEvent('scm:analytics', {
      detail: eventPayload,
    })
  );
}

export function setAnalyticsContext(context: AnalyticsPayload): void {
  analyticsContext = {
    ...analyticsContext,
    ...context,
  };
}

export function clearAnalyticsContext(keys?: string[]): void {
  if (!keys || keys.length === 0) {
    analyticsContext = {};
    return;
  }

  for (const key of keys) {
    delete analyticsContext[key];
  }
}

export function getAnalyticsSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  if (!canUseMeasurement()) return null;

  const existing = window.localStorage.getItem(ANALYTICS_SESSION_STORAGE_KEY);
  if (existing) return existing;

  const created = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(ANALYTICS_SESSION_STORAGE_KEY, created);
  return created;
}
