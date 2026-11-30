import { afterEach, describe, expect, it } from 'vitest';
import { buildGtagBootstrapScript, getGaMeasurementId } from '@/components/analytics/GoogleAnalytics';

const original = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

function runBootstrap(id: string): unknown[][] {
  new Function(buildGtagBootstrapScript(id))();
  return (window.dataLayer ?? []).map((entry) => Array.from(entry as unknown as ArrayLike<unknown>));
}

describe('GA4 bootstrap', () => {
  afterEach(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    else process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = original;
    window.localStorage.clear();
    delete window.gtag;
    window.dataLayer = [];
  });

  it('is disabled without a valid measurement id', () => {
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    expect(getGaMeasurementId()).toBeNull();
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-ABC');alert(1);//";
    expect(getGaMeasurementId()).toBeNull();
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = 'G-ABC123XYZ9';
    expect(getGaMeasurementId()).toBe('G-ABC123XYZ9');
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = ' "g-zbnnf919gx" ';
    expect(getGaMeasurementId()).toBe('G-ZBNNF919GX');
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = 'GT-ABCD1234';
    expect(getGaMeasurementId()).toBe('GT-ABCD1234');
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = '16449250553';
    expect(getGaMeasurementId()).toBeNull();
  });

  it('queues consent default (denied) first and config without automatic page_view last', () => {
    const calls = runBootstrap('G-TEST1234');

    expect(calls[0]).toEqual([
      'consent',
      'default',
      {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        wait_for_update: 500,
      },
    ]);
    expect(calls.at(-1)).toEqual(['config', 'G-TEST1234', { send_page_view: false }]);
    expect(calls.some((call) => call[0] === 'consent' && call[1] === 'update')).toBe(false);
  });

  it('restores granted measurement consent from storage before config', () => {
    window.localStorage.setItem(
      'scm.cookie_consent.v1',
      JSON.stringify({
        version: process.env.NEXT_PUBLIC_SCM_COOKIE_POLICY_VERSION ?? '2026-05-12',
        updatedAt: '2026-05-12T00:00:00.000Z',
        categories: { necessary: true, functional: false, measurement: true, marketing: false },
      })
    );

    const calls = runBootstrap('G-TEST1234');

    expect(calls[1]).toEqual([
      'consent',
      'update',
      { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' },
    ]);
  });
});

describe('GTM container', () => {
  const originalGtm = process.env.NEXT_PUBLIC_GTM_ID;
  afterEach(() => {
    if (originalGtm === undefined) delete process.env.NEXT_PUBLIC_GTM_ID;
    else process.env.NEXT_PUBLIC_GTM_ID = originalGtm;
    window.localStorage.clear();
    delete window.gtag;
    window.dataLayer = [];
  });

  it('accepts only well-formed container ids', async () => {
    const { getGtmContainerId } = await import('@/components/analytics/GoogleAnalytics');
    delete process.env.NEXT_PUBLIC_GTM_ID;
    expect(getGtmContainerId()).toBeNull();
    process.env.NEXT_PUBLIC_GTM_ID = "GTM-ABC');alert(1);//";
    expect(getGtmContainerId()).toBeNull();
    process.env.NEXT_PUBLIC_GTM_ID = 'gtm-55br2h3l';
    expect(getGtmContainerId()).toBe('GTM-55BR2H3L');
  });

  it('queues consent default first and gtm.start last, without a GA4 config when only GTM is set', () => {
    new Function(buildGtagBootstrapScript(null, 'GTM-55BR2H3L'))();
    const entries = window.dataLayer ?? [];
    const first = Array.from(entries[0] as unknown as ArrayLike<unknown>);
    expect(first.slice(0, 2)).toEqual(['consent', 'default']);
    const last = entries[entries.length - 1] as Record<string, unknown>;
    expect(last.event).toBe('gtm.js');
    const hasConfig = entries.some((e) => Array.isArray(Array.from(e as unknown as ArrayLike<unknown>)) && Array.from(e as unknown as ArrayLike<unknown>)[0] === 'config');
    expect(hasConfig).toBe(false);
  });
});
