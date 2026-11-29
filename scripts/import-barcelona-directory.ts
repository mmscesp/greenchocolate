/**
 * Barcelona directory import (SSD Top-49 research + honourable mentions + SCM xlsx list).
 *
 *   npx tsx scripts/import-barcelona-directory.ts                 # dry run (default), writes data/import/REPORT.md
 *   npx tsx scripts/import-barcelona-directory.ts --apply         # insert new clubs + photos, flag indexable existing rows
 *   npx tsx scripts/import-barcelona-directory.ts --content-only --apply
 *        # refresh description/localizedContent from data/import/club-content.json for rows THIS importer created
 *        # (identified by publicDataSource + dataProvenance.importKey) and re-evaluate their seoIndexable gate.
 *   npx tsx scripts/import-barcelona-directory.ts --enrich-existing --apply
 *        # OPT-IN: also fill empty/new fields + photos on pre-existing machine-imported xlsx rows that match a
 *        # Top-49 club. Never overwrites non-empty values. Never touches club-311-barcelona.
 *
 * Other flags: --ssd=<dir> (default D:\Barcelona_Cannabis_Clubs), --skip-photos, --no-geocode, --local-photos
 *
 * Inputs (read-only): <ssd>/NN_slug/metadata.json + images/**, <ssd>/_master/clubs_merged.json,
 *   data/import/xlsx-clubs.json (python scripts/extract-barcelona-xlsx.py), data/import/club-content.json (optional).
 * Cache: data/import/geocache.json (OpenStreetMap Nominatim, <=1 req/s).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import sharp from 'sharp';
import { Pool } from 'pg';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  addressesMatch,
  buildTemplateContent,
  cleanText,
  coreName,
  FORBIDDEN_PUBLIC_COPY,
  hasStreetAddress,
  haversineMeters,
  isInBarcelonaArea,
  isValidLocaleContent,
  kebabCase,
  listingGate,
  mapScoreBreakdown,
  namesExactlyMatch,
  namesSimilar,
  normalizeAddress,
  normalizeInstagram,
  normalizeLanguages,
  normalizePhone,
  normalizeWebsite,
  readLatLng,
  richGate,
  cleanAddressForGeocoding,
  shortStreetAddress,
  type LatLng,
  type LocaleContent,
  type LocalizedContent,
  type ScoreBreakdown,
} from './directory-import/core';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const ROOT = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });
dotenv.config({ path: path.join(ROOT, '.env.local') });

const args = process.argv.slice(2);
const flag = (name: string) => args.indexOf('--' + name) >= 0;
const option = (name: string) => {
  const hit = args.filter((a) => a.indexOf('--' + name + '=') === 0)[0];
  return hit ? hit.slice(name.length + 3) : null;
};

const APPLY = flag('apply');
const CONTENT_ONLY = flag('content-only');
const ENRICH_EXISTING = flag('enrich-existing');
const SKIP_PHOTOS = flag('skip-photos');
const NO_GEOCODE = flag('no-geocode');
const LOCAL_PHOTOS = flag('local-photos');
const SSD_DIR = option('ssd') ?? process.env.SCM_CLUB_SOURCE_DIR ?? 'D:\\Barcelona_Cannabis_Clubs';

const SOURCE_TAG = 'ssd-research-2026-11-29';
const XLSX_SOURCE_TAG = 'scm-xlsx-v1-2026-11-29';
const OUR_SOURCES = [SOURCE_TAG, XLSX_SOURCE_TAG];
const CHECKED_ON = '2026-11-29';
const REVIEWED_AT = new Date('2026-11-29T00:00:00.000Z');
const CLUB_311_SLUG = 'club-311-barcelona';
const SKIP_FOLDERS = ['32_weed_club_311'];
const LEGACY_XLSX_SOURCE_PREFIX = 'SCM Barcelona Clubs XLSX';
const BUCKET = 'club-photos';

const IMPORT_DIR = path.join(ROOT, 'data', 'import');
const XLSX_JSON = path.join(IMPORT_DIR, 'xlsx-clubs.json');
const CONTENT_JSON = path.join(IMPORT_DIR, 'club-content.json');
const GEOCACHE_JSON = path.join(IMPORT_DIR, 'geocache.json');
const REPORT_MD = path.join(IMPORT_DIR, 'REPORT.md');
const USER_AGENT = 'scm-directory-importer/1.0 (one-off batch geocoding, max 1 req/s)';

// ---------------------------------------------------------------------------
// Source types
// ---------------------------------------------------------------------------

type SsdRich = {
  folder: string;
  rank: number;
  name: string;
  aliases: string[];
  score: number | null;
  breakdown: ScoreBreakdown | null;
  address: string | null;
  addressGoogle: string | null;
  postalCode: string | null;
  neighbourhood: string | null;
  district: string | null;
  coords: LatLng | null;
  geoSource: string | null;
  phone: string | null;
  phoneSource: string | null;
  website: string | null;
  websiteSource: string | null;
  instagram: string | null;
  instagramSource: string | null;
  rating: number | null;
  reviewCount: number | null;
  minAge: number | null;
  feeEur: number | null;
  feeSource: string | null;
  membershipType: string | null;
  hoursSnapshot: unknown;
  amenities: string[];
  productFocus: string | null;
  languages: string[];
  notes: string | null;
  sources: string[];
  verification: unknown;
  images: string[];
};

type SsdMention = {
  slug: string;
  name: string;
  aliases: string[];
  address: string | null;
  neighbourhood: string | null;
  district: string | null;
  city: string | null;
  coords: LatLng | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
  rating: number | null;
  reviewCount: number | null;
  minAge: number | null;
  feeEur: number | null;
  feeSource: string | null;
  languages: string[];
  amenities: string[];
  breakdown: ScoreBreakdown | null;
  verified: boolean;
  excludedReason: string | null;
  notes: string | null;
};

type XlsxRow = {
  rank: number;
  name: string;
  neighbourhood: string | null;
  district: string | null;
  rating: number | null;
  reviewCount: number | null;
  address: string | null;
  website: string | null;
  instagram: string | null;
  mapsUrl: string | null;
  placeId: string | null;
  slug: string | null;
  suspicious: boolean;
};

type ContentEntry = { name?: string; en?: LocaleContent; es?: LocaleContent };

type Entity = {
  key: string;
  tier: 'rich' | 'listing';
  rich: SsdRich | null;
  mention: SsdMention | null;
  xlsx: XlsxRow[];
  names: string[];
  coords: LatLng | null;
  coordSource: string | null;
  mergeLog: string[];
  possibleDuplicates: string[];
  skipReason: string | null;
};

type DbClub = {
  id: string;
  slug: string;
  name: string;
  googlePlaceId: string | null;
  coordinates: Prisma.JsonValue;
  addressDisplay: string;
  phoneNumber: string | null;
  website: string | null;
  socialMedia: Prisma.JsonValue;
  openingHours: Prisma.JsonValue;
  googleRatingSnapshot: number | null;
  googleReviewCountSnapshot: number | null;
  isActive: boolean;
  verificationStatus: string;
  seoIndexable: boolean;
  publicDataSource: string | null;
  dataProvenance: Prisma.JsonValue;
  localizedContent: Prisma.JsonValue;
  scmRank: number | null;
  languages: string[];
  minAge: number | null;
  amenities: string[];
  images: string[];
  coverImageUrl: string | null;
  updatedAt: Date;
  cityId: string;
  _count: { photos: number };
};

type PhotoSource = { file: string; hash: string; width: number; height: number };
type PreparedPhoto = PhotoSource & { url: string; key: string; outWidth: number; outHeight: number; smallUrl: string | null };

// ---------------------------------------------------------------------------
// Generic helpers
// ---------------------------------------------------------------------------

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
}

function num(value: unknown): number | null {
  if (typeof value === 'number' && isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && isFinite(Number(value))) return Number(value);
  return null;
}

function str(value: unknown): string | null {
  return cleanText(value);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runPool<T>(items: T[], size: number, worker: (item: T, index: number) => Promise<void>) {
  let next = 0;
  const runners: Promise<void>[] = [];
  for (let r = 0; r < Math.min(size, items.length); r += 1) {
    runners.push(
      (async () => {
        while (next < items.length) {
          const index = next;
          next += 1;
          await worker(items[index], index);
        }
      })(),
    );
  }
  await Promise.all(runners);
}

function provenanceKey(value: Prisma.JsonValue): string | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const key = (value as Record<string, unknown>).importKey;
    return typeof key === 'string' ? key : null;
  }
  return null;
}

function instagramOf(socialMedia: Prisma.JsonValue): string | null {
  if (socialMedia && typeof socialMedia === 'object' && !Array.isArray(socialMedia)) {
    const value = (socialMedia as Record<string, unknown>).instagram;
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  }
  return null;
}


// ---------------------------------------------------------------------------
// Load sources
// ---------------------------------------------------------------------------

function listImages(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  const walk = (d: string) => {
    fs.readdirSync(d, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((entry) => {
        const full = path.join(d, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(jpe?g|png|webp)$/i.test(entry.name)) out.push(full);
      });
  };
  walk(dir);
  return out;
}

function loadSsdRich(): SsdRich[] {
  return fs
    .readdirSync(SSD_DIR)
    .filter((name) => /^\d\d_/.test(name) && SKIP_FOLDERS.indexOf(name) < 0)
    .sort()
    .map((folder) => {
      const m = readJson<Record<string, any>>(path.join(SSD_DIR, folder, 'metadata.json'));
      const loc = m.location ?? {};
      const contact = m.contact ?? {};
      const g = m.google_business ?? {};
      const membership = m.membership ?? {};
      const lat = num(loc.lat);
      const lng = num(loc.lng);
      return {
        folder,
        rank: num(m.rank) ?? 999,
        name: String(m.name),
        aliases: Array.isArray(m.aliases) ? m.aliases.filter((a: unknown) => typeof a === 'string') : [],
        score: num(m.score),
        breakdown: mapScoreBreakdown(m.score_breakdown),
        address: str(loc.address),
        addressGoogle: str(loc.address_google),
        postalCode: str(loc.postal_code),
        neighbourhood: str(loc.neighbourhood),
        district: str(loc.district),
        coords: lat !== null && lng !== null ? { lat, lng } : null,
        geoSource: str(loc.geo_source),
        phone: str(contact.phone),
        phoneSource: str(contact.phone_source),
        website: str(contact.website),
        websiteSource: str(contact.website_source),
        instagram: str(contact.instagram),
        instagramSource: str(contact.instagram_source),
        rating: num(g.rating),
        reviewCount: num(g.review_count),
        minAge: num(membership.min_age),
        feeEur: num(membership.fee_eur),
        feeSource: str(membership.fee_source),
        membershipType: str(membership.type),
        hoursSnapshot: m.hours ?? null,
        amenities: Array.isArray(m.amenities) ? m.amenities.filter((a: unknown) => typeof a === 'string') : [],
        productFocus: str(m.product_focus),
        languages: normalizeLanguages(m.languages),
        notes: str(m.notes),
        sources: Array.isArray(m.sources) ? m.sources : [],
        verification: m.verification ?? null,
        images: listImages(path.join(SSD_DIR, folder, 'images')),
      };
    });
}

function loadSsdMentions(richFolders: string[]): SsdMention[] {
  const merged = readJson<Record<string, any>[]>(path.join(SSD_DIR, '_master', 'clubs_merged.json'));
  const folderSlugs = fs
    .readdirSync(SSD_DIR)
    .filter((name) => /^\d\d_/.test(name))
    .map((name) => name.slice(3));
  void richFolders;
  return merged
    .filter((r) => folderSlugs.indexOf(String(r.slug)) < 0)
    .map((r) => {
      const lat = num(r.lat);
      const lng = num(r.lng);
      return {
        slug: String(r.slug),
        name: String(r.name),
        aliases: Array.isArray(r.aka) ? r.aka : [],
        address: str(r.address),
        neighbourhood: str(r.neighbourhood),
        district: str(r.district),
        city: str(r.city),
        coords: lat !== null && lng !== null ? { lat, lng } : null,
        phone: str(r.phone),
        website: str(r.website),
        instagram: str(r.instagram),
        rating: num(r.rating),
        reviewCount: num(r.reviews),
        minAge: num(r.min_age),
        feeEur: num(r.fee),
        feeSource: str(r.fee_source),
        languages: normalizeLanguages(r.languages),
        amenities: Array.isArray(r.amenities) ? r.amenities : [],
        breakdown: mapScoreBreakdown(r.score_parts),
        verified: r.verified === true,
        excludedReason: str(r.excluded_reason),
        notes: str(r.notes),
      };
    });
}

function loadXlsx(): XlsxRow[] {
  if (!fs.existsSync(XLSX_JSON)) {
    throw new Error('Missing ' + XLSX_JSON + '. Run: python scripts/extract-barcelona-xlsx.py');
  }
  const data = readJson<{ sheets: Record<string, unknown[][]> }>(XLSX_JSON);
  const verifyNames = (data.sheets.verify ?? [])
    .slice(2)
    .map((row) => (typeof row[1] === 'string' ? (row[1] as string) : ''))
    .filter(Boolean);
  const directory = data.sheets.directory ?? [];
  const headerIndex = directory.findIndex((row) => row[0] === 'Rank');
  const header = directory[headerIndex] as string[];
  const col = (label: string) => header.findIndex((h) => typeof h === 'string' && h.indexOf(label) >= 0);
  const c = {
    rank: col('Rank'),
    name: col('Club Name'),
    hood: col('Neighborhood'),
    district: col('District'),
    rating: col('Google Rating'),
    reviews: col('Number of Reviews'),
    address: col('Address'),
    website: col('Website'),
    instagram: col('Instagram'),
    maps: col('Google Maps URL'),
    placeId: col('Google Place ID'),
    slug: col('SCM Page Slug'),
    suspicious: col('Suspicious'),
  };
  return directory
    .slice(headerIndex + 1)
    .filter((row) => typeof row[c.rank] === 'number' && typeof row[c.name] === 'string')
    .map((row) => {
      const name = String(row[c.name]).trim();
      const flagCell = String(row[c.suspicious] ?? '');
      return {
        rank: row[c.rank] as number,
        name,
        neighbourhood: str(row[c.hood]),
        district: str(row[c.district]),
        rating: num(row[c.rating]),
        reviewCount: num(row[c.reviews]),
        address: str(row[c.address]),
        website: str(row[c.website]),
        instagram: str(row[c.instagram]),
        mapsUrl: str(row[c.maps]),
        placeId: str(row[c.placeId]),
        slug: str(row[c.slug]),
        suspicious: flagCell.indexOf('\u26a0') >= 0 || /check/i.test(flagCell) || verifyNames.some((v) => v.trim().toLowerCase() === name.toLowerCase()),
      };
    });
}

function loadContent(): Record<string, ContentEntry> | null {
  if (!fs.existsSync(CONTENT_JSON)) return null;
  const raw = readJson<Record<string, any>>(CONTENT_JSON);
  const map = raw && typeof raw.clubs === 'object' && !Array.isArray(raw.clubs) ? raw.clubs : raw;
  if (Array.isArray(map)) {
    const out: Record<string, ContentEntry> = {};
    map.forEach((entry: any) => {
      const key = entry.folder ?? entry.slug ?? entry.key;
      if (typeof key === 'string') out[key] = entry;
    });
    return out;
  }
  return map as Record<string, ContentEntry>;
}

// ---------------------------------------------------------------------------
// Geocoding (Nominatim, cached)
// ---------------------------------------------------------------------------

type GeoCacheEntry = { status: 'ok' | 'rejected' | 'none'; lat?: number; lng?: number; placeRank?: number; type?: string; displayName?: string; at: string };
let geocache: Record<string, GeoCacheEntry> = fs.existsSync(GEOCACHE_JSON) ? readJson(GEOCACHE_JSON) : {};
let lastGeocodeAt = 0;
const geocodeStats = { cacheHits: 0, requests: 0, accepted: 0, rejected: 0, failed: 0 };

async function nominatim(params: Record<string, string>): Promise<GeoCacheEntry> {
  const wait = 1100 - (Date.now() - lastGeocodeAt);
  if (wait > 0) await sleep(wait);
  lastGeocodeAt = Date.now();
  geocodeStats.requests += 1;
  const query = Object.keys(params)
    .map((k) => k + '=' + encodeURIComponent(params[k]))
    .join('&');
  // viewbox = Barcelona metro area; bounded=1 keeps same-named streets in other towns out.
  const url =
    'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=es&viewbox=2.05,41.50,2.30,41.30&bounded=1&' + query;
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' } });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const results = (await response.json()) as Array<Record<string, any>>;
  const hit = results[0];
  if (!hit) return { status: 'none', at: new Date().toISOString() };
  const point = { lat: Number(hit.lat), lng: Number(hit.lon) };
  const rank = Number(hit.place_rank);
  const ok = rank >= 28 && isInBarcelonaArea(point);
  return { status: ok ? 'ok' : 'rejected', lat: point.lat, lng: point.lng, placeRank: rank, type: String(hit.type), displayName: String(hit.display_name), at: new Date().toISOString() };
}

/** Address-level geocode (house/building precision only). Cached per cleaned address. */
async function geocode(address: string): Promise<LatLng | null> {
  const cleaned = cleanAddressForGeocoding(address);
  if (!cleaned) return null;
  const key = 'v2|' + (cleaned.street + ' ' + cleaned.number).toLowerCase();
  const cached = geocache[key];
  if (cached) {
    geocodeStats.cacheHits += 1;
    return cached.status === 'ok' && typeof cached.lat === 'number' && typeof cached.lng === 'number' ? { lat: cached.lat, lng: cached.lng } : null;
  }
  if (NO_GEOCODE) return null;
  try {
    let entry = await nominatim({ street: cleaned.number + ' ' + cleaned.street, city: 'Barcelona', country: 'Spain' });
    if (entry.status !== 'ok') {
      const second = await nominatim({ q: cleaned.street + ', ' + cleaned.number + ', Barcelona' });
      if (second.status === 'ok' || entry.status === 'none') entry = second;
    }
    geocache[key] = entry;
    fs.writeFileSync(GEOCACHE_JSON, JSON.stringify(geocache, null, 1));
    if (entry.status === 'ok') geocodeStats.accepted += 1;
    else geocodeStats.rejected += 1;
    return entry.status === 'ok' ? { lat: entry.lat as number, lng: entry.lng as number } : null;
  } catch (error) {
    geocodeStats.failed += 1;
    console.warn('geocode failed for', address, (error as Error).message);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Entities + dedupe
// ---------------------------------------------------------------------------

function entityLabel(e: Entity): string {
  return e.names[0] + ' [' + e.key + ']';
}

function entityAddresses(e: Entity): string[] {
  const out: string[] = [];
  if (e.rich?.address) out.push(e.rich.address);
  if (e.rich?.addressGoogle) out.push(e.rich.addressGoogle);
  if (e.mention?.address) out.push(e.mention.address);
  e.xlsx.forEach((x) => {
    if (x.address) out.push(x.address);
  });
  return out;
}

function entityPlaceIds(e: Entity): string[] {
  return e.xlsx.map((x) => x.placeId).filter((p): p is string => !!p);
}

// strongAddresses excludes the SSD "address_google" (it is sometimes the wrong venue, e.g. Élevé -> Wizard's address).
type Candidate = { names: string[]; addresses: string[]; strongAddresses: string[]; coords: LatLng | null; placeIds: string[] };

function candidateOf(e: Entity): Candidate {
  const strong = entityAddresses(e).filter((a) => a !== e.rich?.addressGoogle);
  return { names: e.names, addresses: entityAddresses(e), strongAddresses: strong, coords: e.coords, placeIds: entityPlaceIds(e) };
}

type MatchResult = { kind: 'merge'; via: string } | { kind: 'possible-duplicate'; via: string } | null;

function compare(a: Candidate, b: Candidate): MatchResult {
  if (a.placeIds.some((p) => b.placeIds.indexOf(p) >= 0)) return { kind: 'merge', via: 'placeId' };
  const distance = a.coords && b.coords ? haversineMeters(a.coords, b.coords) : null;
  const sameAddress = a.addresses.some((x) => b.addresses.some((y) => addressesMatch(x, y)));
  if (namesExactlyMatch(a.names, b.names)) {
    // Same name but two different street addresses = branches/namesakes (e.g. "Jungle Haze" x2): don't merge blindly.
    const streetsA = a.strongAddresses.filter((x) => normalizeAddress(x) !== null);
    const streetsB = b.strongAddresses.filter((x) => normalizeAddress(x) !== null);
    const conflictingStreets = streetsA.length > 0 && streetsB.length > 0 && !sameAddress;
    if (sameAddress || (distance !== null ? distance < 1000 : !conflictingStreets)) {
      return { kind: 'merge', via: 'name' + (distance !== null ? ' (' + Math.round(distance) + ' m)' : '') };
    }
  }
  const similar = namesSimilar(a.names, b.names);
  if (sameAddress) return similar ? { kind: 'merge', via: 'address+similar name' } : { kind: 'possible-duplicate', via: 'same address, different name' };
  if (distance !== null && distance < 50) {
    return similar ? { kind: 'merge', via: 'distance ' + Math.round(distance) + ' m + similar name' } : { kind: 'possible-duplicate', via: Math.round(distance) + ' m apart, different name' };
  }
  return null;
}

async function buildEntities(rich: SsdRich[], mentions: SsdMention[], xlsx: XlsxRow[]): Promise<Entity[]> {
  const entities: Entity[] = [];

  rich.forEach((r) => {
    entities.push({
      key: 'ssd:' + r.folder,
      tier: 'rich',
      rich: r,
      mention: null,
      xlsx: [],
      names: [r.name].concat(r.aliases),
      coords: r.coords,
      coordSource: r.coords ? r.geoSource ?? 'SSD research' : null,
      mergeLog: [],
      possibleDuplicates: [],
      skipReason: null,
    });
  });

  const attach = (incoming: Entity, describe: string) => {
    const cand = candidateOf(incoming);
    const dupes: { other: Entity; via: string }[] = [];
    for (const existing of entities) {
      const result = compare(candidateOf(existing), cand);
      if (result && result.kind === 'merge') {
        existing.mention = existing.mention ?? incoming.mention;
        existing.xlsx = existing.xlsx.concat(incoming.xlsx);
        incoming.names.forEach((n) => {
          if (existing.names.indexOf(n) < 0) existing.names.push(n);
        });
        if (!existing.coords && incoming.coords) {
          existing.coords = incoming.coords;
          existing.coordSource = incoming.coordSource;
        }
        existing.mergeLog.push('merged ' + describe + ' via ' + result.via);
        return;
      }
      if (result && result.kind === 'possible-duplicate') dupes.push({ other: existing, via: result.via });
    }
    dupes.forEach((d) => {
      d.other.possibleDuplicates.push(incoming.key + ' (' + d.via + ')');
      incoming.possibleDuplicates.push(d.other.key + ' (' + d.via + ')');
    });
    entities.push(incoming);
  };

  for (const m of mentions) {
    let coords = m.coords;
    let coordSource: string | null = coords ? 'SSD research' : null;
    if (!coords && m.address && hasStreetAddress(m.address)) {
      coords = await geocode(m.address);
      coordSource = coords ? 'OpenStreetMap Nominatim (street address)' : null;
    }
    attach(
      {
        key: 'ssd-hm:' + m.slug,
        tier: 'listing',
        rich: null,
        mention: m,
        xlsx: [],
        names: [m.name].concat(m.aliases),
        coords,
        coordSource,
        mergeLog: [],
        possibleDuplicates: [],
        skipReason: null,
      },
      'honourable mention "' + m.name + '"',
    );
  }

  for (const x of xlsx) {
    attach(
      {
        key: 'xlsx:' + (x.placeId ?? 'rank-' + x.rank),
        tier: 'listing',
        rich: null,
        mention: null,
        xlsx: [x],
        names: [x.name],
        coords: null,
        coordSource: null,
        mergeLog: [],
        possibleDuplicates: [],
        skipReason: null,
      },
      'xlsx #' + x.rank + ' "' + x.name + '"',
    );
  }
  return entities;
}

/** Second pass after coordinates are known for xlsx-only entities: merge/flag by distance. */
function distancePass(entities: Entity[]): Entity[] {
  const kept: Entity[] = [];
  entities.forEach((e) => {
    if (!e.coords) {
      kept.push(e);
      return;
    }
    for (const k of kept) {
      if (!k.coords) continue;
      const d = haversineMeters(k.coords, e.coords);
      if (d >= 50) continue;
      if (e.possibleDuplicates.some((p) => p.indexOf(k.key) === 0) || k.possibleDuplicates.some((p) => p.indexOf(e.key) === 0)) continue;
      if (namesSimilar(k.names, e.names) && !(k.rich && e.rich)) {
        k.xlsx = k.xlsx.concat(e.xlsx);
        k.mention = k.mention ?? e.mention;
        e.names.forEach((n) => {
          if (k.names.indexOf(n) < 0) k.names.push(n);
        });
        k.mergeLog.push('merged ' + entityLabel(e) + ' via distance ' + Math.round(d) + ' m + similar name');
        return;
      }
      k.possibleDuplicates.push(e.key + ' (' + Math.round(d) + ' m apart, different name)');
      e.possibleDuplicates.push(k.key + ' (' + Math.round(d) + ' m apart, different name)');
    }
    kept.push(e);
  });
  return kept;
}

// ---------------------------------------------------------------------------
// Derived fields
// ---------------------------------------------------------------------------

function primaryXlsx(e: Entity): XlsxRow | null {
  if (e.xlsx.length === 0) return null;
  return e.xlsx.slice().sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0))[0];
}

function displayName(e: Entity): string {
  return e.rich?.name ?? e.mention?.name ?? primaryXlsx(e)?.name ?? e.names[0];
}

function streetAddress(e: Entity): string | null {
  const options = [e.rich?.address, primaryXlsx(e)?.address, e.mention?.address, shortStreetAddress(e.rich?.addressGoogle)];
  for (const o of options) {
    if (o && hasStreetAddress(o)) return o;
  }
  return null;
}

function neighbourhoodOf(e: Entity): string {
  return e.rich?.neighbourhood ?? e.mention?.neighbourhood ?? primaryXlsx(e)?.neighbourhood ?? 'Barcelona';
}

function districtOf(e: Entity): string | null {
  return e.rich?.district ?? e.mention?.district ?? primaryXlsx(e)?.district ?? null;
}

function phoneOf(e: Entity): string | null {
  return normalizePhone(e.rich?.phone ?? e.mention?.phone ?? null);
}

function websiteOf(e: Entity): string | null {
  return normalizeWebsite(e.rich?.website ?? e.mention?.website ?? primaryXlsx(e)?.website ?? null);
}

function instagramOfEntity(e: Entity): string | null {
  return normalizeInstagram(e.rich?.instagram ?? e.mention?.instagram ?? primaryXlsx(e)?.instagram ?? null);
}

function ratingOf(e: Entity): { rating: number | null; reviews: number | null; source: string | null } {
  if (e.rich && e.rich.rating !== null) return { rating: e.rich.rating, reviews: e.rich.reviewCount, source: 'Google Business Profile (SSD research, checked ' + CHECKED_ON + ')' };
  if (e.mention && e.mention.rating !== null) return { rating: e.mention.rating, reviews: e.mention.reviewCount, source: 'Google Business Profile (SSD research, checked ' + CHECKED_ON + ')' };
  const x = primaryXlsx(e);
  if (x && x.rating !== null) return { rating: x.rating, reviews: x.reviewCount, source: 'Google Maps (SCM xlsx v1)' };
  return { rating: null, reviews: null, source: null };
}

function isSuspicious(e: Entity): boolean {
  return e.xlsx.some((x) => x.suspicious);
}

function club311Checks(e: Entity, club311: DbClub | null): string[] {
  const hits: string[] = [];
  if (e.rich && SKIP_FOLDERS.indexOf(e.rich.folder) >= 0) hits.push('SSD folder');
  if (e.xlsx.some((x) => x.slug === CLUB_311_SLUG)) hits.push('slug');
  if (club311?.googlePlaceId && entityPlaceIds(e).indexOf(club311.googlePlaceId) >= 0) hits.push('placeId');
  if (e.names.some((n) => /\b311\b/.test(coreName(n)))) hits.push('name contains 311');
  if (entityAddresses(e).some((a) => {
    const n = normalizeAddress(a);
    return !!n && n.street === 'lepant' && n.numbers.indexOf('311') >= 0;
  })) hits.push('address Lepant 311');
  const c311 = club311 ? readLatLng(club311.coordinates) : null;
  if (c311 && e.coords && haversineMeters(c311, e.coords) < 50) hits.push('within 50 m of Club 311');
  return hits;
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

async function describePhoto(file: string): Promise<PhotoSource> {
  const buffer = fs.readFileSync(file);
  const hash = crypto.createHash('sha256').update(buffer).digest('hex');
  const meta = await sharp(buffer).metadata();
  const rotated = (meta.orientation ?? 1) >= 5;
  const width = (rotated ? meta.height : meta.width) ?? 0;
  const height = (rotated ? meta.width : meta.height) ?? 0;
  return { file, hash, width, height };
}

function chooseHero(photos: { width: number; height: number }[]): number {
  let best = -1;
  let bestArea = -1;
  photos.forEach((p, i) => {
    if (p.width > p.height && p.width * p.height > bestArea) {
      best = i;
      bestArea = p.width * p.height;
    }
  });
  if (best >= 0) return best;
  photos.forEach((p, i) => {
    if (p.width * p.height > bestArea) {
      best = i;
      bestArea = p.width * p.height;
    }
  });
  return best;
}

let storageMode: 'supabase' | 'local' = LOCAL_PHOTOS ? 'local' : 'supabase';
let supabase: SupabaseClient | null = null;

async function ensureStorage(): Promise<void> {
  if (storageMode === 'local') return;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.warn('Supabase env missing; falling back to public/images/clubs');
    storageMode = 'local';
    return;
  }
  supabase = createClient(url, key, { auth: { persistSession: false } });
  const existing = await supabase.storage.getBucket(BUCKET);
  if (existing.error || !existing.data) {
    const created = await supabase.storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024,
      allowedMimeTypes: ['image/webp', 'image/jpeg', 'image/png'],
    });
    if (created.error) {
      console.warn('Could not create bucket (' + created.error.message + '); falling back to public/images/clubs');
      storageMode = 'local';
    }
  } else if (!existing.data.public) {
    await supabase.storage.updateBucket(BUCKET, { public: true });
  }
}

async function putObject(key: string, body: Buffer): Promise<string> {
  if (storageMode === 'supabase' && supabase) {
    let lastError: string | null = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const res = await supabase.storage.from(BUCKET).upload(key, body, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' });
      if (!res.error) return supabase.storage.from(BUCKET).getPublicUrl(key).data.publicUrl;
      lastError = res.error.message;
      await sleep(1000 * (attempt + 1));
    }
    throw new Error('upload failed for ' + key + ': ' + lastError);
  }
  const target = path.join(ROOT, 'public', 'images', 'clubs', key);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body);
  return '/images/clubs/' + key.split(path.sep).join('/');
}

async function preparePhoto(slug: string, photo: PhotoSource): Promise<PreparedPhoto> {
  const buffer = fs.readFileSync(photo.file);
  const short = photo.hash.slice(0, 16);
  const large = await sharp(buffer).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const key = slug + '/' + short + '-1600.webp';
  const url = await putObject(key, large.data);
  let smallUrl: string | null = null;
  if (photo.width > 800) {
    const small = await sharp(buffer).rotate().resize({ width: 800, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    smallUrl = await putObject(slug + '/' + short + '-800.webp', small);
  }
  return { ...photo, url, key, outWidth: large.info.width, outHeight: large.info.height, smallUrl };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

type PlannedInsert = {
  entity: Entity;
  slug: string;
  photos: PhotoSource[];
  heroIndex: number;
  content: { en: LocaleContent; es: LocaleContent };
  contentSource: 'club-content.json' | 'template-v1';
  contentProblems: string[];
  gate: { pass: boolean; reasons: string[] };
  hasCoords: boolean;
};

type ExistingAction = {
  entity: Entity;
  row: DbClub;
  matchedVia: string;
  own: boolean;
  gate: { pass: boolean; reasons: string[] };
  willSetIndexable: boolean;
  willUnsetIndexable: boolean;
  enrichFields: string[];
  enrich: boolean;
};

function validateContent(entry: ContentEntry | undefined): { content: { en: LocaleContent; es: LocaleContent } | null; problems: string[] } {
  if (!entry) return { content: null, problems: [] };
  const problems: string[] = [];
  if (!isValidLocaleContent(entry.en)) problems.push('en missing/invalid');
  if (!isValidLocaleContent(entry.es)) problems.push('es missing/invalid');
  if (problems.length) return { content: null, problems };
  const en = entry.en as LocaleContent;
  const es = entry.es as LocaleContent;
  const text = [en, es]
    .map((c) => [c.shortDescription, c.description, c.metaDescription].concat(c.faq.map((f) => f.q + ' ' + f.a)).join(' '))
    .join(' ');
  if (FORBIDDEN_PUBLIC_COPY.test(text)) problems.push('forbidden term: ' + (FORBIDDEN_PUBLIC_COPY.exec(text) as RegExpExecArray)[0]);
  return { content: problems.length ? null : { en, es }, problems };
}

function templateFor(e: Entity) {
  const r = ratingOf(e);
  return buildTemplateContent({
    name: displayName(e),
    neighbourhood: neighbourhoodOf(e),
    district: districtOf(e),
    address: streetAddress(e),
    rating: r.rating,
    reviewCount: r.reviews,
    checkedOn: CHECKED_ON,
    phone: !!phoneOf(e),
    website: !!websiteOf(e),
    instagram: instagramOfEntity(e),
    languages: e.rich?.languages ?? e.mention?.languages ?? [],
    minAge: e.rich?.minAge ?? null,
    amenities: e.rich?.amenities ?? [],
  });
}

function entityListingGate(e: Entity) {
  const r = ratingOf(e);
  return listingGate({
    suspicious: isSuspicious(e),
    possibleDuplicate: e.possibleDuplicates.length > 0,
    hasCoordinates: !!e.coords,
    hasAddress: !!streetAddress(e),
    signals: {
      website: !!websiteOf(e),
      instagram: !!instagramOfEntity(e),
      hasGoogleRating: r.rating !== null,
      googleReviewCount: r.reviews,
    },
  });
}

function dbListingGate(row: DbClub, e: Entity) {
  return listingGate({
    suspicious: isSuspicious(e),
    possibleDuplicate: e.possibleDuplicates.length > 0,
    hasCoordinates: !!readLatLng(row.coordinates),
    hasAddress: hasStreetAddress(row.addressDisplay),
    signals: {
      website: !!row.website,
      instagram: !!instagramOf(row.socialMedia),
      hasGoogleRating: row.googleRatingSnapshot !== null,
      googleReviewCount: row.googleReviewCountSnapshot,
    },
  });
}

function buildProvenance(e: Entity, plan: { contentSource: string; gate: { pass: boolean; reasons: string[] }; mode: string; photos: number }) {
  const r = ratingOf(e);
  const x = primaryXlsx(e);
  return {
    importKey: e.key,
    importer: 'scripts/import-barcelona-directory.ts',
    mode: plan.mode,
    importedAt: new Date().toISOString(),
    tier: e.tier,
    checkedOn: CHECKED_ON,
    sources: {
      ssdFolder: e.rich?.folder ?? null,
      ssdHonourableMention: e.mention?.slug ?? null,
      xlsxRanks: e.xlsx.map((row) => row.rank),
      xlsxPlaceIds: entityPlaceIds(e),
    },
    fields: {
      name: e.rich ? 'SSD research' : e.mention ? 'SSD research (honourable mention)' : 'SCM xlsx v1',
      address: e.rich?.address && hasStreetAddress(e.rich.address) ? 'SSD research' : x?.address ? 'SCM xlsx v1 (Google Maps)' : e.mention?.address ? 'SSD research' : null,
      coordinates: e.coordSource,
      phone: e.rich?.phone ? e.rich.phoneSource ?? 'SSD research' : e.mention?.phone ? 'SSD research' : null,
      website: e.rich?.website ? e.rich.websiteSource ?? 'SSD research' : e.mention?.website ? 'SSD research' : x?.website ? 'SCM xlsx v1' : null,
      instagram: e.rich?.instagram ? e.rich.instagramSource ?? 'SSD research' : e.mention?.instagram ? 'SSD research' : x?.instagram ? 'SCM xlsx v1' : null,
      rating: r.source,
      googlePlaceId: x?.placeId ? 'SCM xlsx v1' : null,
      score: e.rich ? 'SSD research scoring (google/rep/fac/comm/access)' : null,
      content: plan.contentSource,
      photos: plan.photos > 0 ? 'Google Business Profile images archived in SSD research (images/MANIFEST.csv)' : null,
    },
    // NOT for public display: unverified or estimated facts kept only as research inputs.
    private: {
      aliases: e.names.slice(1),
      membershipFeeEur: e.rich?.feeEur ?? e.mention?.feeEur ?? null,
      membershipFeeSource: e.rich?.feeSource ?? e.mention?.feeSource ?? null,
      membershipType: e.rich?.membershipType ?? null,
      hoursSnapshot: e.rich?.hoursSnapshot ?? null,
      productFocus: e.rich?.productFocus ?? null,
      notes: e.rich?.notes ?? e.mention?.notes ?? null,
      researchSources: e.rich?.sources ?? [],
      ssdVerification: e.rich?.verification ?? (e.mention ? { verified: e.mention.verified, excludedReason: e.mention.excludedReason } : null),
      honourableMentionScore: e.mention?.breakdown ?? null,
      mergeLog: e.mergeLog,
      possibleDuplicates: e.possibleDuplicates,
      suspiciousInXlsx: isSuspicious(e),
    },
    gate: plan.gate,
  };
}

/** Fields --enrich-existing will write on a pre-existing row: only empty ones or columns new in this launch. */
function plannedEnrichFields(row: DbClub, e: Entity, contentMap: Record<string, ContentEntry> | null, reactivate: boolean): string[] {
  const fields: string[] = [];
  if (row.scmRank === null && e.rich) fields.push('scmRank', 'scmScore', 'scmScoreBreakdown');
  if (!row.languages.length && e.rich?.languages.length) fields.push('languages');
  if (row.minAge === null && e.rich?.minAge) fields.push('minAge');
  if (!row.phoneNumber && phoneOf(e)) fields.push('phoneNumber');
  if (!row.amenities.length && e.rich?.amenities.length) fields.push('amenities');
  if (row.localizedContent === null) fields.push('localizedContent' + (e.rich && validateContent(contentMap?.[e.rich.folder]).content ? '' : ' (template)'));
  if (row.dataProvenance === null) fields.push('dataProvenance');
  if (reactivate) fields.push('coordinates(was {})', 'isActive=true', 'verificationStatus=UNVERIFIED', 'takedownReason/Notes=null');
  const photos = row._count.photos === 0 ? (photosByKeyGlobal[e.key] ?? []).length : 0;
  if (photos) {
    fields.push('+' + photos + ' ClubPhoto');
    if (!row.images.length) fields.push('images');
    if (!row.coverImageUrl) fields.push('coverImageUrl');
  }
  return fields;
}

let photosByKeyGlobal: Record<string, PhotoSource[]> = {};

async function main() {
  const startedAt = new Date();
  const report: string[] = [];
  const log = (line = '') => report.push(line);

  if (!process.env.DIRECT_URL && !process.env.DATABASE_URL) throw new Error('DIRECT_URL/DATABASE_URL missing');
  const pool = new Pool({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const city = await prisma.city.findUnique({ where: { slug: 'barcelona' }, select: { id: true } });
    if (!city) throw new Error('Barcelona City row missing');

    const dbClubs = (await prisma.club.findMany({
      select: {
        id: true, slug: true, name: true, googlePlaceId: true, coordinates: true, addressDisplay: true, phoneNumber: true,
        website: true, socialMedia: true, openingHours: true, googleRatingSnapshot: true, googleReviewCountSnapshot: true,
        isActive: true, verificationStatus: true, seoIndexable: true, publicDataSource: true, dataProvenance: true,
        localizedContent: true, scmRank: true, languages: true, minAge: true, amenities: true, images: true, coverImageUrl: true,
        updatedAt: true, cityId: true, _count: { select: { photos: true } },
      },
    })) as unknown as DbClub[];
    const club311 = dbClubs.filter((c) => c.slug === CLUB_311_SLUG)[0] ?? null;
    if (!club311) throw new Error('club-311-barcelona not found — refusing to run without the guard reference');
    const club311Before = club311.updatedAt.toISOString();
    const assertNot311 = (id: string, slug: string) => {
      if (id === club311.id || slug === CLUB_311_SLUG) throw new Error('GUARD: attempted write to Club 311');
    };

    const contentMap = loadContent();

    // ------------------------------------------------------------- content-only
    if (CONTENT_ONLY) {
      const own = dbClubs.filter((c) => c.publicDataSource !== null && OUR_SOURCES.indexOf(c.publicDataSource) >= 0 && !!provenanceKey(c.dataProvenance));
      log('# Barcelona directory import — content-only ' + (APPLY ? 'APPLY' : 'DRY RUN'));
      log('');
      log('Generated ' + startedAt.toISOString() + '. club-content.json: ' + (contentMap ? Object.keys(contentMap).length + ' entries' : 'MISSING'));
      log('');
      log('| Club | importKey | content | seoIndexable | notes |');
      log('|---|---|---|---|---|');
      let updated = 0;
      for (const row of own) {
        assertNot311(row.id, row.slug);
        const key = provenanceKey(row.dataProvenance) as string;
        if (key.indexOf('ssd:') !== 0) continue;
        const folder = key.slice(4);
        const { content, problems } = validateContent(contentMap?.[folder]);
        if (!content) {
          log('| ' + row.name + ' | ' + key + ' | ' + (problems.length ? 'rejected: ' + problems.join('; ') : 'no entry') + ' | ' + row.seoIndexable + ' | unchanged |');
          continue;
        }
        const prov = (row.dataProvenance ?? {}) as Record<string, any>;
        const gate = richGate({
          hasCoordinates: !!readLatLng(row.coordinates),
          photoCount: row._count.photos,
          hasEditorialContent: true,
          suspicious: !!prov.private?.suspiciousInXlsx,
          listingGatePass: false,
        });
        if (APPLY) {
          await prisma.club.update({
            where: { id: row.id },
            data: {
              description: content.en.description,
              shortDescription: content.en.shortDescription,
              metaDescription: content.en.metaDescription,
              localizedContent: content as unknown as Prisma.InputJsonValue,
              seoIndexable: gate.pass && row.isActive,
              dataProvenance: { ...prov, fields: { ...(prov.fields ?? {}), content: 'club-content.json' }, gate, contentUpdatedAt: new Date().toISOString() },
            },
          });
        }
        updated += 1;
        log('| ' + row.name + ' | ' + key + ' | club-content.json | ' + (gate.pass && row.isActive) + ' | ' + gate.reasons.join('; ') + ' |');
      }
      log('');
      log('Rows ' + (APPLY ? 'updated' : 'that would be updated') + ': ' + updated + ' of ' + own.length + ' importer-owned rows.');
      fs.writeFileSync(path.join(IMPORT_DIR, 'REPORT-content.md'), report.join('\n') + '\n');
      console.log(report.join('\n'));
      return;
    }

    // ------------------------------------------------------------- full import
    const rich = loadSsdRich();
    const mentionsAll = loadSsdMentions(rich.map((r) => r.folder));
    const xlsx = loadXlsx();

    const skipped: { label: string; reason: string }[] = [];
    const mentions = mentionsAll.filter((m) => {
      if (m.excludedReason && /permanently closed/i.test(m.excludedReason)) {
        skipped.push({ label: m.name + ' [ssd-hm:' + m.slug + ']', reason: 'permanently closed on Google' });
        return false;
      }
      if (m.city && !/^barcelona$/i.test(m.city)) {
        skipped.push({ label: m.name + ' [ssd-hm:' + m.slug + ']', reason: 'outside Barcelona municipality (' + m.city + '), no street address' });
        return false;
      }
      return true;
    });

    // Coordinates for xlsx rows: existing DB row by Place ID, else Nominatim.
    const dbByPlaceId: Record<string, DbClub> = {};
    dbClubs.forEach((c) => {
      if (c.googlePlaceId) dbByPlaceId[c.googlePlaceId] = c;
    });

    let entities = await buildEntities(rich, mentions, xlsx);
    for (const e of entities) {
      const vagueRich = !!e.rich && !hasStreetAddress(e.rich.address) && e.xlsx.some((x) => hasStreetAddress(x.address));
      if (e.coords && !vagueRich) continue;
      const fromDb = entityPlaceIds(e)
        .map((p) => dbByPlaceId[p])
        .filter(Boolean)
        .map((row) => readLatLng(row.coordinates))
        .filter(Boolean)[0];
      if (fromDb) {
        if (vagueRich && e.coords) e.mergeLog.push('coordinates taken from existing SCM record (SSD address is area-level)');
        e.coords = fromDb;
        e.coordSource = 'existing SCM record (OpenStreetMap Nominatim, reviewed 2026-06-08)';
        continue;
      }
      const address = streetAddress(e);
      if (address) {
        const point = await geocode(address);
        if (point) {
          if (vagueRich && e.coords) e.mergeLog.push('coordinates re-geocoded from xlsx street address ' + address + ' (SSD address is area-level; moved ' + Math.round(haversineMeters(e.coords, point)) + ' m)');
          e.coords = point;
          e.coordSource = 'OpenStreetMap Nominatim (street address)';
        }
      }
    }
    entities = distancePass(entities);

    // Club 311 triple check.
    const club311Hits: { label: string; hits: string[] }[] = [];
    entities.forEach((e) => {
      const hits = club311Checks(e, club311);
      if (hits.length) {
        e.skipReason = 'Club 311 guard: ' + hits.join(', ');
        club311Hits.push({ label: entityLabel(e), hits });
      }
    });

    // Tier
    entities.forEach((e) => {
      e.tier = e.rich ? 'rich' : 'listing';
    });

    // Match against DB.
    const usedSlugs: Record<string, true> = {};
    dbClubs.forEach((c) => {
      usedSlugs[c.slug] = true;
    });
    const existingActions: ExistingAction[] = [];
    const inserts: PlannedInsert[] = [];
    const matchedRowIds: Record<string, string> = {};
    const conflicts: string[] = [];

    // Photo descriptions for rich entities (dedupe by sha256 within + across clubs).
    const photoOwner: Record<string, string> = {};
    const photoDupes: string[] = [];
    const photosByKey: Record<string, PhotoSource[]> = {};
    photosByKeyGlobal = photosByKey;
    if (!SKIP_PHOTOS) {
      const richEntities = entities.filter((e) => e.rich && !e.skipReason).sort((a, b) => (a.rich as SsdRich).rank - (b.rich as SsdRich).rank);
      for (const e of richEntities) {
        const list: PhotoSource[] = [];
        for (const file of (e.rich as SsdRich).images) {
          const p = await describePhoto(file);
          if (photoOwner[p.hash]) {
            photoDupes.push(path.relative(SSD_DIR, file) + ' duplicates a photo already used by ' + photoOwner[p.hash]);
            continue;
          }
          photoOwner[p.hash] = e.key;
          list.push(p);
        }
        photosByKey[e.key] = list;
      }
    }

    for (const e of entities) {
      if (e.skipReason) continue;
      const placeIds = entityPlaceIds(e);
      const xlsxSlugs = e.xlsx.map((x) => x.slug).filter((s): s is string => !!s);
      let match: { row: DbClub; via: string } | null = null;
      for (const row of dbClubs) {
        if (row.id === club311.id) continue;
        let via: string | null = null;
        const rowCoords = readLatLng(row.coordinates);
        if (provenanceKey(row.dataProvenance) === e.key) via = 'importKey';
        else if (row.googlePlaceId && placeIds.indexOf(row.googlePlaceId) >= 0) via = 'placeId';
        else if (xlsxSlugs.some((s) => s === row.slug || s + '-barcelona' === row.slug)) via = 'slug';
        else if (rowCoords && e.coords && haversineMeters(rowCoords, e.coords) < 50 && namesSimilar([row.name], e.names)) via = 'distance+name';
        else if (entityAddresses(e).some((a) => addressesMatch(a, row.addressDisplay)) && namesSimilar([row.name], e.names)) via = 'address+name';
        if (via) {
          if (match) conflicts.push(entityLabel(e) + ' also matches DB ' + row.slug + ' via ' + via + ' (kept ' + match.row.slug + ')');
          else match = { row, via };
        }
      }
      if (match) {
        if (matchedRowIds[match.row.id]) {
          conflicts.push('DB ' + match.row.slug + ' matched by both ' + matchedRowIds[match.row.id] + ' and ' + entityLabel(e));
          continue;
        }
        matchedRowIds[match.row.id] = entityLabel(e);
        const own = match.row.publicDataSource !== null && OUR_SOURCES.indexOf(match.row.publicDataSource) >= 0 && !!provenanceKey(match.row.dataProvenance);
        const isLegacyXlsx = (match.row.publicDataSource ?? '').indexOf(LEGACY_XLSX_SOURCE_PREFIX) === 0;
        const enrich =
          !own && ENRICH_EXISTING && !!e.rich && isLegacyXlsx && plannedEnrichFields(match.row, e, contentMap, false).length > 0;
        let gate = dbListingGate(match.row, e);
        // Rows we created or previously enriched carry our importKey and use the tier gate.
        if (own || enrich || provenanceKey(match.row.dataProvenance) === e.key) {
          const photoCount = Math.max(match.row._count.photos, (photosByKey[e.key] ?? []).length);
          const hasEditorial = !!(e.rich && validateContent(contentMap?.[e.rich.folder]).content);
          gate = e.rich
            ? richGate({ hasCoordinates: !!(readLatLng(match.row.coordinates) ?? e.coords), photoCount, hasEditorialContent: hasEditorial, suspicious: isSuspicious(e), listingGatePass: entityListingGate(e).pass })
            : entityListingGate(e);
        }
        const active = match.row.isActive && match.row.verificationStatus !== 'INACTIVE';
        const reactivate = enrich && !match.row.isActive && !readLatLng(match.row.coordinates) && !!e.coords;
        const activeAfter = active || reactivate;
        const target = gate.pass && activeAfter;
        existingActions.push({
          entity: e,
          row: match.row,
          matchedVia: match.via,
          own,
          gate,
          willSetIndexable: target && !match.row.seoIndexable,
          // Only importer-owned rows may lose seoIndexable; pre-existing rows can only gain it.
          willUnsetIndexable: own && !target && match.row.seoIndexable,
          enrich,
          enrichFields: enrich ? plannedEnrichFields(match.row, e, contentMap, reactivate) : [],
        });
        continue;
      }

      // New row
      let base = e.xlsx.map((x) => x.slug).filter((s): s is string => !!s)[0] ?? kebabCase(displayName(e)) + '-barcelona';
      if (!/barcelona/.test(base) && !e.xlsx.length) base = base + '-barcelona';
      let slug = base;
      let n = 2;
      while (usedSlugs[slug] || slug === CLUB_311_SLUG) {
        slug = base + '-' + n;
        n += 1;
      }
      usedSlugs[slug] = true;

      const photos = e.rich ? photosByKey[e.key] ?? [] : [];
      const heroIndex = chooseHero(photos);
      let content = templateFor(e);
      let contentSource: PlannedInsert['contentSource'] = 'template-v1';
      let contentProblems: string[] = [];
      if (e.rich) {
        const validated = validateContent(contentMap?.[e.rich.folder]);
        contentProblems = validated.problems;
        if (validated.content) {
          content = validated.content;
          contentSource = 'club-content.json';
        }
      }
      const listing = entityListingGate(e);
      const gate = e.rich
        ? richGate({ hasCoordinates: !!e.coords, photoCount: photos.length, hasEditorialContent: contentSource === 'club-content.json', suspicious: isSuspicious(e), listingGatePass: listing.pass })
        : listing;
      inserts.push({ entity: e, slug, photos, heroIndex, content, contentSource, contentProblems, gate, hasCoords: !!e.coords });
    }

    // ------------------------------------------------------------- apply
    const applied = { inserted: 0, photos: 0, indexableSet: 0, indexableUnset: 0, enriched: 0, errors: [] as string[] };
    if (APPLY) {
      if (!SKIP_PHOTOS) await ensureStorage();

      for (const plan of inserts) {
        const e = plan.entity;
        assertNot311('', plan.slug);
        try {
          let prepared: PreparedPhoto[] = [];
          if (plan.photos.length) {
            const ordered = plan.heroIndex >= 0 ? [plan.photos[plan.heroIndex]].concat(plan.photos.filter((_, i) => i !== plan.heroIndex)) : plan.photos;
            prepared = new Array(ordered.length);
            await runPool(ordered, 4, async (p, i) => {
              prepared[i] = await preparePhoto(plan.slug, p);
            });
          }
          const r = ratingOf(e);
          const x = primaryXlsx(e);
          const address = streetAddress(e);
          const hood = neighbourhoodOf(e);
          const instagram = instagramOfEntity(e);
          const coords = e.coords ? { lat: e.coords.lat, lng: e.coords.lng, source: e.coordSource, reviewedAt: REVIEWED_AT.toISOString() } : {};
          const name = displayName(e);
          const indexable = plan.gate.pass && plan.hasCoords;
          const provenance = buildProvenance(e, { contentSource: plan.contentSource, gate: plan.gate, mode: 'insert', photos: prepared.length });
          await prisma.$transaction(async (tx) => {
            const club = await tx.club.create({
              data: {
                slug: plan.slug,
                name,
                description: plan.content.en.description,
                shortDescription: plan.content.en.shortDescription,
                cityId: city.id,
                neighborhood: hood,
                district: districtOf(e),
                addressDisplay: address ?? (hood !== 'Barcelona' ? hood + ', Barcelona' : 'Barcelona'),
                coordinates: coords as Prisma.InputJsonValue,
                contactEmail: null,
                phoneNumber: phoneOf(e),
                website: websiteOf(e),
                socialMedia: instagram ? { instagram } : Prisma.DbNull,
                verificationStatus: 'UNVERIFIED',
                listingTier: 'STANDARD',
                takedownReason: plan.hasCoords ? null : 'QUALITY_HOLD',
                takedownNotes: plan.hasCoords ? null : 'Held from public directory: no address-level map coordinate (directory import ' + CHECKED_ON + ').',
                publicDataSource: e.rich || e.mention ? SOURCE_TAG : XLSX_SOURCE_TAG,
                publicDataReviewedAt: REVIEWED_AT,
                googlePlaceId: x?.placeId ?? null,
                googleMapsUrl: x?.placeId ? x.mapsUrl : null,
                googleRatingSnapshot: r.rating,
                googleReviewCountSnapshot: r.reviews,
                isVerified: false,
                isActive: plan.hasCoords,
                allowsPreRegistration: false,
                openingHours: Prisma.DbNull,
                amenities: e.rich?.amenities ?? [],
                vibeTags: [],
                priceRange: null,
                capacity: null,
                foundedYear: null,
                images: prepared.map((p) => p.url),
                coverImageUrl: prepared.length ? prepared[0].url : null,
                metaTitle: name + ' · Cannabis Social Club in ' + (hood !== 'Barcelona' ? hood + ', ' : '') + 'Barcelona',
                metaDescription: plan.content.en.metaDescription,
                seoIndexable: indexable,
                scmRank: e.rich?.rank ?? null,
                scmScore: e.rich?.score ?? null,
                scmScoreBreakdown: e.rich?.breakdown ? (e.rich.breakdown as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
                languages: e.rich?.languages ?? e.mention?.languages ?? [],
                minAge: e.rich?.minAge ?? null,
                localizedContent: plan.content as unknown as Prisma.InputJsonValue,
                dataProvenance: provenance as unknown as Prisma.InputJsonValue,
              },
              select: { id: true },
            });
            if (prepared.length) {
              await tx.clubPhoto.createMany({
                data: prepared.map((p, i) => ({
                  clubId: club.id,
                  url: p.url,
                  r2Key: p.key,
                  source: 'GOOGLE_BUSINESS' as const,
                  displayOrder: i,
                  width: p.outWidth,
                  height: p.outHeight,
                  altText: name + ' in ' + hood + ', Barcelona \u2014 photo ' + (i + 1),
                  isHero: i === 0,
                })),
              });
            }
          });
          applied.inserted += 1;
          applied.photos += prepared.length;
          console.log('inserted', plan.slug, prepared.length + ' photos', indexable ? 'indexable' : 'noindex');
        } catch (error) {
          applied.errors.push(plan.slug + ': ' + (error as Error).message);
          console.error('FAILED', plan.slug, error);
        }
      }

      for (const action of existingActions) {
        const row = action.row;
        assertNot311(row.id, row.slug);
        try {
          if (action.enrich || (action.own && action.entity.rich)) {
            // Fill photos that are missing (idempotent by storage key) + only-empty fields.
            const e = action.entity;
            const photos = photosByKey[e.key] ?? [];
            const existingKeys = (await prisma.clubPhoto.findMany({ where: { clubId: row.id }, select: { r2Key: true, displayOrder: true } }));
            const have: Record<string, true> = {};
            existingKeys.forEach((p) => {
              if (p.r2Key) have[p.r2Key] = true;
            });
            const heroIndex = chooseHero(photos);
            const ordered = heroIndex >= 0 ? [photos[heroIndex]].concat(photos.filter((_, i) => i !== heroIndex)) : photos;
            const missing = ordered.filter((p) => !have[row.slug + '/' + p.hash.slice(0, 16) + '-1600.webp']);
            const prepared: PreparedPhoto[] = new Array(missing.length);
            if (missing.length) {
              if (!SKIP_PHOTOS) await ensureStorage();
              await runPool(missing, 4, async (p, i) => {
                prepared[i] = await preparePhoto(row.slug, p);
              });
            }
            const hood = neighbourhoodOf(e);
            const startOrder = existingKeys.length ? Math.max.apply(null, existingKeys.map((p) => p.displayOrder)) + 1 : 0;
            const data: Prisma.ClubUpdateInput = {};
            if (action.enrich) {
              const coords = readLatLng(row.coordinates);
              if (row.scmRank === null && e.rich) {
                data.scmRank = e.rich.rank;
                data.scmScore = e.rich.score;
                data.scmScoreBreakdown = e.rich.breakdown ? (e.rich.breakdown as unknown as Prisma.InputJsonValue) : Prisma.DbNull;
              }
              if (!row.languages.length && e.rich?.languages.length) data.languages = e.rich.languages;
              if (row.minAge === null && e.rich?.minAge) data.minAge = e.rich.minAge;
              if (!row.phoneNumber && phoneOf(e)) data.phoneNumber = phoneOf(e);
              if (!row.amenities.length && e.rich?.amenities.length) data.amenities = e.rich.amenities;
              if (row.localizedContent === null) {
                const validated = e.rich ? validateContent(contentMap?.[e.rich.folder]) : { content: null, problems: [] };
                data.localizedContent = (validated.content ?? templateFor(e)) as unknown as Prisma.InputJsonValue;
              }
              if (row.dataProvenance === null) {
                data.dataProvenance = buildProvenance(e, { contentSource: e.rich && validateContent(contentMap?.[e.rich.folder]).content ? 'club-content.json' : 'template-v1', gate: action.gate, mode: 'enrich-existing', photos: prepared.length }) as unknown as Prisma.InputJsonValue;
              }
              if (!coords && e.coords && !row.isActive) {
                data.coordinates = { lat: e.coords.lat, lng: e.coords.lng, source: e.coordSource, reviewedAt: REVIEWED_AT.toISOString() };
                data.isActive = true;
                data.verificationStatus = 'UNVERIFIED';
                data.takedownReason = null;
                data.takedownNotes = null;
              }
              applied.enriched += 1;
            }
            if (prepared.length) {
              if (!row.images.length) data.images = prepared.map((p) => p.url);
              if (!row.coverImageUrl) data.coverImageUrl = prepared[0].url;
              await prisma.clubPhoto.createMany({
                data: prepared.map((p, i) => ({
                  clubId: row.id,
                  url: p.url,
                  r2Key: p.key,
                  source: 'GOOGLE_BUSINESS' as const,
                  displayOrder: startOrder + i,
                  width: p.outWidth,
                  height: p.outHeight,
                  altText: displayName(e) + ' in ' + hood + ', Barcelona \u2014 photo ' + (startOrder + i + 1),
                  isHero: startOrder === 0 && i === 0,
                })),
              });
              applied.photos += prepared.length;
            }
            if (action.willSetIndexable) data.seoIndexable = true;
            if (action.willUnsetIndexable) data.seoIndexable = false;
            if (Object.keys(data).length) await prisma.club.update({ where: { id: row.id }, data });
            if (action.willSetIndexable) applied.indexableSet += 1;
            if (action.willUnsetIndexable) applied.indexableUnset += 1;
          } else if (action.willSetIndexable || action.willUnsetIndexable) {
            await prisma.club.update({ where: { id: row.id }, data: { seoIndexable: action.willSetIndexable } });
            if (action.willSetIndexable) applied.indexableSet += 1;
            else applied.indexableUnset += 1;
          }
        } catch (error) {
          applied.errors.push(row.slug + ': ' + (error as Error).message);
          console.error('FAILED existing', row.slug, error);
        }
      }
    }

    const club311After = (await prisma.club.findUnique({ where: { id: club311.id }, select: { updatedAt: true, seoIndexable: true } }));

    // ------------------------------------------------------------- report
    const richInserts = inserts.filter((p) => p.entity.tier === 'rich');
    const listingInserts = inserts.filter((p) => p.entity.tier === 'listing');
    const indexableInserts = inserts.filter((p) => p.gate.pass && p.hasCoords);
    const existingRich = existingActions.filter((a) => a.entity.tier === 'rich');
    const merges = entities.filter((e) => e.mergeLog.length);
    const possibleDupes = entities.filter((e) => e.possibleDuplicates.length && !e.skipReason);

    log('# Barcelona directory import — ' + (APPLY ? 'APPLY' : 'DRY RUN'));
    log('');
    log('Generated ' + startedAt.toISOString() + ' by `scripts/import-barcelona-directory.ts`' + (ENRICH_EXISTING ? ' with `--enrich-existing`' : '') + (SKIP_PHOTOS ? ' with `--skip-photos`' : '') + '.');
    log('Sources: SSD `' + SSD_DIR + '` (' + rich.length + ' rich folders, ' + mentionsAll.length + ' honourable mentions), xlsx (' + xlsx.length + ' rows), club-content.json: ' + (contentMap ? Object.keys(contentMap).length + ' entries' : '**missing — template content used; re-run with `--content-only --apply` when it lands**') + '.');
    log('');
    log('## Summary');
    log('');
    log('| Metric | Count |');
    log('|---|---|');
    log('| Unique clubs after dedupe | ' + entities.length + ' |');
    log('| Skipped (Club 311 guard) | ' + club311Hits.length + ' |');
    log('| Skipped (other) | ' + skipped.length + ' |');
    log('| New rows — rich tier | ' + richInserts.length + ' |');
    log('| New rows — listing tier | ' + listingInserts.length + ' |');
    log('| New rows indexable (seoIndexable=true) | ' + indexableInserts.length + ' (rich ' + indexableInserts.filter((p) => p.entity.tier === 'rich').length + ', listing ' + indexableInserts.filter((p) => p.entity.tier === 'listing').length + ') |');
    log('| New rows held inactive (no coordinates) | ' + inserts.filter((p) => !p.hasCoords).length + ' |');
    log('| Existing DB rows matched | ' + existingActions.length + ' (of which Top-49 rich: ' + existingRich.length + ') |');
    log('| Matched rows to flip seoIndexable=true | ' + existingActions.filter((a) => a.willSetIndexable).length + ' (pre-existing ' + existingActions.filter((a) => a.willSetIndexable && !a.own).length + ', importer-owned ' + existingActions.filter((a) => a.willSetIndexable && a.own).length + ') |');
    log('| Importer-owned rows to flip seoIndexable=false | ' + existingActions.filter((a) => a.willUnsetIndexable).length + ' |');
    log('| Existing rows enriched (--enrich-existing) | ' + existingActions.filter((a) => a.enrich).length + ' |');
    log('| Photos for new rich rows (after sha256 dedupe) | ' + richInserts.reduce((s, p) => s + p.photos.length, 0) + ' |');
    log('| Duplicate photo files dropped | ' + photoDupes.length + ' |');
    log('| Nominatim: requests / cache hits / accepted / rejected / failed | ' + [geocodeStats.requests, geocodeStats.cacheHits, geocodeStats.accepted, geocodeStats.rejected, geocodeStats.failed].join(' / ') + ' |');
    if (APPLY) {
      log('| APPLIED: inserted / photos uploaded / indexable set / indexable unset / enriched | ' + [applied.inserted, applied.photos, applied.indexableSet, applied.indexableUnset, applied.enriched].join(' / ') + ' |');
      log('| Photo storage | ' + (SKIP_PHOTOS ? 'skipped' : storageMode === 'supabase' ? 'Supabase Storage bucket `' + BUCKET + '` (public)' : '`public/images/clubs/<slug>/` (Supabase unavailable)') + ' |');
    }
    log('');
    log('## Club 311 guard');
    log('');
    log('Club 311 row `' + CLUB_311_SLUG + '` updatedAt before: `' + club311Before + '`, after: `' + (club311After ? club311After.updatedAt.toISOString() : 'MISSING') + '` — ' + (club311After && club311After.updatedAt.toISOString() === club311Before ? '**unchanged**' : '**CHANGED — investigate**') + '.');
    log('SSD folder `32_weed_club_311` is excluded at load time.');
    club311Hits.forEach((h) => log('- skipped ' + h.label + ' — matched on: ' + h.hits.join(', ')));
    log('');
    if (applied.errors.length) {
      log('## Errors');
      log('');
      applied.errors.forEach((err) => log('- ' + err));
      log('');
    }
    if (conflicts.length) {
      log('## Match conflicts (review)');
      log('');
      conflicts.forEach((c) => log('- ' + c));
      log('');
    }

    log('## Rich tier (SSD Top 49)');
    log('');
    log('| # | Club | Action | Slug | Photos | Content | Indexable | Gate notes |');
    log('|---|---|---|---|---|---|---|---|');
    entities
      .filter((e) => e.rich)
      .sort((a, b) => (a.rich as SsdRich).rank - (b.rich as SsdRich).rank)
      .forEach((e) => {
        const plan = inserts.filter((p) => p.entity === e)[0];
        const ex = existingActions.filter((a) => a.entity === e)[0];
        const rank = (e.rich as SsdRich).rank;
        if (e.skipReason) log('| ' + rank + ' | ' + displayName(e) + ' | SKIP | — | — | — | — | ' + e.skipReason + ' |');
        else if (plan) log('| ' + rank + ' | ' + displayName(e) + ' | insert | `' + plan.slug + '` | ' + plan.photos.length + ' | ' + plan.contentSource + (plan.contentProblems.length ? ' (rejected: ' + plan.contentProblems.join('; ') + ')' : '') + ' | ' + (plan.gate.pass && plan.hasCoords) + ' | ' + plan.gate.reasons.join('; ') + ' |');
        else if (ex) log('| ' + rank + ' | ' + displayName(e) + ' | existing (' + ex.matchedVia + (ex.own ? ', importer-owned' : '') + (ex.enrich ? ', ENRICH' : '') + ') | `' + ex.row.slug + '` | db ' + ex.row._count.photos + ' / ssd ' + (photosByKey[e.key] ?? []).length + ' | — | ' + (ex.row.seoIndexable || ex.willSetIndexable) + (ex.willSetIndexable ? ' (flip)' : '') + ' | ' + ex.gate.reasons.join('; ') + (ex.row.isActive ? '' : ' [row inactive]') + ' |');
      });
    log('');
    log('## Listing tier — new rows');
    log('');
    log('| Club | Key | Slug | Coords | Address | Indexable | Gate notes |');
    log('|---|---|---|---|---|---|---|');
    listingInserts.forEach((p) => {
      log('| ' + displayName(p.entity) + ' | ' + p.entity.key + ' | `' + p.slug + '` | ' + (p.hasCoords ? 'yes' : '**no → inactive**') + ' | ' + (streetAddress(p.entity) ?? '—') + ' | ' + (p.gate.pass && p.hasCoords) + ' | ' + p.gate.reasons.join('; ') + ' |');
    });
    log('');
    log('## Existing DB rows matched (content never overwritten)');
    log('');
    log('| DB slug | Matched entity | Via | Active | seoIndexable now | Action | Gate notes |');
    log('|---|---|---|---|---|---|---|');
    existingActions.forEach((a) => {
      const act = a.enrich
        ? 'ENRICH: ' + a.enrichFields.join(', ') + (a.willSetIndexable ? ', seoIndexable=true' : '')
        : a.willSetIndexable
          ? 'set seoIndexable=true'
          : a.willUnsetIndexable
            ? 'set seoIndexable=false (importer-owned)'
            : a.own
              ? 'importer-owned: no change'
              : 'none';
      log('| `' + a.row.slug + '` | ' + entityLabel(a.entity) + ' | ' + a.matchedVia + ' | ' + a.row.isActive + ' | ' + a.row.seoIndexable + ' | ' + act + ' | ' + a.gate.reasons.join('; ') + ' |');
    });
    const untouched = dbClubs.filter((c) => !matchedRowIds[c.id]);
    log('');
    log('DB rows not matched by any source (untouched): ' + untouched.map((c) => '`' + c.slug + '`').join(', '));
    log('');
    log('## Skipped');
    log('');
    skipped.forEach((s) => log('- ' + s.label + ' — ' + s.reason));
    log('');
    log('## Merges (dedupe)');
    log('');
    merges.forEach((e) => log('- **' + entityLabel(e) + '**: ' + e.mergeLog.join('; ')));
    log('');
    log('## Possible duplicates (kept separate, listing gate fails for these)');
    log('');
    possibleDupes.forEach((e) => log('- ' + entityLabel(e) + ' ↔ ' + e.possibleDuplicates.join('; ')));
    log('');
    if (photoDupes.length) {
      log('## Duplicate photo files dropped (sha256)');
      log('');
      photoDupes.forEach((d) => log('- ' + d));
      log('');
    }
    log('## Notes');
    log('');
    log('- Membership fees ("directory estimate"), live hours snapshots, product focus and research notes are stored only under `dataProvenance.private` and must never be rendered.');
    log('- `languages` are lowercase ISO 639-1 codes (es, en, ca, ...).');
    log('- Rich-tier gate: not suspicious + coordinates + (club-content.json entry and ≥2 photos, or the listing gate). Listing gate: not suspicious, not a possible duplicate, coordinates, street address, Google rating with ≥50 reviews, and website or Instagram.');
    log('- Clubs without an address-level coordinate are inserted with `isActive=false`, `takedownReason=QUALITY_HOLD` (same policy as the June 2026 import).');

    fs.writeFileSync(REPORT_MD, report.join('\n') + '\n');
    console.log('\nReport written to ' + path.relative(ROOT, REPORT_MD));
    console.log(report.slice(0, 30).join('\n'));
  } finally {
    await prisma.$disconnect();
    await pool.end().catch(() => undefined);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
