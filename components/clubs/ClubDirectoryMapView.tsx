'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpDown, List, LocateFixed, Map as MapIcon, ShieldCheck, SlidersHorizontal, Trophy, X } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import type { ClubCard } from '@/app/actions/clubs';
import ClubDirectoryMap, { type ClubMapPinMeta } from '@/components/clubs/ClubDirectoryMap';
import ClubMapListCard from '@/components/clubs/ClubMapListCard';
import { FilterChip, MenuOption, ResponsiveMenu, SearchField, Sheet } from '@/components/clubs/DirectoryControls';
import {
  DEFAULT_DIRECTORY_STATE,
  buildAreaTree,
  countActiveFilters,
  countTags,
  filterClubs,
  findAreaLabel,
  orderClubs,
  parseDirectoryParams,
  pickQuickTags,
  serializeDirectoryState,
  type DirectoryState,
  type SortKey,
} from '@/components/clubs/directory-filters';
import { TagIcon } from '@/components/directory/card-parts';
import { useLanguage } from '@/hooks/useLanguage';
import { trackEvent } from '@/lib/analytics';
import type { GeoCoordinate } from '@/lib/club-map';
import { AMENITY_TAGS, VIBE_TAGS } from '@/lib/directory/tags';
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/directory/use-media-query';
import { useUserLocation } from '@/lib/directory/use-user-location';
import { isLocale, type Locale } from '@/lib/i18n-config';
import { cn } from '@/lib/utils';

export interface DirectoryHeader {
  /** The page H1 (one line on desktop). */
  title: string;
  lead?: string;
  rankedHref?: string;
}

interface ClubDirectoryMapViewProps {
  /** Every club of the city; filtering is client-side and instant. */
  clubs: ClubCard[];
  cityCenter: GeoCoordinate;
  /** SCM rank / score per club id (score halo on pins, rings on cards, Top 10). */
  pinMeta?: Record<string, ClubMapPinMeta>;
  header: DirectoryHeader;
  /** Long-form, crawlable content after the list (area links, "About this directory"). */
  listFooter?: ReactNode;
}

/** Soft "Near me" circle: ~12 minutes on foot. */
const NEAR_RADIUS_METERS = 1000;
const QUERY_URL_DEBOUNCE_MS = 350;

type Translate = (key: string, fallback: string) => string;

function useTr(): { tr: Translate; language: string; locale: Locale } {
  const { t, language } = useLanguage();
  const tr = useCallback<Translate>(
    (key, fallback) => {
      const value = t(key);
      return value === key ? fallback : value;
    },
    [t]
  );
  return { tr, language, locale: isLocale(language) ? language : 'en' };
}

const TAG_DEFS = [...VIBE_TAGS, ...AMENITY_TAGS];
const tagDef = (key: string) => TAG_DEFS.find((tag) => tag.key === key);

/**
 * The city directory as a map app.
 * Desktop (>= 1024px): slim title strip, one-row filter bar, then list (scrolls on its own) + full-height map.
 * Phones/tablets: title, sticky search + chip row, card list; a floating pill swaps to a full-screen map
 * where tapping a pin opens a swipeable card carousel. All filters live in the URL.
 */
export default function ClubDirectoryMapView({ clubs, cityCenter, pinMeta, header, listFooter }: ClubDirectoryMapViewProps) {
  const { tr, language, locale } = useTr();
  const shouldReduceMotion = useReducedMotion();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const geo = useUserLocation();

  const [state, setState] = useState<DirectoryState>(DEFAULT_DIRECTORY_STATE);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [listHoverId, setListHoverId] = useState<string | null>(null);
  const [mapHoverId, setMapHoverId] = useState<string | null>(null);
  const [menu, setMenu] = useState<'area' | 'sort-chip' | 'sort-inline' | 'filters' | null>(null);
  const [mapEverShown, setMapEverShown] = useState(false);
  const [listInView, setListInView] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [barStuck, setBarStuck] = useState(false);
  const barSentinelRef = useRef<HTMLDivElement | null>(null);
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const queryTimerRef = useRef<number | null>(null);

  const mapMode = !isDesktop && state.view === 'map';

  /* ---------------------------------------------------------------- URL <-> state */

  const writeUrl = useCallback((next: DirectoryState, mode: 'push' | 'replace') => {
    if (typeof window === 'undefined') return;
    const search = serializeDirectoryState(next, new URLSearchParams(window.location.search));
    const url = `${window.location.pathname}${search}${window.location.hash}`;
    if (url === `${window.location.pathname}${window.location.search}${window.location.hash}`) return;
    if (mode === 'push') window.history.pushState(null, '', url);
    else window.history.replaceState(null, '', url);
  }, []);

  /** Apply a change: state now, URL now (push = back button steps through it). */
  const commit = useCallback(
    (patch: Partial<DirectoryState>, mode: 'push' | 'replace' = 'push') => {
      const next = { ...stateRef.current, ...patch };
      stateRef.current = next;
      setState(next);
      if (queryTimerRef.current !== null) {
        window.clearTimeout(queryTimerRef.current);
        queryTimerRef.current = null;
      }
      writeUrl(next, mode);
      if (!('view' in patch && Object.keys(patch).length === 1)) {
        trackEvent('clubs_directory_filter_change', {
          city_slug: clubs[0]?.citySlug ?? 'barcelona',
          verified_only: next.verified,
          top_only: next.top,
          area: next.area ?? '',
          tags: next.tags.join(','),
          sort: next.sort,
        });
      }
    },
    [clubs, writeUrl]
  );

  const setQuery = useCallback(
    (q: string) => {
      const next = { ...stateRef.current, q };
      stateRef.current = next;
      setState(next);
      if (queryTimerRef.current !== null) window.clearTimeout(queryTimerRef.current);
      queryTimerRef.current = window.setTimeout(() => {
        queryTimerRef.current = null;
        writeUrl(stateRef.current, 'replace');
      }, QUERY_URL_DEBOUNCE_MS);
    },
    [writeUrl]
  );

  // Read the URL once on mount (deep links: `?q=`, `?search=`, `?area=`, `?verified=1`, `?near=1`, `?view=map`)
  // and on back/forward. The server HTML is the unfiltered list, so the page stays cacheable.
  const requestLocation = geo.request;
  const clearLocation = geo.clear;
  useEffect(() => {
    const apply = (initial: boolean) => {
      const parsed = parseDirectoryParams(new URLSearchParams(window.location.search));
      stateRef.current = parsed;
      setState(parsed);
      if (parsed.near && initial) requestLocation();
      if (!parsed.near && !initial) clearLocation();
    };
    apply(true);
    const onPop = () => apply(false);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (queryTimerRef.current !== null) window.clearTimeout(queryTimerRef.current);
    };
  }, [clearLocation, requestLocation]);

  /* ---------------------------------------------------------------- Near me */

  const locateStatus = geo.status;
  useEffect(() => {
    if (locateStatus === 'denied' || locateStatus === 'unavailable') {
      setNotice(
        locateStatus === 'denied'
          ? tr('directory.ui.location_denied', 'Location is off. Allow it in your browser to sort by distance.')
          : tr('directory.ui.location_unavailable', "Couldn't find your location. Try again.")
      );
      if (stateRef.current.near || stateRef.current.sort === 'distance') {
        commit({ near: false, sort: stateRef.current.sort === 'distance' ? 'rank' : stateRef.current.sort }, 'replace');
      }
    }
  }, [commit, locateStatus, tr]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const toggleNearMe = useCallback(() => {
    if (geo.status === 'active' || geo.status === 'locating') {
      geo.clear();
      commit({ near: false, sort: stateRef.current.sort === 'distance' ? 'rank' : stateRef.current.sort });
      return;
    }
    setNotice(null);
    geo.request();
    commit({ near: true, sort: 'distance' });
  }, [commit, geo]);

  /* ---------------------------------------------------------------- Derived data */

  const ranks = useMemo(
    () => Object.fromEntries(Object.entries(pinMeta ?? {}).map(([id, meta]) => [id, meta.rank ?? null])),
    [pinMeta]
  );
  const hasRanks = useMemo(() => Object.values(ranks).some((rank) => typeof rank === 'number' && rank <= 10), [ranks]);
  const areaTree = useMemo(() => buildAreaTree(clubs), [clubs]);
  const tagCounts = useMemo(() => countTags(clubs), [clubs]);
  const quickTags = useMemo(() => pickQuickTags(tagCounts, 3), [tagCounts]);
  const filtered = useMemo(() => filterClubs(clubs, state, { ranks, locale }), [clubs, locale, ranks, state]);
  const effectiveSort: SortKey = state.sort === 'distance' && !geo.location ? 'rank' : state.sort;
  const ordered = useMemo(() => orderClubs(filtered, effectiveSort, geo.location), [effectiveSort, filtered, geo.location]);
  const mapClubs = useMemo(() => ordered.map(({ club }) => club).filter((club) => club.mapPoint !== null), [ordered]);
  const activeCount = countActiveFilters(state);
  const areaInfo = findAreaLabel(areaTree, state.area);
  const areaLabel = areaInfo ? areaInfo.label ?? tr('directory.ui.area_outside', 'Nearby towns') : null;
  const panelFilterCount = state.tags.filter((tag) => !quickTags.includes(tag)).length;

  // Keep the selection valid when filters remove the club.
  useEffect(() => {
    if (selectedClubId && !mapClubs.some((club) => club.id === selectedClubId)) setSelectedClubId(null);
  }, [mapClubs, selectedClubId]);

  /* ---------------------------------------------------------------- Map / list mode (phones) */

  useEffect(() => {
    if (mapMode) setMapEverShown(true);
  }, [mapMode]);
  const mapMounted = isDesktop || mapEverShown;

  // Full-screen map: lock the page behind it and come back to the same list position.
  const savedScrollRef = useRef(0);
  // Layout effect: the listener must be gone before the page collapses under the fixed map (scrollY -> 0).
  useLayoutEffect(() => {
    if (mapMode) return;
    const remember = () => {
      savedScrollRef.current = window.scrollY;
    };
    remember();
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [mapMode]);
  useLayoutEffect(() => {
    if (!mapMode) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
      window.scrollTo({ top: savedScrollRef.current, behavior: 'auto' });
    };
  }, [mapMode]);

  useEffect(() => {
    if (!mapMode) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('[role="dialog"][data-state="open"]')) return;
      commit({ view: 'list' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commit, mapMode]);

  // The Map pill floats only while the list is on screen (not over the footer content).
  useEffect(() => {
    const node = listRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setListInView(entry.isIntersecting), { rootMargin: '0px 0px -40% 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Phones: once the filter bar is stuck under the site header, fill the band behind the header pill.
  useEffect(() => {
    const node = barSentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setBarStuck(!entry.isIntersecting && entry.boundingClientRect.top < 200), {
      rootMargin: '-92px 0px 0px 0px',
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /* ---------------------------------------------------------------- Selection sync */

  const programmaticScrollRef = useRef(false);
  /** Who picked the current club: a swipe in the carousel must not scroll the carousel again. */
  const selectionSourceRef = useRef<'map' | 'carousel'>('map');
  const scrollCardIntoView = useCallback(
    (clubId: string, instant = false) => {
      const safeId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(clubId) : clubId;
      const behavior: ScrollBehavior = shouldReduceMotion || instant ? 'auto' : 'smooth';
      if (isDesktop) {
        listScrollRef.current?.querySelector<HTMLElement>(`[data-club-card="${safeId}"]`)?.scrollIntoView({ block: 'nearest', behavior });
        return;
      }
      const carousel = carouselRef.current;
      const card = carousel?.querySelector<HTMLElement>(`[data-carousel-id="${safeId}"]`);
      if (carousel && card) {
        programmaticScrollRef.current = true;
        carousel.scrollTo({ left: card.offsetLeft - (carousel.clientWidth - card.clientWidth) / 2, behavior });
        window.setTimeout(() => {
          programmaticScrollRef.current = false;
        }, shouldReduceMotion ? 50 : 600);
      }
    },
    [isDesktop, shouldReduceMotion]
  );

  const handleSelectClub = useCallback((clubId: string) => {
    selectionSourceRef.current = 'map';
    setSelectedClubId(clubId);
  }, []);

  // Pin tap -> bring its card into view (desktop list, or the phone carousel once it has mounted).
  const previousSelectionRef = useRef<string | null>(null);
  useEffect(() => {
    const previous = previousSelectionRef.current;
    previousSelectionRef.current = selectedClubId;
    if (!selectedClubId || selectionSourceRef.current === 'carousel') return;
    const frame = window.requestAnimationFrame(() => scrollCardIntoView(selectedClubId, !isDesktop && previous === null));
    return () => window.cancelAnimationFrame(frame);
  }, [isDesktop, scrollCardIntoView, selectedClubId]);

  const previewOpenRef = useRef(false);
  const handlePreviewOpenChange = useCallback((isOpen: boolean) => {
    const wasOpen = previewOpenRef.current;
    previewOpenRef.current = isOpen;
    if (!isOpen && wasOpen) setSelectedClubId(null);
  }, []);

  const handleMapHover = useCallback((clubId: string | null) => setMapHoverId(clubId), []);

  // Carousel swipe -> select the centred card (the map follows it).
  const carouselTimerRef = useRef<number | null>(null);
  const handleCarouselScroll = useCallback(() => {
    if (programmaticScrollRef.current) return;
    if (carouselTimerRef.current !== null) window.clearTimeout(carouselTimerRef.current);
    carouselTimerRef.current = window.setTimeout(() => {
      const carousel = carouselRef.current;
      if (!carousel) return;
      const center = carousel.scrollLeft + carousel.clientWidth / 2;
      let best: { id: string; distance: number } | null = null;
      carousel.querySelectorAll<HTMLElement>('[data-carousel-id]').forEach((card) => {
        const distance = Math.abs(card.offsetLeft + card.clientWidth / 2 - center);
        if (!best || distance < best.distance) best = { id: card.dataset.carouselId ?? '', distance };
      });
      const picked = best as { id: string; distance: number } | null;
      if (picked?.id) {
        selectionSourceRef.current = 'carousel';
        setSelectedClubId((current) => (current === picked.id ? current : picked.id));
      }
    }, 120);
  }, []);

  /* ---------------------------------------------------------------- Pieces */

  const closeLabel = tr('common.close', 'Close');
  const toggleTag = (key: string) =>
    commit({ tags: state.tags.includes(key) ? state.tags.filter((tag) => tag !== key) : [...state.tags, key] });
  const clearAll = () => {
    commit({ q: '', area: null, verified: false, top: false, tags: [] });
  };

  const sortLabels: Record<SortKey, string> = {
    rank: tr('directory.ui.sort_rank', 'SCM rank'),
    rating: tr('directory.ui.sort_rating', 'Google rating'),
    distance: tr('directory.ui.sort_distance', 'Distance'),
  };
  const sortDescription =
    effectiveSort === 'distance'
      ? tr('directory.ui.sorted_distance', 'Nearest first')
      : effectiveSort === 'rating'
        ? tr('directory.ui.sorted_rating', 'Best Google rating first')
        : tr('directory.ui.sorted_rank', 'Ranked by SCM Score');

  const locating = geo.status === 'locating';
  const nearActive = geo.status === 'active' && Boolean(geo.location);
  const nearChip = geo.supported ? (
    <FilterChip
      active={nearActive || locating}
      onClick={toggleNearMe}
      aria-busy={locating || undefined}
      icon={<LocateFixed className={cn('h-4 w-4', locating && 'animate-pulse motion-reduce:animate-none')} aria-hidden="true" />}
      className="order-first lg:order-none"
    >
      {locating ? tr('directory.ui.locating', 'Finding you…') : tr('directory.ui.near_me', 'Near me')}
    </FilterChip>
  ) : null;

  const areaMenu = (
    <ResponsiveMenu
      desktop={isDesktop}
      open={menu === 'area'}
      onOpenChange={(open) => setMenu(open ? 'area' : null)}
      title={tr('directory.ui.area', 'Area')}
      closeLabel={closeLabel}
      trigger={
        <FilterChip menu active={Boolean(state.area)} aria-haspopup="dialog" aria-expanded={menu === 'area'}>
          <span className="max-w-[10rem] truncate">{areaLabel ?? tr('directory.ui.area', 'Area')}</span>
        </FilterChip>
      }
    >
      <MenuOption
        selected={!state.area}
        count={clubs.length}
        onSelect={() => {
          commit({ area: null });
          setMenu(null);
        }}
      >
        {tr('directory.ui.all_areas', 'All areas')}
      </MenuOption>
      {areaTree.map((district) => (
        <div key={district.slug} className="mt-1 border-t border-white/[0.06] pt-1">
          <MenuOption
            selected={state.area === district.slug}
            count={district.count}
            onSelect={() => {
              commit({ area: district.slug });
              setMenu(null);
            }}
          >
            {district.label ?? tr('directory.ui.area_outside', 'Nearby towns')}
          </MenuOption>
          {district.barris.length > 1 || (district.barris.length === 1 && district.barris[0].label !== district.label)
            ? district.barris.map((barri) => (
                <MenuOption
                  key={barri.slug}
                  level={1}
                  selected={state.area === barri.slug}
                  count={barri.count}
                  onSelect={() => {
                    commit({ area: barri.slug });
                    setMenu(null);
                  }}
                >
                  {barri.label}
                </MenuOption>
              ))
            : null}
        </div>
      ))}
    </ResponsiveMenu>
  );

  const sortOptions = (
    <>
      {(['rank', 'rating', 'distance'] as SortKey[])
        .filter((key) => key !== 'distance' || geo.supported)
        .map((key) => (
          <MenuOption
            key={key}
            selected={effectiveSort === key}
            onSelect={() => {
              setMenu(null);
              if (key === 'distance' && !geo.location) {
                toggleNearMe();
                return;
              }
              commit({ sort: key });
            }}
          >
            {sortLabels[key]}
          </MenuOption>
        ))}
    </>
  );

  // Two triggers (phone chip row, desktop list header), each with its own open state.
  const sortMenu = (variant: 'chip' | 'inline') => (
    <ResponsiveMenu
      desktop={isDesktop}
      open={menu === `sort-${variant}`}
      onOpenChange={(open) => setMenu(open ? `sort-${variant}` : null)}
      title={tr('directory.ui.sort_label', 'Sort')}
      closeLabel={closeLabel}
      align="end"
      trigger={
        variant === 'chip' ? (
          <FilterChip menu active={state.sort !== 'rank'} icon={<ArrowUpDown className="h-4 w-4" aria-hidden="true" />} aria-haspopup="dialog">
            {sortLabels[effectiveSort]}
          </FilterChip>
        ) : (
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={menu === 'sort-inline'}
            className="-mr-2 inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-zinc-200 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <span className="sr-only">{tr('directory.ui.sort_label', 'Sort')}: </span>
            {sortLabels[effectiveSort]}
          </button>
        )
      }
    >
      {sortOptions}
    </ResponsiveMenu>
  );

  const resultCountText = tr('directory.ui.clubs_count', '{{count}} clubs').replace('{{count}}', String(ordered.length));
  const showResultsText = tr('directory.ui.show_results', 'Show {{count}} clubs').replace('{{count}}', String(ordered.length));

  const filtersSheet = (
    <Sheet
      open={menu === 'filters'}
      onOpenChange={(open) => setMenu(open ? 'filters' : null)}
      title={tr('directory.ui.filters', 'Filters')}
      description={resultCountText}
      closeLabel={closeLabel}
      footer={
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={clearAll}
            disabled={activeCount === 0}
            className="inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold text-zinc-300 underline-offset-4 transition-colors hover:text-white hover:underline disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {tr('directory.ui.clear_all', 'Clear all')}
          </button>
          <button
            type="button"
            onClick={() => setMenu(null)}
            className="inline-flex h-12 min-w-[10rem] items-center justify-center rounded-full bg-brand px-6 text-[15px] font-semibold tabular-nums text-[#04151a] transition-colors hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {showResultsText}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          <FilterChip active={state.verified} onClick={() => commit({ verified: !state.verified })} icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}>
            {tr('directory.ui.verified_only', 'Verified')}
          </FilterChip>
          {hasRanks ? (
            <FilterChip active={state.top} onClick={() => commit({ top: !state.top })} icon={<Trophy className="h-4 w-4" aria-hidden="true" />}>
              {tr('directory.ui.top10', 'Top 10')}
            </FilterChip>
          ) : null}
        </div>
        {(['vibe', 'amenity'] as const).map((kind) => {
          const tags = (kind === 'vibe' ? VIBE_TAGS : AMENITY_TAGS).filter((tag) => (tagCounts.get(tag.key) ?? 0) > 0);
          if (tags.length === 0) return null;
          return (
            <section key={kind}>
              <h3 className="mb-3 text-[13px] font-semibold text-zinc-400">
                {kind === 'vibe' ? tr('directory.ui.vibe', 'Vibe') : tr('directory.ui.amenities', 'Amenities')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {tags
                  .slice()
                  .sort((a, b) => (tagCounts.get(b.key) ?? 0) - (tagCounts.get(a.key) ?? 0))
                  .map((tag) => (
                    <FilterChip
                      key={tag.key}
                      active={state.tags.includes(tag.key)}
                      onClick={() => toggleTag(tag.key)}
                      icon={<TagIcon name={tag.icon} className="h-4 w-4" />}
                    >
                      {tag.label[locale] ?? tag.label.en}
                      <span className={cn('text-[12px] tabular-nums', state.tags.includes(tag.key) ? 'text-[#04151a]/70' : 'text-zinc-500')}>
                        {tagCounts.get(tag.key)}
                      </span>
                    </FilterChip>
                  ))}
              </div>
            </section>
          );
        })}
      </div>
    </Sheet>
  );

  const quickTagChips = quickTags.map((key) => {
    const def = tagDef(key);
    if (!def) return null;
    return (
      <FilterChip
        key={key}
        active={state.tags.includes(key)}
        onClick={() => toggleTag(key)}
        icon={<TagIcon name={def.icon} className="h-4 w-4" />}
        className="lg:hidden xl:inline-flex"
      >
        {def.label[locale] ?? def.label.en}
      </FilterChip>
    );
  });

  /* Active filters as removable pills (empty state). */
  const activePills: Array<{ key: string; label: string; remove: () => void }> = [];
  if (state.q.trim()) activePills.push({ key: 'q', label: `“${state.q.trim()}”`, remove: () => commit({ q: '' }, 'replace') });
  if (areaLabel) activePills.push({ key: 'area', label: areaLabel, remove: () => commit({ area: null }) });
  if (state.verified) activePills.push({ key: 'verified', label: tr('directory.ui.verified_only', 'Verified'), remove: () => commit({ verified: false }) });
  if (state.top) activePills.push({ key: 'top', label: tr('directory.ui.top10', 'Top 10'), remove: () => commit({ top: false }) });
  state.tags.forEach((key) => {
    const def = tagDef(key);
    if (def) activePills.push({ key: `tag-${key}`, label: def.label[locale] ?? def.label.en, remove: () => toggleTag(key) });
  });

  const highlightedCardId = mapHoverId ?? (isDesktop ? selectedClubId : null);
  const selectedInCarousel = mapMode && selectedClubId ? selectedClubId : null;
  /** Bottom area covered on the phone map: the pill, plus the carousel when a club is picked. */
  const mobileInset = selectedInCarousel ? 196 : 84;

  return (
    <section
      data-testid="club-directory-map-view"
      aria-label={tr('clubs.map.workspace_title', 'Browse by location')}
      className={cn(
        'relative bg-bg-base lg:flex lg:h-[100svh] lg:min-h-[40rem] lg:flex-col lg:pt-24',
        mapMode && 'max-lg:fixed max-lg:inset-0 max-lg:z-[60] max-lg:flex max-lg:flex-col'
      )}
    >
      {/* Title strip: the SEO H1 and one line of context, never a hero. */}
      <header className={cn('px-4 pb-3 pt-[5.75rem] sm:px-6 lg:flex lg:items-center lg:gap-6 lg:px-6 lg:pb-2 lg:pt-1 xl:px-8', mapMode && 'max-lg:hidden')}>
        <div className="min-w-0 lg:flex lg:flex-1 lg:items-baseline lg:gap-4">
          <h1 className="font-serif text-[1.625rem] font-bold leading-[1.15] tracking-[-0.01em] text-white lg:shrink-0 lg:text-[1.5rem]">{header.title}</h1>
          {header.lead ? <p className="mt-1.5 text-[14px] leading-5 text-zinc-400 lg:mt-0 lg:truncate">{header.lead}</p> : null}
        </div>
        {header.rankedHref ? (
          <Link
            href={header.rankedHref}
            className="-ml-1 mt-1 inline-flex min-h-[2.5rem] items-center gap-1 rounded-full px-1 text-[13px] font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:mt-0 lg:shrink-0"
          >
            {tr('directory.ranked.teaser_cta', 'See the full ranking')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : null}
      </header>

      {/* Filter bar: one row on desktop; search + scrollable chip row on phones (sticky under the site header). */}
      <div ref={barSentinelRef} aria-hidden="true" className="h-0 lg:hidden" />
      <div
        className={cn(
          'z-30 border-b border-white/[0.08] bg-[#0b1220]/95 backdrop-blur-xl supports-[backdrop-filter]:bg-[#0b1220]/85',
          mapMode ? 'pt-[max(env(safe-area-inset-top,0px),0.75rem)]' : 'sticky top-[5.75rem] lg:static',
          !mapMode &&
            "before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-[5.75rem] before:bg-[#0b1220] before:opacity-0 before:transition-opacity before:duration-200 before:content-[''] lg:before:hidden",
          !mapMode && barStuck && 'before:opacity-100'
        )}
      >
        <div className="flex flex-col gap-2.5 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:gap-3 lg:px-6 lg:py-3 xl:px-8">
          <div className="flex items-center gap-2 lg:w-[17rem] lg:shrink-0 xl:w-[20rem]">
            {mapMode ? (
              <button
                type="button"
                onClick={() => commit({ view: 'list' })}
                aria-label={tr('directory.ui.show_list', 'List')}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <List className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
            <SearchField
              className="min-w-0 flex-1"
              value={state.q}
              onChange={setQuery}
              onSubmit={() => writeUrl(stateRef.current, 'replace')}
              label={tr('directory.ui.search', 'Search clubs or areas')}
              placeholder={isDesktop ? tr('directory.ui.search', 'Search clubs or areas') : tr('directory.ui.search_short', 'Club or area')}
              clearLabel={tr('directory.ui.search_clear', 'Clear search')}
            />
            <button
              type="button"
              onClick={() => setMenu('filters')}
              aria-label={tr('directory.ui.filters', 'Filters')}
              className={cn(
                'relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden',
                activeCount > 0 ? 'border-brand/70 bg-brand/[0.12] text-brand' : 'border-white/[0.12] bg-white/[0.06] text-white'
              )}
            >
              <SlidersHorizontal className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
              {activeCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border-2 border-[#0b1220] bg-brand px-1 text-[11px] font-bold tabular-nums text-[#04151a]">
                  {activeCount}
                </span>
              ) : null}
            </button>
          </div>

          <div
            role="group"
            aria-label={tr('directory.ui.filters', 'Filters')}
            className="no-scrollbar -mx-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)] sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 lg:[mask-image:none]"
          >
            {nearChip}
            {areaMenu}
            <FilterChip active={state.verified} onClick={() => commit({ verified: !state.verified })} icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}>
              {tr('directory.ui.verified_only', 'Verified')}
            </FilterChip>
            {hasRanks ? (
              <FilterChip active={state.top} onClick={() => commit({ top: !state.top })} icon={<Trophy className="h-4 w-4" aria-hidden="true" />}>
                {tr('directory.ui.top10', 'Top 10')}
              </FilterChip>
            ) : null}
            {quickTagChips}
            <span className="lg:hidden">{sortMenu('chip')}</span>
            <FilterChip
              className="hidden lg:inline-flex"
              active={panelFilterCount > 0}
              badge={panelFilterCount}
              onClick={() => setMenu('filters')}
              icon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
            >
              {tr('directory.ui.filters', 'Filters')}
            </FilterChip>
            {activeCount > 0 ? (
              <button
                type="button"
                onClick={clearAll}
                className="hidden h-10 shrink-0 items-center gap-1 rounded-full px-3 text-[14px] font-semibold text-zinc-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:ml-auto lg:inline-flex"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                {tr('directory.ui.clear_all', 'Clear all')}
              </button>
            ) : null}
            <span className="w-1 shrink-0 lg:hidden" aria-hidden="true" />
          </div>
        </div>
        {/* Location problems on phones (the desktop map shows its own notice). */}
        <p role="status" aria-live="polite" className={cn('px-4 text-[13px] leading-5 text-amber-200 sm:px-6 lg:hidden', notice ? 'pb-2.5' : 'sr-only')}>
          {notice}
        </p>
      </div>

      {/* Split view */}
      <div
        className={cn(
          'lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[26rem_minmax(0,1fr)] xl:grid-cols-[29rem_minmax(0,1fr)]',
          mapMode && 'max-lg:flex max-lg:min-h-0 max-lg:flex-1 max-lg:flex-col'
        )}
      >
        {/* List column: the page on phones, its own scroll area on desktop. */}
        <div
          ref={listScrollRef}
          className={cn(
            'no-scrollbar lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-white/[0.08]',
            mapMode && 'max-lg:hidden'
          )}
        >
          <div className="flex min-h-[3.25rem] items-center justify-between gap-3 px-4 pt-3 sm:px-6 lg:sticky lg:top-0 lg:z-10 lg:bg-[#0b1220]/95 lg:px-4 lg:py-1.5 lg:backdrop-blur-xl">
            <p className="min-w-0 truncate" aria-live="polite">
              <span key={ordered.length} className="inline-block text-[15px] font-semibold tabular-nums text-white duration-200 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
                {resultCountText}
              </span>
              <span className="ml-2 text-[13px] text-zinc-400">{sortDescription}</span>
            </p>
            <span className="hidden lg:block">{sortMenu('inline')}</span>
          </div>

          <ol ref={listRef} aria-label={tr('directory.ui.list_label', 'Club list')} className="grid grid-cols-1 gap-2 px-4 pb-6 pt-2 sm:grid-cols-2 sm:px-6 lg:grid-cols-1 lg:px-3">
            {ordered.length > 0 ? (
              ordered.map(({ club, meters }) => (
                <li key={club.id}>
                  <ClubMapListCard
                    club={club}
                    score={pinMeta?.[club.id]?.score ?? null}
                    meters={meters}
                    highlighted={highlightedCardId === club.id}
                    onHoverChange={isDesktop ? (id, hovered) => setListHoverId(hovered ? id : null) : undefined}
                    headingLevel="h2"
                  />
                </li>
              ))
            ) : (
              <li className="rounded-2xl border border-dashed border-white/[0.14] px-5 py-8 text-center sm:col-span-2 lg:col-span-1">
                <p className="text-[16px] font-semibold text-white">{tr('directory.ui.no_results_title', 'No clubs match all of that')}</p>
                {activePills.length > 0 ? (
                  <>
                    <p className="mt-1.5 text-[14px] text-zinc-400">{tr('directory.ui.no_results_hint', 'Try removing one filter:')}</p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {activePills.map((pill) => (
                        <FilterChip
                          key={pill.key}
                          onClick={pill.remove}
                          aria-label={tr('directory.ui.remove_filter', 'Remove {{label}}').replace('{{label}}', pill.label)}
                        >
                          {pill.label}
                          <X className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                        </FilterChip>
                      ))}
                    </div>
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-5 inline-flex h-11 items-center justify-center rounded-full bg-brand px-5 text-sm font-semibold text-[#04151a] hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {tr('directory.ui.clear_all', 'Clear all')}
                </button>
              </li>
            )}
          </ol>

          {listFooter ? <div className="space-y-10 border-t border-white/[0.08] px-4 pb-24 pt-10 sm:px-6 lg:space-y-8 lg:px-4 lg:pb-10 lg:pt-8">{listFooter}</div> : null}
        </div>

        {/* Map column: full height on desktop, full screen in phone map mode. Mounted lazily on phones. */}
        <div className={cn('relative hidden lg:block lg:h-full lg:min-h-0', mapMode && 'max-lg:block max-lg:min-h-0 max-lg:flex-1')}>
          {mapMounted ? (
            <ClubDirectoryMap
              clubs={mapClubs}
              cityCenter={cityCenter}
              selectedClubId={selectedClubId}
              onSelectClub={handleSelectClub}
              onPreviewOpenChange={handlePreviewOpenChange}
              pinMeta={pinMeta}
              rankBadges={false}
              scoreGlow
              clusterRadius={72}
              highlightedClubId={isDesktop ? listHoverId : null}
              onHoverClub={handleMapHover}
              userLocation={geo.location}
              locateStatus={geo.status}
              onLocateRequest={geo.supported ? toggleNearMe : undefined}
              userRadiusMeters={NEAR_RADIUS_METERS}
              wheelZoom={isDesktop}
              greedyGestures={!isDesktop}
              hidePreview={!isDesktop}
              bottomInset={isDesktop ? 0 : mobileInset}
              className="h-full min-h-0 rounded-none border-0"
              mapClassName="min-h-0"
            />
          ) : null}

          {/* Phone map: swipeable cards for the picked pin and its neighbours in the list. */}
          {mapMode && selectedInCarousel ? (
            <div className="pointer-events-none absolute inset-x-0 z-30" style={{ bottom: 84 }}>
              <div
                ref={carouselRef}
                role="region"
                aria-label={tr('directory.ui.carousel_label', 'Clubs on the map')}
                onScroll={handleCarouselScroll}
                className="no-scrollbar pointer-events-auto flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-[max(1rem,calc((100%-24rem)/2))] pb-1 pt-2 motion-reduce:scroll-auto"
              >
                {mapClubs.map((club) => {
                  const meters = ordered.find((item) => item.club.id === club.id)?.meters ?? null;
                  return (
                    <div
                      key={club.id}
                      data-carousel-id={club.id}
                      className="w-[calc(100vw-2.5rem)] max-w-[24rem] shrink-0 snap-center snap-always"
                    >
                      <ClubMapListCard
                        club={club}
                        score={pinMeta?.[club.id]?.score ?? null}
                        meters={meters}
                        highlighted={club.id === selectedClubId}
                        className="bg-[#0d1622] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.85)] hover:bg-[#111c2a]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Phones: Map / List pill, bottom centre. */}
      <div
        className={cn(
          'pointer-events-none fixed inset-x-0 z-[65] flex justify-center transition-opacity duration-200 lg:hidden motion-reduce:transition-none',
          mapMode || listInView ? 'opacity-100' : 'opacity-0'
        )}
        style={{ bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <button
          type="button"
          tabIndex={mapMode || listInView ? 0 : -1}
          aria-hidden={mapMode || listInView ? undefined : true}
          onClick={() => {
            setSelectedClubId(null);
            commit({ view: mapMode ? 'list' : 'map' });
          }}
          className="pointer-events-auto inline-flex h-12 items-center gap-2 rounded-full bg-[#f4f7f8] px-5 text-[15px] font-semibold text-[#08111c] shadow-[0_12px_32px_-6px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.08)] transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1220] motion-reduce:transition-none motion-reduce:hover:scale-100"
        >
          {mapMode ? <List className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" /> : <MapIcon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />}
          {mapMode ? tr('directory.ui.show_list', 'List') : tr('directory.ui.show_map', 'Map')}
        </button>
      </div>

      {filtersSheet}
    </section>
  );
}
