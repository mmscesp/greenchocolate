/**
 * Parses `Club.openingHours` (Json: `{ mon: "12:00-22:00", ... }`, full day names also accepted)
 * into a week the club page can render and JSON-LD can describe. Anything that is not a clean
 * time range or "closed" is ignored (e.g. `{ note: "..." }` placeholders), so unverified notes
 * never render as hours. Never used for "open now" claims.
 */

export const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];

export interface TimeRange {
  opens: string;
  closes: string;
}

export interface OpeningDay {
  day: WeekDay;
  /** Empty = closed that day. */
  ranges: TimeRange[];
}

const DAY_ALIASES: Record<string, WeekDay> = {
  mon: 'monday', monday: 'monday', lun: 'monday', lunes: 'monday',
  tue: 'tuesday', tues: 'tuesday', tuesday: 'tuesday', mar: 'tuesday', martes: 'tuesday',
  wed: 'wednesday', wednesday: 'wednesday', mie: 'wednesday', mié: 'wednesday', miercoles: 'wednesday', miércoles: 'wednesday',
  thu: 'thursday', thur: 'thursday', thurs: 'thursday', thursday: 'thursday', jue: 'thursday', jueves: 'thursday',
  fri: 'friday', friday: 'friday', vie: 'friday', viernes: 'friday',
  sat: 'saturday', saturday: 'saturday', sab: 'saturday', sáb: 'saturday', sabado: 'saturday', sábado: 'saturday',
  sun: 'sunday', sunday: 'sunday', dom: 'sunday', domingo: 'sunday',
};

const TIME = /^([01]?\d|2[0-4])[:.h]([0-5]\d)$/;
const CLOSED = /^(closed|cerrado|tancat|geschlossen|fermé|ferme)$/i;

function normalizeTime(value: string): string | null {
  const match = value.trim().match(TIME);
  if (!match) return null;
  const hours = Number(match[1]);
  if (hours === 24 && match[2] !== '00') return null;
  return `${String(hours === 24 ? 0 : hours).padStart(2, '0')}:${match[2]}`;
}

function parseRanges(value: string): TimeRange[] | null {
  const trimmed = value.trim();
  if (CLOSED.test(trimmed)) return [];
  const parts = trimmed.split(/\s*[,;/]\s*/).filter(Boolean);
  const ranges: TimeRange[] = [];
  for (const part of parts) {
    const [rawOpen, rawClose, ...rest] = part.split(/\s*[-–—]\s*/);
    if (rest.length > 0 || !rawOpen || !rawClose) return null;
    const opens = normalizeTime(rawOpen);
    const closes = normalizeTime(rawClose);
    if (!opens || !closes) return null;
    ranges.push({ opens, closes });
  }
  return ranges.length > 0 ? ranges : null;
}

export function parseOpeningHours(value: unknown): OpeningDay[] | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const byDay = new Map<WeekDay, TimeRange[]>();
  for (const [rawKey, rawValue] of Object.entries(value as Record<string, unknown>)) {
    const day = DAY_ALIASES[rawKey.trim().toLowerCase()];
    if (!day || typeof rawValue !== 'string') continue;
    const ranges = parseRanges(rawValue);
    if (ranges) byDay.set(day, ranges);
  }
  if (byDay.size === 0) return null;
  return WEEK_DAYS.filter((day) => byDay.has(day)).map((day) => ({ day, ranges: byDay.get(day)! }));
}

export function formatRanges(ranges: TimeRange[]): string {
  return ranges.map((range) => `${range.opens}–${range.closes}`).join(', ');
}

/** Current weekday in Madrid time. */
export function getMadridWeekDay(now: Date = new Date()): WeekDay {
  const name = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'Europe/Madrid' }).format(now).toLowerCase();
  return (WEEK_DAYS as readonly string[]).includes(name) ? (name as WeekDay) : 'monday';
}

/** Localized weekday name (2024-01-01 was a Monday). */
export function formatWeekDay(day: WeekDay, intlLocale: string, style: 'long' | 'short' = 'long'): string {
  const date = new Date(Date.UTC(2024, 0, 1 + WEEK_DAYS.indexOf(day), 12));
  const label = new Intl.DateTimeFormat(intlLocale, { weekday: style, timeZone: 'UTC' }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** schema.org OpeningHoursSpecification entries (closed days omitted). */
export function toOpeningHoursSpecification(days: OpeningDay[]): Array<Record<string, string>> {
  return days.flatMap((entry) =>
    entry.ranges.map((range) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${entry.day.charAt(0).toUpperCase()}${entry.day.slice(1)}`,
      opens: range.opens,
      closes: range.closes,
    }))
  );
}
