import { BCN_BARRI_LINES, BCN_DISTRICTS } from '@/lib/geo/barcelona-districts-map';
import type { HomeMapDot } from '@/lib/directory/home-view';

/**
 * Shared SVG geometry for the homepage (rendered once, referenced with `<use href="#…">`):
 * `#bcn-land` (city silhouette), `#bcn-barris` (barri hairlines) and `#bcn-dots` (every club).
 * Boundaries: Ajuntament de Barcelona, Open Data BCN (CC BY 4.0) via lib/geo/barcelona-districts-map.ts.
 */
export default function BarcelonaSprite({ dots }: { dots: HomeMapDot[] }) {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none absolute h-0 w-0 overflow-hidden">
      <defs>
        <g id="bcn-land">
          {BCN_DISTRICTS.map((district) => (
            <path key={district.code} d={district.d} />
          ))}
        </g>
        <path id="bcn-barris" d={BCN_BARRI_LINES} />
        <g id="bcn-dots">
          {dots.map((dot, index) => (
            <circle key={index} cx={dot.x} cy={dot.y} r={1.6} />
          ))}
        </g>
      </defs>
    </svg>
  );
}
