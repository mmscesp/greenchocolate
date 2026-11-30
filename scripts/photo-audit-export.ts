/**
 * Downloads every DB club photo as a small JPEG + writes manifest.json, so photos can be
 * audited visually (by a human or a vision model) outside the browser.
 *   npx tsx scripts/photo-audit-export.ts <outDir>
 */
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import sharp from 'sharp';
import { Pool } from 'pg';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const ROOT = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });
dotenv.config({ path: path.join(ROOT, '.env.local') });

async function main() {
  const outDir = path.resolve(process.argv[2] ?? path.join(ROOT, 'data/import/photo-audit'));
  fs.mkdirSync(outDir, { recursive: true });
  const pool = new Pool({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    const photos = await prisma.clubPhoto.findMany({
      orderBy: [{ clubId: 'asc' }, { displayOrder: 'asc' }],
      select: {
        id: true, url: true, displayOrder: true, isHero: true,
        club: { select: { name: true, slug: true, scmRank: true, neighborhood: true, addressDisplay: true, website: true, socialMedia: true } },
      },
    });
    const manifest = [];
    for (const p of photos) {
      const file = path.join(outDir, `${p.id}.jpg`);
      if (!fs.existsSync(file)) {
        const res = await fetch(p.url);
        if (!res.ok) { console.warn(`fetch failed ${res.status} ${p.url}`); continue; }
        const buf = Buffer.from(await res.arrayBuffer());
        await sharp(buf).resize({ width: 640, withoutEnlargement: true }).jpeg({ quality: 78 }).toFile(file);
      }
      manifest.push({
        photoId: p.id, file, url: p.url, displayOrder: p.displayOrder, isHero: p.isHero,
        club: p.club.name, slug: p.club.slug, rank: p.club.scmRank, neighborhood: p.club.neighborhood, address: p.club.addressDisplay,
      });
    }
    fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    console.log(`${manifest.length} photos -> ${outDir}`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
