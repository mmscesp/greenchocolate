import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAnalyticsSessionId, trackEvent } from '@/lib/analytics';
import { setConsentSnapshotForTesting } from '@/lib/consent';

describe('analytics consent gating', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.dataLayer = [];
    delete window.gtag;
    setConsentSnapshotForTesting(null);
  });

  it('does not create a session id or emit events before measurement consent', () => {
    trackEvent('test_event', { value: 'blocked' });

    expect(window.localStorage.getItem('scm.analytics.session_id')).toBeNull();
    expect(window.dataLayer).toEqual([]);
    expect(getAnalyticsSessionId()).toBeNull();
  });

  it('emits events and persists a session id after measurement consent', () => {
    setConsentSnapshotForTesting({
      version: '2026-05-12',
      updatedAt: '2026-05-12T00:00:00.000Z',
      categories: {
        necessary: true,
        functional: false,
        measurement: true,
        marketing: false,
      },
    });

    trackEvent('test_event', { value: 'allowed' });

    expect(window.localStorage.getItem('scm.analytics.session_id')).toMatch(/^sess_/);
    expect(window.dataLayer).toEqual([
      expect.objectContaining({
        event: 'test_event',
        value: 'allowed',
        session_id: expect.stringMatching(/^sess_/),
      }),
    ]);
    expect(getAnalyticsSessionId()).toMatch(/^sess_/);
  });

  it('does not call gtag before measurement consent', () => {
    const gtag = vi.fn();
    window.gtag = gtag;

    trackEvent('test_event', { value: 'blocked' });

    expect(gtag).not.toHaveBeenCalled();
  });

  it('forwards events to GA4 via gtag when available, keeping dataLayer and CustomEvent behaviour', () => {
    setConsentSnapshotForTesting({
      version: '2026-05-12',
      updatedAt: '2026-05-12T00:00:00.000Z',
      categories: {
        necessary: true,
        functional: false,
        measurement: true,
        marketing: false,
      },
    });
    const gtag = vi.fn();
    window.gtag = gtag;
    const listener = vi.fn();
    window.addEventListener('scm:analytics', listener);

    trackEvent('club_view', { club_slug: 'club-311-barcelona', position: 2, empty: undefined });
    window.removeEventListener('scm:analytics', listener);

    expect(gtag).toHaveBeenCalledWith(
      'event',
      'club_view',
      expect.objectContaining({ club_slug: 'club-311-barcelona', position: 2, page_path: '/' })
    );
    const params = gtag.mock.calls[0][2] as Record<string, unknown>;
    expect(params).not.toHaveProperty('event');
    expect(params).not.toHaveProperty('session_id');
    expect(params).not.toHaveProperty('empty');
    expect(window.dataLayer).toEqual([expect.objectContaining({ event: 'club_view' })]);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
