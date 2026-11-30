'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { REDUCED_MOTION_QUERY, useMediaQuery } from '@/lib/directory/use-media-query';
import Image from 'next/image';
import { ShieldCheck, Star } from 'lucide-react';
import { ClubLogo } from '@/components/directory/ClubLogo';
import type { DirectoryMapPin } from '@/components/directory/DirectoryMap';
import type { HomeTourStop } from '@/lib/directory/home-view';
import { formatRating } from '@/lib/directory/translate';
import { cn } from '@/lib/utils';

const DirectoryMap = dynamic(() => import('@/components/directory/DirectoryMap'), { ssr: false });

interface HomeMapPreviewProps {
  lang: string;
  /** Clubs the camera visits, in order (SCM Verified pick first). */
  tour: HomeTourStop[];
  labels: { verified: string; rank: string };
  /** Pre-rendered still of the map, shown instantly (SSR) until the live map fades in. */
  poster?: string | null;
  className?: string;
}

const FIRST_STOP_DELAY = 1400;
const DWELL_MS = 3600;
const BEARINGS = [-16, 12, -6, 18, -12, 8, -20];

/** Slow connections and data-saver: keep the static backdrop, skip the map. */
function prefersLightweight(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };
  const connection = nav.connection;
  if (connection?.saveData || /(^|-)(slow-)?2g$/.test(connection?.effectiveType ?? '')) return true;
  // Budget phones (Chrome reports < 4 GB RAM): a continuously moving WebGL map takes the whole main
  // thread there and scrolling stutters, so they keep the poster still. Browsers that don't report
  // memory (Safari / iPhone) get the live map.
  const touch = typeof window.matchMedia === 'function' && window.matchMedia('(hover: none)').matches;
  return touch && typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4;
}

/**
 * Full-bleed hero background: the live directory map in preview mode (no gestures, no controls) on a
 * slow camera tour of the top picks: the camera glides to each club, its logo pin lights up and a
 * caption names it. Loaded after first paint; static backdrop until then. Reduced motion: no tour.
 */
export default function HomeMapPreview({ lang, tour, labels, poster, className }: HomeMapPreviewProps) {
  const prefersReducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  // `?hero-still` freezes the camera on the overview (QA and regenerating the poster frame).
  // Only read by effects (never rendered), so the lazy client-side read cannot cause a hydration mismatch.
  const [still] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('hero-still'));
  const reduceMotion = prefersReducedMotion || still;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const mapLayerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const timerRef = useRef<number | null>(null);
  const stopRef = useRef(-1);
  const [load, setLoad] = useState(false);
  // Pin data is fetched with the live map (not embedded in the page HTML for every visitor).
  const [pins, setPins] = useState<DirectoryMapPin[] | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const [active, setActive] = useState<HomeTourStop | null>(null);
  const [lit, setLit] = useState<string | null>(null);
  const [arriving, setArriving] = useState(false);

  // Pins are decoration here: keep the marker buttons out of the tab order and the a11y tree.
  useEffect(() => {
    mapLayerRef.current?.setAttribute('inert', '');
  }, [load, pins]);

  // Load the live map (MapLibre + vector tiles: several MB and seconds of CPU on a phone) without
  // competing with the page load. The poster still of the same map shows until it fades in.
  // - Mouse/trackpad: once the page is idle, or on the first interaction.
  // - Touch: after the page has loaded and gone idle, while the hero is on screen and the visitor is
  //   not mid-scroll (never *on* the first scroll: starting WebGL then is what janked the page).
  useEffect(() => {
    if (prefersLightweight()) return;
    const finePointer = typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let done = false;
    const cleanups: Array<() => void> = [];
    const run = () => {
      if (done) return;
      done = true;
      cleanups.forEach((cleanup) => cleanup());
      setLoad(true);
    };
    const whenIdle = (callback: () => void, timeout: number) => {
      if (typeof window.requestIdleCallback === 'function') {
        const id = window.requestIdleCallback(callback, { timeout });
        cleanups.push(() => window.cancelIdleCallback?.(id));
      } else {
        const id = window.setTimeout(callback, Math.min(timeout, 250));
        cleanups.push(() => window.clearTimeout(id));
      }
    };

    if (finePointer) {
      const interactionEvents = ['pointerdown', 'pointermove', 'wheel', 'scroll', 'keydown'] as const;
      for (const type of interactionEvents) {
        window.addEventListener(type, run, { passive: true, once: true });
        cleanups.push(() => window.removeEventListener(type, run));
      }
      whenIdle(run, 1200);
    } else {
      let lastScroll = 0;
      const onScroll = () => {
        lastScroll = performance.now();
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      cleanups.push(() => window.removeEventListener('scroll', onScroll));
      const attempt = () => {
        if (done) return;
        const rect = rootRef.current?.getBoundingClientRect();
        const heroOnScreen = Boolean(rect && rect.bottom > window.innerHeight * 0.5 && !document.hidden);
        if (heroOnScreen && performance.now() - lastScroll > 600) run();
        else {
          const id = window.setTimeout(attempt, 500);
          cleanups.push(() => window.clearTimeout(id));
        }
      };
      const afterLoad = () => whenIdle(attempt, 1500);
      if (document.readyState === 'complete') afterLoad();
      else {
        window.addEventListener('load', afterLoad, { once: true });
        cleanups.push(() => window.removeEventListener('load', afterLoad));
      }
    }

    return () => {
      done = true;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  // Pause the camera while the visitor scrolls (the page's scroll + animations get the frames), then
  // carry on from the same stop.
  const [scrolling, setScrolling] = useState(false);
  const pausedRef = useRef(false);
  useEffect(() => {
    if (!mapReady) return;
    let timer: number | null = null;
    const onScroll = () => {
      if (!pausedRef.current) {
        // Synchronously, before React re-renders: freeze the camera on this very frame. (stop() fires
        // `moveend`; the tour ignores it while paused instead of starting its next drift.)
        pausedRef.current = true;
        mapRef.current?.stop();
        setScrolling(true);
      }
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        pausedRef.current = false;
        setScrolling(false);
      }, 700);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [mapReady]);

  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    fetch('/api/home-pins', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : []))
      .then((data: DirectoryMapPin[]) => setPins(Array.isArray(data) ? data : []))
      .catch(() => {});
    return () => controller.abort();
  }, [load]);

  // Pause the tour when the hero scrolls away or the tab is hidden.
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting && !document.hidden), { threshold: 0.15 });
    observer.observe(node);
    const onVisibility = () => setVisible(!document.hidden && node.getBoundingClientRect().bottom > 0);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handleMapReady = useCallback((map: MapLibreMap | null) => {
    mapRef.current = map;
    setMapReady(Boolean(map));
    setArriving(Boolean(map));
  }, []);

  // Pins pop in once when the live map arrives.
  useEffect(() => {
    if (!mapReady) return;
    const id = window.setTimeout(() => setArriving(false), 2600);
    return () => window.clearTimeout(id);
  }, [mapReady]);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // The tour: glide to a club, light its pin, dwell, move on.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !pins || reduceMotion || !visible || scrolling || tour.length === 0) return;
    const stopsById = new Map(pins.map((pin) => [pin.id, pin]));
    const stops = tour.filter((stop) => stopsById.has(stop.id));
    if (stops.length === 0) return;
    let cancelled = false;

    const goTo = (index: number) => {
      if (cancelled || pausedRef.current) return;
      const stop = stops[index % stops.length];
      const pin = stopsById.get(stop.id)!;
      const rect = rootRef.current?.getBoundingClientRect();
      const width = rect?.width ?? 1200;
      const height = rect?.height ?? 800;
      // Keep the club clear of the copy: right half on desktop, upper part on phones.
      const wide = width >= 1024;
      const offset: [number, number] = wide ? [Math.round(width * 0.2), Math.round(height * 0.04)] : [0, -Math.round(height * 0.22)];
      const bearing = BEARINGS[index % BEARINGS.length];
      stopRef.current = index;
      setLit(null);
      setActive(stop);
      map.flyTo({
        center: [pin.mapPoint.lng, pin.mapPoint.lat],
        zoom: wide ? 15.1 : 14.7,
        pitch: wide ? 50 : 32,
        bearing,
        offset,
        speed: 0.55,
        curve: 1.6,
        essential: true,
      });
      map.once('moveend', () => {
        if (cancelled || pausedRef.current) return;
        setLit(stop.id);
        // Gentle drift while the club is on stage.
        map.easeTo({ bearing: bearing + (index % 2 ? -7 : 7), pitch: wide ? 54 : 36, duration: DWELL_MS, easing: (time) => time, essential: true });
        timerRef.current = window.setTimeout(() => goTo(index + 1), DWELL_MS);
      });
    };

    timerRef.current = window.setTimeout(() => goTo(stopRef.current + 1), stopRef.current < 0 ? FIRST_STOP_DELAY : 600);
    return () => {
      cancelled = true;
      clearTimer();
      map.stop();
    };
  }, [mapReady, pins, reduceMotion, scrolling, tour, visible]);

  return (
    <div ref={rootRef} className={cn('scm-hero-map overflow-hidden bg-[#060b12]', arriving && 'is-arriving', className)}>
      {/* Static poster frame: painted instantly, stays on data-saver connections. */}
      <span aria-hidden="true" className="absolute inset-0">
        {poster ? (
          <Image src={poster} alt="" fill priority sizes="100vw" className="object-cover object-[62%_50%] lg:object-center" />
        ) : (
          <span className="absolute inset-0 opacity-70 [background-image:linear-gradient(rgba(148,163,184,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.05)_1px,transparent_1px)] [background-size:56px_56px]" />
        )}
        <span className="absolute inset-0 bg-[radial-gradient(40rem_28rem_at_70%_40%,hsl(var(--brand)/0.12),transparent_70%)]" />
      </span>

      {load && pins && pins.length > 0 ? (
        <div
          ref={mapLayerRef}
          aria-hidden="true"
          className="absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none"
          style={{ opacity: mapReady ? 1 : 0 }}
        >
          <DirectoryMap
            pins={pins}
            preview
            fitMaxZoom={13.4}
            clusterRadius={34}
            highlightedPinId={lit}
            onMapReady={handleMapReady}
            className="h-full min-h-0 rounded-none border-0"
            mapClassName="h-full min-h-0"
          />
        </div>
      ) : null}

      {/* Tour caption: which club the camera is on (links to it). */}
      {active ? (
        <Link
          key={active.id}
          href={`/${lang}/clubs/${active.slug}`}
          className="absolute right-4 top-[5.25rem] z-30 flex max-w-[15rem] items-center gap-3 rounded-2xl border border-white/[0.1] bg-[#08111b]/80 p-2 pr-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md motion-safe:animate-[scm-caption-in_.6s_ease-out_both] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:top-24 lg:bottom-10 lg:right-10 lg:top-auto lg:max-w-[19rem]"
        >
          <ClubLogo name={active.name} logoUrl={active.logoUrl} size={44} className="rounded-xl" />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold leading-4 text-brand">
              {active.verifiedPick ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {labels.verified}
                </>
              ) : (
                labels.rank.replace('{{rank}}', String(active.rank))
              )}
            </span>
            <span className="block truncate text-[15px] font-semibold leading-5 text-white">{active.name}</span>
            <span className="flex items-center gap-2 text-[12px] leading-4 text-zinc-400">
              {active.area ? <span className="truncate">{active.area}</span> : null}
              {active.googleRating ? (
                <span className="inline-flex shrink-0 items-center gap-0.5 tabular-nums text-zinc-300">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {formatRating(active.googleRating, lang)}
                </span>
              ) : null}
            </span>
          </span>
          <span
            aria-hidden="true"
            key={lit ?? 'flying'}
            className={cn(
              'absolute inset-x-3 bottom-0 h-px origin-left bg-brand/70',
              lit ? 'motion-safe:animate-[scm-dwell_3.6s_linear_both]' : 'scale-x-0'
            )}
          />
        </Link>
      ) : null}
    </div>
  );
}
