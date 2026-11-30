'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AlertOctagon } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { AGE_GATE_EXIT_URL as EXIT_URL, AGE_GATE_STORAGE_KEY as CONSENT_KEY } from '@/lib/age-gate';

const SUCCESS_MS = 650;
const LEAVE_MS = 220;

/**
 * Age gate (18+). Server-rendered for first-time visitors so it paints with the page (no late pop-in);
 * returning visitors never see it (lib/age-gate AGE_GATE_SCRIPT hides it before paint). Bottom sheet on
 * phones (thumb reach), centred card from `sm`. Motion is transform/opacity only; reduced motion is
 * neutralised in globals.css.
 */
export default function LegalDisclaimerModal() {
  const { t } = useLanguage();
  const dialogRef = useRef<HTMLDivElement>(null);
  const subscribeToConsent = useCallback((onStoreChange: () => void) => {
    window.addEventListener('storage', onStoreChange);
    window.addEventListener('legal-consent-updated', onStoreChange);
    return () => {
      window.removeEventListener('storage', onStoreChange);
      window.removeEventListener('legal-consent-updated', onStoreChange);
    };
  }, []);

  // Server snapshot = "gate open" (see above); the client snapshot unmounts it for returning visitors.
  const requiresConsent = useSyncExternalStore(
    subscribeToConsent,
    () => !localStorage.getItem(CONSENT_KEY),
    () => true,
  );
  const [phase, setPhase] = useState<'idle' | 'agreed' | 'leaving'>('idle');

  // From now on React handles the buttons (AGE_GATE_SCRIPT's pre-hydration fallback stands down).
  useEffect(() => {
    (window as Window & { __scmAgeGateHydrated?: boolean }).__scmAgeGateHydrated = true;
  }, []);

  // Move focus into the dialog (keyboard / screen readers start here; Tab reaches the buttons) without
  // drawing a focus ring on a button nobody has touched yet.
  useEffect(() => {
    if (requiresConsent) dialogRef.current?.focus({ preventScroll: true });
  }, [requiresConsent]);

  const handleAgree = () => {
    if (phase !== 'idle') return;
    setPhase('agreed');
    window.setTimeout(() => setPhase('leaving'), SUCCESS_MS);
    window.setTimeout(() => {
      try {
        localStorage.setItem(CONSENT_KEY, 'true');
      } catch {
        // Storage blocked: still let the visitor in for this page view.
        document.documentElement.setAttribute('data-age-decided', '');
      }
      window.dispatchEvent(new Event('legal-consent-updated'));
    }, SUCCESS_MS + LEAVE_MS);
  };

  const handleDecline = () => {
    window.location.href = EXIT_URL;
  };

  if (!requiresConsent) return null;

  const leaving = phase === 'leaving';

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      data-age-gate=""
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      aria-describedby="age-gate-intro"
      className={`fixed inset-0 z-[9999] flex items-end outline-none justify-center bg-bg-base/80 sm:items-center sm:p-6 sm:backdrop-blur-md ${
        leaving ? 'animate-out fade-out fill-mode-forwards duration-200' : 'animate-in fade-in duration-200'
      }`}
    >
      {/* Brand glow behind the sheet (static gradient: no per-frame cost). */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_32rem_at_50%_110%,hsl(var(--brand)/0.16),transparent_70%)] sm:bg-[radial-gradient(40rem_28rem_at_50%_40%,hsl(var(--brand)/0.14),transparent_70%)]" />

      <div
        className={`relative w-full overflow-hidden rounded-t-[28px] border border-b-0 border-white/[0.09] bg-[#0a131d] shadow-[0_-24px_80px_-32px_rgba(0,0,0,0.9)] sm:max-w-[27rem] sm:rounded-[28px] sm:border-b sm:shadow-[0_32px_90px_-36px_rgba(0,0,0,0.95)] ${
          leaving
            ? 'animate-out slide-out-to-bottom-4 fade-out fill-mode-forwards duration-200 sm:slide-out-to-bottom-0 sm:zoom-out-95'
            : 'animate-in slide-in-from-bottom-6 fade-in duration-300 ease-out sm:slide-in-from-bottom-0 sm:zoom-in-95'
        }`}
      >
        <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-brand/70 to-transparent" />
        {/* Sheet grabber (phones): signals a sheet, not a page. */}
        <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-white/15 sm:hidden" />

        <div className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-8 sm:pb-8 sm:pt-8">
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-brand/25 bg-brand/[0.08] font-sans text-lg font-bold tracking-tight text-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
            >
              18+
            </div>
            <h2 id="age-gate-title" className="font-serif text-[1.625rem] font-bold leading-[1.1] tracking-[-0.01em] text-white [text-wrap:balance] sm:text-[1.75rem]">
              {t('trust.legal_modal.title')}
            </h2>
          </div>

          <p id="age-gate-intro" className="mt-4 text-[15px] leading-6 text-zinc-300 [text-wrap:pretty]">
            {t('trust.legal_modal.intro')}
          </p>

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-300/[0.14] bg-amber-300/[0.05] p-3.5">
            <AlertOctagon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-300/90" />
            <p className="text-[13px] leading-5 text-zinc-400">
              <span className="block font-semibold text-zinc-100">{t('trust.legal_modal.warning_title')}</span>
              {t('trust.legal_modal.warning_body')}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-2">
            <Button
              data-age-agree=""
              onClick={handleAgree}
              aria-live="polite"
              className={`relative h-[3.25rem] w-full overflow-hidden rounded-2xl text-[15px] font-semibold transition-colors ${
                phase === 'idle' ? 'bg-brand text-bg-base hover:bg-brand-light' : 'bg-emerald-500 text-bg-base hover:bg-emerald-500'
              }`}
            >
              {phase === 'idle' ? (
                t('trust.legal_modal.agree')
              ) : (
                <span className="inline-flex items-center animate-in fade-in duration-150">
                  <svg viewBox="0 0 24 24" className="mr-2 h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6L9 17l-5-5" pathLength={1} className="legal-check-draw" />
                  </svg>
                  {t('trust.legal_modal.verified')}
                </span>
              )}
            </Button>
            <button
              type="button"
              data-age-exit=""
              onClick={handleDecline}
              className="h-11 w-full rounded-2xl text-sm font-medium text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
            >
              {t('trust.legal_modal.exit')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
