'use client';

import { useState } from 'react';
import DirectoryMap, { type DirectoryMapPin } from '@/components/directory/DirectoryMap';
import type { HubCardItem } from '@/components/directory/HubPage';
import { ClubRowCard, ds, type MetaItem } from '@/components/directory/ui';
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/directory/use-media-query';
import { cn } from '@/lib/utils';

export interface HubExplorerLabels {
  listHeading: string;
  mapTitle: string;
  verified: string;
  /** Contains {{score}}. */
  scoreAria: string;
}

function metaFor(item: HubCardItem): MetaItem[] {
  const meta: MetaItem[] = [];
  if (!item.walkLabel && item.distanceLabel) {
    meta.push({ kind: 'walk', text: item.distanceLabel, strong: true });
  } else if (item.walkLabel) {
    meta.push({ kind: 'walk', text: item.walkLabel, strong: true });
  } else if (item.metro) {
    meta.push({ kind: 'metro', text: item.metro.station, lines: item.metro.lines });
  }
  if (item.rating && item.ratingLabel) meta.push({ kind: 'rating', rating: item.rating, count: item.reviewCount, label: item.ratingLabel });
  return meta;
}

/** Hub list + map, synced: hovering a card lifts its pin, hovering a pin lights its card. */
export function HubExplorer({
  cards,
  mapPins,
  landmark = null,
  labels,
  footer,
}: {
  cards: HubCardItem[];
  mapPins: DirectoryMapPin[];
  landmark?: { lat: number; lng: number; label: string } | null;
  labels: HubExplorerLabels;
  footer?: React.ReactNode;
}) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const [listHoverId, setListHoverId] = useState<string | null>(null);
  const [mapHoverId, setMapHoverId] = useState<string | null>(null);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_480px]">
      {/* Map: first on mobile, sticky right column on desktop (one map instance). */}
      <aside className="lg:col-start-2 lg:row-start-1" aria-label={labels.mapTitle}>
        <div className="-mx-4 h-[320px] sm:mx-0 sm:h-[380px] lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)] lg:min-h-[460px]">
          {mapPins.length > 0 ? (
            <DirectoryMap
              pins={mapPins}
              landmark={landmark}
              fitMaxZoom={16}
              className="h-full min-h-0 rounded-none border-x-0 sm:rounded-2xl sm:border-x"
              mapClassName="h-full min-h-0"
              highlightedPinId={listHoverId}
              onHoverPin={setMapHoverId}
            />
          ) : (
            <div className="h-full rounded-2xl border border-white/[0.08] bg-[#0b1220]" />
          )}
        </div>
      </aside>

      <section aria-labelledby="hub-list-heading" className="mt-8 min-w-0 lg:col-start-1 lg:row-start-1 lg:mt-0">
        <h2 id="hub-list-heading" className={cn(ds.title, 'mb-4')}>
          {labels.listHeading}
        </h2>
        <ol className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-1">
          {cards.map((item) => (
            <li key={item.id} className="min-w-0">
              <ClubRowCard
                href={item.href}
                name={item.name}
                logoUrl={item.logoUrl}
                rank={item.rank}
                meta={metaFor(item)}
                tagline={item.tagline}
                score={item.verifiedPick ? null : item.score}
                verified={item.verifiedPick}
                labels={{ verified: labels.verified, scoreAria: (score) => labels.scoreAria.replace('{{score}}', String(score)) }}
                highlighted={mapHoverId === item.id}
                onHoverChange={isDesktop ? (hovered) => setListHoverId(hovered ? item.id : null) : undefined}
              />
            </li>
          ))}
        </ol>
        {footer}
      </section>
    </div>
  );
}
