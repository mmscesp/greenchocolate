'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X } from '@/lib/icons';
import { cn } from '@/lib/utils';

export interface ClubGalleryPhoto {
  src: string;
  alt: string;
}

interface ClubGalleryProps {
  photos: ClubGalleryPhoto[];
  /** Index in `photos` where the grid starts (the hero banner already shows photo 0). */
  startAt?: number;
  labels: {
    showAll: string;
    close: string;
    previous: string;
    next: string;
    /** "Photo {{index}} of {{total}}" */
    counter: string;
  };
  className?: string;
}

const GRID_MAX = 5;

/** Real-photo gallery: swipeable strip on mobile, mosaic grid on desktop, full-screen lightbox. */
export function ClubGallery({ photos, startAt = 0, labels, className }: ClubGalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const touchStartXRef = useRef(0);
  const gridPhotos = photos.slice(startAt);
  const total = photos.length;

  const open = (index: number, trigger?: HTMLElement | null) => {
    lastTriggerRef.current = trigger ?? null;
    setOpenIndex(index);
  };
  const close = useCallback(() => {
    setOpenIndex(null);
    lastTriggerRef.current?.focus();
  }, []);
  const step = useCallback((delta: number) => {
    setOpenIndex((current) => (current === null ? current : (current + delta + total) % total));
  }, [total]);

  useEffect(() => {
    if (openIndex === null) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      else if (event.key === 'ArrowRight') step(1);
      else if (event.key === 'ArrowLeft') step(-1);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [close, openIndex, step]);

  if (gridPhotos.length === 0) return null;

  const mosaic = gridPhotos.slice(0, GRID_MAX);
  const hiddenCount = gridPhotos.length - mosaic.length;

  return (
    <div className={className}>
      {/* Mobile: swipeable strip */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:hidden">
        {gridPhotos.map((photo, index) => (
          <button
            key={`${photo.src}-m-${index}`}
            type="button"
            onClick={(event) => open(index + startAt, event.currentTarget)}
            className="relative aspect-[4/3] w-[78%] shrink-0 snap-center overflow-hidden rounded-2xl border border-white/10 bg-bg-surface"
            aria-label={labels.counter.replace('{{index}}', String(index + startAt + 1)).replace('{{total}}', String(total))}
          >
            <Image src={photo.src} alt={photo.alt} fill loading="lazy" sizes="78vw" className="object-cover" />
          </button>
        ))}
      </div>

      {/* Desktop: mosaic */}
      <div
        className={cn(
          'hidden gap-2 sm:grid',
          // A single photo stays a photo, not a full-width banner.
          mosaic.length === 1 ? 'max-w-md grid-cols-1' : mosaic.length === 2 ? 'max-w-3xl grid-cols-2' : 'grid-cols-4 grid-rows-2'
        )}
      >
        {mosaic.map((photo, index) => {
          const isLead = mosaic.length >= 3 && index === 0;
          const isLast = index === mosaic.length - 1 && hiddenCount > 0;
          return (
            <button
              key={`${photo.src}-d-${index}`}
              type="button"
              onClick={(event) => open(index + startAt, event.currentTarget)}
              className={cn(
                'group relative overflow-hidden rounded-2xl border border-white/10 bg-bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                mosaic.length <= 2 ? 'aspect-[16/10]' : isLead ? 'col-span-2 row-span-2 aspect-auto min-h-[18rem]' : 'aspect-[4/3]',
                mosaic.length === 3 && index > 0 && 'col-span-2',
                mosaic.length === 4 && index === 3 && 'col-span-2'
              )}
              aria-label={labels.counter.replace('{{index}}', String(index + startAt + 1)).replace('{{total}}', String(total))}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                loading="lazy"
                sizes={isLead ? '(min-width: 1024px) 560px, 50vw' : '(min-width: 1024px) 280px, 25vw'}
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              {isLast ? (
                <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-semibold text-white">
                  +{hiddenCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {gridPhotos.length > GRID_MAX || startAt > 0 ? (
        <button
          type="button"
          onClick={(event) => open(0, event.currentTarget)}
          className="mt-3 hidden min-h-[2.5rem] items-center rounded-full border border-white/15 px-4 text-sm font-semibold text-zinc-200 transition hover:border-brand/50 hover:text-white sm:inline-flex"
        >
          {labels.showAll.replace('{{count}}', String(total))}
        </button>
      ) : null}

      {openIndex !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={labels.counter.replace('{{index}}', String(openIndex + 1)).replace('{{total}}', String(total))}
          className="fixed inset-0 z-[100] flex flex-col bg-black/95 backdrop-blur-sm"
          onTouchStart={(event) => {
            touchStartXRef.current = event.touches[0]?.clientX ?? 0;
          }}
          onTouchEnd={(event) => {
            const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
            if (Math.abs(delta) > 50) step(delta < 0 ? 1 : -1);
          }}
        >
          <div className="flex items-center justify-between px-4 py-3 text-sm text-zinc-300">
            <span className="tabular-nums">
              {openIndex + 1} / {total}
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label={labels.close}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="relative flex-1" onClick={close}>
            <Image
              key={photos[openIndex].src}
              src={photos[openIndex].src}
              alt={photos[openIndex].alt}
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
                onClick={() => step(-1)}
                aria-label={labels.previous}
                className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:inline-flex"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label={labels.next}
                className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:inline-flex"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
