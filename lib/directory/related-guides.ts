/**
 * Which editorial guides to surface next to the directory, by page context.
 *
 * Pure selection logic (no IO) so it can be unit-tested; the loader in
 * components/directory/RelatedGuides.tsx resolves the slugs against the article store.
 * `HOW_TO_JOIN` is the canonical guide page (/spain/barcelona/guides/how-to-join-a-cannabis-club),
 * not an editorial article, but it is shown as a card like the others.
 */

export const HOW_TO_JOIN = 'how-to-join' as const;

export type RelatedGuidesContext =
  | { kind: 'home' }
  | { kind: 'club' }
  | { kind: 'ranked' }
  | { kind: 'guide' }
  | { kind: 'hub'; hub: 'landmark' | 'area'; slug: string };

export const GUIDE_SLUGS = {
  firstVisit: 'first-time-barcelona-cannabis-club',
  scams: 'scams-red-flags',
  legal: 'is-weed-legal',
  laws: 'spain-cannabis-laws-tourists',
  mistakes: '5-mistakes-tourists-make',
  membershipRules: 'barcelona-membership-rules-2026',
  arriving: 'arriving-in-barcelona-cannabis-clubs',
  ranking: 'how-scm-ranks-cannabis-clubs',
  whatAreClubs: 'what-are-cannabis-social-clubs-spain',
} as const;

const G = GUIDE_SLUGS;

/** Hubs where visitors typically arrive (Aerobús, R2 Nord, Sants): the arrival guide is the most relevant read. */
const ARRIVAL_HUBS = new Set(['sants-station', 'placa-catalunya', 'placa-espanya', 'passeig-de-gracia']);
/** Old-town and tourist-heavy hubs, where street promoters are most common. */
const PROMOTER_HUBS = new Set([
  'las-ramblas',
  'barcelona-cathedral',
  'gothic-quarter',
  'el-raval',
  'el-born',
  'sant-pere',
  'ciutat-vella',
  'macba',
  'barceloneta',
]);

/**
 * Ordered candidates for a context, most useful first. The loader takes the first `limit` that
 * exist (and, outside English, that have a real translation), so the list is longer than needed.
 */
export function getRelatedGuideCandidates(context: RelatedGuidesContext): string[] {
  switch (context.kind) {
    case 'home':
      return [HOW_TO_JOIN, G.legal, G.firstVisit, G.scams, G.arriving, G.ranking, G.laws];
    case 'club':
      return [HOW_TO_JOIN, G.firstVisit, G.scams, G.legal, G.mistakes, G.laws];
    case 'ranked':
      return [G.ranking, G.firstVisit, HOW_TO_JOIN, G.scams, G.legal];
    case 'guide':
      return [G.firstVisit, G.membershipRules, G.scams, G.legal, G.mistakes];
    case 'hub': {
      const local: string[] = ARRIVAL_HUBS.has(context.slug)
        ? [G.arriving]
        : PROMOTER_HUBS.has(context.slug)
          ? [G.scams, G.mistakes]
          : [G.firstVisit];
      return dedupe([...local, HOW_TO_JOIN, G.firstVisit, G.scams, G.legal, G.laws]);
    }
    default:
      return [HOW_TO_JOIN, G.firstVisit, G.scams, G.legal];
  }
}

export interface GuideAvailability {
  slug: string;
  /** False when the locale would only show the English fallback (noindex). */
  translated: boolean;
}

/**
 * Picks up to `limit` slugs from the candidates that exist. Translated entries are preferred;
 * untranslated ones only fill the remaining slots so the rail never looks half-empty.
 */
export function pickRelatedGuides(candidates: string[], available: GuideAvailability[], limit: number): string[] {
  const bySlug = new Map(available.map((entry) => [entry.slug, entry]));
  const existing = dedupe(candidates).filter((slug) => bySlug.has(slug));
  const translated = existing.filter((slug) => bySlug.get(slug)?.translated);
  const fallback = existing.filter((slug) => !bySlug.get(slug)?.translated);
  const picked = [...translated.slice(0, limit), ...fallback].slice(0, limit);
  // Keep the candidate order (most useful first) rather than "translated first".
  return existing.filter((slug) => picked.includes(slug));
}

function dedupe(values: string[]): string[] {
  return Array.from(new Set(values));
}
