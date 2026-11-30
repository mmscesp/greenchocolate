'use client';

import Image from 'next/image';
import { PhotoLightbox, useLightbox } from '@/components/directory/PhotoLightbox';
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
  const gridPhotos = photos.slice(startAt);
  const total = photos.length;
  const { openIndex, open, close, step } = useLightbox(total);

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
        <PhotoLightbox photos={photos} index={openIndex} labels={labels} onClose={close} onStep={step} />
      ) : null}
    </div>
  );
}
