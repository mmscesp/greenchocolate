/**
 * Validates data/import/club-content.json and data/import/ranked-page-copy.json
 * against the SSD research folders (metadata.json + profile.md snapshot).
 *
 * Run: npx tsx scripts/check-club-content.ts
 * Env: SCM_CLUB_SOURCE_DIR (default D:\Barcelona_Cannabis_Clubs)
 * Writes: data/import/CONTENT_CHECK.md. Exit code 1 when any check fails.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

type Faq = { q: string; a: string };
type LocaleContent = { shortDescription: string; description: string; metaDescription: string; faq: Faq[] };
type ClubEntry = { name: string; en: LocaleContent; es: LocaleContent };

const ROOT = path.resolve(__dirname, "..");
const SOURCE_DIR = process.env.SCM_CLUB_SOURCE_DIR ?? "D:\\Barcelona_Cannabis_Clubs";
const CONTENT_PATH = path.join(ROOT, "data/import/club-content.json");
const RANKED_PATH = path.join(ROOT, "data/import/ranked-page-copy.json");
const REPORT_PATH = path.join(ROOT, "data/import/CONTENT_CHECK.md");
const SKIP = new Set(["32_weed_club_311"]);

// Numbers that are facts of the index itself rather than of a club.
const GLOBAL_NUMBERS = [50, 2026, 100];

const FORBIDDEN: { label: string; re: RegExp }[] = [
  { label: "euro sign", re: /€/ },
  { label: "euro", re: /\beuros?\b/i },
  { label: "price", re: /\bprices?\b|\bpricing\b/i },
  { label: "fee", re: /\bfees?\b/i },
  { label: "cuota", re: /\bcuotas?\b/i },
  { label: "precio", re: /\bprecios?\b/i },
  { label: "menu", re: /\bmen[uú]s?\b|\bcarta\b/i },
  { label: "deal", re: /\bdeals?\b|\bpromoci[oó]n(es)?\b|\bdescuentos?\b|\bdiscounts?\b/i },
  { label: "open now", re: /open now|abierto ahora|ge(ö|oe)ffnet jetzt/i },
  { label: "clock time", re: /\b\d{1,2}[:.]\d{2}\s*(h|am|pm)?\b(?![\d.,])|\b\d{1,2}\s*(am|pm)\b/i },
];

// Product-list words that are generic, not strain or brand names.
const GENERIC_PRODUCT_WORDS = new Set(
  [
    "terpene-forward", "broad", "flower", "quality", "award-winning", "curated", "high-grade", "cup-winning",
    "rotating", "wide", "top-tier", "rare/exotic", "concentrates", "cbd", "hot", "house", "full", "premium",
    "dispensary", "edibles", "hash", "extracts", "high-thc", "live", "rosin", "resin", "new", "genetics",
    "strains", "the", "own", "in-house", "rare", "exotic", "family", "pre-rolls", "vapes", "vape", "cartridges", "merch",
  ].map((w) => w.toLowerCase()),
);
// A small guard list of well-known strain names (exempt when part of the club's own name).
const KNOWN_STRAINS = [
  "OG Kush", "Kush", "Amnesia", "Gelato", "Gorilla Glue", "Haze", "Wedding Cake", "Runtz", "Zkittlez", "Cookies",
  "Blue Dream", "G13", "Choko", "Cali", "Critical", "Gelatti", "Sherbet", "Purple Punch", "Lemon Haze", "Jack Herer",
];

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(new RegExp("[^\\p{L}\\p{N}'#+]+", "gu"), " ")
    .split(/\s+/)
    .filter(Boolean);
}

function fiveGrams(text: string): Set<string> {
  const w = words(text);
  const out = new Set<string>();
  for (let i = 0; i + 5 <= w.length; i++) out.add(w.slice(i, i + 5).join(" "));
  return out;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  a.forEach((x) => {
    if (b.has(x)) inter++;
  });
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function numbersIn(text: string): number[] {
  const out: number[] = [];
  const re = new RegExp("(?<![\\p{L}\\p{N}])\\d+(?:[.,]\\d+)*", "gu");
  for (const m of Array.from(text.matchAll(re))) {
    const raw = m[0];
    if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) out.push(Number(raw.replace(/[.,]/g, "")));
    else out.push(Number(raw.replace(",", ".")));
  }
  return out;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type Source = {
  folder: string;
  name: string;
  aliases: string[];
  allowed: Set<number>;
  reviewCount: number | null;
  strainTokens: string[];
};

function loadSource(folder: string): Source {
  const m = JSON.parse(readFileSync(path.join(SOURCE_DIR, folder, "metadata.json"), "utf8"));
  const profile = readFileSync(path.join(SOURCE_DIR, folder, "profile.md"), "utf8");
  const snapshot = (profile.match(/## Snapshot\s+([\s\S]*?)\n##/) ?? [])[1] ?? "";
  const allowed = new Set<number>(GLOBAL_NUMBERS);
  const add = (v: unknown) => {
    if (typeof v === "number") allowed.add(v);
    if (typeof v === "string") numbersIn(v).forEach((n) => allowed.add(n));
  };
  add(m.rank);
  add(m.score);
  Object.values(m.score_breakdown ?? {}).forEach(add);
  add(m.google_business?.rating);
  add(m.google_business?.review_count);
  add(m.membership?.min_age);
  add(m.location?.address);
  add(m.location?.address_google);
  add(m.location?.postal_code);
  (m.amenities ?? []).forEach(add);
  add(m.notes);
  add(snapshot);
  add(m.name);
  // name digits like 1UP / G13 are attached to letters; add them explicitly
  for (const d of String(m.name).match(/\d+/g) ?? []) allowed.add(Number(d));

  const nameText = [m.name, ...(m.aliases ?? [])].join(" ").toLowerCase();
  // Proper-noun-like tokens in the product list (e.g. a strain or genetics brand) plus a guard list.
  const tokens = new Set<string>(KNOWN_STRAINS);
  const productText = [m.product_focus ?? "", ...(m.amenities ?? []).filter((a: string) => /strain|genetic|sativa/i.test(a))].join(" ");
  for (const tok of productText.match(new RegExp("[A-Z][\\p{L}\\-/]+", "gu")) ?? []) {
    if (!GENERIC_PRODUCT_WORDS.has(tok.toLowerCase()) && !GENERIC_PRODUCT_WORDS.has(tok.toLowerCase().split(/[-/]/)[0])) tokens.add(tok);
  }
  const strict = Array.from(tokens).filter((t) => !nameText.includes(t.toLowerCase()));

  return {
    folder,
    name: m.name,
    aliases: m.aliases ?? [],
    allowed,
    reviewCount: m.google_business?.review_count ?? null,
    strainTokens: strict,
  };
}

function numberOk(n: number, src: Source): boolean {
  if (src.allowed.has(n)) return true;
  // rounded-down review counts, e.g. 8,900+ for 8,925
  const rc = src.reviewCount;
  if (rc && Number.isInteger(n) && n <= rc && n >= rc * 0.8 && n % 10 === 0) return true;
  return false;
}

function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

type Problem = { club: string; locale: string; check: string; detail: string };

function checkLocale(src: Source, locale: "en" | "es", c: LocaleContent | undefined, problems: Problem[]) {
  const p = (check: string, detail: string) => problems.push({ club: src.folder, locale, check, detail });
  if (!c) return p("present", "missing locale block");
  if (!c.shortDescription || c.shortDescription.length > 155) p("shortDescription", `length ${c.shortDescription?.length ?? 0} (max 155)`);
  if (!c.metaDescription || c.metaDescription.length > 155) p("metaDescription", `length ${c.metaDescription?.length ?? 0} (max 155)`);
  const wc = wordCount(c.description ?? "");
  if (wc < 150 || wc > 230) p("description words", `${wc} (want 150-230)`);
  const paras = (c.description ?? "").split(/\n\s*\n/).filter((x) => x.trim());
  if (paras.length < 2 || paras.length > 3) p("paragraphs", `${paras.length} (want 2-3)`);
  if (!Array.isArray(c.faq) || c.faq.length < 3 || c.faq.length > 4) p("faq count", `${c.faq?.length ?? 0} (want 3-4)`);
  for (const f of c.faq ?? []) if (!f.q?.trim() || !f.a?.trim()) p("faq shape", "empty q or a");

  const nameLower = src.name.toLowerCase();
  if (!c.description.toLowerCase().includes(nameLower)) p("name", "club name missing from description");
  if (!c.metaDescription.toLowerCase().includes(nameLower)) p("name", "club name missing from metaDescription");

  const all = [c.shortDescription, c.description, c.metaDescription, ...(c.faq ?? []).flatMap((f) => [f.q, f.a])].join("\n");
  for (const f of FORBIDDEN) {
    const m = all.match(f.re);
    if (m) p("forbidden", `${f.label}: "${m[0]}"`);
  }
  let stripped = all;
  for (const n of [src.name, ...src.aliases]) stripped = stripped.replace(new RegExp(escapeRe(n), "gi"), " ");
  for (const tok of src.strainTokens) {
    if (new RegExp(`(?<![\\p{L}])${escapeRe(tok)}(?![\\p{L}])`, "iu").test(stripped)) p("strain/brand", `"${tok}"`);
  }
  for (const n of numbersIn(stripped)) {
    if (!numberOk(n, src)) p("number", `${n} not found in source metadata`);
  }
}

function main() {
  const lines: string[] = [];
  const problems: Problem[] = [];
  if (!existsSync(CONTENT_PATH)) throw new Error(`missing ${CONTENT_PATH}`);
  const content: Record<string, ClubEntry> = JSON.parse(readFileSync(CONTENT_PATH, "utf8"));
  const sourceAvailable = existsSync(SOURCE_DIR);
  const expected = sourceAvailable
    ? readdirSync(SOURCE_DIR).filter((d) => /^\d\d_/.test(d) && !SKIP.has(d)).sort()
    : Object.keys(content).sort();

  const missing = expected.filter((f) => !content[f]);
  const extra = Object.keys(content).filter((f) => !expected.includes(f));
  for (const f of missing) problems.push({ club: f, locale: "-", check: "coverage", detail: "no content written" });
  for (const f of extra) problems.push({ club: f, locale: "-", check: "coverage", detail: "not an expected folder" });

  const grams: Record<string, Set<string>> = {};
  const gramsEs: Record<string, Set<string>> = {};
  for (const folder of Object.keys(content).sort()) {
    if (SKIP.has(folder)) continue;
    const entry = content[folder];
    if (!sourceAvailable) continue;
    const src = loadSource(folder);
    if (entry.name !== src.name) problems.push({ club: folder, locale: "-", check: "name field", detail: `"${entry.name}" != "${src.name}"` });
    checkLocale(src, "en", entry.en, problems);
    checkLocale(src, "es", entry.es, problems);
    if (entry.en?.description) grams[folder] = fiveGrams(entry.en.description);
    if (entry.es?.description) gramsEs[folder] = fiveGrams(entry.es.description);
  }

  const keys = Object.keys(grams);
  let maxEn = { a: "", b: "", j: 0 };
  let maxEs = { a: "", b: "", j: 0 };
  for (let i = 0; i < keys.length; i++)
    for (let k = i + 1; k < keys.length; k++) {
      const j = jaccard(grams[keys[i]], grams[keys[k]]);
      if (j > maxEn.j) maxEn = { a: keys[i], b: keys[k], j };
      if (j >= 0.2) problems.push({ club: `${keys[i]} ~ ${keys[k]}`, locale: "en", check: "5-gram overlap", detail: j.toFixed(3) });
      if (gramsEs[keys[i]] && gramsEs[keys[k]]) {
        const je = jaccard(gramsEs[keys[i]], gramsEs[keys[k]]);
        if (je > maxEs.j) maxEs = { a: keys[i], b: keys[k], j: je };
      }
    }

  // Ranked page copy
  const rankedProblems: string[] = [];
  if (!existsSync(RANKED_PATH)) rankedProblems.push("ranked-page-copy.json missing");
  else {
    const ranked = JSON.parse(readFileSync(RANKED_PATH, "utf8"));
    for (const loc of ["en", "es", "de"]) {
      const r = ranked[loc];
      const rp = (s: string) => rankedProblems.push(`${loc}: ${s}`);
      if (!r) { rp("missing"); continue; }
      if (!r.title || r.title.length > 60) rp(`title length ${r.title?.length}`);
      if (!r.metaDescription || r.metaDescription.length > 155) rp(`metaDescription length ${r.metaDescription?.length}`);
      if (!r.h1) rp("h1 missing");
      const iw = wordCount(r.intro ?? "");
      if (iw < 120 || iw > 180) rp(`intro words ${iw}`);
      const mw = wordCount(r.methodology?.body ?? "");
      if (!r.methodology?.heading || mw < 120 || mw > 200) rp(`methodology words ${mw}`);
      if (!Array.isArray(r.howToChoose) || r.howToChoose.length < 4 || r.howToChoose.length > 6) rp(`howToChoose count ${r.howToChoose?.length}`);
      if (!Array.isArray(r.faq) || r.faq.length !== 5) rp(`faq count ${r.faq?.length}`);
      const all = JSON.stringify(r);
      for (const f of FORBIDDEN) {
        const m = all.match(f.re);
        if (m) rp(`forbidden ${f.label}: "${m[0]}"`);
      }
    }
  }

  const clubCount = Object.keys(content).filter((k) => !SKIP.has(k)).length;
  const status = problems.length === 0 && rankedProblems.length === 0 ? "PASS" : "FAIL";
  lines.push("# Club content check", "");
  lines.push(`Generated by \`npx tsx scripts/check-club-content.ts\` on ${new Date().toISOString()}.`, "");
  lines.push(`- Status: **${status}**`);
  lines.push(`- Clubs in club-content.json: ${clubCount} (expected ${expected.length})`);
  lines.push(`- Source dir: ${SOURCE_DIR}${sourceAvailable ? "" : " (NOT AVAILABLE: source checks skipped)"}`);
  lines.push(`- Club problems: ${problems.length}`);
  lines.push(`- Ranked page problems: ${rankedProblems.length}`);
  lines.push(`- Max EN 5-gram Jaccard: ${maxEn.j.toFixed(3)} (${maxEn.a} ~ ${maxEn.b}); threshold 0.2`);
  lines.push(`- Max ES 5-gram Jaccard (informational): ${maxEs.j.toFixed(3)} (${maxEs.a} ~ ${maxEs.b})`, "");
  lines.push("Checks per club and locale: shortDescription and metaDescription <= 155 chars; description 150-230 words in 2-3 paragraphs; 3-4 FAQ items;");
  lines.push("club name in description and metaDescription; every number traceable to source metadata (review counts may be rounded down with +);");
  lines.push("no fee/price/euro/menu/deal/open-now/clock-time wording; no strain or brand names from the product lists (unless part of the club name).", "");
  if (problems.length) {
    lines.push("## Club problems", "", "| Club | Locale | Check | Detail |", "|---|---|---|---|");
    for (const p of problems) lines.push(`| ${p.club} | ${p.locale} | ${p.check} | ${p.detail.replace(/\|/g, "\\|")} |`);
    lines.push("");
  }
  if (rankedProblems.length) {
    lines.push("## Ranked page problems", "", ...rankedProblems.map((x) => `- ${x}`), "");
  }
  writeFileSync(REPORT_PATH, lines.join("\n") + "\n");
  console.log(lines.slice(0, 12).join("\n"));
  if (problems.length) console.log(problems.map((p) => `${p.club} [${p.locale}] ${p.check}: ${p.detail}`).join("\n"));
  if (rankedProblems.length) console.log(rankedProblems.join("\n"));
  process.exit(status === "PASS" ? 0 : 1);
}

main();
