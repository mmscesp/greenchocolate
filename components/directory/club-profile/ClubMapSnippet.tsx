import type { ReactNode } from 'react';
import type { GeoCoordinate } from '@/lib/club-map';
import { BCN_MAP_UNITS_PER_METER, projectToBcnMap } from '@/lib/geo/barcelona-districts-map';
import { cropBcnMap, isOnBcnMap, type MapView } from '@/lib/geo/bcn-map-crop';
import { WALKING_METERS_PER_MINUTE, WALKING_ROUTE_FACTOR } from '@/lib/geo/distance';
import { cn } from '@/lib/utils';

/**
 * Static, server-rendered map snippet in the homepage's map language (Open Data BCN outlines,
 * Cerdà grid in the Eixample, barri hairlines, a dashed walking ring). No tiles, no client JS.
 *
 * - `card`: fixed 4:3 frame fitted around the club, its nearest landmarks and nearby clubs, with HTML
 *   overlays (club pin, landmark labels) positioned in percent of the frame.
 * - `backdrop`: fills its parent (slice), the club as a glowing dot; used behind logo-led heroes.
 */

export interface SnippetLandmark {
  id: string;
  name: string;
  point: GeoCoordinate;
  /** "8 min walk" */
  walkLabel: string;
}

interface ClubMapSnippetProps {
  idPrefix: string;
  center: GeoCoordinate;
  variant: 'card' | 'backdrop';
  landmarks?: SnippetLandmark[];
  dots?: GeoCoordinate[];
  /** Card only: HTML pin for the club (e.g. its logo). */
  pin?: ReactNode;
  /** Card only: label on the walking ring ("10 min walk"). */
  ringLabel?: string;
  className?: string;
}

const RING_MINUTES = 10;
const RING_RADIUS = ((RING_MINUTES * WALKING_METERS_PER_MINUTE) / WALKING_ROUTE_FACTOR) * BCN_MAP_UNITS_PER_METER;
const CERDA_PITCH = 113.3 * BCN_MAP_UNITS_PER_METER;
const CARD_ASPECT = 4 / 3;
const CARD_MIN_WIDTH = 1500 * BCN_MAP_UNITS_PER_METER;
const CARD_MAX_WIDTH = 4200 * BCN_MAP_UNITS_PER_METER;
const SEA = '#060b12';
const LAND = 'hsl(214 28% 12%)';

function cardView(center: { x: number; y: number }, extra: Array<{ x: number; y: number }>): MapView {
  const xs = [center.x, center.x - RING_RADIUS, center.x + RING_RADIUS, ...extra.map((p) => p.x)];
  const ys = [center.y, center.y - RING_RADIUS, center.y + RING_RADIUS, ...extra.map((p) => p.y)];
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  let w = Math.min(CARD_MAX_WIDTH, Math.max(CARD_MIN_WIDTH, (maxX - minX) * 1.35));
  let h = Math.max((maxY - minY) * 1.4, w / CARD_ASPECT);
  if (w / h < CARD_ASPECT) w = h * CARD_ASPECT;
  else h = w / CARD_ASPECT;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

const within = (view: MapView, p: { x: number; y: number }, margin = 0) =>
  p.x >= view.x + margin && p.x <= view.x + view.w - margin && p.y >= view.y + margin && p.y <= view.y + view.h - margin;

const pct = (value: number) => `${Math.round(value * 1000) / 10}%`;

export function ClubMapSnippet({ idPrefix, center, variant, landmarks = [], dots = [], pin, ringLabel, className }: ClubMapSnippetProps) {
  const c = projectToBcnMap(center.lat, center.lng);
  const onMap = isOnBcnMap(c);
  const isCard = variant === 'card';

  // Landmarks further than ~2 km would zoom the card out too far: they stay in the list, not on the map.
  const landmarkPoints = landmarks
    .map((landmark) => ({ ...landmark, p: projectToBcnMap(landmark.point.lat, landmark.point.lng) }))
    .filter((landmark) => Math.hypot(landmark.p.x - c.x, landmark.p.y - c.y) < 2000 * BCN_MAP_UNITS_PER_METER);
  const dotPoints = dots.map((dot) => projectToBcnMap(dot.lat, dot.lng));

  const view: MapView = isCard
    ? cardView(c, landmarkPoints.map((landmark) => landmark.p))
    : (() => {
        const w = 3800 * BCN_MAP_UNITS_PER_METER;
        const h = w * (9 / 16);
        return { x: c.x - w / 2, y: c.y - h * 0.42, w, h };
      })();
  const s = view.w / 300;
  const { districts, barris } = onMap ? cropBcnMap(view) : { districts: [], barris: '' };
  const eixample = districts.find((district) => district.code === '02');
  const visibleDots = dotPoints.filter((p) => within(view, p, s * 3));
  const visibleLandmarks = landmarkPoints.filter((landmark) => within(view, landmark.p, s * 4));
  const ringCircumference = 2 * Math.PI * RING_RADIUS;
  const id = (name: string) => `${idPrefix}-${name}`;

  const svg = (
    <svg
      viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
      preserveAspectRatio={isCard ? 'xMidYMid meet' : 'xMidYMid slice'}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={id('cerda')} width={CERDA_PITCH} height={CERDA_PITCH} patternUnits="userSpaceOnUse">
          <path d={`M ${CERDA_PITCH} 0 L 0 0 0 ${CERDA_PITCH}`} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth={s * 0.7} />
        </pattern>
        {eixample ? (
          <clipPath id={id('eixample')}>
            <path d={eixample.d} />
          </clipPath>
        ) : null}
      </defs>
      <rect x={view.x} y={view.y} width={view.w} height={view.h} fill={onMap ? SEA : LAND} />
      {onMap ? (
        <>
          <g fill={LAND} stroke={SEA} strokeWidth={s * 0.8}>
            {districts.map((district) => (
              <path key={district.code} d={district.d} />
            ))}
          </g>
          {eixample ? (
            <rect x={view.x} y={view.y} width={view.w} height={view.h} fill={`url(#${id('cerda')})`} clipPath={`url(#${id('eixample')})`} />
          ) : null}
          {barris ? <path d={barris} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth={s * 0.6} /> : null}
        </>
      ) : (
        <rect x={view.x} y={view.y} width={view.w} height={view.h} fill={`url(#${id('cerda')})`} />
      )}

      <circle cx={c.x} cy={c.y} r={RING_RADIUS} fill="hsl(var(--brand) / 0.06)" />
      <circle
        cx={c.x}
        cy={c.y}
        r={RING_RADIUS}
        fill="none"
        stroke="hsl(var(--brand))"
        strokeOpacity={isCard ? 0.7 : 0.35}
        strokeWidth={s * 0.9}
        strokeDasharray={`${ringCircumference / 60} ${ringCircumference / 120}`}
      />

      {visibleDots.map((p, index) => (
        <circle key={index} cx={p.x} cy={p.y} r={s * 2.1} fill="hsl(172 100% 72%)" fillOpacity={isCard ? 0.85 : 0.5} stroke={SEA} strokeWidth={s * 0.6} />
      ))}
      {visibleLandmarks.map((landmark) => (
        <rect
          key={landmark.id}
          x={landmark.p.x - s * 2.4}
          y={landmark.p.y - s * 2.4}
          width={s * 4.8}
          height={s * 4.8}
          transform={`rotate(45 ${landmark.p.x} ${landmark.p.y})`}
          fill="hsl(38 85% 58%)"
          stroke={SEA}
          strokeWidth={s * 0.8}
        />
      ))}

      {!isCard ? (
        <>
          <circle cx={c.x} cy={c.y} r={s * 9} fill="hsl(var(--brand) / 0.18)" />
          <circle cx={c.x} cy={c.y} r={s * 3.6} fill="hsl(var(--brand))" stroke={SEA} strokeWidth={s * 0.9} />
        </>
      ) : null}
    </svg>
  );

  if (!isCard) {
    return <div className={cn('absolute inset-0 overflow-hidden', className)}>{svg}</div>;
  }

  const at = (p: { x: number; y: number }) => ({ left: pct((p.x - view.x) / view.w), top: pct((p.y - view.y) / view.h) });
  const clampLeft = (p: { x: number; y: number }) => pct(Math.min(0.86, Math.max(0.14, (p.x - view.x) / view.w)));

  return (
    <div className={cn('relative w-full overflow-hidden', className)} style={{ aspectRatio: `${CARD_ASPECT}` }}>
      {svg}
      {ringLabel && within(view, { x: c.x, y: c.y - RING_RADIUS }, s * 6) ? (
        <span
          className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[#060b12] px-2 text-[11px] font-semibold leading-5 text-brand"
          style={at({ x: c.x, y: c.y - RING_RADIUS })}
        >
          {ringLabel}
        </span>
      ) : null}
      {visibleLandmarks.map((landmark) => (
        <span
          key={landmark.id}
          className="absolute max-w-[46%] -translate-x-1/2 translate-y-3 truncate whitespace-nowrap rounded-full border border-white/10 bg-[#060b12]/90 px-2 text-[11px] font-medium leading-5 text-zinc-200"
          style={{ left: clampLeft(landmark.p), top: at(landmark.p).top }}
        >
          {landmark.name}
        </span>
      ))}
      {pin ? (
        <span className="absolute -translate-x-1/2 -translate-y-1/2" style={at(c)}>
          <span aria-hidden="true" className="absolute inset-0 rounded-xl bg-brand/50 motion-safe:animate-[scm-ping_2.4s_ease-out_infinite]" />
          <span className="relative block">{pin}</span>
        </span>
      ) : null}
    </div>
  );
}
