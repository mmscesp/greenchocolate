/** Square logo tile rendering shared by build-logo-tiles.ts and apply-harvest.ts. */
import sharp from 'sharp';

const SIZE = 512;
const DARK_TILE = { r: 14, g: 22, b: 26 };
const LIGHT_TILE = { r: 244, g: 241, b: 234 };

type RGB = { r: number; g: number; b: number };
const lum = ({ r, g, b }: RGB) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const dist = (a: RGB, b: RGB) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);

async function analyse(buf: Buffer) {
  const { data, info } = await sharp(buf).ensureAlpha().resize(128, 128, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const px = (x: number, y: number) => {
    const i = (y * info.width + x) * 4;
    return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
  };
  const corners = [px(1, 1), px(info.width - 2, 1), px(1, info.height - 2), px(info.width - 2, info.height - 2)];
  const opaqueCorners = corners.every((c) => c.a > 240);
  const cornerAvg = {
    r: Math.round(corners.reduce((s, c) => s + c.r, 0) / 4),
    g: Math.round(corners.reduce((s, c) => s + c.g, 0) / 4),
    b: Math.round(corners.reduce((s, c) => s + c.b, 0) / 4),
  };
  const uniformCorners = opaqueCorners && corners.every((c) => dist(c, cornerAvg) < 30);
  // Average colour of the visible mark (opaque pixels that differ from the background).
  let n = 0, r = 0, g = 0, b = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const p = px(x, y);
      if (p.a < 128) continue;
      if (uniformCorners && dist(p, cornerAvg) < 40) continue;
      n++; r += p.r; g += p.g; b += p.b;
    }
  }
  const mark = n ? { r: r / n, g: g / n, b: b / n } : { r: 255, g: 255, b: 255 };
  return { uniformCorners, cornerAvg, mark };
}

export async function renderTile(src: string, out: string) {
  const input = await sharp(src, { density: 384 }).png().toBuffer();
  const a = await analyse(input);
  let bg: RGB;
  let inner: number;
  let body: Buffer;
  if (a.uniformCorners) {
    // Own background: trim the uniform margin, keep it as the tile colour, fill most of the tile.
    bg = a.cornerAvg;
    body = await sharp(input).flatten({ background: bg }).trim({ background: bg, threshold: 18 }).toBuffer().catch(() => input);
    inner = Math.round(SIZE * 0.82);
  } else {
    bg = lum(a.mark) < 0.42 ? LIGHT_TILE : DARK_TILE;
    body = await sharp(input).trim({ threshold: 10 }).toBuffer().catch(() => input);
    const meta = await sharp(body).metadata();
    const aspect = (meta.width ?? 1) / (meta.height ?? 1);
    // Wide wordmarks need the full width to stay legible.
    inner = Math.round(SIZE * (aspect > 2.2 ? 0.9 : 0.72));
  }
  const fitted = await sharp(body).resize(inner, inner, { fit: 'contain', background: { ...bg, alpha: 0 } }).png().toBuffer();
  await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { ...bg, alpha: 1 } } })
    .composite([{ input: fitted, gravity: 'center' }])
    .flatten({ background: bg })
    .webp({ quality: 90 })
    .toFile(out);
  return { bg, ownBackground: a.uniformCorners };
}

