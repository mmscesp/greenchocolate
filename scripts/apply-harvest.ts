/**
 * Applies the 2026-11-30 harvest (logos + photos from Google Business profiles / club websites, each passed
 * by a separate vision review) and Google ground truth (name/address/pin/status/rating) to the directory.
 *   npx tsx scripts/apply-harvest.ts <scratchDir>            # dry run
 *   npx tsx scripts/apply-harvest.ts <scratchDir> --apply
 * Never touches `club-311-barcelona`. Originals are archived to D:\Barcelona_Cannabis_Clubs\_harvest_2026-11-30.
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
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) ?? '').slice(7).split(',').filter(Boolean);
const ARCHIVE = process.env.HARVEST_ARCHIVE ?? (fs.existsSync('D:/') ? 'D:/Barcelona_Cannabis_Clubs/_harvest_2026-11-30' : 'C:/Users/ousss/Projects/SCM-assets/_harvest_2026-11-30');
const BUCKET = 'club-photos';
const PROTECTED = 'club-311-barcelona';

/** Listings that Google shows as closed, that don't exist, or that duplicate another club. */
const DEACTIVATE: Record<string, string> = {
  'alcatraz-barcelona-barcelona': 'not found on Google; address is a theatre',
  'smoke-green-barcelona': 'not found on Google',
  'la-maria-gracia-club-barcelona': 'not found on Google',
  'asociacion-senzi-barcelona': 'not found on Google',
  'la-cima-club-gracia-barcelona': 'address belongs to a different club (Burns Social Club)',
  'hash-social-club-barcelona': 'place resolves to Dragon Social Club (duplicate of Dragon club)',
  'jungle-haze-barcelona': 'duplicate of jungle-haze-club-barcelona; place id is a different business',
  'abcda-barcelona': 'permanently closed on Google',
  'sensi-social-club-barcelona': 'permanently closed on Google',
  'haze-social-club-barcelona': 'same venue as Cookies Weed Club',
};
/** Renames confirmed by Google listing + signage/website at the same address. */
const RENAME: Record<string, string> = {
  'weedy-wonka-barcelona': 'The Ten Co Barcelona',
  'cannabis-club-barcelona': 'Dona Flor Cannabis Club',
};
/** Google place is the right club even though the harvester flagged a mismatch (moved / renamed). */
const NEVER_TRUST_GOOGLE = new Set(['pengz-barcelona']);
const TRUST_GOOGLE_DESPITE_MISMATCH = new Set(['weedy-wonka-barcelona', 'donutz-420-weed-club-barcelona']);
/** Logos the reviewer rejected only for reasons that no longer apply (rename, white-on-transparent). */
const LOGO_OVERRIDES_KEEP = new Set(['H134', 'H354']);

const BARRI: Record<string, string> = {
  'el Raval': 'El Raval', 'el Poblenou': 'Poblenou', 'Sant Antoni': 'Sant Antoni', Sants: 'Sants', "la Dreta de l'Eixample": "Dreta de l'Eixample",
  "el Camp de l'Arpa del Clot": "Camp de l'Arpa", 'el Gòtic': 'El Gòtic', "l'Antiga Esquerra de l'Eixample": "Antiga Esquerra de l'Eixample",
  'la Vila Olímpica del Poblenou': 'Vila Olímpica', 'el Fort Pienc': 'Fort Pienc', 'les Corts': 'Les Corts', 'la Font de la Guatlla': 'La Font de la Guatlla',
  "la Nova Esquerra de l'Eixample": "Nova Esquerra de l'Eixample", 'el Parc i la Llacuna del Poblenou': 'Poblenou', 'la Vila de Gràcia': 'Gràcia',
  'el Poble-sec': 'Poble-sec', 'la Sagrada Família': 'Sagrada Família', 'Sant Pere, Santa Caterina i la Ribera': 'El Born', 'Sants-Badal': 'Sants-Badal',
  'la Barceloneta': 'Barceloneta', 'Diagonal Mar i el Front Marítim del Poblenou': 'Diagonal Mar', 'el Clot': 'El Clot', 'el Guinardó': 'Guinardó',
  'el Baix Guinardó': 'Baix Guinardó', 'Hostafrancs': 'Hostafrancs', 'la Bordeta': 'La Bordeta', 'Provençals del Poblenou': 'Poblenou',
};
const DISTRICT: Record<string, string> = {
  'Ciutat Vella': 'Ciutat Vella', "l'Eixample": 'Eixample', 'Sant Martí': 'Sant Martí', 'Sants-Montjuïc': 'Sants-Montjuïc', 'les Corts': 'Les Corts',
  Gràcia: 'Gràcia', 'Nou Barris': 'Nou Barris', 'Horta-Guinardó': 'Horta-Guinardó', 'Sarrià-Sant Gervasi': 'Sarrià-Sant Gervasi', 'Sant Andreu': 'Sant Andreu',
};

type Item = { hid: string; slug: string; name: string; type: 'logo' | 'photo'; file: string; kind?: string };
type Verdict = { hid: string; keep: boolean; quality: number; orientation: string };
type Google = { name?: string; address?: string; lat?: number; lng?: number; status?: string; rating?: number | null; reviews?: number | null; placeUrl?: string; mismatch?: boolean } | null;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sha = (buf: Buffer) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
const meters = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371000, toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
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
  if (!SP) throw new Error('usage: apply-harvest.ts <scratchDir> [--apply]');
  const items = JSON.parse(fs.readFileSync(path.join(SP, 'harvest-items.json'), 'utf8')) as Item[];
  const verdictFiles = ['hverified-4.json', 'hvr-1.json', 'hvr-2.json', 'hvr-3.json', 'hvr-4.json', 'hvr-5.json', 'hvr-6.json'];
  const verdicts = new Map<string, Verdict>();
  const heroes: Record<string, string | null> = {};
  for (const f of verdictFiles) {
    const v = JSON.parse(fs.readFileSync(path.join(SP, f), 'utf8')) as { items: Verdict[]; hero?: Record<string, string | null> };
    for (const it of v.items) verdicts.set(it.hid, it);
    Object.assign(heroes, v.hero ?? {});
  }
  const slugs = Array.from(new Set(items.map((i) => i.slug)));
  const harvestFiles = fs.readdirSync(path.join(SP, 'harvest')).filter((f) => f.endsWith('.json') && !f.startsWith('group-'));
  for (const f of harvestFiles) { const s = f.replace(/\.json$/, ''); if (!slugs.includes(s)) slugs.push(s); }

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

  const log: string[] = [];
  try {
    for (const slug of slugs) {
      if (slug === PROTECTED || (ONLY.length && !ONLY.includes(slug))) continue;
      const club = await prisma.club.findUnique({
        where: { slug },
        select: { id: true, name: true, logoUrl: true, coordinates: true, addressDisplay: true, neighborhood: true, isActive: true, website: true, dataProvenance: true, photos: { select: { id: true, url: true, isHero: true, displayOrder: true }, orderBy: { displayOrder: 'asc' } } },
      });
      if (!club) { log.push(`${slug}: NOT IN DB`); continue; }
      let harvest: { google?: Google; notes?: string } = {};
      try { harvest = JSON.parse(fs.readFileSync(path.join(SP, 'harvest', `${slug}.json`), 'utf8')); } catch { /* none */ }
      const google = harvest.google ?? null;
      const changes: string[] = [];
      const data: Prisma.ClubUpdateInput = {};
      const prov: Record<string, unknown> = club.dataProvenance && typeof club.dataProvenance === 'object' && !Array.isArray(club.dataProvenance) ? { ...(club.dataProvenance as Record<string, unknown>) } : {};

      if (DEACTIVATE[slug]) {
        data.isActive = false; data.seoIndexable = false; data.scmRank = null;
        prov.deactivated = { date: '2026-11-30', reason: DEACTIVATE[slug] };
        data.dataProvenance = prov as Prisma.InputJsonValue;
        if (APPLY) await prisma.club.update({ where: { id: club.id }, data });
        log.push(`${slug}: DEACTIVATED (${DEACTIVATE[slug]})`);
        continue;
      }
      if (RENAME[slug] && RENAME[slug] !== club.name) { data.name = RENAME[slug]; changes.push(`name -> ${RENAME[slug]}`); }

      // Google ground truth: pin, address, rating.
      const trustGoogle = !NEVER_TRUST_GOOGLE.has(slug) && google && google.lat && google.lng && google.status !== 'permanently_closed' && (!google.mismatch || TRUST_GOOGLE_DESPITE_MISMATCH.has(slug));
      if (trustGoogle) {
        const g = { lat: google!.lat!, lng: google!.lng! };
        const co = (club.coordinates ?? {}) as { lat?: number; lng?: number };
        const moved = !(co.lat && co.lng) || meters({ lat: co.lat, lng: co.lng }, g) > 120;
        if (moved) {
          data.coordinates = g as Prisma.InputJsonValue;
          if (google!.address) data.addressDisplay = cleanAddress(google!.address);
          const barri = await reverseBarri(g.lat, g.lng);
          if (barri) { data.neighborhood = barri.neighborhood; if (barri.district) data.district = barri.district; }
          changes.push(`pin moved ${co.lat ? Math.round(meters({ lat: co.lat, lng: co.lng! }, g)) + 'm' : '(was empty)'} -> ${data.addressDisplay ?? ''} [${barri?.neighborhood ?? '?'}]`);
        }
        if (typeof google!.rating === 'number') data.googleRatingSnapshot = google!.rating;
        if (typeof google!.reviews === 'number') data.googleReviewCountSnapshot = google!.reviews;
        if (google!.placeUrl) data.googleMapsUrl = google!.placeUrl.split('&g_ep=')[0];
        prov.google = { ...google, checkedOn: '2026-11-30' };
      }

      // Logo
      const logoItem = items.find((i) => i.slug === slug && i.type === 'logo' && (verdicts.get(i.hid)?.keep || LOGO_OVERRIDES_KEEP.has(i.hid)));
      if (logoItem && !club.logoUrl) {
        const tile = path.join(SP, 'tiles', `${slug}.webp`);
        fs.mkdirSync(path.dirname(tile), { recursive: true });
        await renderTile(logoItem.file, tile);
        const buf = fs.readFileSync(tile);
        data.logoUrl = await put(`${slug}/logo-${sha(buf)}.webp`, buf);
        changes.push('logo');
      }

      // Photos: append vetted ones; hero first when we have a reviewer-picked landscape hero and none yet.
      const kept = items
        .filter((i) => i.slug === slug && i.type === 'photo' && verdicts.get(i.hid)?.keep)
        .sort((a, b) => (verdicts.get(b.hid)!.quality - verdicts.get(a.hid)!.quality) || ((verdicts.get(b.hid)!.orientation === 'landscape' ? 1 : 0) - (verdicts.get(a.hid)!.orientation === 'landscape' ? 1 : 0)));
      const heroHid = heroes[slug] ?? null;
      const hasHero = club.photos.some((p) => p.isHero);
      const newRows: { url: string; width: number; height: number; isHero: boolean }[] = [];
      for (const it of kept.slice(0, 10)) {
        const raw = fs.readFileSync(it.file);
        const large = await sharp(raw).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
        const url = await put(`${slug}/${sha(raw)}-1600.webp`, large.data);
        if (club.photos.some((p) => p.url === url)) continue;
        newRows.push({ url, width: large.info.width, height: large.info.height, isHero: !hasHero && it.hid === heroHid });
      }
      if (newRows.length) changes.push(`photos +${newRows.length}${newRows.some((r) => r.isHero) ? ' (hero)' : ''}`);
      prov.harvest = { date: '2026-11-30', review: 'harvester screen + independent vision gate', notes: harvest.notes ?? null };
      data.dataProvenance = prov as Prisma.InputJsonValue;
      data.publicDataReviewedAt = new Date('2026-11-30T18:00:00Z');

      if (APPLY) {
        await prisma.$transaction(async (tx) => {
          const heroRow = newRows.find((r) => r.isHero);
          let order = heroRow ? 1 : 0;
          if (heroRow) for (const p of club.photos) await tx.clubPhoto.update({ where: { id: p.id }, data: { displayOrder: p.displayOrder + 1 } });
          else order = club.photos.length;
          for (const r of newRows) {
            await tx.clubPhoto.create({
              data: {
                clubId: club.id, url: r.url, source: 'GOOGLE_BUSINESS', isHero: r.isHero, displayOrder: r.isHero ? 0 : order++,
                width: r.width, height: r.height, altText: `${RENAME[slug] ?? club.name}, Barcelona — venue photo`,
              },
            });
          }
          const all = await tx.clubPhoto.findMany({ where: { clubId: club.id }, orderBy: { displayOrder: 'asc' }, select: { url: true, isHero: true } });
          data.images = all.map((p) => p.url);
          const hero = all.find((p) => p.isHero);
          if (hero) data.coverImageUrl = hero.url;
          await tx.club.update({ where: { id: club.id }, data });
        });
        // Archive originals next to the owner's research.
        const src = path.join(SP, 'harvest', slug);
        if (fs.existsSync(src)) fs.cpSync(src, path.join(ARCHIVE, slug), { recursive: true });
        if (fs.existsSync(path.join(SP, 'harvest', `${slug}.json`))) fs.copyFileSync(path.join(SP, 'harvest', `${slug}.json`), path.join(ARCHIVE, `${slug}.json`));
      }
      log.push(`${slug}: ${changes.join('; ') || 'no change'}`);
    }
  } finally {
    console.log((APPLY ? 'APPLIED\n' : 'DRY RUN\n') + log.join('\n'));
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
