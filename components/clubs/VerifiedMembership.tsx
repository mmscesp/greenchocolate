'use client';

import { useEffect, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import type { Club } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Membership (pre-registration) flow for SCM Verified profiles.
 * The page is a server component, so every CTA is a tiny client button that dispatches one window
 * event; a single <MembershipModalHost> owns the modal state.
 */
const OPEN_EVENT = 'scm:open-membership';

// The modal (form, radix select, framer-motion) is fetched on first open, not with the page.
const MembershipApplicationModal = dynamic(() => import('@/components/clubs/MembershipApplicationModal'), { ssr: false });

export function openMembershipModal() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

interface MembershipButtonProps {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  id?: string;
  tabIndex?: number;
}

export function MembershipButton({ children, className, disabled = false, id, tabIndex }: MembershipButtonProps) {
  return (
    <button
      id={id}
      tabIndex={tabIndex}
      type="button"
      onClick={openMembershipModal}
      disabled={disabled}
      className={cn(
        'inline-flex min-h-[3rem] items-center justify-center gap-2 rounded-full bg-brand px-6 text-center text-sm font-bold leading-tight text-bg-base shadow-[0_10px_30px_hsl(var(--brand)/0.28)] transition hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
        className
      )}
    >
      {children}
    </button>
  );
}

export function MembershipModalHost({ club, clubImage }: { club: Club; clubImage: string }) {
  const [open, setOpen] = useState(false);
  // Mounted on first open (then kept so the close animation can run).
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!club.allowsPreRegistration) return;
    const handleOpen = () => {
      setMounted(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_EVENT, handleOpen);
  }, [club.allowsPreRegistration]);

  if (!mounted) return null;
  return <MembershipApplicationModal club={club} isOpen={open} onClose={() => setOpen(false)} clubImage={clubImage} />;
}

/**
 * Mobile-only bottom bar that appears once the hero CTA (`watchId`) has scrolled out of view,
 * so the membership request is always one tap away on small screens.
 */
export function MobileMembershipBar({
  watchId,
  title,
  subtitle,
  label,
  disabled = false,
}: {
  watchId: string;
  title: string;
  subtitle: string;
  label: string;
  disabled?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(watchId);
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [watchId]);

  return (
    <div
      aria-hidden={!visible}
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-bg-base/90 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl transition-transform duration-300 motion-reduce:transition-none sm:hidden',
        visible ? 'translate-y-0' : 'pointer-events-none translate-y-full'
      )}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{title}</p>
          <p className="truncate text-xs text-brand">{subtitle}</p>
        </div>
        <MembershipButton disabled={disabled} tabIndex={visible ? undefined : -1} className="min-h-[2.75rem] shrink-0 px-5 text-[13px]">
          {label}
        </MembershipButton>
      </div>
    </div>
  );
}
