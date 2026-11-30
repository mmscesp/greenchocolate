/**
 * Applies data/import/curation-2026-11-30.json to the directory:
 *  - logo tiles -> Supabase Storage + Club.logoUrl
 *  - removes ClubPhoto rows that failed the 2-pass vision review; uploads vetted official photos (CLUB_WEBSITE)
 *  - photo order + hero, Club.images / coverImageUrl kept in sync with the vetted set
 *  - corrected neighbourhood/district, official website, Instagram, official opening hours, nearest metro
 *  - rewritten EN/ES copy (tagline, short description, FAQ) + vibe/amenity/language tags
 *  - closed clubs deactivated; SCM ranks renumbered 2..N (rank 1 is the static Club 311 override)
 * Never touches `club-311-barcelona`.
 *   npx tsx scripts/apply-curation.ts            # dry run
 *   npx tsx scripts/apply-curation.ts --apply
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

const ROOT = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });
dotenv.config({ path: path.join(ROOT, '.env.local') });

const APPLY = process.argv.includes('--apply');
const BUCKET = 'club-photos';
const PROTECTED = new Set(['club-311-barcelona']);
const CURATION = path.join(ROOT, 'data/import/curation-2026-11-30.json');

type CuratedPhoto = { source: 'db'; photoId: string; isHero: boolean } | { source: 'ssd'; file: string; sourceUrl?: string; isHero: boolean };
type LocaleContent = { shortDescription: string; description: string; metaDescription: string; faq: { q: string; a: string }[] };
interface CuratedClub {
  slug: string;
  closed: boolean;
  logoTile: string | null;
  photos: CuratedPhoto[];
  removePhotoIds: string[];
  neighborhood: string | null;
  district: string | null;
  website: string | null;
  websiteChecked: boolean;
  instagramHandle: string | null;
  openingHours: Record<string, string> | null;
  nearestMetro: unknown;
  content: { vibe: string[]; amenities: string[]; languages: string[]; en: LocaleContent; es: LocaleContent } | null;
  redFlags: string[];
  doubts: string[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sha = (buf: Buffer) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
const asObject = (v: Prisma.JsonValue | null | undefined): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? { ...(v as Record<string, unknown>) } : {};

async function main() {
  const curation = JSON.parse(fs.readFileSync(CURATION, 'utf8')) as { clubs: CuratedClub[] };
  const pool = new Pool({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (APPLY && (!supabaseUrl || !serviceKey)) throw new Error('Supabase URL/service key missing');
  const supabase = APPLY ? createClient(supabaseUrl!, serviceKey!, { auth: { persistSession: false } }) : null;

  async function put(key: string, body: Buffer): Promise<string> {
    if (!supabase) return `dry-run://${key}`;
    let last = '';
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const res = await supabase.storage.from(BUCKET).upload(key, body, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' });
      if (!res.error) return supabase.storage.from(BUCKET).getPublicUrl(key).data.publicUrl;
      last = res.error.message;
      await sleep(1000 * (attempt + 1));
    }
    throw new Error(`upload failed ${key}: ${last}`);
  }

  const log: string[] = [];
  try {
    for (const c of curation.clubs) {
      if (PROTECTED.has(c.slug)) continue;
      const club = await prisma.club.findUnique({
        where: { slug: c.slug },
        select: {
          id: true, slug: true, name: true, website: true, socialMedia: true, dataProvenance: true, localizedContent: true,
          neighborhood: true, district: true, isActive: true,
          photos: { select: { id: true, url: true, displayOrder: true, isHero: true } },
        },
      });
      if (!club) { log.push(`${c.slug}: NOT FOUND`); continue; }
      const changes: string[] = [];
      const data: Prisma.ClubUpdateInput = {};

      // Logo
      if (c.logoTile) {
        const buf = fs.readFileSync(c.logoTile);
        data.logoUrl = await put(`${c.slug}/logo-${sha(buf)}.webp`, buf);
        changes.push('logo');
      }

      // Photos: remove rejected rows, add vetted official photos, reorder.
      const removeIds = c.removePhotoIds.filter((id) => club.photos.some((p) => p.id === id));
      const ordered: { id?: string; url: string; isHero: boolean; create?: { buf: Buffer; width: number; height: number } }[] = [];
      for (const p of c.photos) {
        if (p.source === 'db') {
          const row = club.photos.find((r) => r.id === p.photoId);
          if (row) ordered.push({ id: row.id, url: row.url, isHero: p.isHero });
        } else {
          const raw = fs.readFileSync(p.file);
          const large = await sharp(raw).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
          const key = `${c.slug}/${sha(raw)}-1600.webp`;
          const url = await put(key, large.data);
          const existing = club.photos.find((r) => r.url === url);
          ordered.push(existing ? { id: existing.id, url, isHero: p.isHero } : { url, isHero: p.isHero, create: { buf: large.data, width: large.info.width, height: large.info.height } });
        }
      }
      changes.push(`photos ${ordered.length} (-${removeIds.length}, +${ordered.filter((o) => o.create).length})`);
      const hero = ordered.find((o) => o.isHero) ?? null;
      data.images = ordered.map((o) => o.url);
      data.coverImageUrl = hero?.url ?? null;

      // Place facts
      if (c.neighborhood && c.neighborhood !== club.neighborhood) { data.neighborhood = c.neighborhood; changes.push(`nb ${club.neighborhood} -> ${c.neighborhood}`); }
      if (c.district && c.district !== club.district) { data.district = c.district; changes.push(`district -> ${c.district}`); }
      if (c.website) { if (c.website !== club.website) { data.website = c.website; changes.push(`website -> ${c.website}`); } }
      else if (c.websiteChecked && club.website) { data.website = null; changes.push('website removed (dead/not the club)'); }
      if (c.instagramHandle) {
        const social = asObject(club.socialMedia);
        const prev = typeof social.instagram === 'string' ? social.instagram : '';
        const next = prev.startsWith('http') || !prev ? `https://www.instagram.com/${c.instagramHandle}/` : c.instagramHandle;
        if (!prev.toLowerCase().includes(c.instagramHandle.toLowerCase())) { social.instagram = next; data.socialMedia = social as Prisma.InputJsonValue; changes.push(`instagram -> ${c.instagramHandle}`); }
      }
      if (c.openingHours) { data.openingHours = c.openingHours as Prisma.InputJsonValue; changes.push('hours'); }

      // Copy + tags
      if (c.content) {
        const lc = asObject(club.localizedContent);
        lc.en = c.content.en;
        lc.es = c.content.es;
        data.localizedContent = lc as Prisma.InputJsonValue;
        data.shortDescription = c.content.en.shortDescription;
        data.description = c.content.en.description;
        data.metaDescription = c.content.en.metaDescription;
        data.vibeTags = c.content.vibe;
        data.amenities = c.content.amenities;
        if (c.content.languages?.length) data.languages = c.content.languages;
        changes.push('copy+tags');
      }

      const prov = asObject(club.dataProvenance);
      if (c.nearestMetro) prov.nearestMetro = c.nearestMetro;
      prov.curation = {
        date: '2026-11-30',
        photoReview: 'two-pass vision review (products, faces, AI/renders, wrong venue rejected)',
        removedPhotoIds: removeIds,
        redFlags: c.redFlags,
        doubts: c.doubts,
      };
      data.dataProvenance = prov as Prisma.InputJsonValue;
      data.publicDataReviewedAt = new Date('2026-11-30T12:00:00Z');

      if (c.closed) { data.isActive = false; data.seoIndexable = false; data.scmRank = null; changes.push('CLOSED -> inactive'); }

      if (APPLY) {
        await prisma.$transaction(async (tx) => {
          if (removeIds.length) await tx.clubPhoto.deleteMany({ where: { id: { in: removeIds }, clubId: club.id } });
          for (let i = 0; i < ordered.length; i += 1) {
            const o = ordered[i];
            if (o.id) await tx.clubPhoto.update({ where: { id: o.id }, data: { displayOrder: i, isHero: o.isHero } });
            else
              await tx.clubPhoto.create({
                data: {
                  clubId: club.id, url: o.url, source: 'CLUB_WEBSITE', displayOrder: i, isHero: o.isHero,
                  width: o.create!.width, height: o.create!.height, altText: `${club.name}, ${c.neighborhood ?? 'Barcelona'} — photo ${i + 1}`,
                },
              });
          }
          await tx.club.update({ where: { id: club.id }, data });
        });
      }
      log.push(`${c.slug}: ${changes.join('; ')}`);
    }

    // Renumber ranks: Club 311 holds rank 1 via the static override; everyone else follows from 2.
    const ranked = await prisma.club.findMany({
      where: { isActive: true, scmRank: { not: null }, slug: { notIn: Array.from(PROTECTED) }, city: { slug: 'barcelona' } },
      select: { id: true, slug: true, scmRank: true },
      orderBy: { scmRank: 'asc' },
    });
    const closedSlugs = new Set(curation.clubs.filter((c) => c.closed).map((c) => c.slug));
    const renumber = ranked.filter((r) => !closedSlugs.has(r.slug)).map((r, i) => ({ ...r, next: i + 2 }));
    log.push(`ranks: ${renumber.map((r) => `${r.slug.split('-')[0]} ${r.scmRank}->${r.next}`).join(', ')}`);
    if (APPLY) {
      // Two passes avoid transient duplicates if a unique index is ever added on scmRank.
      for (const r of renumber) await prisma.club.update({ where: { id: r.id }, data: { scmRank: 1000 + r.next } });
      for (const r of renumber) await prisma.club.update({ where: { id: r.id }, data: { scmRank: r.next } });
    }
  } finally {
    console.log((APPLY ? 'APPLIED\n' : 'DRY RUN\n') + log.join('\n'));
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
