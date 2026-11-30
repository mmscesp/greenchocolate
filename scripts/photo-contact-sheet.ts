/**
 * Builds a visual contact sheet of every club photo stored in the DB, so a human can
 * check each image before it is shown publicly.
 *   npx tsx scripts/photo-contact-sheet.ts   -> data/import/photo-review.html
 */
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const ROOT = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });
dotenv.config({ path: path.join(ROOT, '.env.local') });

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

async function main() {
  const pool = new Pool({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    const clubs = await prisma.club.findMany({
      where: { isActive: true, OR: [{ photos: { some: {} } }, { scmRank: { not: null } }] },
      select: {
        name: true, slug: true, scmRank: true, scmScore: true, seoIndexable: true, isVerified: true,
        neighborhood: true, logoUrl: true,
        photos: { orderBy: { displayOrder: 'asc' }, select: { url: true, isHero: true, source: true, displayOrder: true, width: true, height: true } },
      },
    });
    clubs.sort((a, b) => (a.scmRank ?? 999) - (b.scmRank ?? 999) || a.name.localeCompare(b.name));
    const total = clubs.reduce((n, c) => n + c.photos.length, 0);

    const sections = clubs.map((c) => {
      const tiles = c.photos.length ? c.photos.map((p, i) => `
        <figure class="tile${p.isHero || i === 0 ? ' hero' : ''}">
          <a href="${esc(p.url)}" target="_blank"><img loading="lazy" src="${esc(p.url)}" alt=""></a>
          <figcaption>#${i + 1}${p.isHero || i === 0 ? ' · CARD IMAGE' : ''} · ${esc(p.source)}${p.width ? ` · ${p.width}×${p.height}` : ''}</figcaption>
        </figure>`).join('') : '<p class="none">No photo passed review — the card shows the logo.</p>';
      const logo = c.logoUrl
        ? `<img class="logo" src="${esc(c.logoUrl)}" alt="">`
        : `<div class="logo missing">no logo</div>`;
      return `
      <section id="${esc(c.slug)}">
        <header>
          ${logo}
          <div>
            <h2>${c.scmRank ? `#${c.scmRank} ` : ''}${esc(c.name)}</h2>
            <p>${esc(c.neighborhood ?? '')} · ${c.photos.length} photos · score ${c.scmScore ?? '–'} · ${c.seoIndexable || c.isVerified ? 'indexed' : 'noindex'} · <code>${esc(c.slug)}</code></p>
          </div>
        </header>
        <div class="grid">${tiles}</div>
      </section>`;
    }).join('');

    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Club Photo Review</title>
<style>
:root{--bg:#0d1117;--panel:#161b22;--text:#e6edf3;--muted:#8b949e;--accent:#2dd4bf;--line:#30363d}
body{margin:0;background:var(--bg);color:var(--text);font:14px/1.4 system-ui,sans-serif;padding:16px}
h1{margin:0 0 4px}.sub{color:var(--muted);margin:0 0 20px}
section{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px;margin:0 0 16px}
header{display:flex;gap:12px;align-items:center;margin-bottom:10px}
header h2{margin:0;font-size:17px}header p{margin:2px 0 0;color:var(--muted)}
.logo{width:52px;height:52px;border-radius:10px;object-fit:contain;background:#fff;flex:none}
.logo.missing{display:grid;place-items:center;background:#3a1d1d;color:#f87171;font-size:10px;text-align:center}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
.none{color:var(--muted);margin:0}.tile{margin:0}.tile img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;display:block;border:2px solid transparent}
.tile.hero img{border-color:var(--accent)}
figcaption{color:var(--muted);font-size:11px;margin-top:3px}
</style></head><body>
<h1>Club photo review</h1>
<p class="sub">${clubs.length} clubs · ${total} photos · first photo (teal border) is what the club card shows · generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')}</p>
${sections}
</body></html>`;

    const out = path.join(ROOT, 'data/import/photo-review.html');
    fs.writeFileSync(out, html);
    console.log(`${clubs.length} clubs, ${total} photos, ${clubs.filter((c) => !c.logoUrl).length} without logo -> ${out}`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
