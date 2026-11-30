/**
 * Removes near-duplicate ClubPhoto rows per club (same shot uploaded twice at different sizes/crops),
 * using a 64-bit difference hash. Keeps the larger/hero copy. Never touches club-311-barcelona.
 *   npx tsx scripts/dedupe-club-photos.ts            # dry run
 *   npx tsx scripts/dedupe-club-photos.ts --apply
 */
import path from 'node:path';
import dotenv from 'dotenv';
import sharp from 'sharp';
import { Pool } from 'pg';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const ROOT = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });
dotenv.config({ path: path.join(ROOT, '.env.local') });
const APPLY = process.argv.includes('--apply');
const THRESHOLD = 10; // Hamming distance out of 64

async function dhash(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const { data } = await sharp(Buffer.from(await res.arrayBuffer())).grayscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
    let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) h += data[y * 9 + x] > data[y * 9 + x + 1] ? '1' : '0';
    return h;
  } catch {
    return null;
  }
}
const hamming = (a: string, b: string) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };

async function main() {
  const pool = new Pool({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  let removed = 0;
  try {
    const clubs = await prisma.club.findMany({
      where: { isActive: true, slug: { not: 'club-311-barcelona' }, photos: { some: {} } },
      select: { id: true, slug: true, photos: { select: { id: true, url: true, width: true, isHero: true, displayOrder: true }, orderBy: { displayOrder: 'asc' } } },
    });
    for (const club of clubs) {
      const hashed: { id: string; url: string; width: number; isHero: boolean; h: string }[] = [];
      const drop: string[] = [];
      for (const p of club.photos) {
        const h = await dhash(p.url);
        if (h === null) continue;
        const twin = hashed.find((q) => hamming(q.h, h) <= THRESHOLD);
        if (!twin) { hashed.push({ id: p.id, url: p.url, width: p.width ?? 0, isHero: p.isHero, h }); continue; }
        // Keep the hero, else the wider image.
        const keepNew = !twin.isHero && (p.isHero || (p.width ?? 0) > twin.width);
        if (keepNew) { drop.push(twin.id); Object.assign(twin, { id: p.id, url: p.url, width: p.width ?? 0, isHero: p.isHero, h }); }
        else drop.push(p.id);
      }
      if (!drop.length) continue;
      removed += drop.length;
      console.log(`${club.slug}: -${drop.length} duplicate(s)`);
      if (APPLY) {
        await prisma.clubPhoto.deleteMany({ where: { id: { in: drop }, clubId: club.id } });
        const rest = await prisma.clubPhoto.findMany({ where: { clubId: club.id }, orderBy: [{ isHero: 'desc' }, { displayOrder: 'asc' }], select: { id: true, url: true, isHero: true } });
        for (let i = 0; i < rest.length; i++) { const r = rest[i]; await prisma.clubPhoto.update({ where: { id: r.id }, data: { displayOrder: i } }); }
        await prisma.club.update({ where: { id: club.id }, data: { images: rest.map((r) => r.url), coverImageUrl: rest.find((r) => r.isHero)?.url ?? null } });
      }
    }
    console.log(`${APPLY ? 'removed' : 'would remove'} ${removed} duplicate photos`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
