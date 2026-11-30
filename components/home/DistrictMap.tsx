'use client';

import { useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, MapPin } from 'lucide-react';
import { ClubLogo } from '@/components/directory/ClubLogo';
import { BCN_DISTRICTS, BCN_MAP_UNITS_PER_METER, BCN_MAP_VIEWBOX } from '@/lib/geo/barcelona-districts-map';
import type { HomeLogo } from '@/lib/directory/home-view';
import { cn } from '@/lib/utils';

export interface DistrictMapItem {
  code: string;
  slug: string;
  name: string;
  count: number;
  /** "46" (locale formatted). */
  countText: string;
  /** "clubs" / "club". */
  countUnit: string;
  href: string;
  cta: string;
  logos: HomeLogo[];
  barris: Array<{ label: string; count: number; href: string }>;
}

interface DistrictMapProps {
  lang: string;
  districts: DistrictMapItem[];
  labels: {
    /** Accessible name of the fallback list. */
    list: string;
    empty: string;
    sea: string;
    north: string;
    credit: string;
  };
}

/** Cerdà's Eixample block pitch (113.3 m) in map units: the grid texture inside the Eixample. */
const CERDA_PITCH = 113.3 * BCN_MAP_UNITS_PER_METER;
const EIXAMPLE_CODE = '02';

/** Teal choropleth: no clubs = land colour; more clubs = brighter, more saturated teal. */
function fillFor(count: number, max: number): string {
  if (count === 0 || max === 0) return 'hsl(214 28% 10%)';
  const t = Math.pow(count / max, 0.75);
  return `hsl(${200 - t * 22} ${28 + t * 44}% ${13 + t * 17}%)`;
}

/**
 * Barcelona's ten districts as a stylised, rotated map (coast along the bottom, Eixample grid level),
 * shaded by number of clubs, with every club as a dot. Hover (or tap) shows a district in the side
 * panel; click (or a second tap) opens its area page. The list underneath is the keyboard and
 * screen-reader path to the same links; the SVG itself is presentation only.
 */
export default function DistrictMap({ lang, districts, labels }: DistrictMapProps) {
  const router = useRouter();
  const byCode = useMemo(() => new Map(districts.map((district) => [district.code, district])), [districts]);
  const max = useMemo(() => Math.max(0, ...districts.map((district) => district.count)), [districts]);
  const total = useMemo(() => districts.reduce((sum, district) => sum + district.count, 0), [districts]);
  const busiest = useMemo(() => [...districts].sort((a, b) => b.count - a.count)[0]?.code ?? EIXAMPLE_CODE, [districts]);
  const [activeCode, setActiveCode] = useState<string>(busiest);
  const pointerTypeRef = useRef<string>('mouse');
  const active = byCode.get(activeCode) ?? districts[0];
  const activeShape = BCN_DISTRICTS.find((shape) => shape.code === activeCode);
  const eixample = BCN_DISTRICTS.find((shape) => shape.code === EIXAMPLE_CODE);

  const onPointerDown = (event: PointerEvent) => {
    pointerTypeRef.current = event.pointerType;
  };

  const onDistrictClick = (event: MouseEvent, code: string) => {
    event.preventDefault();
    const district = byCode.get(code);
    if (!district) return;
    // Touch: the first tap shows the district, the second opens it.
    if (pointerTypeRef.current !== 'mouse' && code !== activeCode) {
      setActiveCode(code);
      return;
    }
    router.push(district.href);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-center lg:gap-12">
      <figure className="relative mx-auto w-full max-w-[42rem]">
        <svg
          viewBox={`0 0 ${BCN_MAP_VIEWBOX.width} ${BCN_MAP_VIEWBOX.height}`}
          className="block h-auto w-full select-none [-webkit-tap-highlight-color:transparent]"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <pattern id="cerda-grid" width={CERDA_PITCH} height={CERDA_PITCH} patternUnits="userSpaceOnUse">
              <path d={`M ${CERDA_PITCH} 0 L 0 0 0 ${CERDA_PITCH}`} fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth={0.6} />
            </pattern>
            <filter id="dot-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Districts (choropleth). */}
          <g>
            {BCN_DISTRICTS.map((shape) => {
              const district = byCode.get(shape.code);
              const isActive = shape.code === activeCode;
              return (
                <a
                  key={shape.code}
                  href={district?.href}
                  tabIndex={-1}
                  onPointerDown={onPointerDown}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') {
                      setActiveCode(shape.code);
                    }
                  }}
                  onClick={(event) => onDistrictClick(event, shape.code)}
                  className="cursor-pointer outline-none"
                >
                  <path
                    d={shape.d}
                    fill={fillFor(district?.count ?? 0, max)}
                    stroke="hsl(220 35% 5%)"
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                    className={cn(
                      'transition-[opacity,filter] duration-300 ease-out motion-reduce:transition-none',
                      isActive && '[filter:brightness(1.3)_saturate(1.15)]'
                    )}
                  />
                </a>
              );
            })}
          </g>

          {/* Texture: Cerdà grid in the Eixample, barri hairlines everywhere. */}
          {eixample ? <path d={eixample.d} fill="url(#cerda-grid)" className="pointer-events-none" /> : null}
          <use href="#bcn-barris" fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth={0.8} className="pointer-events-none" />

          {/* Active outline on top of its neighbours. */}
          {activeShape ? (
            <path
              d={activeShape.d}
              fill="none"
              stroke="hsl(178 100% 62%)"
              strokeWidth={3}
              strokeLinejoin="round"
              className="pointer-events-none [filter:drop-shadow(0_0_10px_hsl(178_100%_50%/0.55))]"
            />
          ) : null}

          {/* Every club. */}
          <use href="#bcn-dots" fill="hsl(172 100% 86%)" filter="url(#dot-glow)" className="pointer-events-none" />

          {/* Cartography: district names (wide screens), the sea, north. */}
          <g className="pointer-events-none hidden font-sans lg:block" fontSize={17} fontWeight={600} textAnchor="middle">
            {BCN_DISTRICTS.map((shape) => (
              <text
                key={shape.code}
                x={shape.label.x}
                y={shape.label.y}
                fill={shape.code === activeCode ? '#ffffff' : 'rgba(226,232,240,0.55)'}
                paintOrder="stroke"
                stroke="hsl(220 35% 5% / 0.7)"
                strokeWidth={4}
              >
                {shape.name}
              </text>
            ))}
          </g>
          <text
            x={BCN_MAP_VIEWBOX.width * 0.68}
            y={BCN_MAP_VIEWBOX.height - 26}
            textAnchor="middle"
            className="pointer-events-none font-serif italic"
            fontSize={30}
            letterSpacing={6}
            fill="rgba(148,197,214,0.32)"
          >
            {labels.sea}
          </text>
          <g transform="translate(60 64)" className="pointer-events-none">
            <circle r={30} fill="none" stroke="rgba(226,232,240,0.18)" strokeWidth={1.5} />
            <g transform="rotate(45)">
              <path d="M0 -24 L6 0 L0 -4 L-6 0 Z" fill="rgba(226,232,240,0.75)" />
              <path d="M0 24 L6 0 L0 4 L-6 0 Z" fill="rgba(226,232,240,0.2)" />
              <text y={-34} textAnchor="middle" fontSize={15} fill="rgba(226,232,240,0.7)" className="font-sans font-semibold">
                {labels.north}
              </text>
            </g>
          </g>
        </svg>
        <figcaption className="mt-2 text-[11px] leading-4 text-zinc-500">{labels.credit}</figcaption>
      </figure>

      {/* Panel: the active district. Fixed height, so changing district never moves the page. */}
      {active ? (
        <div aria-live="polite" className="relative min-h-[17.5rem] lg:min-h-[22rem]">
          <p className="font-serif text-[1.75rem] font-bold leading-tight text-white sm:text-[2rem]">{active.name}</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="font-serif text-[3.25rem] font-black leading-none tabular-nums text-brand">{active.countText}</span>
            <span className="text-[15px] text-zinc-300">{active.countUnit}</span>
          </p>
          {active.count > 0 ? (
            <>
              <ul className="mt-5 space-y-2">
                {active.logos.map((logo) => (
                  <li key={logo.slug}>
                    <Link
                      href={`/${lang}/clubs/${logo.slug}`}
                      className="group flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      <ClubLogo name={logo.name} logoUrl={logo.logoUrl} size={36} className="rounded-lg" />
                      <span className="truncate text-[14px] font-semibold text-zinc-100 group-hover:text-white group-hover:underline">{logo.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {active.barris.length > 1 ? (
                <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-6 text-zinc-400">
                  {active.barris.map((barri) => (
                    <Link key={barri.href} href={barri.href} className="inline-flex items-center gap-1 hover:text-white hover:underline">
                      <MapPin className="h-3.5 w-3.5 text-brand/80" aria-hidden="true" />
                      {barri.label}
                      <span className="tabular-nums text-zinc-500">{barri.count}</span>
                    </Link>
                  ))}
                </p>
              ) : null}
              <Link
                href={active.href}
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-black transition-colors hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
              >
                {active.cta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <p className="mt-4 max-w-xs text-[14px] leading-6 text-zinc-400">{labels.empty}</p>
          )}
        </div>
      ) : null}

      {/* Keyboard / screen-reader path and legend: share of clubs per district. */}
      <nav aria-label={labels.list} className="lg:col-span-2">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3 lg:grid-cols-5">
          {[...districts]
            .sort((a, b) => b.count - a.count)
            .map((district) => (
              <li key={district.code}>
                <Link
                  href={district.href}
                  onMouseEnter={() => setActiveCode(district.code)}
                  onFocus={() => setActiveCode(district.code)}
                  aria-label={`${district.name}, ${district.countText} ${district.countUnit}`}
                  className={cn(
                    'group block rounded-lg py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                    district.code === activeCode ? 'text-white' : 'text-zinc-400 hover:text-white'
                  )}
                >
                  <span className="flex items-baseline justify-between gap-2 text-[13px] leading-5">
                    <span className="truncate font-medium">{district.name}</span>
                    <span className="tabular-nums">{district.countText}</span>
                  </span>
                  <span aria-hidden="true" className="mt-1.5 block h-[3px] overflow-hidden rounded-full bg-white/[0.06]">
                    <span
                      className={cn('block h-full rounded-full', district.code === activeCode ? 'bg-brand' : 'bg-brand/40')}
                      style={{ width: total > 0 ? `${Math.max(district.count > 0 ? 3 : 0, (district.count / max) * 100)}%` : 0 }}
                    />
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </div>
  );
}
