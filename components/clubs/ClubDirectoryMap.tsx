'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { REDUCED_MOTION_QUERY, useMediaQuery } from '@/lib/directory/use-media-query';
import { LocateFixed, Maximize2, Minus, Plus } from 'lucide-react';
import type { Map as MapLibreMap, Marker as MapLibreMarker } from 'maplibre-gl';
// Only this component renders a live MapLibre map, so its stylesheet ships with it (not site-wide).
import 'maplibre-gl/dist/maplibre-gl.css';
import type { ClubCard } from '@/app/actions/clubs';
import { ClubLogo, hueFor, monogram } from '@/components/directory/ClubLogo';
import { ClubMeta, TrustMark, ds, type MetaItem } from '@/components/directory/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { getBoundsForMapPoints, type GeoCoordinate } from '@/lib/club-map';
import { clusterPoints, getCorePoints, spanMeters, spreadDuplicatePoints, type MapCluster } from '@/lib/directory/map-clustering';
import { loadScmMapStyle, MAP_ATTRIBUTION_LINKS } from '@/lib/directory/map-style';
import { useUserLocation, type LocateStatus } from '@/lib/directory/use-user-location';
import { formatDistance, haversineMeters } from '@/lib/geo/distance';
import { getCardLocationLabel, getClubStatusLabel } from '@/lib/public-club-safety';
import { ArrowRight, ExternalLink, Info, X } from '@/lib/icons';
import { cn } from '@/lib/utils';

/** Optional ranking data shown on pins and in the popup (ranked page, club pages, directory). */
export interface ClubMapPinMeta {
  rank?: number | null;
  score?: number | null;
}

interface ClubDirectoryMapProps {
  clubs: ClubCard[];
  cityCenter: GeoCoordinate;
  selectedClubId?: string | null;
  onSelectClub?: (clubId: string) => void;
  onPreviewOpenChange?: (isOpen: boolean) => void;
  className?: string;
  mapClassName?: string;
  /** The club whose page this is: bigger highlighted pin with a name label, never clustered. */
  focusClubId?: string | null;
  /** Rank/score per club id. Ranked clubs get numbered pins when they have no logo. */
  pinMeta?: Record<string, ClubMapPinMeta>;
  /** Show the small rank number on ranked pins (default true). The directory map turns it off. */
  rankBadges?: boolean;
  /** "Open in Google Maps" link rendered on the map (club pages). */
  externalMapsUrl?: string | null;
  /** Max zoom used when fitting all pins. */
  fitMaxZoom?: number;
  /** Landmark hubs: a non-club reference marker (e.g. Sagrada Família), always framed with the pins. */
  referencePoint?: { lat: number; lng: number; label: string } | null;
  /** List -> map sync: the club hovered/focused in an outside list (pin lifts, its cluster glows). */
  highlightedClubId?: string | null;
  /** Map -> list sync: pin hover/focus. */
  onHoverClub?: (clubId: string | null) => void;
  /** Controlled "Near me" (the directory shares it with its list). Uncontrolled when omitted. */
  userLocation?: GeoCoordinate | null;
  locateStatus?: LocateStatus;
  onLocateRequest?: () => void;
  /** Hide the "Near me" map control (e.g. when a parent renders its own). Default true. */
  showLocateControl?: boolean;
  /** Pixels of the map covered at the bottom by a sheet (mobile): keeps popups and framing clear of it. */
  bottomInset?: number;
  /** Full-screen maps: one finger pans on touch (no "use two fingers" overlay). */
  greedyGestures?: boolean;
  /** Cluster radius in screen px. Dense city maps pass a larger value so fewer bubbles compete with the pins. */
  clusterRadius?: number;
  /** Static teaser (homepage): no gestures, no controls, no popups. The parent links it to the directory. */
  preview?: boolean;
  /** Full-height app maps: the wheel zooms right away (the page itself does not scroll behind the map). */
  wheelZoom?: boolean;
  /** The parent shows the selected club itself (mobile card carousel): no club popup on the map. */
  hidePreview?: boolean;
  /** Soft teal halo on pins, stronger for higher SCM Scores (directory). */
  scoreGlow?: boolean;
  /** "Near me": radius (m) of the soft circle drawn around the visitor. 0 = no circle. */
  userRadiusMeters?: number;
  /** Called with the MapLibre map once it is ready (and with null when it is removed). Homepage camera tour. */
  onMapReady?: (map: MapLibreMap | null) => void;
}

type MapLibreModule = typeof import('maplibre-gl');
type ScreenPoint = { x: number; y: number };
type Overlay = { kind: 'club'; clubId: string; pinned: boolean } | { kind: 'cluster'; ids: string[]; lat: number; lng: number };

const COMPACT_BREAKPOINT = 560;
const CLUSTER_RADIUS_PX = 44;
const LIST_CLUSTER_SPAN_METERS = 45;
const MAX_ZOOM = 18;
const TOP_RANK_PINNED = 10;
/** Beyond this the visitor is not in the city: keep the city framing instead of flying away. */
const NEAR_ME_MAX_METERS = 30_000;

export function isVerifiedMapClub(club: ClubCard): boolean {
  return getClubStatusLabel(club) === 'Verified Profile';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function canHover(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function isCoarsePointer(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
}

function getPinInnerMarkup(club: ClubCard, rank: number | null | undefined, isFocus: boolean): string {
  const logo = club.logoUrl?.trim();
  if (logo) {
    // Pins are ~40px: serve a 96px variant through the (year-cached) Next image optimiser instead of the
    // 512px source tile, which cuts pin bytes ~10x and keeps Supabase egress off the hot path.
    const src = `/_next/image?url=${encodeURIComponent(logo)}&w=96&q=75`;
    return `<img src="${escapeHtml(src)}" alt="" loading="lazy" decoding="async" draggable="false" />`;
  }
  if (rank && !isFocus) {
    return `<span class="scm-map-marker-rank">${rank}</span>`;
  }
  return `<span class="scm-map-marker-mono" style="--pin-hue:${hueFor(club.name)}">${escapeHtml(monogram(club.name) || club.name.charAt(0).toUpperCase())}</span>`;
}

/** Halo strength for an SCM Score: nothing below 80, then a gentle ramp to 95+. */
export function getScoreGlowAlpha(score: number | null | undefined): number {
  if (typeof score !== 'number' || score < 80) return 0;
  return Math.min(1, (score - 78) / 17);
}

function getMapPinMarkup(
  club: ClubCard,
  options: { rank?: number | null; isFocus: boolean; isVerified: boolean; rankBadges: boolean; glow?: number }
): string {
  const { rank, isFocus, isVerified, rankBadges, glow = 0 } = options;
  const showRankBadge = rankBadges && Boolean(rank) && (Boolean(club.logoUrl?.trim()) || isFocus);
  const badge = isVerified
    ? '<span class="scm-map-marker-verified-badge" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="M4.2 8.3 6.8 10.9 11.8 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'
    : '';
  const rankBadge = showRankBadge ? `<span class="scm-map-marker-rank-badge" aria-hidden="true">${rank}</span>` : '';
  // Focus pin (club page): name always visible. Other pins: the name appears on hover / selection.
  const label = isFocus
    ? `<span class="scm-map-marker-label" aria-hidden="true">${escapeHtml(club.name)}</span>`
    : `<span class="scm-map-marker-tip" aria-hidden="true">${escapeHtml(club.name)}</span>`;
  const inner = rankBadges || !rank ? getPinInnerMarkup(club, rank, isFocus) : getPinInnerMarkup(club, null, isFocus);

  // Score halo: an outer ring + soft bloom, drawn outside the logo tile so it never covers it.
  const halo =
    glow > 0 && !isVerified
      ? `<span class="scm-map-marker-glow" aria-hidden="true" style="position:absolute;inset:-4px;border-radius:9999px;pointer-events:none;box-shadow:0 0 0 2px hsl(var(--brand) / ${(0.25 + glow * 0.45).toFixed(2)}),0 0 ${Math.round(8 + glow * 10)}px ${Math.round(1 + glow * 3)}px hsl(var(--brand) / ${(0.12 + glow * 0.3).toFixed(2)})"></span>`
      : '';

  return `${halo}<span class="scm-map-marker-icon" aria-hidden="true">${inner}</span>${badge}${rankBadge}${label}`;
}

function getClusterSize(count: number): number {
  if (count >= 25) return 50;
  if (count >= 10) return 44;
  if (count >= 5) return 40;
  return 36;
}

function ClubMapPopup({
  club,
  meta,
  isFocus,
  dismissible,
  distanceLabel,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: {
  club: ClubCard;
  meta?: ClubMapPinMeta;
  isFocus: boolean;
  dismissible: boolean;
  distanceLabel?: string | null;
  onClose: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  const { t, language } = useLanguage();
  const translate = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };
  const statusLabel = getClubStatusLabel(club);
  const verified = isVerifiedMapClub(club);
  const locationLabel = getCardLocationLabel({ neighborhood: club.neighborhood, cityName: club.cityName });
  const rating = club.googleRatingSnapshot ?? club.rating;
  const ratingText = rating ? new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(rating) : null;
  const metaItems: MetaItem[] = [];
  if (distanceLabel) metaItems.push({ kind: 'walk', text: distanceLabel, strong: true });
  else if (locationLabel) metaItems.push({ kind: 'area', text: locationLabel });
  if (ratingText) metaItems.push({ kind: 'rating', rating: ratingText, label: `Google ${ratingText}` });

  return (
    <article
      aria-label={`${club.name} ${statusLabel}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={cn('relative w-[18rem] max-w-full overflow-hidden p-3 text-white', ds.overlay)}
    >
      <div className="flex items-center gap-3">
        <ClubLogo name={club.name} logoUrl={club.logoUrl} size={52} className="rounded-xl" />
        <div className="min-w-0 flex-1">
          <h3 className={cn(ds.name, 'line-clamp-1')}>{club.name}</h3>
          <ClubMeta items={metaItems} className="mt-1" />
        </div>
        <TrustMark
          score={meta?.score ?? null}
          verified={verified}
          verifiedLabel={translate('directory.card.verified', 'SCM Verified')}
          scoreLabel={(score) => translate('directory.card.score_aria', 'SCM Score {{score}} out of 100').replace('{{score}}', String(score))}
          size={36}
        />
      </div>

      {isFocus && !dismissible ? null : (
        <div className="mt-3 flex items-center gap-2">
          {isFocus ? null : (
            <Link
              href={`/${language}/clubs/${club.slug}`}
              className={cn(ds.btnPrimary, 'h-10 flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white')}
            >
              {translate('directory.card.view_club', 'View club')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          {dismissible ? (
            <button
              type="button"
              aria-label={translate('clubs.map.close_preview', 'Close preview')}
              onClick={onClose}
              className={cn(
                'inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.04] text-zinc-300 transition hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                isFocus ? 'ml-auto w-10' : 'w-10'
              )}
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      )}
    </article>
  );
}

function ClusterListPopup({
  clubs,
  onSelect,
  onClose,
}: {
  clubs: ClubCard[];
  onSelect: (clubId: string) => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const translate = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };
  const title = translate('directory.map.cluster_here', '{{count}} clubs here').replace('{{count}}', String(clubs.length));

  return (
    <article aria-label={title} className={cn('w-[18rem] max-w-full overflow-hidden p-2 text-white', ds.overlay)}>
      <div className="flex items-center justify-between px-2 pb-1 pt-0.5">
        <p className="text-[13px] font-semibold text-zinc-300">{title}</p>
        <button
          type="button"
          aria-label={translate('clubs.map.close_preview', 'Close preview')}
          onClick={onClose}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <ul className="max-h-60 overflow-y-auto">
        {clubs.map((club) => (
          <li key={club.id}>
            <button
              type="button"
              onClick={() => onSelect(club.id)}
              className="flex min-h-[2.75rem] w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <ClubLogo name={club.name} logoUrl={club.logoUrl} size={36} className="rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{club.name}</span>
                {club.neighborhood ? <span className="block truncate text-xs text-zinc-500">{club.neighborhood}</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </article>
  );
}

function MapControlButton({
  label,
  onClick,
  children,
  active = false,
  busy = false,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      aria-busy={busy || undefined}
      onClick={onClick}
      className={cn(
        'inline-flex h-10 w-10 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand',
        active ? 'text-brand' : 'text-zinc-200 hover:bg-white/10 hover:text-white'
      )}
    >
      {children}
    </button>
  );
}

export default function ClubDirectoryMap({
  clubs,
  cityCenter,
  selectedClubId: controlledSelectedClubId,
  onSelectClub,
  onPreviewOpenChange,
  className,
  mapClassName,
  focusClubId = null,
  pinMeta,
  rankBadges = true,
  externalMapsUrl,
  fitMaxZoom,
  referencePoint = null,
  highlightedClubId = null,
  onHoverClub,
  userLocation: controlledUserLocation,
  locateStatus: controlledLocateStatus,
  onLocateRequest,
  showLocateControl = true,
  bottomInset = 0,
  greedyGestures = false,
  clusterRadius = CLUSTER_RADIUS_PX,
  preview = false,
  wheelZoom = false,
  hidePreview = false,
  scoreGlow = false,
  userRadiusMeters = 0,
  onMapReady,
}: ClubDirectoryMapProps) {
  const { t, language } = useLanguage();
  const translate = useCallback((key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  }, [t]);
  const shouldReduceMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const rootRef = useRef<HTMLElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const maplibreRef = useRef<MapLibreModule | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);
  const markerElementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const clusterElementsRef = useRef<Array<{ element: HTMLElement; ids: Set<string> }>>([]);
  const hoverTimeoutRef = useRef<number | null>(null);
  const lastFitKeyRef = useRef<string | null>(null);
  const lastFramedLocationRef = useRef<string | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [zoomKey, setZoomKey] = useState(12);
  const [containerWidth, setContainerWidth] = useState(0);
  const [internalSelectedClubId, setInternalSelectedClubId] = useState<string | null>(null);
  const [dismissedClubId, setDismissedClubId] = useState<string | null>(null);
  const [hoveredClubId, setHoveredClubId] = useState<string | null>(null);
  const [clusterOverlay, setClusterOverlay] = useState<{ ids: string[]; lat: number; lng: number } | null>(null);
  const [overlayPoint, setOverlayPoint] = useState<ScreenPoint | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const selectedClubId = controlledSelectedClubId ?? internalSelectedClubId;
  const isCompact = containerWidth > 0 && containerWidth < COMPACT_BREAKPOINT;

  // "Near me": controlled by the parent when it shares the location with a list, else local.
  const internalLocation = useUserLocation();
  const isLocationControlled = controlledUserLocation !== undefined;
  const userLocation = isLocationControlled ? controlledUserLocation ?? null : internalLocation.location;
  const locateStatus: LocateStatus = isLocationControlled ? controlledLocateStatus ?? 'idle' : internalLocation.status;
  const requestLocate = onLocateRequest ?? internalLocation.request;
  const canLocate = showLocateControl && (isLocationControlled ? Boolean(onLocateRequest) : internalLocation.supported);

  const mappableClubs = useMemo(() => clubs.filter((club) => club.mapPoint !== null), [clubs]);
  const clubsById = useMemo(() => new Map(mappableClubs.map((club) => [club.id, club])), [mappableClubs]);

  /** Display positions: near-identical coordinates are spread on a small ring. */
  const positions = useMemo(() => {
    const spread = spreadDuplicatePoints(
      mappableClubs.map((club) => ({ id: club.id, lat: club.mapPoint!.lat, lng: club.mapPoint!.lng }))
    );
    return new Map(spread.map((point) => [point.id, { lat: point.lat, lng: point.lng }]));
  }, [mappableClubs]);

  const clusters = useMemo<MapCluster[]>(() => {
    const points = mappableClubs.map((club, index) => {
      const position = positions.get(club.id)!;
      const rank = pinMeta?.[club.id]?.rank;
      const verified = isVerifiedMapClub(club);
      return {
        id: club.id,
        lat: position.lat,
        lng: position.lng,
        priority: club.id === focusClubId ? -2 : verified ? -1 : rank ?? 1000 + index,
        // Current club and verified clubs always stay visible; on ranked maps the top 10 do too.
        pinned: club.id === focusClubId || verified || (rankBadges && typeof rank === 'number' && rank <= TOP_RANK_PINNED),
      };
    });
    return clusterPoints(points, zoomKey, clusterRadius);
  }, [clusterRadius, focusClubId, mappableClubs, pinMeta, positions, rankBadges, zoomKey]);

  const selectedClub = selectedClubId ? clubsById.get(selectedClubId) ?? null : null;
  const pinnedPreviewClub = selectedClub && dismissedClubId !== selectedClub.id ? selectedClub : null;
  const hoveredClub = hoveredClubId ? clubsById.get(hoveredClubId) ?? null : null;

  const overlay: Overlay | null = clusterOverlay
    ? { kind: 'cluster', ...clusterOverlay }
    : pinnedPreviewClub
      ? { kind: 'club', clubId: pinnedPreviewClub.id, pinned: true }
      : hoveredClub
        ? { kind: 'club', clubId: hoveredClub.id, pinned: false }
        : null;
  const overlayAnchor = overlay
    ? overlay.kind === 'cluster'
      ? { lat: overlay.lat, lng: overlay.lng }
      : positions.get(overlay.clubId) ?? null
    : null;

  // Frame the dense core (and always the focus club); far outliers stay on the map, just off-screen.
  const bounds = useMemo(() => {
    const points = mappableClubs.map((club) => ({ ...club.mapPoint!, ...positions.get(club.id)!, id: club.id }));
    const core = getCorePoints(points);
    const focus = focusClubId ? points.find((point) => point.id === focusClubId) : undefined;
    const framed = focus && !core.includes(focus) ? [...core, focus] : core;
    return getBoundsForMapPoints(
      referencePoint ? [...framed, { lat: referencePoint.lat, lng: referencePoint.lng, precision: 'exact' as const }] : framed
    );
  }, [focusClubId, mappableClubs, positions, referencePoint]);
  const resolvedFitMaxZoom = fitMaxZoom ?? (focusClubId ? 16 : 14.5);

  /** Approximate pin positions (percent of the frame) for the loading skeleton. */
  const skeletonDots = useMemo(() => {
    if (!bounds || isMapReady) return [];
    const width = bounds.east - bounds.west || 0.01;
    const height = bounds.north - bounds.south || 0.01;
    return mappableClubs.slice(0, 60).flatMap((club) => {
      const position = positions.get(club.id);
      if (!position) return [];
      const x = 12 + ((position.lng - bounds.west) / width) * 76;
      const y = 12 + ((bounds.north - position.lat) / height) * 76;
      return x >= 0 && x <= 100 && y >= 0 && y <= 100 ? [{ x, y }] : [];
    });
  }, [bounds, isMapReady, mappableClubs, positions]);

  const getPadding = useCallback(() => {
    const width = mapContainerRef.current?.getBoundingClientRect().width ?? 800;
    const base = width < COMPACT_BREAKPOINT ? 44 : 72;
    return { top: base, left: base, right: base, bottom: base + bottomInset };
  }, [bottomInset]);

  const clearHoverTimeout = () => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  const scheduleHoverClear = useCallback(() => {
    if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = window.setTimeout(() => {
      setHoveredClubId(null);
      onHoverClub?.(null);
      hoverTimeoutRef.current = null;
    }, 200);
  }, [onHoverClub]);

  const selectClub = useCallback((clubId: string) => {
    setInternalSelectedClubId(clubId);
    setDismissedClubId(null);
    setClusterOverlay(null);
    onSelectClub?.(clubId);
  }, [onSelectClub]);

  const closeOverlay = () => {
    setClusterOverlay(null);
    setHoveredClubId(null);
    if (selectedClubId) setDismissedClubId(selectedClubId);
  };

  useEffect(() => {
    onPreviewOpenChange?.(Boolean(pinnedPreviewClub));
  }, [onPreviewOpenChange, pinnedPreviewClub]);

  useEffect(() => {
    if (selectedClubId) setDismissedClubId(null);
  }, [selectedClubId]);

  // Create the map once (style is fetched first so the basemap never flashes light tiles).
  useEffect(() => {
    let isCancelled = false;

    async function createMap() {
      if (!mapContainerRef.current || mapRef.current) return;

      const [maplibre, style] = await Promise.all([import('maplibre-gl'), loadScmMapStyle()]);
      if (isCancelled || !mapContainerRef.current) return;

      const touch = isCoarsePointer();
      const map = new maplibre.Map({
        container: mapContainerRef.current,
        style,
        center: [cityCenter.lng, cityCenter.lat],
        zoom: 12,
        maxZoom: MAX_ZOOM,
        minZoom: 3,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        renderWorldCopies: false,
        fadeDuration: 150,
        // Decorative preview on a phone (homepage hero): cap the canvas resolution. A 3x screen would
        // otherwise render ~9x the pixels of 1x every frame of the camera tour; under the hero's
        // gradients the difference is not visible.
        pixelRatio: preview && touch ? Math.min(window.devicePixelRatio || 1, 1.5) : undefined,
        interactive: !preview,
        // Page scroll must never get trapped: wheel-zoom stays off until the map is clicked;
        // on touch, one finger scrolls the page and two fingers move the map.
        scrollZoom: wheelZoom && !preview,
        cooperativeGestures: touch && !greedyGestures && !preview,
        locale: {
          'CooperativeGesturesHandler.MobileHelpText': translate('directory.map.two_finger_hint', 'Use two fingers to move the map'),
        },
      });
      map.touchZoomRotate?.disableRotation?.();

      const activateScrollZoom = () => {
        if (!touch) map.scrollZoom?.enable?.();
      };
      map.on('click', activateScrollZoom);
      map.on('dragstart', activateScrollZoom);
      // Re-clustering rebuilds every HTML marker. The interactive map follows the zoom live; the
      // decorative preview (homepage hero camera tour) regroups once per landed flight instead of at
      // every half-zoom step mid-flight, which pegged a phone's CPU on each camera move.
      map.on(preview ? 'zoomend' : 'zoom', () => {
        setZoomKey(Math.round(map.getZoom() * 2) / 2);
      });
      map.on('resize', () => {
        setContainerWidth(mapContainerRef.current?.getBoundingClientRect().width ?? 0);
      });
      // Pins go on as soon as the style is parsed; tiles stream in underneath (same navy as the veil).
      let readied = false;
      const markReady = () => {
        if (isCancelled || readied) return;
        readied = true;
        setIsMapReady(true);
        map.resize();
        setZoomKey(Math.round(map.getZoom() * 2) / 2);
        setContainerWidth(mapContainerRef.current?.getBoundingClientRect().width ?? 0);
      };
      map.on('style.load', markReady);
      map.on('load', markReady);

      maplibreRef.current = maplibre;
      mapRef.current = map;
    }

    createMap();

    return () => {
      isCancelled = true;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      markerElementsRef.current.clear();
      clusterElementsRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
      maplibreRef.current = null;
      setIsMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityCenter.lat, cityCenter.lng]);

  // Hand the ready map to a parent that drives the camera (homepage tour).
  const onMapReadyRef = useRef(onMapReady);
  onMapReadyRef.current = onMapReady;
  useEffect(() => {
    if (!isMapReady || !mapRef.current) return;
    onMapReadyRef.current?.(mapRef.current);
    return () => onMapReadyRef.current?.(null);
  }, [isMapReady]);

  // Disable wheel-zoom again when the pointer leaves the map.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || wheelZoom) return;
    const deactivate = () => mapRef.current?.scrollZoom?.disable?.();
    root.addEventListener('mouseleave', deactivate);
    return () => root.removeEventListener('mouseleave', deactivate);
  }, [wheelZoom]);

  // Close overlays on a click on the empty map.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    const handleMapClick = (event: { originalEvent?: Event }) => {
      const target = event.originalEvent?.target as HTMLElement | undefined;
      if (target?.closest?.('.scm-map-marker, .scm-map-cluster')) return;
      setClusterOverlay(null);
      setHoveredClubId(null);
      setInternalSelectedClubId(null);
      if (selectedClubId) setDismissedClubId(selectedClubId);
    };
    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [isMapReady, selectedClubId]);

  const fitToAll = useCallback((animate: boolean) => {
    const map = mapRef.current;
    if (!map) return;
    if (bounds) {
      map.fitBounds(
        [
          [bounds.west, bounds.south],
          [bounds.east, bounds.north],
        ],
        { padding: getPadding(), maxZoom: resolvedFitMaxZoom, duration: animate && !shouldReduceMotion ? 700 : 0 }
      );
      return;
    }
    map.flyTo({ center: [cityCenter.lng, cityCenter.lat], zoom: 12, duration: animate && !shouldReduceMotion ? 700 : 0 });
  }, [bounds, cityCenter.lat, cityCenter.lng, getPadding, resolvedFitMaxZoom, shouldReduceMotion]);

  // Fit all pins: instantly on first load, animated when the set of clubs changes (filters).
  useEffect(() => {
    if (!mapRef.current || !isMapReady) return;
    const key = bounds ? `${bounds.west},${bounds.south},${bounds.east},${bounds.north}` : 'none';
    if (lastFitKeyRef.current === key) return;
    const isFirstFit = lastFitKeyRef.current === null;
    lastFitKeyRef.current = key;
    fitToAll(!isFirstFit);
  }, [bounds, fitToAll, isMapReady]);

  // Fly to a club that was selected (from a pin or from an outside list).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady || !selectedClub) return;
    const position = positions.get(selectedClub.id);
    if (!position) return;

    const width = mapContainerRef.current?.getBoundingClientRect().width ?? 800;
    map.stop();
    map.easeTo({
      center: [position.lng, position.lat],
      zoom: Math.max(map.getZoom(), 14.5),
      // Leave room for the popup: above the pin on wide maps, above the bottom card on narrow ones.
      offset: hidePreview ? [0, -bottomInset / 2] : width < COMPACT_BREAKPOINT ? [0, -70 - bottomInset / 2] : [0, 80],
      duration: shouldReduceMotion ? 0 : 750,
      easing: (time) => 1 - Math.pow(1 - time, 3),
      essential: true,
    });
  }, [bottomInset, hidePreview, isMapReady, positions, selectedClub, shouldReduceMotion]);

  // Track the overlay anchor on screen while the map moves.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady || !overlayAnchor) {
      setOverlayPoint(null);
      return;
    }

    let frame: number | null = null;
    const update = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        const projected = map.project([overlayAnchor.lng, overlayAnchor.lat]);
        setOverlayPoint({ x: projected.x, y: projected.y });
      });
    };
    update();
    map.on('move', update);
    map.on('resize', update);
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      map.off('move', update);
      map.off('resize', update);
    };
  }, [isMapReady, overlayAnchor?.lat, overlayAnchor?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Render pins and clusters as HTML markers.
  useEffect(() => {
    const map = mapRef.current;
    const maplibre = maplibreRef.current;
    if (!map || !maplibre || !isMapReady) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];
    markerElementsRef.current.clear();
    clusterElementsRef.current = [];

    for (const cluster of clusters) {
      if (cluster.ids.length > 1) {
        const members = cluster.ids.map((id) => clubsById.get(id)).filter((club): club is ClubCard => Boolean(club));
        const size = getClusterSize(members.length);
        const label = translate('directory.map.cluster_label', '{{count}} clubs').replace('{{count}}', String(members.length));
        const button = document.createElement('button');
        button.type = 'button';
        button.className = cn('scm-map-cluster', focusClubId ? 'scm-map-cluster-dim' : '');
        button.style.setProperty('--cluster-size', `${size}px`);
        button.setAttribute('aria-label', label);
        button.innerHTML = `<span>${members.length}</span>`;
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const memberPositions = cluster.ids.map((id) => positions.get(id)).filter((point): point is { lat: number; lng: number } => Boolean(point));
          if (map.getZoom() >= 16 || spanMeters(memberPositions) < LIST_CLUSTER_SPAN_METERS) {
            setHoveredClubId(null);
            setClusterOverlay({ ids: cluster.ids, lat: cluster.lat, lng: cluster.lng });
            return;
          }
          const clusterBounds = getBoundsForMapPoints(memberPositions.map((point) => ({ ...point, precision: 'exact' as const })));
          if (!clusterBounds) return;
          map.fitBounds(
            [
              [clusterBounds.west, clusterBounds.south],
              [clusterBounds.east, clusterBounds.north],
            ],
            { padding: { top: 90, left: 90, right: 90, bottom: 90 + bottomInset }, maxZoom: 17, duration: shouldReduceMotion ? 0 : 600 }
          );
        });
        const marker = new maplibre.Marker({ element: button, anchor: 'center' }).setLngLat([cluster.lng, cluster.lat]).addTo(map);
        markersRef.current.push(marker);
        clusterElementsRef.current.push({ element: button, ids: new Set(cluster.ids) });
        continue;
      }

      const club = clubsById.get(cluster.ids[0]);
      const position = club ? positions.get(club.id) : null;
      if (!club || !position) continue;

      const isFocus = club.id === focusClubId;
      const isVerified = isVerifiedMapClub(club);
      const rank = pinMeta?.[club.id]?.rank ?? null;
      const statusLabel = getClubStatusLabel(club);
      const locationLabel = getCardLocationLabel({ neighborhood: club.neighborhood, cityName: club.cityName }) ?? club.cityName;
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `${club.name}, ${statusLabel}, ${locationLabel}`);
      button.className = cn(
        'scm-map-marker',
        isVerified ? 'scm-map-marker-verified' : 'scm-map-marker-public',
        isFocus && 'scm-map-marker-focus',
        focusClubId && !isFocus && !isVerified && 'scm-map-marker-dim',
        rank && rankBadges && 'scm-map-marker-ranked',
        club.id === selectedClubId && 'scm-map-marker-selected'
      );
      button.style.zIndex = isFocus ? '6' : isVerified ? '5' : rank && rank <= 3 ? '4' : rank && rank <= TOP_RANK_PINNED ? '3' : '1';
      button.innerHTML = getMapPinMarkup(club, {
        rank,
        isFocus,
        isVerified,
        rankBadges,
        glow: scoreGlow ? getScoreGlowAlpha(pinMeta?.[club.id]?.score) : 0,
      });
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        selectClub(club.id);
      });
      button.addEventListener('mouseenter', () => {
        if (!canHover()) return;
        clearHoverTimeout();
        setHoveredClubId(club.id);
        onHoverClub?.(club.id);
      });
      button.addEventListener('mouseleave', () => {
        if (canHover()) scheduleHoverClear();
      });
      button.addEventListener('focus', () => {
        setHoveredClubId(club.id);
        onHoverClub?.(club.id);
      });
      button.addEventListener('blur', () => scheduleHoverClear());

      const marker = new maplibre.Marker({ element: button, anchor: 'center' }).setLngLat([position.lng, position.lat]).addTo(map);
      markersRef.current.push(marker);
      markerElementsRef.current.set(club.id, button);
    }

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      markerElementsRef.current.clear();
      clusterElementsRef.current = [];
    };
    // selectedClubId / highlight are applied by the effect below, so selection does not rebuild every marker.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clusters, clubsById, focusClubId, isMapReady, pinMeta, positions, rankBadges, scheduleHoverClear, scoreGlow, selectClub, shouldReduceMotion, translate, bottomInset]);

  // Reference (landmark) marker: decorative, not clickable, never clustered.
  useEffect(() => {
    const map = mapRef.current;
    const maplibre = maplibreRef.current;
    if (!map || !maplibre || !isMapReady || !referencePoint) return;
    const element = document.createElement('div');
    element.className = 'scm-map-landmark';
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', referencePoint.label);
    element.innerHTML = `<span class="scm-map-landmark-dot" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg></span><span class="scm-map-landmark-label">${escapeHtml(referencePoint.label)}</span>`;
    const marker = new maplibre.Marker({ element, anchor: 'left', offset: [-14, 0] })
      .setLngLat([referencePoint.lng, referencePoint.lat])
      .addTo(map);
    return () => {
      marker.remove();
    };
  }, [isMapReady, referencePoint]);

  // "You are here" dot.
  useEffect(() => {
    const map = mapRef.current;
    const maplibre = maplibreRef.current;
    if (!map || !maplibre || !isMapReady || !userLocation) return;
    const element = document.createElement('div');
    element.className = 'scm-map-user';
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', translate('directory.ui.you_are_here', 'You are here'));
    element.innerHTML = '<span class="scm-map-user-dot" aria-hidden="true"></span>';
    const marker = new maplibre.Marker({ element, anchor: 'center' }).setLngLat([userLocation.lng, userLocation.lat]).addTo(map);

    // Soft walking-radius circle under the pins (a GeoJSON polygon, so it scales with the map).
    const sourceId = 'scm-user-radius';
    const canDraw = userRadiusMeters > 0 && typeof map.addSource === 'function' && typeof map.addLayer === 'function';
    if (canDraw) {
      const steps = 64;
      const latRadius = userRadiusMeters / 111_320;
      const lngRadius = userRadiusMeters / (111_320 * Math.cos((userLocation.lat * Math.PI) / 180));
      const ring = Array.from({ length: steps + 1 }, (_, index) => {
        const angle = (index / steps) * Math.PI * 2;
        return [userLocation.lng + lngRadius * Math.cos(angle), userLocation.lat + latRadius * Math.sin(angle)];
      });
      try {
        map.addSource(sourceId, { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } } });
        map.addLayer({ id: `${sourceId}-fill`, type: 'fill', source: sourceId, paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.07 } });
        map.addLayer({
          id: `${sourceId}-line`,
          type: 'line',
          source: sourceId,
          paint: { 'line-color': '#60a5fa', 'line-opacity': 0.45, 'line-width': 1.5, 'line-dasharray': [2, 2] },
        });
      } catch {
        // Style not ready or layer exists: the dot alone is enough.
      }
    }
    return () => {
      marker.remove();
      if (!canDraw) return;
      try {
        if (map.getLayer?.(`${sourceId}-line`)) map.removeLayer(`${sourceId}-line`);
        if (map.getLayer?.(`${sourceId}-fill`)) map.removeLayer(`${sourceId}-fill`);
        if (map.getSource?.(sourceId)) map.removeSource(sourceId);
      } catch {
        // Map already removed.
      }
    };
  }, [isMapReady, translate, userLocation, userRadiusMeters]);

  // Frame the visitor with their nearest clubs once per new location; far away -> keep the city in view.
  useEffect(() => {
    const map = mapRef.current;
    if (!userLocation) {
      lastFramedLocationRef.current = null;
      return;
    }
    if (!map || !isMapReady) return;
    const key = `${userLocation.lat.toFixed(4)},${userLocation.lng.toFixed(4)}`;
    if (lastFramedLocationRef.current === key) return;
    lastFramedLocationRef.current = key;

    const nearest = mappableClubs
      .map((club) => ({ club, meters: haversineMeters(userLocation, club.mapPoint!) }))
      .sort((a, b) => a.meters - b.meters)
      .slice(0, 4);
    if (nearest.length === 0 || nearest[0].meters > NEAR_ME_MAX_METERS) {
      setNotice(translate('directory.ui.location_far', 'You seem to be outside the city. Distances are from where you are.'));
      return;
    }
    const framed = getBoundsForMapPoints([
      { ...userLocation, precision: 'exact' as const },
      ...nearest.map(({ club }) => ({ ...(positions.get(club.id) ?? club.mapPoint!), precision: 'exact' as const })),
    ]);
    if (!framed) return;
    map.fitBounds(
      [
        [framed.west, framed.south],
        [framed.east, framed.north],
      ],
      { padding: getPadding(), maxZoom: 15.5, duration: shouldReduceMotion ? 0 : 900 }
    );
  }, [getPadding, isMapReady, mappableClubs, positions, shouldReduceMotion, translate, userLocation]);

  // Locate errors -> a short notice on the map (permission-gated; nothing happens until the button is used).
  useEffect(() => {
    if (locateStatus === 'denied') {
      setNotice(translate('directory.ui.location_denied', 'Location is off. Allow it in your browser to sort by distance.'));
    } else if (locateStatus === 'unavailable') {
      setNotice(translate('directory.ui.location_unavailable', "Couldn't find your location. Try again."));
    }
  }, [locateStatus, translate]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  // Selection / hover / outside-highlight states on existing markers (no rebuild).
  useEffect(() => {
    markerElementsRef.current.forEach((element, id) => {
      element.classList.toggle('scm-map-marker-selected', id === selectedClubId || id === hoveredClubId);
      element.classList.toggle('scm-map-marker-highlight', id === highlightedClubId && id !== selectedClubId);
    });
    clusterElementsRef.current.forEach(({ element, ids }) => {
      element.classList.toggle('scm-map-cluster-highlight', Boolean(highlightedClubId && ids.has(highlightedClubId)));
    });
  }, [clusters, highlightedClubId, hoveredClubId, selectedClubId]);

  useEffect(() => () => clearHoverTimeout(), []);

  const overlayClub = overlay?.kind === 'club' ? clubsById.get(overlay.clubId) ?? null : null;
  const overlayClusterClubs = overlay?.kind === 'cluster'
    ? overlay.ids.map((id) => clubsById.get(id)).filter((club): club is ClubCard => Boolean(club))
    : [];
  const overlayDistance = overlayClub && userLocation ? formatDistance(haversineMeters(userLocation, overlayClub.mapPoint!), language) : null;
  const overlayContent = overlayClub && !hidePreview ? (
    <ClubMapPopup
      club={overlayClub}
      meta={pinMeta?.[overlayClub.id]}
      isFocus={overlayClub.id === focusClubId}
      dismissible={overlay?.kind === 'club' && overlay.pinned}
      distanceLabel={overlayDistance}
      onClose={closeOverlay}
      onMouseEnter={clearHoverTimeout}
      onMouseLeave={overlay?.kind === 'club' && !overlay.pinned ? scheduleHoverClear : undefined}
    />
  ) : overlayClusterClubs.length > 0 ? (
    <ClusterListPopup clubs={overlayClusterClubs} onSelect={selectClub} onClose={closeOverlay} />
  ) : null;

  let anchoredStyle: React.CSSProperties | null = null;
  if (overlayContent && overlayPoint && !isCompact && containerWidth > 0) {
    const halfCard = 144 + 12;
    const x = Math.min(Math.max(overlayPoint.x, halfCard), containerWidth - halfCard);
    const placeAbove = overlayPoint.y > 230;
    anchoredStyle = {
      left: x,
      top: overlayPoint.y,
      transform: placeAbove ? 'translate(-50%, calc(-100% - 28px))' : 'translate(-50%, 28px)',
    };
  }

  const locateBusy = locateStatus === 'locating';
  const locateActive = locateStatus === 'active' && Boolean(userLocation);

  return (
    <section
      ref={rootRef}
      className={cn('scm-map relative h-full min-h-[520px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1220]', className)}
    >
      <div
        ref={mapContainerRef}
        className={cn('h-full min-h-[520px] w-full bg-[#0b1220]', mapClassName)}
        aria-label={t('clubs.map.aria_label')}
      />

      {/* Loading skeleton: basemap navy, a faint street grid, a slow shimmer and ghost dots where the
          pins will land, so the first second reads as "map loading", not as an empty box. */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 z-10 overflow-hidden bg-[#0b1220] transition-opacity duration-500',
          isMapReady ? 'opacity-0' : 'opacity-100'
        )}
      >
        <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.06)_1px,transparent_1px)] [background-size:44px_44px] [transform:rotate(-12deg)_scale(1.4)]" />
        <div className="scm-map-shimmer absolute inset-0" />
        {skeletonDots.map((dot, index) => (
          <span
            key={index}
            className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-white/[0.08]"
            style={{ left: `${dot.x}%`, top: `${dot.y}%` }}
          />
        ))}
      </div>

      {mappableClubs.length === 0 && !preview ? (
        <div className={cn('absolute inset-x-4 top-1/2 z-20 mx-auto max-w-md -translate-y-1/2 p-6 text-center', ds.overlay)}>
          <Info className="mx-auto mb-3 h-7 w-7 text-brand" />
          <h3 className="text-base font-semibold text-white">{t('clubs.map.empty_title')}</h3>
          <p className="mt-2 text-sm leading-6 text-zinc-400">{t('clubs.map.empty_body')}</p>
        </div>
      ) : null}

      {/* Controls: zoom, show all, near me */}
      <div className={cn('absolute right-3 top-3 z-20 flex flex-col gap-2', preview && 'hidden')}>
        <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0c131d]/90 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.6)] backdrop-blur-md">
          <MapControlButton label={translate('directory.map.zoom_in', 'Zoom in')} onClick={() => mapRef.current?.zoomIn({ duration: shouldReduceMotion ? 0 : 250 })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
          </MapControlButton>
          <span className="mx-2 h-px bg-white/10" aria-hidden="true" />
          <MapControlButton label={translate('directory.map.zoom_out', 'Zoom out')} onClick={() => mapRef.current?.zoomOut({ duration: shouldReduceMotion ? 0 : 250 })}>
            <Minus className="h-4 w-4" aria-hidden="true" />
          </MapControlButton>
          {mappableClubs.length > 1 ? (
            <>
              <span className="mx-2 h-px bg-white/10" aria-hidden="true" />
              <MapControlButton label={translate('directory.map.show_all', 'Show all clubs')} onClick={() => fitToAll(true)}>
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </MapControlButton>
            </>
          ) : null}
        </div>
        {canLocate && mappableClubs.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0c131d]/90 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.6)] backdrop-blur-md">
            <MapControlButton
              label={translate('directory.ui.near_me', 'Near me')}
              onClick={requestLocate}
              active={locateActive}
              busy={locateBusy}
            >
              <LocateFixed className={cn('h-4 w-4', locateBusy && 'animate-pulse')} aria-hidden="true" />
            </MapControlButton>
          </div>
        ) : null}
      </div>

      {externalMapsUrl ? (
        <a
          href={externalMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute left-3 top-3 z-20 inline-flex h-10 items-center gap-2 rounded-full border border-white/[0.1] bg-[#0c131d]/90 px-4 text-[13px] font-semibold text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,0.6)] backdrop-blur-md transition hover:border-brand/50 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          {translate('directory.map.directions', 'Open in Google Maps')}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      ) : null}

      <p
        role="status"
        aria-live="polite"
        className={cn(
          'pointer-events-none absolute left-1/2 top-3 z-30 w-max max-w-[calc(100%-7rem)] -translate-x-1/2 px-4 py-2.5 text-center text-[13px] font-medium leading-5 text-zinc-100 transition-opacity duration-200',
          ds.overlay,
          'rounded-full',
          notice ? 'opacity-100' : 'opacity-0'
        )}
      >
        {notice}
      </p>

      {overlayContent ? (
        anchoredStyle ? (
          <div className="pointer-events-none absolute z-30" style={anchoredStyle}>
            <div className="pointer-events-auto relative animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none">{overlayContent}</div>
          </div>
        ) : (
          <div className="absolute inset-x-3 z-30 flex justify-center" style={{ bottom: 28 + bottomInset }}>
            <div className="relative w-full max-w-[22rem] animate-in fade-in slide-in-from-bottom-3 duration-200 motion-reduce:animate-none [&>article]:w-full">
              {overlayContent}
            </div>
          </div>
        )
      ) : null}

      <p
        className={cn(
          'pointer-events-auto absolute right-2 z-20 flex flex-wrap items-center justify-end gap-x-1.5 rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] leading-4 text-zinc-400 backdrop-blur-sm',
          preview && 'right-1.5 bg-black/35 px-1 text-[9px] leading-3'
        )}
        style={{ bottom: 6 + bottomInset }}
      >
        {MAP_ATTRIBUTION_LINKS.map((link) => (
          <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="hover:text-white">
            {link.label}
          </a>
        ))}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="hover:text-white">
          {t('clubs.map.attribution')}
        </a>
      </p>
    </section>
  );
}
