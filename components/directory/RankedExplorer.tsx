'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import DirectoryMap from '@/components/directory/DirectoryMap';
import { ClubLogo } from '@/components/directory/ClubLogo';
import { InstagramButton } from '@/components/directory/card-parts';
import { ClubMeta, ClubRowCard, TrustMark, VerifiedBadge, ds, type MetaItem } from '@/components/directory/ui';
import type { RankedExplorerLabels, RankedFilterOption, RankedListItem } from '@/components/directory/ranked-types';
import { DEFAULT_CITY_MAP_CENTER } from '@/lib/club-map';
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/directory/use-media-query';
import { ArrowRight, Map as MapIcon, X } from '@/lib/icons';
import { cn } from '@/lib/utils';

interface RankedExplorerProps {
  items: RankedListItem[];
  areas: RankedFilterOption[];
  /** Kept for API compatibility: vibe filters were dropped to keep one calm row of chips. */
  tagOptions?: RankedFilterOption[];
  labels: RankedExplorerLabels;
}

const fill = (template: string, vars: Record<string, string | number>) =>
  Object.entries(vars).reduce((acc, [key, value]) => acc.replaceAll(`{{${key}}}`, String(value)), template);

function metaFor(item: RankedListItem): MetaItem[] {
  const meta: MetaItem[] = [];
  if (item.neighborhood) meta.push({ kind: 'area', text: item.neighborhood });
  if (item.rating && item.ratingLabel) meta.push({ kind: 'rating', rating: item.rating, count: item.reviewCount, label: item.ratingLabel });
  return meta;
}

/* ------------------------------------------------------------------------------------------------
 * Feature card: rank 1 (the SCM Verified pick). The one card allowed a photo and two actions.
 * ---------------------------------------------------------------------------------------------- */

function FeatureCard({ item, labels, highlighted, onHover }: { item: RankedListItem; labels: RankedExplorerLabels; highlighted: boolean; onHover: (hovered: boolean) => void }) {
  return (
    <article
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={cn(
        'group relative overflow-hidden rounded-2xl border transition-colors',
        item.verifiedPick ? 'border-brand/40 bg-brand/[0.06] hover:border-brand/70' : 'border-white/[0.1] bg-white/[0.03] hover:border-white/20',
        highlighted && 'border-brand/70 ring-1 ring-brand/40'
      )}
    >
      <div className={cn('grid grid-cols-1', item.coverUrl && 'md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]')}>
        {item.coverUrl ? (
          <div className="relative aspect-[2/1] overflow-hidden md:aspect-auto md:min-h-[260px]">
            <Image
              src={item.coverUrl}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 380px, (min-width: 768px) 45vw, 100vw"
              className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-black/25" />
          </div>
        ) : null}

        <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
          <div className="flex items-start gap-4">
            <ClubLogo name={item.name} logoUrl={item.logoUrl} size={64} priority className="rounded-xl" />
            <div className="min-w-0 flex-1">
              {item.verifiedPick ? (
                <VerifiedBadge label={labels.verifiedPick} className="mb-2" />
              ) : (
                <p className="mb-1 text-[13px] font-semibold text-brand">{labels.featureLabel}</p>
              )}
              <h3 className="text-xl font-semibold leading-tight text-white">
                <Link
                  href={item.href}
                  className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-brand"
                >
                  <span className="sr-only">#{item.rank}</span> {item.name}
                </Link>
              </h3>
              <ClubMeta items={metaFor(item)} className="mt-1" />
            </div>
            {/* The verified pick is pinned by SCM verification, not by its public-data score: badge, no number. */}
            {item.verifiedPick ? null : (
              <TrustMark score={item.score} verifiedLabel={labels.verified} scoreLabel={(score) => fill(labels.scoreAria, { score })} size={48} />
            )}
          </div>

          {item.tagline ? <p className="line-clamp-2 text-[15px] leading-6 text-zinc-300">{item.tagline}</p> : null}

          <div className="mt-auto flex items-center gap-2">
            <span className={cn(ds.btnPrimary, 'pointer-events-none flex-1 sm:flex-none')} aria-hidden="true">
              {labels.viewClub}
              <ArrowRight className="h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
            </span>
            {item.instagramUrl ? (
              <InstagramButton href={item.instagramUrl} label={fill(labels.instagram, { name: item.name })} className="h-11 w-11" />
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(ds.chip, active ? ds.chipActive : ds.chipIdle, 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand')}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Explorer
 * ---------------------------------------------------------------------------------------------- */

export default function RankedExplorer({ items, areas, labels }: RankedExplorerProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const [area, setArea] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [listHoverId, setListHoverId] = useState<string | null>(null);
  const [mapHoverId, setMapHoverId] = useState<string | null>(null);

  const filtered = useMemo(() => items.filter((item) => !area || item.areaKey === area), [items, area]);
  const filtering = Boolean(area);
  const pins = useMemo(() => filtered.flatMap((item) => (item.mapPin ? [item.mapPin] : [])), [filtered]);

  const clearFilters = useCallback(() => setArea(null), []);

  // Mobile map sheet: lock page scroll, close on Escape, close when growing to desktop.
  useEffect(() => {
    // Growing to desktop simply stops rendering the sheet (see `mapOpen && !isDesktop`).
    if (!mapOpen || isDesktop) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMapOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [mapOpen, isDesktop]);

  const [feature, ...rest] = items;
  const podium = filtering ? [] : rest.slice(0, 2);
  const listItems = filtering ? filtered : rest.slice(2);
  const cardLabels = { verified: labels.verified, scoreAria: (score: number) => fill(labels.scoreAria, { score }) };
  const hoverHandler = (id: string) => (hovered: boolean) => setListHoverId(hovered ? id : null);

  const row = (item: RankedListItem) => (
    <ClubRowCard
      href={item.href}
      name={item.name}
      logoUrl={item.logoUrl}
      rank={item.rank}
      meta={metaFor(item)}
      tagline={item.tagline}
      score={item.verifiedPick ? null : item.score}
      verified={item.verifiedPick}
      labels={cardLabels}
      highlighted={mapHoverId === item.id}
      onHoverChange={isDesktop ? hoverHandler(item.id) : undefined}
    />
  );

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_480px]">
      <div className="min-w-0">
        {/* One calm row of area chips (scrolls sideways on phones). */}
        <div role="group" aria-label={labels.filterArea}>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            <FilterChip active={!area} onClick={() => setArea(null)}>
              {labels.filterAll}
            </FilterChip>
            {areas.map((option) => (
              <FilterChip key={option.key} active={area === option.key} onClick={() => setArea(area === option.key ? null : option.key)}>
                {option.label}
                <span className={cn('text-xs tabular-nums', area === option.key ? 'text-black/70' : 'text-zinc-400')}>{option.count}</span>
              </FilterChip>
            ))}
          </div>
          {/* The header already states the total; the count only appears while filtering. */}
          <p className={cn(ds.meta, 'flex items-center justify-between gap-3', filtering && 'min-h-[2.5rem] pt-1')} aria-live="polite">
            {filtering ? (
              <>
                <span>{fill(labels.filterResults, { count: filtered.length })}</span>
                <button type="button" onClick={clearFilters} className="min-h-[2.5rem] px-1 font-semibold text-brand hover:underline">
                  {labels.filterClear}
                </button>
              </>
            ) : null}
          </p>
        </div>

        {/* Top picks: the verified pick, then #2 and #3 on the shared card. */}
        {!filtering && feature ? (
          <section aria-labelledby="ranked-top-heading" className="mt-6">
            <h2 id="ranked-top-heading" className="sr-only">
              {labels.topHeading}
            </h2>
            <FeatureCard
              item={feature}
              labels={labels}
              highlighted={mapHoverId === feature.id}
              onHover={(hovered) => isDesktop && setListHoverId(hovered ? feature.id : null)}
            />
            {podium.length > 0 ? (
              <ol className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {podium.map((item) => (
                  <li key={item.id} className="min-w-0">
                    {row(item)}
                  </li>
                ))}
              </ol>
            ) : null}
          </section>
        ) : null}

        {/* Ranked list */}
        <section aria-labelledby="ranked-list-heading" className={filtering ? 'mt-4' : 'mt-12'}>
          <h2 id="ranked-list-heading" className={cn(ds.title, 'mb-4')}>
            {labels.listHeading}
          </h2>
          {listItems.length === 0 ? (
            <div className={cn(ds.card, 'p-8 text-center text-[15px] text-zinc-400')}>
              <p>{labels.filterEmpty}</p>
              {filtering ? (
                <button type="button" onClick={clearFilters} className={cn(ds.btnSecondary, 'mt-4')}>
                  {labels.filterClear}
                </button>
              ) : null}
            </div>
          ) : (
            <ol className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {listItems.map((item) => (
                <li key={item.id} id={`rank-${item.rank}`} className="min-w-0 scroll-mt-28">
                  {row(item)}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {/* Desktop: sticky map column, synced with the list */}
      <aside className="hidden lg:block" aria-label={labels.mapTitle}>
        <div className="sticky top-24 h-[calc(100vh-7.5rem)] min-h-[480px]">
          {isDesktop && pins.length > 0 ? (
            <DirectoryMap
              pins={pins}
              cityCenter={DEFAULT_CITY_MAP_CENTER}
              className="h-full min-h-[0px]"
              mapClassName="h-full min-h-[0px]"
              highlightedPinId={listHoverId}
              onHoverPin={setMapHoverId}
            />
          ) : (
            <div className="h-full rounded-2xl border border-white/[0.08] bg-[#0b1220]" />
          )}
        </div>
      </aside>

      {/* Mobile: floating "Map" pill + full-screen map */}
      {pins.length > 0 ? (
        <button
          type="button"
          onClick={() => setMapOpen(true)}
          className="fixed bottom-5 left-1/2 z-40 inline-flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black shadow-[0_12px_40px_rgba(0,0,0,0.5)] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-black motion-safe:active:scale-95 lg:hidden"
        >
          <MapIcon weight="fill" className="h-4 w-4" aria-hidden="true" />
          {labels.showMap}
        </button>
      ) : null}

      {mapOpen && !isDesktop ? (
        <div className="fixed inset-0 z-[70] bg-[#0b1220]" role="dialog" aria-modal="true" aria-label={labels.mapTitle}>
          <DirectoryMap
            pins={pins}
            cityCenter={DEFAULT_CITY_MAP_CENTER}
            className="h-full min-h-[0px] rounded-none border-0"
            mapClassName="h-full min-h-[0px]"
            greedyGestures
            bottomInset={72}
          />
          <button
            type="button"
            onClick={() => setMapOpen(false)}
            className="fixed bottom-5 left-1/2 z-[80] inline-flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black shadow-[0_12px_40px_rgba(0,0,0,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            {labels.showList}
          </button>
        </div>
      ) : null}
    </div>
  );
}
