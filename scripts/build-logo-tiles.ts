/**
 * Renders each club's collected logo (D:\Barcelona_Cannabis_Clubs\NN_slug\images\logo\original.*) into a
 * square 512px webp tile (images\logo\tile.webp) that looks right on SCM's dark UI:
 *  - logos with their own opaque background are scaled to fill a tile of that background colour;
 *  - transparent logos are trimmed and centred on a dark tile, or on a light tile when the mark itself is dark.
 *   npx tsx scripts/build-logo-tiles.ts [researchRoot] [--sheet out.jpg]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'D:/Barcelona_Cannabis_Clubs';
const SHEET = process.argv.includes('--sheet') ? process.argv[process.argv.indexOf('--sheet') + 1] : null;
import { renderTile } from './directory-import/logo-tile';

async function main() {
  const folders = fs.readdirSync(ROOT).filter((d) => /^\d\d_/.test(d)).sort();
  const tiles: { label: string; file: string }[] = [];
  for (const folder of folders) {
    const dir = path.join(ROOT, folder, 'images', 'logo');
    if (!fs.existsSync(dir)) continue;
    const original = fs.readdirSync(dir).find((f) => f.startsWith('original.'));
    if (!original) continue;
    const out = path.join(dir, 'tile.webp');
    try {
      const info = await renderTile(path.join(dir, original), out);
      tiles.push({ label: folder, file: out });
      console.log(`${folder}: ${info.ownBackground ? 'own bg' : 'tile bg'} rgb(${info.bg.r},${info.bg.g},${info.bg.b})`);
    } catch (error) {
      console.warn(`${folder}: FAILED ${(error as Error).message}`);
    }
  }
  if (SHEET && tiles.length) {
    const cell = 200;
    const cols = 8;
    const rows = Math.ceil(tiles.length / cols);
    const comps = await Promise.all(
      tiles.map(async (t, i) => ({
        input: await sharp(t.file).resize(cell - 8, cell - 8).png().toBuffer(),
        left: (i % cols) * cell + 4,
        top: Math.floor(i / cols) * cell + 4,
      }))
    );
    await sharp({ create: { width: cols * cell, height: rows * cell, channels: 3, background: '#0b0f12' } }).composite(comps).jpeg({ quality: 85 }).toFile(SHEET);
    console.log(`sheet -> ${SHEET}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
