/**
 * Inserts clubs discovered on 2026-11-30 (Google Maps district sweep + directory cross-check) that were missing
 * from SCM. Each club needs: a Google place confirmed as an open cannabis club (harvest2/<slug>.json with
 * isClub=true), copy (listing-copy2/<slug>.json), and only images that passed the independent vision gate.
 *   npx tsx scripts/add-discovered-clubs.ts <scratchDir>            # dry run
 *   npx tsx scripts/add-discovered-clubs.ts <scratchDir> --apply
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import sharp from 'sharp';
import { Pool } from 'pg';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { createClient } from '@supabase/supabase-js';
import { renderTile } from './directory-import/logo-tile';

const ROOT = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });
dotenv.config({ path: path.join(ROOT, '.env.local') });

const SP = process.argv[2];
const APPLY = process.argv.includes('--apply');
const BUCKET = 'club-photos';
const ARCHIVE = process.env.HARVEST_ARCHIVE ?? (fs.existsSync('D:/') ? 'D:/Barcelona_Cannabis_Clubs/_discovered_2026-11-30' : 'C:/Users/ousss/Projects/SCM-assets/_discovered_2026-11-30');

const BARRI: Record<string, string> = {
  'el Raval': 'El Raval', 'el Poblenou': 'Poblenou', 'Sant Antoni': 'Sant Antoni', Sants: 'Sants', "la Dreta de l'Eixample": "Dreta de l'Eixample",
  "el Camp de l'Arpa del Clot": "Camp de l'Arpa", 'el Gòtic': 'El Gòtic', "l'Antiga Esquerra de l'Eixample": "Antiga Esquerra de l'Eixample",
  'la Vila Olímpica del Poblenou': 'Vila Olímpica', 'el Fort Pienc': 'Fort Pienc', 'les Corts': 'Les Corts', 'la Font de la Guatlla': 'La Font de la Guatlla',
  "la Nova Esquerra de l'Eixample": "Nova Esquerra de l'Eixample", 'el Parc i la Llacuna del Poblenou': 'Poblenou', 'la Vila de Gràcia': 'Gràcia',
  'el Poble-sec': 'Poble-sec', 'la Sagrada Família': 'Sagrada Família', 'Sant Pere, Santa Caterina i la Ribera': 'El Born', 'Sants-Badal': 'Sants-Badal',
  'la Barceloneta': 'Barceloneta', 'Diagonal Mar i el Front Marítim del Poblenou': 'Diagonal Mar', 'el Clot': 'El Clot', 'el Guinardó': 'Guinardó',
  'el Baix Guinardó': 'Baix Guinardó', Hostafrancs: 'Hostafrancs', 'la Bordeta': 'La Bordeta', 'Provençals del Poblenou': 'Poblenou',
};
const DISTRICT: Record<string, string> = {
  'Ciutat Vella': 'Ciutat Vella', "l'Eixample": 'Eixample', 'Sant Martí': 'Sant Martí', 'Sants-Montjuïc': 'Sants-Montjuïc', 'les Corts': 'Les Corts',
  Gràcia: 'Gràcia', 'Nou Barris': 'Nou Barris', 'Horta-Guinardó': 'Horta-Guinardó', 'Sarrià-Sant Gervasi': 'Sarrià-Sant Gervasi', 'Sant Andreu': 'Sant Andreu',
};

type Item = { hid: string; slug: string; type: 'logo' | 'photo'; file: string };
type Verdict = { hid: string; keep: boolean; quality: number; orientation: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sha = (buf: Buffer) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
const cleanAddress = (a: string) => a.replace(/\s+/g, ' ').replace(/,\s*(Spain|España|Espanya)$/i, '').trim();

async function reverseBarri(lat: number, lng: number) {
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1&accept-language=ca`, { headers: { 'User-Agent': 'directory-data-check/1.0' } });
  await sleep(1100);
  if (!r.ok) return null;
  const a = ((await r.json()) as { address?: Record<string, string> }).address ?? {};
  const quarter = a.quarter ?? a.neighbourhood;
  const city = a.city ?? a.town;
  if (!quarter) return null;
  const nb = BARRI[quarter] ?? quarter.replace(/^(el|la|les|l')\s?/i, '').replace(/^./, (c) => c.toUpperCase());
  return { neighborhood: city && city !== 'Barcelona' ? `${nb} (${city})` : nb, district: (a.suburb && DISTRICT[a.suburb]) || null };
}

async function main() {
  if (!SP) throw new Error('usage: add-discovered-clubs.ts <scratchDir> [--apply]');
  const items = JSON.parse(fs.readFileSync(path.join(SP, 'harvest2-items.json'), 'utf8')) as Item[];
  const verdicts = new Map<string, Verdict>();
  const heroes: Record<string, string | null> = {};
  for (const f of fs.readdirSync(SP).filter((x) => /^hvr2-\d+\.json$/.test(x))) {
    const v = JSON.parse(fs.readFileSync(path.join(SP, f), 'utf8')) as { items: Verdict[]; hero?: Record<string, string | null> };
    for (const it of v.items) verdicts.set(it.hid, it);
    Object.assign(heroes, v.hero ?? {});
  }
  const pool = new Pool({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  const supabase = APPLY ? createClient((process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL)!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } }) : null;
  async function put(key: string, body: Buffer): Promise<string> {
    if (!supabase) return `dry-run://${key}`;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const res = await supabase.storage.from(BUCKET).upload(key, body, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' });
      if (!res.error) return supabase.storage.from(BUCKET).getPublicUrl(key).data.publicUrl;
      await sleep(1000 * (attempt + 1));
    }
    throw new Error(`upload failed ${key}`);
  }

  const city = await prisma.city.findUnique({ where: { slug: 'barcelona' }, select: { id: true } });
  if (!city) throw new Error('city barcelona missing');
  const existing = await prisma.club.findMany({ where: { isActive: true }, select: { slug: true, googlePlaceId: true, coordinates: true, name: true } });
  const log: string[] = [];
  try {
    const files = fs.readdirSync(path.join(SP, 'harvest2')).filter((f) => f.endsWith('.json') && !/^group-/.test(f));
    for (const f of files) {
      const h = JSON.parse(fs.readFileSync(path.join(SP, 'harvest2', f), 'utf8'));
      const tempSlug = f.replace(/\.json$/, '');
      const g = h.google ?? {};
      if (h.isClub === false) { log.push(`${tempSlug}: SKIP not a club (${h.isClubReason ?? ''})`); continue; }
      if (!g.lat || !g.lng || g.mismatch || /closed/.test(g.status ?? '')) { log.push(`${tempSlug}: SKIP no confirmed open Google place`); continue; }
      const dup = existing.find((e) => {
        const c = (e.coordinates ?? {}) as { lat?: number; lng?: number };
        return c.lat && c.lng && Math.hypot((c.lat - g.lat) * 111000, (c.lng - g.lng) * 84000) < 25;
      });
      if (dup) { log.push(`${tempSlug}: SKIP same pin as existing ${dup.slug}`); continue; }
      const copyPath = path.join(SP, 'listing-copy2', `${tempSlug}.json`);
      if (!fs.existsSync(copyPath)) { log.push(`${tempSlug}: SKIP no copy`); continue; }
      const copy = JSON.parse(fs.readFileSync(copyPath, 'utf8'));
      const name: string = (h.displayName || g.name || tempSlug).trim();
      let slug = `${slugify(name)}${slugify(name).includes('barcelona') ? '' : '-barcelona'}`;
      if (existing.some((e) => e.slug === slug)) slug = `${slug}-2`;
      const barri = await reverseBarri(g.lat, g.lng);
      const neighborhood = barri?.neighborhood ?? 'Barcelona';

      const logoItem = items.find((i) => i.slug === tempSlug && i.type === 'logo' && verdicts.get(i.hid)?.keep);
      const photos = items
        .filter((i) => i.slug === tempSlug && i.type === 'photo' && verdicts.get(i.hid)?.keep)
        .sort((a, b) => verdicts.get(b.hid)!.quality - verdicts.get(a.hid)!.quality)
        .slice(0, 8);
      const heroHid = heroes[tempSlug] ?? null;
      const reviews = typeof g.reviews === 'number' ? g.reviews : null;
      const hasMedia = !!logoItem || photos.length > 0;
      const indexable = (reviews ?? 0) >= 50 && hasMedia;
      log.push(`${slug}: ADD "${name}" [${neighborhood}] logo:${logoItem ? 'y' : '-'} photos:${photos.length} reviews:${reviews} indexable:${indexable}`);
      if (!APPLY) continue;

      let logoUrl: string | null = null;
      if (logoItem) {
        const tile = path.join(SP, 'tiles2', `${slug}.webp`);
        fs.mkdirSync(path.dirname(tile), { recursive: true });
        await renderTile(logoItem.file, tile);
        const buf = fs.readFileSync(tile);
        logoUrl = await put(`${slug}/logo-${sha(buf)}.webp`, buf);
      }
      const uploaded: { url: string; width: number; height: number; isHero: boolean }[] = [];
      for (const p of photos) {
        const raw = fs.readFileSync(p.file);
        const large = await sharp(raw).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
        uploaded.push({ url: await put(`${slug}/${sha(raw)}-1600.webp`, large.data), width: large.info.width, height: large.info.height, isHero: p.hid === heroHid });
      }
      uploaded.sort((a, b) => Number(b.isHero) - Number(a.isHero));
      const pack = (x: { tagline: string; description: string; metaDescription: string; faq: { q: string; a: string }[] }) => ({ shortDescription: x.tagline, description: x.description, metaDescription: x.metaDescription, faq: x.faq });
      const instagram = g.instagram || h.instagram || null;
      await prisma.club.create({
        data: {
          slug, name,
          description: copy.en.description, shortDescription: copy.en.tagline,
          cityId: city.id, neighborhood, district: barri?.district ?? null,
          addressDisplay: cleanAddress(g.address ?? ''), coordinates: { lat: g.lat, lng: g.lng },
          website: g.website || null,
          socialMedia: instagram ? { instagram: String(instagram).startsWith('http') ? instagram : `https://www.instagram.com/${String(instagram).replace(/^@/, '')}/` } : Prisma.DbNull,
          verificationStatus: 'UNVERIFIED', listingTier: 'STANDARD',
          publicDataSource: 'discovery-2026-11-30 (Google Maps sweep + directories)', publicDataReviewedAt: new Date('2026-11-30T20:00:00Z'),
          googleMapsUrl: g.placeUrl ? String(g.placeUrl).split('&g_ep=')[0] : null,
          googleRatingSnapshot: typeof g.rating === 'number' ? g.rating : null, googleReviewCountSnapshot: reviews,
          isVerified: false, isActive: true, allowsPreRegistration: false,
          amenities: copy.amenities ?? [], vibeTags: copy.vibe ?? [], languages: [],
          images: uploaded.map((u) => u.url), coverImageUrl: uploaded.find((u) => u.isHero)?.url ?? null, logoUrl,
          metaDescription: copy.en.metaDescription, seoIndexable: indexable,
          localizedContent: { en: pack(copy.en), es: pack(copy.es) } as Prisma.InputJsonValue,
          dataProvenance: { discovery: { date: '2026-11-30', google: g, notes: h.notes ?? null } } as Prisma.InputJsonValue,
          photos: { create: uploaded.map((u, i) => ({ url: u.url, source: 'GOOGLE_BUSINESS' as const, displayOrder: i, isHero: u.isHero, width: u.width, height: u.height, altText: `${name}, ${neighborhood}, Barcelona — venue photo` })) },
        },
      });
      existing.push({ slug, googlePlaceId: null, coordinates: { lat: g.lat, lng: g.lng }, name });
      const src = path.join(SP, 'harvest2', tempSlug);
      if (fs.existsSync(src)) fs.cpSync(src, path.join(ARCHIVE, slug), { recursive: true });
      fs.mkdirSync(ARCHIVE, { recursive: true });
      fs.copyFileSync(path.join(SP, 'harvest2', f), path.join(ARCHIVE, `${slug}.json`));
    }
  } finally {
    console.log((APPLY ? 'APPLIED\n' : 'DRY RUN\n') + log.join('\n'));
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
