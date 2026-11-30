'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useDragControls, useMotionValue, useReducedMotion } from 'framer-motion';
import { Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type { ClubCard } from '@/app/actions/clubs';
import ClubDirectoryMap, { type ClubMapPinMeta } from '@/components/clubs/ClubDirectoryMap';
import ClubMapListCard from '@/components/clubs/ClubMapListCard';
import { ds } from '@/components/directory/ui';
import { TagIcon } from '@/components/directory/card-parts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useLanguage } from '@/hooks/useLanguage';
import type { GeoCoordinate } from '@/lib/club-map';
import { resolveClubTags } from '@/lib/directory/tags';
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/directory/use-media-query';
import { useUserLocation } from '@/lib/directory/use-user-location';
import { formatDistance, haversineMeters } from '@/lib/geo/distance';
import { isLocale } from '@/lib/i18n-config';
import type { FilterOptions } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ClubDirectoryMapViewProps {
  clubs: ClubCard[];
  cityCenter: GeoCoordinate;
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
  neighborhoods: string[];
  amenities: string[];
  vibes: string[];
  loading?: boolean;
  /** SCM rank / score per club id (score ring on cards and popups). */
  pinMeta?: Record<string, ClubMapPinMeta>;
}

type SheetState = 'peek' | 'mid' | 'full';

const EMPTY_FILTERS: FilterOptions = {
  neighborhood: '',
  amenities: [],
  vibes: [],
  isVerified: false,
  priceRange: [],
  rating: 0,
};

/** Visible sheet height on mobile: peek shows the handle + result count, mid ~ half, full leaves the map edge. */
const PEEK_PX = 84;
/** Sheet header (handle + count) + toolbar (search + chips) above the scrolling list. */
const SHEET_CHROME_PX = 190;
const FULL_GAP_PX = 64;

function countActiveFilters(filters: FilterOptions): number {
  return [filters.neighborhood ? 1 : 0, filters.amenities.length, filters.vibes.length, filters.isVerified ? 1 : 0].reduce(
    (total, value) => total + value,
    0
  );
}

function matchesSearch(club: ClubCard, query: string): boolean {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;
  return [club.name, club.neighborhood, club.cityName, club.district, ...club.amenities, ...club.vibeTags]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(normalizedQuery);
}

function Chip({
  active,
  onClick,
  children,
  label,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={cn(ds.chip, active ? ds.chipActive : ds.chipIdle, 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand')}
    >
      {children}
    </button>
  );
}

function Toolbar({
  query,
  onQueryChange,
  filters,
  onFiltersChange,
  onOpenFilters,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
  onOpenFilters: () => void;
}) {
  const { t } = useLanguage();
  const tr = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };
  const filterCount = countActiveFilters({ ...filters, isVerified: false });

  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="sr-only">{tr('directory.ui.search', 'Search clubs or areas')}</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={tr('directory.ui.search', 'Search clubs or areas')}
          className="h-11 w-full rounded-full border border-white/[0.1] bg-white/[0.05] pl-11 pr-4 text-[15px] text-white outline-none transition-colors placeholder:text-zinc-400 hover:border-white/20 focus:border-brand/70 focus:bg-white/[0.07]"
        />
      </label>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Chip active={filters.isVerified} onClick={() => onFiltersChange({ ...filters, isVerified: !filters.isVerified })}>
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          {tr('directory.ui.verified_only', 'Verified')}
        </Chip>
        <Chip active={filterCount > 0} onClick={onOpenFilters}>
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {tr('directory.ui.filters', 'Filters')}
          {filterCount > 0 ? (
            <span className="ml-0.5 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-black/80 px-1 text-[11px] font-bold tabular-nums text-white">
              {filterCount}
            </span>
          ) : null}
        </Chip>
      </div>
    </div>
  );
}

function ResultLine({ count, sortedByDistance, loading }: { count: number; sortedByDistance: boolean; loading: boolean }) {
  const { t } = useLanguage();
  const tr = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };
  return (
    <p className="flex items-baseline gap-2" aria-live="polite">
      <span className="text-[15px] font-semibold text-white">
        {tr('directory.ui.clubs_count', '{{count}} clubs').replace('{{count}}', String(count))}
      </span>
      <span className={cn(ds.meta, 'truncate')}>
        {sortedByDistance ? tr('directory.ui.sorted_distance', 'Nearest first') : tr('directory.ui.sorted_rank', 'Ranked by SCM Score')}
      </span>
      {loading ? <span className="ml-auto h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-brand" aria-hidden="true" /> : null}
    </p>
  );
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-[13px] font-semibold text-zinc-300">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

function FiltersDialog({
  open,
  onOpenChange,
  filters,
  onFiltersChange,
  neighborhoods,
  amenities,
  vibes,
  resultCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
  neighborhoods: string[];
  amenities: string[];
  vibes: string[];
  resultCount: number;
}) {
  const { t, language } = useLanguage();
  const locale = isLocale(language) ? language : 'en';
  const tr = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };
  const vibeTags = resolveClubTags({ vibeTags: vibes }, locale);
  const amenityTags = resolveClubTags({ amenities }, locale);
  const toggle = (key: 'amenities' | 'vibes', value: string) => {
    const current = filters[key];
    onFiltersChange({ ...filters, [key]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value] });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t('common.close')}
        className="flex max-h-[min(86svh,44rem)] flex-col gap-0 overflow-hidden rounded-2xl border-white/[0.1] bg-[#0c131d] p-0 text-white shadow-[0_30px_90px_rgba(0,0,0,0.7)] sm:max-w-[40rem]"
      >
        <DialogHeader className="shrink-0 border-b border-white/[0.08] px-5 pb-4 pt-5 text-left">
          <DialogTitle className="text-lg font-semibold text-white">{tr('directory.ui.filters', 'Filters')}</DialogTitle>
          <DialogDescription className="sr-only">
            {tr('directory.ui.clubs_count', '{{count}} clubs').replace('{{count}}', String(resultCount))}
          </DialogDescription>
        </DialogHeader>

        <div className="no-scrollbar min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {neighborhoods.length > 0 ? (
            <FilterGroup title={tr('directory.ui.area', 'Area')}>
              {neighborhoods.map((neighborhood) => (
                <Chip
                  key={neighborhood}
                  active={filters.neighborhood === neighborhood}
                  onClick={() => onFiltersChange({ ...filters, neighborhood: filters.neighborhood === neighborhood ? '' : neighborhood })}
                >
                  {neighborhood}
                </Chip>
              ))}
            </FilterGroup>
          ) : null}
          {vibeTags.length > 0 ? (
            <FilterGroup title={tr('directory.ui.vibe', 'Vibe')}>
              {vibeTags.map((tag) => (
                <Chip key={tag.key} active={filters.vibes.includes(tag.key)} onClick={() => toggle('vibes', tag.key)}>
                  <TagIcon name={tag.icon} className="h-4 w-4" />
                  {tag.label}
                </Chip>
              ))}
            </FilterGroup>
          ) : null}
          {amenityTags.length > 0 ? (
            <FilterGroup title={tr('directory.ui.amenities', 'Amenities')}>
              {amenityTags.map((tag) => (
                <Chip key={tag.key} active={filters.amenities.includes(tag.key)} onClick={() => toggle('amenities', tag.key)}>
                  <TagIcon name={tag.icon} className="h-4 w-4" />
                  {tag.label}
                </Chip>
              ))}
            </FilterGroup>
          ) : null}
        </div>

        <DialogFooter className="shrink-0 flex-row items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-4 sm:space-x-0">
          <button
            type="button"
            onClick={() => onFiltersChange({ ...EMPTY_FILTERS, isVerified: filters.isVerified })}
            className="h-11 rounded-full px-3 text-sm font-semibold text-zinc-300 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {tr('directory.ui.clear', 'Clear')}
          </button>
          <button type="button" onClick={() => onOpenChange(false)} className={cn(ds.btnPrimary, 'px-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white')}>
            {tr('directory.ui.show_results', 'Show {{count}} clubs').replace('{{count}}', String(resultCount))}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ClubDirectoryMapView({
  clubs,
  cityCenter,
  filters,
  onFiltersChange,
  neighborhoods,
  amenities,
  vibes,
  loading = false,
  pinMeta,
}: ClubDirectoryMapViewProps) {
  const { t, language } = useLanguage();
  const tr = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };
  const shouldReduceMotion = useReducedMotion();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const geo = useUserLocation();
  const [query, setQuery] = useState('');
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [listHoverId, setListHoverId] = useState<string | null>(null);
  const [mapHoverId, setMapHoverId] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetState>('mid');
  const [sectionHeight, setSectionHeight] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const desktopListRef = useRef<HTMLDivElement | null>(null);
  const sheetListRef = useRef<HTMLDivElement | null>(null);
  const dragControls = useDragControls();
  const sheetY = useMotionValue(0);

  const ordered = useMemo(() => {
    const searched = clubs.filter((club) => matchesSearch(club, query));
    if (!geo.location) return searched.map((club) => ({ club, meters: null as number | null }));
    const origin = geo.location;
    return searched
      .map((club) => ({ club, meters: club.mapPoint ? haversineMeters(origin, club.mapPoint) : null }))
      .sort((a, b) => (a.meters ?? Number.POSITIVE_INFINITY) - (b.meters ?? Number.POSITIVE_INFINITY));
  }, [clubs, geo.location, query]);
  const mapClubs = useMemo(() => ordered.map(({ club }) => club).filter((club) => club.mapPoint !== null), [ordered]);

  // Sheet geometry (mobile): the sheet is full height and slides with a transform, so dragging is cheap.
  useLayoutEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setSectionHeight(entry.contentRect.height));
    observer.observe(node);
    setSectionHeight(node.getBoundingClientRect().height);
    return () => observer.disconnect();
  }, []);
  const fullPx = Math.max(PEEK_PX, sectionHeight - FULL_GAP_PX);
  const visibleFor = useCallback(
    (state: SheetState) => (state === 'peek' ? PEEK_PX : state === 'mid' ? Math.round(sectionHeight * 0.46) : fullPx),
    [fullPx, sectionHeight]
  );
  const visiblePx = visibleFor(sheet);

  useEffect(() => {
    if (sectionHeight <= 0) return;
    const target = fullPx - visiblePx;
    const controls = animate(sheetY, target, shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 40, mass: 0.9 });
    return () => controls.stop();
  }, [fullPx, sectionHeight, sheetY, shouldReduceMotion, visiblePx]);

  const snapAfterDrag = (velocityY: number) => {
    const visibleNow = fullPx - sheetY.get();
    const projected = visibleNow - velocityY * 0.18;
    const states: SheetState[] = ['peek', 'mid', 'full'];
    const nearest = states.reduce((best, state) =>
      Math.abs(visibleFor(state) - projected) < Math.abs(visibleFor(best) - projected) ? state : best
    );
    if (nearest === sheet) {
      animate(sheetY, fullPx - visibleFor(nearest), shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 40 });
    }
    setSheet(nearest);
  };

  const scrollCardIntoView = useCallback((clubId: string) => {
    const container = isDesktop ? desktopListRef.current : sheetListRef.current;
    const safeId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(clubId) : clubId;
    const card = container?.querySelector<HTMLElement>(`[data-club-card="${safeId}"]`);
    card?.scrollIntoView({ block: 'nearest', behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  }, [isDesktop, shouldReduceMotion]);

  const handleSelectClub = (clubId: string) => {
    setSelectedClubId(clubId);
    if (isDesktop) {
      window.requestAnimationFrame(() => scrollCardIntoView(clubId));
    } else {
      // Mobile: tuck the sheet away so the pin + preview card own the screen.
      setSheet('peek');
    }
  };

  const previewOpenRef = useRef(false);
  const handlePreviewOpenChange = useCallback((isOpen: boolean) => {
    const wasOpen = previewOpenRef.current;
    previewOpenRef.current = isOpen;
    if (isOpen || !wasOpen) return;
    setSelectedClubId(null);
    // Closing a pin preview on mobile brings the list back.
    setSheet((state) => (state === 'peek' ? 'mid' : state));
  }, []);

  const handleMapHover = useCallback((clubId: string | null) => {
    setMapHoverId(clubId);
  }, []);

  const toggleNearMe = () => {
    if (geo.status === 'active') {
      geo.clear();
      return;
    }
    geo.request();
    if (!isDesktop && sheet === 'full') setSheet('mid');
  };
  const highlightedCardId = mapHoverId ?? selectedClubId;

  const toolbar = (
    <Toolbar
      query={query}
      onQueryChange={setQuery}
      filters={filters}
      onFiltersChange={onFiltersChange}
      onOpenFilters={() => setFiltersOpen(true)}
    />
  );

  const list = (
    <ol className="space-y-2" aria-label={tr('directory.ui.list_label', 'Club list')}>
      {ordered.length > 0 ? (
        ordered.map(({ club, meters }) => (
          <li key={club.id}>
            <ClubMapListCard
              club={club}
              score={pinMeta?.[club.id]?.score ?? null}
              distanceLabel={meters !== null ? formatDistance(meters, language) : null}
              highlighted={highlightedCardId === club.id}
              onHoverChange={isDesktop ? (id, hovered) => setListHoverId(hovered ? id : null) : undefined}
            />
          </li>
        ))
      ) : (
        <li className={cn(ds.card, 'p-6 text-center')}>
          <p className="text-[15px] font-semibold text-white">{tr('directory.ui.no_results', 'No clubs match. Try fewer filters.')}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              onFiltersChange(EMPTY_FILTERS);
            }}
            className={cn(ds.btnSecondary, 'mt-4')}
          >
            {tr('directory.ui.clear', 'Clear')}
          </button>
        </li>
      )}
    </ol>
  );

  return (
    <section
      ref={sectionRef}
      data-testid="club-directory-map-view"
      aria-label={tr('clubs.map.workspace_title', 'Browse by location')}
      className="relative -mx-4 h-[calc(100svh-5rem)] min-h-[520px] scroll-mt-20 overflow-hidden bg-[#0b1220] sm:-mx-6 lg:mx-0 lg:h-[calc(100svh-7.5rem)] lg:min-h-[580px] lg:rounded-2xl lg:border lg:border-white/[0.08]"
    >
      <div className="grid h-full min-h-0 lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]">
        {/* Desktop list */}
        <aside className="hidden h-full min-h-0 flex-col border-r border-white/[0.08] bg-[#0b1220] lg:flex">
          <div className="space-y-4 border-b border-white/[0.08] p-4">
            {toolbar}
            <ResultLine count={ordered.length} sortedByDistance={Boolean(geo.location)} loading={loading} />
          </div>
          <div ref={desktopListRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-3">
            {list}
          </div>
        </aside>

        {/* Map */}
        <div className="relative h-full min-h-0">
          <ClubDirectoryMap
            clubs={mapClubs}
            cityCenter={cityCenter}
            selectedClubId={selectedClubId}
            onSelectClub={handleSelectClub}
            onPreviewOpenChange={handlePreviewOpenChange}
            pinMeta={pinMeta}
            rankBadges={false}
            clusterRadius={72}
            highlightedClubId={listHoverId}
            onHoverClub={handleMapHover}
            userLocation={geo.location}
            locateStatus={geo.status}
            onLocateRequest={geo.supported ? toggleNearMe : undefined}
            bottomInset={isDesktop ? 0 : selectedClubId ? PEEK_PX : visiblePx}
            className="h-full min-h-0 rounded-none border-0"
            mapClassName="min-h-0"
          />

          {/* Mobile bottom sheet */}
          <motion.div
            className="absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-[1.25rem] border-t border-white/[0.1] bg-[#0b1220] shadow-[0_-18px_50px_rgba(0,0,0,0.55)] will-change-transform lg:hidden"
            style={{ height: fullPx, y: sheetY }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: Math.max(0, fullPx - PEEK_PX) }}
            dragElastic={0.04}
            dragMomentum={false}
            onDragEnd={(_, info) => snapAfterDrag(info.velocity.y)}
          >
            <div
              className="shrink-0 cursor-grab touch-none px-4 pb-3 pt-2 active:cursor-grabbing"
              onPointerDown={(event) => dragControls.start(event)}
            >
              <button
                type="button"
                aria-label={tr('directory.ui.list_label', 'Club list')}
                aria-expanded={sheet !== 'peek'}
                onClick={() => setSheet(sheet === 'peek' ? 'mid' : sheet === 'mid' ? 'full' : 'mid')}
                className="mx-auto mb-3 flex h-6 w-16 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <span className="block h-1.5 w-10 rounded-full bg-white/25" />
              </button>
              <ResultLine count={ordered.length} sortedByDistance={Boolean(geo.location)} loading={loading} />
            </div>
            <div className="shrink-0 px-4 pb-3">{toolbar}</div>
            <div
              ref={sheetListRef}
              className="no-scrollbar min-h-0 overflow-y-auto overscroll-contain px-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
              style={{ height: Math.max(0, visiblePx - SHEET_CHROME_PX) }}
            >
              {list}
            </div>
          </motion.div>
        </div>
      </div>

      <FiltersDialog
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        filters={filters}
        onFiltersChange={onFiltersChange}
        neighborhoods={neighborhoods}
        amenities={amenities}
        vibes={vibes}
        resultCount={ordered.length}
      />
    </section>
  );
}
