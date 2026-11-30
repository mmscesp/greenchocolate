'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X } from '@/lib/icons';

export interface LightboxPhoto {
  src: string;
  alt: string;
}

export interface LightboxLabels {
  close: string;
  previous: string;
  next: string;
  /** "Photo {{index}} of {{total}}" */
  counter: string;
}

export const photoCounter = (template: string, index: number, total: number) =>
  template.replace('{{index}}', String(index)).replace('{{total}}', String(total));

/** Open/close state for a lightbox; focus returns to the element that opened it. */
export function useLightbox(total: number) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const open = useCallback((index: number, trigger?: HTMLElement | null) => {
    lastTriggerRef.current = trigger ?? null;
    setOpenIndex(index);
  }, []);
  const close = useCallback(() => {
    setOpenIndex(null);
    lastTriggerRef.current?.focus();
  }, []);
  const step = useCallback(
    (delta: number) => setOpenIndex((current) => (current === null ? current : (current + delta + total) % total)),
    [total]
  );

  return { openIndex, open, close, step };
}

/** Full-screen photo viewer: keyboard arrows, swipe, Escape; locks page scroll while open. */
export function PhotoLightbox({
  photos,
  index,
  labels,
  onClose,
  onStep,
}: {
  photos: LightboxPhoto[];
  index: number;
  labels: LightboxLabels;
  onClose: () => void;
  onStep: (delta: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const touchStartXRef = useRef(0);
  const total = photos.length;
  const photo = photos[index];

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowRight') onStep(1);
      else if (event.key === 'ArrowLeft') onStep(-1);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose, onStep]);

  if (!photo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photoCounter(labels.counter, index + 1, total)}
      className="fixed inset-0 z-[100] flex flex-col bg-black/95 backdrop-blur-sm"
      onTouchStart={(event) => {
        touchStartXRef.current = event.touches[0]?.clientX ?? 0;
      }}
      onTouchEnd={(event) => {
        const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
        if (Math.abs(delta) > 50) onStep(delta < 0 ? 1 : -1);
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 text-sm text-zinc-300">
        <span className="tabular-nums">
          {index + 1} / {total}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <X className="h-6 w-6" />
        </button>
      </div>
      <div className="relative flex-1" onClick={onClose}>
        <Image
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="100vw"
          className="object-contain p-2 sm:p-8"
          onClick={(event) => event.stopPropagation()}
        />
      </div>
      {total > 1 ? (
        <>
          <button
            type="button"
            onClick={() => onStep(-1)}
            aria-label={labels.previous}
            className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:inline-flex"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => onStep(1)}
            aria-label={labels.next}
            className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:inline-flex"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      ) : null}
    </div>
  );
}
