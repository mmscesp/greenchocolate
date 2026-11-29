/**
 * Pure helpers for scripts/import-barcelona-directory.ts.
 * No I/O here, so the matching, gating and template rules are unit-testable.
 */

export type LatLng = { lat: number; lng: number };

export type Faq = { q: string; a: string };
export type LocaleContent = {
  shortDescription: string;
  description: string;
  metaDescription: string;
  faq: Faq[];
};
export type LocalizedContent = { en?: LocaleContent; es?: LocaleContent };

export type ScoreBreakdown = {
  google: number;
  reputation: number;
  facilities: number;
  community: number;
  access: number;
};

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

const GENERIC_NAME_TOKENS: Record<string, true> = {};
[
  'club', 'clubs', 'social', 'socialclub', 'cannabis', 'cannabico', 'cannabica', 'cannabic', 'weed', 'weedclub',
  'bcn', 'barcelona', 'private', 'privado', 'privada', 'priv', 'association', 'asociacion', 'associacio', 'csc', 'acc',
  'the', 'members', 'member', 'de', 'del', 'dels', 'la', 'el', 'les', 'los', 'las', 'and', 'y', 'i', 'en', 'of',
  'coffeeshop', 'coffeshop', 'smoking', 'high', 'asoc', 'cc',
].forEach((t) => {
  GENERIC_NAME_TOKENS[t] = true;
});

export function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function normalizeName(value: string): string {
  return stripAccents(value)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function coreNameTokens(value: string): string[] {
  return normalizeName(value)
    .split(' ')
    .filter((token) => token.length > 0 && !GENERIC_NAME_TOKENS[token]);
}

export function coreName(value: string): string {
  return coreNameTokens(value).join(' ');
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous: number[] = [];
  for (let j = 0; j <= b.length; j += 1) previous.push(j);
  for (let i = 1; i <= a.length; i += 1) {
    const current: number[] = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      current.push(Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost));
    }
    previous = current;
  }
  return previous[b.length];
}

function tokensSimilar(a: string, b: string): boolean {
  if (a === b) return a.length >= 3;
  if (a.length < 4 || b.length < 4) return false;
  const distance = levenshtein(a, b);
  return distance / Math.max(a.length, b.length) <= 0.2;
}

/** Exact match on full normalized name, or on a non-empty core name. */
export function namesExactlyMatch(namesA: string[], namesB: string[]): boolean {
  for (const a of namesA) {
    for (const b of namesB) {
      const fullA = normalizeName(a);
      const fullB = normalizeName(b);
      if (fullA && fullA === fullB) return true;
      const coreA = coreName(a);
      const coreB = coreName(b);
      if (coreA && coreA === coreB) return true;
    }
  }
  return false;
}

/**
 * Looser similarity used only together with a location signal (same address or <50 m):
 * any distinctive token in common (fuzzy), or one side has no distinctive tokens at all.
 */
export function namesSimilar(namesA: string[], namesB: string[]): boolean {
  if (namesExactlyMatch(namesA, namesB)) return true;
  for (const a of namesA) {
    for (const b of namesB) {
      const tokensA = coreNameTokens(a);
      const tokensB = coreNameTokens(b);
      // Generic-only names ("Cannabis Club Barcelona") carry no identity: never "similar" on their own.
      if (tokensA.length === 0 || tokensB.length === 0) continue;
      for (const ta of tokensA) {
        for (const tb of tokensB) {
          if (tokensSimilar(ta, tb)) return true;
        }
      }
      const compactA = tokensA.join('');
      const compactB = tokensB.join('');
      if (compactA.length >= 4 && compactB.length >= 4 && (compactA.indexOf(compactB) >= 0 || compactB.indexOf(compactA) >= 0)) {
        return true;
      }
    }
  }
  return false;
}

export function kebabCase(value: string): string {
  return stripAccents(value)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ---------------------------------------------------------------------------
// Addresses + distance
// ---------------------------------------------------------------------------

const STREET_PREFIXES: Record<string, true> = {};
[
  'c', 'cl', 'carrer', 'calle', 'av', 'avda', 'avinguda', 'avenida', 'pl', 'pla', 'placa', 'plaza', 'placeta', 'pg',
  'passeig', 'paseo', 'pje', 'ptge', 'passatge', 'pasaje', 'rda', 'ronda', 'ctra', 'carretera', 'rbla', 'rambla',
  'de', 'del', 'dels', 'la', 'les', 'el', 'los', 'las', 'd', 'l', 'n', 'en', 'na', 'sant', 'santa',
].forEach((t) => {
  STREET_PREFIXES[t] = true;
});

export type NormalizedAddress = { street: string; numbers: string[] };

/** "C/ del Bruc, 58-60" -> { street: "bruc", numbers: ["58","59","60"] }. Null when there is no street number. */
export function normalizeAddress(raw: string | null | undefined): NormalizedAddress | null {
  if (!raw) return null;
  const text = stripAccents(raw).toLowerCase().replace(/·/g, 'l').replace(/['’`]/g, ' ');
  const match = /^(.*?)[,\s]+(\d+)\s*(?:-\s*(\d+))?\s*(bis\b)?/.exec(text);
  if (!match) return null;
  const streetTokens = match[1]
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0 && !STREET_PREFIXES[token]);
  if (streetTokens.length === 0) return null;
  const first = parseInt(match[2], 10);
  const last = match[3] ? parseInt(match[3], 10) : first;
  const numbers: string[] = [];
  if (match[4]) {
    numbers.push(first + 'bis');
  } else if (last >= first && last - first <= 10) {
    for (let n = first; n <= last; n += 1) numbers.push(String(n));
  } else {
    numbers.push(String(first));
  }
  return { street: streetTokens.join(' '), numbers };
}

export function addressesMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = normalizeAddress(a);
  const right = normalizeAddress(b);
  if (!left || !right) return false;
  if (left.street !== right.street) return false;
  return left.numbers.some((n) => right.numbers.indexOf(n) >= 0);
}

/** "Carrer de Rec, 62, Ciutat Vella, 08003 Barcelona" -> "Carrer de Rec, 62". */
export function shortStreetAddress(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2 && /^\d/.test(parts[1])) return parts[0] + ', ' + parts[1];
  return raw.trim();
}

/** Geocoding-friendly form: expand abbreviations, drop unit details ("local 2", "bajos", "bj puerta 1"). */
export function cleanAddressForGeocoding(raw: string): { street: string; number: string } | null {
  const short = shortStreetAddress(raw) ?? raw;
  const match = /^(.*?)[,\s]+(\d+[a-zA-Z]?)(?:\s*-\s*\d+)?/.exec(short);
  if (!match) return null;
  let street = match[1].trim();
  const expansions: [RegExp, string][] = [
    [/^C\/\s*/i, 'Carrer '],
    [/^C\.\s*/i, 'Carrer '],
    [/^Cl\.?\s+/i, 'Carrer '],
    [/^Av\.?\s+/i, 'Avinguda '],
    [/^Avda\.?\s+/i, 'Avinguda '],
    [/^Pl\.?\s+/i, 'Plaça '],
    [/^Pg\.?\s+/i, 'Passeig '],
    [/^Rda\.?\s+/i, 'Ronda '],
    [/^Ctra\.?\s+/i, 'Carretera '],
  ];
  expansions.forEach(([re, replacement]) => {
    street = street.replace(re, replacement);
  });
  return { street: street.replace(/\s+/g, ' ').trim(), number: match[2] };
}

/** A public street address (street + number), not an area name or "address on request". */
export function hasStreetAddress(raw: string | null | undefined): boolean {
  if (!raw) return false;
  if (/on request|a consultar|bajo petici/i.test(raw)) return false;
  return normalizeAddress(raw) !== null;
}

export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function readLatLng(value: unknown): LatLng | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const lat = typeof record.lat === 'number' ? record.lat : null;
  const lng = typeof record.lng === 'number' ? record.lng : null;
  if (lat === null || lng === null || !isFinite(lat) || !isFinite(lng)) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}

/** Rough bounding box of the Barcelona metro area (Barcelona + Badalona + L'Hospitalet). */
export function isInBarcelonaArea(point: LatLng): boolean {
  return point.lat > 41.3 && point.lat < 41.5 && point.lng > 2.05 && point.lng < 2.3;
}

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

export function mapScoreBreakdown(raw: Record<string, unknown> | null | undefined): ScoreBreakdown | null {
  if (!raw) return null;
  const num = (key: string) => (typeof raw[key] === 'number' ? (raw[key] as number) : NaN);
  const result = {
    google: num('google'),
    reputation: num('rep'),
    facilities: num('fac'),
    community: num('comm'),
    access: num('access'),
  };
  const values = [result.google, result.reputation, result.facilities, result.community, result.access];
  return values.every((v) => isFinite(v)) ? result : null;
}

export function normalizePhone(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim();
  if (!value) return null;
  const digits = value.replace(/[^\d+]/g, '');
  if (digits.replace(/\D/g, '').length < 9) return null;
  if (value.startsWith('+')) return value.replace(/\s+/g, ' ');
  return '+34 ' + value.replace(/\s+/g, ' ');
}

export function normalizeInstagram(raw: string | null | undefined): string | null {
  let value = (raw ?? '').trim();
  if (!value) return null;
  const urlMatch = /instagram\.com\/([^/?#]+)/i.exec(value);
  if (urlMatch) value = urlMatch[1];
  value = value.replace(/^@+/, '').trim();
  if (!/^[A-Za-z0-9._]{2,30}$/.test(value)) return null;
  return '@' + value;
}

export function normalizeWebsite(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) return null;
  return value;
}

const PLACEHOLDER = /fill manually|^\s*[-–—]+\s*$|^tbd$|^unknown$/i;

export function cleanText(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!value || PLACEHOLDER.test(value)) return null;
  return value;
}

export function normalizeLanguages(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  raw.forEach((item) => {
    if (typeof item === 'string' && /^[A-Za-z]{2}$/.test(item.trim())) {
      const code = item.trim().toLowerCase();
      if (out.indexOf(code) < 0) out.push(code);
    }
  });
  return out;
}

// ---------------------------------------------------------------------------
// Gates
// ---------------------------------------------------------------------------

export type ListingSignals = {
  website: boolean;
  instagram: boolean;
  /** Google rating present together with its review count. */
  hasGoogleRating: boolean;
  googleReviewCount: number | null;
};

export const LISTING_MIN_GOOGLE_REVIEWS = 50;

export type ListingGateInput = {
  suspicious: boolean;
  possibleDuplicate: boolean;
  hasCoordinates: boolean;
  hasAddress: boolean;
  signals: ListingSignals;
};

/**
 * Listing tier (conductor decision 2026-11-29): indexable when not suspicious, not a possible duplicate,
 * has coordinates + street address, a Google rating with >=50 reviews, and a website OR Instagram.
 */
export function listingGate(input: ListingGateInput): { pass: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (input.suspicious) reasons.push('in "Verify These" sheet');
  if (input.possibleDuplicate) reasons.push('possible duplicate');
  if (!input.hasCoordinates) reasons.push('no coordinates');
  if (!input.hasAddress) reasons.push('no street address');
  const reviews = input.signals.googleReviewCount ?? 0;
  if (!input.signals.hasGoogleRating || reviews < LISTING_MIN_GOOGLE_REVIEWS) {
    reasons.push(input.signals.hasGoogleRating ? 'only ' + reviews + ' Google reviews (<' + LISTING_MIN_GOOGLE_REVIEWS + ')' : 'no Google rating');
  }
  if (!input.signals.website && !input.signals.instagram) reasons.push('no website or Instagram');
  return { pass: reasons.length === 0, reasons };
}

export type RichGateInput = {
  hasCoordinates: boolean;
  photoCount: number;
  hasEditorialContent: boolean;
  suspicious: boolean;
  listingGatePass: boolean;
};

export const RICH_MIN_PHOTOS = 2;

/**
 * Rich tier (conductor decision 2026-11-29): indexable when not suspicious, has coordinates, and either
 * (club-content.json content + >=2 photos) or it clears the listing gate.
 */
export function richGate(input: RichGateInput): { pass: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (input.suspicious) reasons.push('in "Verify These" sheet');
  if (!input.hasCoordinates) reasons.push('no coordinates');
  const richPath = input.hasEditorialContent && input.photoCount >= RICH_MIN_PHOTOS;
  if (!richPath && !input.listingGatePass) {
    const missing: string[] = [];
    if (!input.hasEditorialContent) missing.push('no editorial content');
    if (input.photoCount < RICH_MIN_PHOTOS) missing.push('only ' + input.photoCount + ' photos');
    reasons.push(missing.join(', ') + ' and listing gate fails');
  }
  return { pass: reasons.length === 0, reasons };
}

// ---------------------------------------------------------------------------
// Deterministic factual templates (EN + ES)
// ---------------------------------------------------------------------------

export type TemplateFacts = {
  name: string;
  neighbourhood: string | null;
  district: string | null;
  address: string | null;
  rating: number | null;
  reviewCount: number | null;
  checkedOn: string; // YYYY-MM-DD
  phone: boolean;
  website: boolean;
  instagram: string | null;
  languages: string[];
  minAge: number | null;
  amenities: string[];
};

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash;
}

function pick<T>(seed: number, salt: number, options: T[]): T {
  return options[(seed + salt * 7919) % options.length];
}

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const LANG_EN: Record<string, string> = { es: 'Spanish', en: 'English', ca: 'Catalan', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese', nl: 'Dutch', ru: 'Russian' };
const LANG_ES: Record<string, string> = { es: 'español', en: 'inglés', ca: 'catalán', fr: 'francés', de: 'alemán', it: 'italiano', pt: 'portugués', nl: 'neerlandés', ru: 'ruso' };

function formatDate(iso: string, locale: 'en' | 'es'): string {
  const [y, m, d] = iso.split('-').map((part) => parseInt(part, 10));
  return locale === 'en' ? d + ' ' + MONTHS_EN[m - 1] + ' ' + y : d + ' de ' + MONTHS_ES[m - 1] + ' de ' + y;
}

function formatInt(value: number, locale: 'en' | 'es'): string {
  const s = String(Math.round(value));
  const sep = locale === 'en' ? ',' : '.';
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

function formatRating(value: number, locale: 'en' | 'es'): string {
  const s = value.toFixed(1);
  return locale === 'es' ? s.replace('.', ',') : s;
}

function joinList(items: string[], locale: 'en' | 'es'): string {
  if (items.length <= 1) return items.join('');
  const last = items[items.length - 1];
  return items.slice(0, -1).join(', ') + (locale === 'en' ? ' and ' : ' y ') + last;
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\s]+$/, '') + '…';
}

export function buildTemplateContent(facts: TemplateFacts): { en: LocaleContent; es: LocaleContent } {
  const seed = hashString(facts.name);
  const area = facts.neighbourhood && facts.neighbourhood !== 'Barcelona' ? facts.neighbourhood : null;
  const district = facts.district && facts.district !== area ? facts.district : null;
  const hasRating = facts.rating !== null && facts.reviewCount !== null && facts.reviewCount > 0;
  const languagesEn = facts.languages.map((code) => LANG_EN[code]).filter(Boolean);
  const languagesEs = facts.languages.map((code) => LANG_ES[code]).filter(Boolean);
  const dateEn = formatDate(facts.checkedOn, 'en');
  const dateEs = formatDate(facts.checkedOn, 'es');

  // ---- EN
  const en: string[] = [];
  const whereEn = area ? area + (district ? ' (' + district + ')' : '') + ', Barcelona' : 'Barcelona';
  en.push(
    pick(seed, 1, [
      facts.name + ' is a private cannabis social club in ' + whereEn + '.',
      'Located in ' + whereEn + ', ' + facts.name + ' is a members-only cannabis association.',
      facts.name + ' is a members-only cannabis association based in ' + whereEn + '.',
    ]),
  );
  if (facts.address) {
    en.push(pick(seed, 2, ['Its public address is ' + facts.address + '.', 'The listed street address is ' + facts.address + '.']));
  }
  if (hasRating) {
    const r = formatRating(facts.rating as number, 'en');
    const n = formatInt(facts.reviewCount as number, 'en');
    en.push(
      pick(seed, 3, [
        'On Google it holds a ' + r + ' rating from ' + n + ' reviews (checked ' + dateEn + ').',
        'Google reviewers rate it ' + r + ' out of 5 across ' + n + ' reviews, as of ' + dateEn + '.',
      ]),
    );
  }
  const channelsEn: string[] = [];
  if (facts.phone) channelsEn.push('a phone number');
  if (facts.website) channelsEn.push('a website');
  if (facts.instagram) channelsEn.push('an Instagram account (' + facts.instagram + ')');
  if (channelsEn.length > 0) {
    en.push(pick(seed, 4, ['The club lists ' + joinList(channelsEn, 'en') + '.', 'Public contact channels: ' + joinList(channelsEn, 'en') + '.']));
  }
  if (languagesEn.length > 0) en.push('Languages spoken: ' + joinList(languagesEn, 'en') + '.');
  en.push(
    facts.minAge
      ? 'Entry is for registered adult members aged ' + facts.minAge + ' or over.'
      : 'As with every Spanish cannabis association, entry is limited to registered adult members.',
  );

  // ---- ES
  const es: string[] = [];
  const whereEs = area ? area + (district ? ' (' + district + ')' : '') + ', Barcelona' : 'Barcelona';
  es.push(
    pick(seed, 1, [
      facts.name + ' es un club social cannábico privado en ' + whereEs + '.',
      'Situado en ' + whereEs + ', ' + facts.name + ' es una asociación cannábica solo para socios.',
      facts.name + ' es una asociación cannábica para socios con sede en ' + whereEs + '.',
    ]),
  );
  if (facts.address) {
    es.push(pick(seed, 2, ['Su dirección pública es ' + facts.address + '.', 'La dirección indicada es ' + facts.address + '.']));
  }
  if (hasRating) {
    const r = formatRating(facts.rating as number, 'es');
    const n = formatInt(facts.reviewCount as number, 'es');
    es.push(
      pick(seed, 3, [
        'En Google tiene una valoración de ' + r + ' con ' + n + ' reseñas (consultado el ' + dateEs + ').',
        'Los usuarios de Google le dan un ' + r + ' sobre 5 en ' + n + ' reseñas, a fecha de ' + dateEs + '.',
      ]),
    );
  }
  const channelsEs: string[] = [];
  if (facts.phone) channelsEs.push('un teléfono');
  if (facts.website) channelsEs.push('una web');
  if (facts.instagram) channelsEs.push('una cuenta de Instagram (' + facts.instagram + ')');
  if (channelsEs.length > 0) {
    es.push(pick(seed, 4, ['El club publica ' + joinList(channelsEs, 'es') + '.', 'Canales de contacto públicos: ' + joinList(channelsEs, 'es') + '.']));
  }
  if (languagesEs.length > 0) es.push('Idiomas: ' + joinList(languagesEs, 'es') + '.');
  es.push(
    facts.minAge
      ? 'La entrada está reservada a socios registrados mayores de ' + facts.minAge + ' años.'
      : 'Como en toda asociación cannábica española, la entrada está reservada a socios adultos registrados.',
  );

  const ratingShortEn = hasRating ? ' Rated ' + formatRating(facts.rating as number, 'en') + ' on Google (' + formatInt(facts.reviewCount as number, 'en') + ' reviews).' : '';
  const ratingShortEs = hasRating ? ' Valoración en Google: ' + formatRating(facts.rating as number, 'es') + ' (' + formatInt(facts.reviewCount as number, 'es') + ' reseñas).' : '';

  const faqEn: Faq[] = [];
  const faqEs: Faq[] = [];
  if (facts.address) {
    faqEn.push({ q: 'Where is ' + facts.name + '?', a: facts.name + ' is at ' + facts.address + ', in ' + whereEn + '.' });
    faqEs.push({ q: '¿Dónde está ' + facts.name + '?', a: facts.name + ' está en ' + facts.address + ', en ' + whereEs + '.' });
  }
  faqEn.push({
    q: 'Can anyone walk in to ' + facts.name + '?',
    a: 'No. It is a private association: only registered members' + (facts.minAge ? ' aged ' + facts.minAge + '+' : '') + ' can enter.',
  });
  faqEs.push({
    q: '¿Se puede entrar en ' + facts.name + ' sin ser socio?',
    a: 'No. Es una asociación privada: solo pueden entrar socios registrados' + (facts.minAge ? ' mayores de ' + facts.minAge + ' años' : '') + '.',
  });
  if (languagesEn.length > 0) {
    faqEn.push({ q: 'Which languages are spoken at ' + facts.name + '?', a: joinList(languagesEn, 'en') + '.' });
    faqEs.push({ q: '¿Qué idiomas se hablan en ' + facts.name + '?', a: joinList(languagesEs, 'es').replace(/^./, (c) => c.toUpperCase()) + '.' });
  }

  return {
    en: {
      shortDescription: truncate('Private cannabis social club in ' + whereEn + '.' + ratingShortEn, 200),
      description: en.join(' '),
      metaDescription: truncate(
        facts.name + ', cannabis social club in ' + whereEn + ': address, map' + (hasRating ? ', Google rating' : '') + ' and public contact details. Last checked ' + dateEn + '.',
        160,
      ),
      faq: faqEn,
    },
    es: {
      shortDescription: truncate('Club social cannábico privado en ' + whereEs + '.' + ratingShortEs, 200),
      description: es.join(' '),
      metaDescription: truncate(
        facts.name + ', club social cannábico en ' + whereEs + ': dirección, mapa' + (hasRating ? ', valoración en Google' : '') + ' y contacto público. Revisado el ' + dateEs + '.',
        160,
      ),
      faq: faqEs,
    },
  };
}

/** Words that must never appear in generated public copy. */
export const FORBIDDEN_PUBLIC_COPY = /€|\beuros?\b|\bfees?\b|\bprices?\b|\bcuotas?\b|\bprecios?\b|\bmen[uú]s?\b|\bdeals?\b|\bdescuentos?\b|open now|abierto ahora/i;

export function isValidLocaleContent(value: unknown): value is LocaleContent {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.shortDescription === 'string' &&
    typeof v.description === 'string' &&
    v.description.trim().length > 0 &&
    typeof v.metaDescription === 'string' &&
    Array.isArray(v.faq) &&
    (v.faq as unknown[]).every((f) => !!f && typeof (f as Faq).q === 'string' && typeof (f as Faq).a === 'string')
  );
}
