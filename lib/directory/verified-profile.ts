import type { NearestMetro } from '@/lib/directory/directory-data';

/**
 * Read-only presentation data for SCM Verified profiles (Club 311 is the owner-maintained gold-standard
 * profile whose DB row must not be modified). Nothing here writes to the database.
 */

/** The four pillars of the public SCM Verification Standard (/verification), in display order. */
export const VERIFICATION_CHECK_KEYS = ['registry', 'rules', 'premises', 'onboarding'] as const;
export type VerificationCheckKey = (typeof VERIFICATION_CHECK_KEYS)[number];

/**
 * Legacy free-text vibe/amenity labels (pre-controlled-vocabulary rows such as Club 311) mapped to
 * lib/directory/tags.ts keys. Labels that would advertise deals/discounts are intentionally absent.
 */
const LEGACY_VIBE_ALIASES: Record<string, string[]> = {
  'community-focused': ['community'],
  'premium interior': ['upscale'],
  'tourist-friendly': ['tourist_friendly'],
  'social & chill': ['social', 'chill'],
};

const LEGACY_AMENITY_ALIASES: Record<string, string[]> = {
  'premium interior lounge': ['lounge_seating'],
  'private lounge areas': ['lounge_seating'],
  'remote work & creative zone': ['workspace'],
  'member events': ['events'],
  'munchies & drinks': ['coffee_drinks'],
  'vegan menu options': ['food'],
};

function mapLegacy(values: readonly string[] | null | undefined, aliases: Record<string, string[]>): string[] {
  const out: string[] = [];
  for (const raw of values ?? []) {
    const normalized = raw.trim().toLowerCase();
    // Already a controlled-vocabulary key: keep as is (resolveClubTags drops unknown keys).
    const keys = aliases[normalized] ?? [normalized];
    for (const key of keys) if (!out.includes(key)) out.push(key);
  }
  return out;
}

/** Normalizes stored vibe/amenity values (keys or legacy labels) to tag keys for resolveClubTags. */
export function normalizeVerifiedTags(input: { vibeTags?: readonly string[] | null; amenities?: readonly string[] | null }): {
  vibeTags: string[];
  amenities: string[];
} {
  return {
    vibeTags: mapLegacy(input.vibeTags, LEGACY_VIBE_ALIASES),
    amenities: mapLegacy(input.amenities, LEGACY_AMENITY_ALIASES),
  };
}

interface VerifiedProfileStatic {
  /** Nearest metro when dataProvenance has none. */
  nearestMetro?: NearestMetro;
  /** Owner-provided WhatsApp contact (kept from the previous verified layout). */
  whatsappUrl?: string;
  /** Extra tag keys documented in the profile copy (recurring DJ / gaming nights). */
  extraAmenities?: string[];
  extraVibes?: string[];
}

const VERIFIED_PROFILE_STATIC: Record<string, VerifiedProfileStatic> = {
  'club-311-barcelona': {
    nearestMetro: { station: 'Sagrada Família', lines: ['L2', 'L5'] },
    whatsappUrl: 'https://wa.me/34602618664',
    extraAmenities: ['live_music_dj'],
    extraVibes: ['gaming'],
  },
};

export function getVerifiedProfileStatic(slug: string): VerifiedProfileStatic {
  return VERIFIED_PROFILE_STATIC[slug] ?? {};
}
