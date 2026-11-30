/**
 * Code-level logo overrides for profiles whose DB rows must not be modified (Club 311 is the
 * owner-maintained gold-standard profile). Everything else uses Club.logoUrl as stored.
 */
const STATIC_LOGOS: Record<string, string> = {
  'club-311-barcelona': '/images/clubs/club-311/logo-tile.webp',
};

export function resolveClubLogoUrl(slug: string | null | undefined, logoUrl: string | null | undefined): string | null {
  const stored = logoUrl?.trim();
  if (stored) return stored;
  return (slug && STATIC_LOGOS[slug]) || null;
}
