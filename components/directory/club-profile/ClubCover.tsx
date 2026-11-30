'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { Images } from 'lucide-react';
import { PhotoLightbox, photoCounter, useLightbox, type LightboxLabels, type LightboxPhoto } from '@/components/directory/PhotoLightbox';
import { cn } from '@/lib/utils';

interface ClubCoverProps {
  photos: LightboxPhoto[];
  labels: LightboxLabels & { showAll: string };
  /** Identity block laid over the lead photo (server-rendered; rendered once). */
  overlay: ReactNode;
  topLeft?: ReactNode;
  topRight?: ReactNode;
}

const SIDE_MAX = 2;
const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand';

/**
 * Photo-first club hero. Phones: full-bleed swipe strip of every photo with a live counter.
 * md+: the lead photo carries the identity block, with up to two photos stacked beside it.
 * Any photo opens the full-screen lightbox.
 */
export default function ClubCover({ photos, labels, overlay, topLeft, topRight }: ClubCoverProps) {
  const total = photos.length;
  const { openIndex, open, close, step } = useLightbox(total);
  const stripRef = useRef<HTMLUListElement | null>(null);
  const [current, setCurrent] = useState(0);
  const side = photos.slice(1, 1 + SIDE_MAX);
  const showAll = labels.showAll.replace('{{count}}', String(total));

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const onScroll = () => setCurrent(Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)));
    strip.addEventListener('scroll', onScroll, { passive: true });
    return () => strip.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className={cn('relative -mx-4 sm:mx-0 md:grid md:h-[30rem] md:gap-2 lg:h-[34rem]', side.length > 0 && 'md:grid-cols-[minmax(0,1fr)_15rem] lg:grid-cols-[minmax(0,1fr)_19rem]')}>
      <div
        className={cn(
          'relative h-[min(68svh,32rem)] overflow-hidden bg-[#0b121b] sm:rounded-[1.75rem] md:h-auto',
          side.length > 0 && 'md:rounded-r-lg'
        )}
      >
        <ul
          ref={stripRef}
          className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:overflow-hidden [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, index) => (
            <li key={`${photo.src}-${index}`} className={cn('relative h-full w-full shrink-0 snap-center', index > 0 && 'md:hidden')}>
              <button
                type="button"
                onClick={(event) => open(index, event.currentTarget)}
                aria-label={photoCounter(labels.counter, index + 1, total)}
                className={cn('absolute inset-0 block h-full w-full', focusRing)}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  priority={index === 0}
                  loading={index === 0 ? undefined : 'lazy'}
                  sizes={index === 0 ? '(min-width: 1152px) 800px, (min-width: 768px) 70vw, 100vw' : '100vw'}
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(6,10,16,0.97)_0%,rgba(6,10,16,0.72)_30%,rgba(6,10,16,0.12)_62%,rgba(6,10,16,0.35)_100%)]"
        />
        {topLeft ? <div className="absolute left-4 top-4 sm:left-5 sm:top-5">{topLeft}</div> : null}
        <div className="absolute right-4 top-4 flex items-start gap-2 sm:right-5 sm:top-5">
          {topRight ? <div className="contents">{topRight}</div> : null}
          {total > 1 ? (
            <button
              type="button"
              onClick={(event) => open(current, event.currentTarget)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3.5 text-xs font-semibold tabular-nums text-white backdrop-blur-md md:hidden"
              aria-label={showAll}
            >
              <Images className="h-3.5 w-3.5" aria-hidden="true" />
              {Math.min(current + 1, total)} / {total}
            </button>
          ) : null}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 sm:p-6 lg:p-8 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
          {overlay}
        </div>
      </div>

      {side.length > 0 ? (
        <div className={cn('relative hidden gap-2 md:grid', side.length > 1 && 'grid-rows-2')}>
          {side.map((photo, index) => (
            <button
              key={`${photo.src}-side`}
              type="button"
              onClick={(event) => open(index + 1, event.currentTarget)}
              aria-label={photoCounter(labels.counter, index + 2, total)}
              className={cn(
                'group relative overflow-hidden bg-[#0b121b]',
                index === 0 ? 'rounded-lg rounded-tr-[1.75rem]' : '',
                index === side.length - 1 ? 'rounded-lg rounded-br-[1.75rem]' : '',
                side.length === 1 && 'rounded-lg rounded-r-[1.75rem]',
                focusRing
              )}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                loading="lazy"
                sizes="(min-width: 1024px) 19rem, 15rem"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
              />
            </button>
          ))}
          {total > 1 ? (
            <button
              type="button"
              onClick={(event) => open(0, event.currentTarget)}
              className="absolute bottom-3 right-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-black shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-colors hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
            >
              <Images className="h-4 w-4" aria-hidden="true" />
              {showAll}
            </button>
          ) : null}
        </div>
      ) : null}

      {openIndex !== null ? <PhotoLightbox photos={photos} index={openIndex} labels={labels} onClose={close} onStep={step} /> : null}
    </div>
  );
}
