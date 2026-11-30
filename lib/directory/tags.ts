import type { Locale } from '@/lib/i18n-config';

/**
 * Controlled vocabulary for club vibe tags and amenities (stored in Club.vibeTags / Club.amenities).
 * Keys are stable identifiers; labels are short chip text. `icon` is a lucide-react icon name.
 * Unknown keys (legacy free-text values) are ignored by `resolveClubTags`.
 */
export type TagKind = 'vibe' | 'amenity';

export interface TagDefinition {
  key: string;
  kind: TagKind;
  icon: string;
  label: Record<Locale, string>;
}

const t = (en: string, es: string, de: string, fr: string): Record<Locale, string> => ({ en, es, de, fr });

export const VIBE_TAGS: readonly TagDefinition[] = [
  { key: 'chill', kind: 'vibe', icon: 'Sofa', label: t('Chill', 'Tranquilo', 'Entspannt', 'Détente') },
  { key: 'social', kind: 'vibe', icon: 'Users', label: t('Social', 'Social', 'Gesellig', 'Convivial') },
  { key: 'upscale', kind: 'vibe', icon: 'Gem', label: t('Upscale', 'Exclusivo', 'Gehoben', 'Haut de gamme') },
  { key: 'design_led', kind: 'vibe', icon: 'Palette', label: t('Design-led', 'De diseño', 'Designorientiert', 'Design') },
  { key: 'party', kind: 'vibe', icon: 'PartyPopper', label: t('Party', 'Fiesta', 'Party', 'Festif') },
  { key: 'artsy', kind: 'vibe', icon: 'Brush', label: t('Artsy', 'Artístico', 'Künstlerisch', 'Artistique') },
  { key: 'local', kind: 'vibe', icon: 'MapPin', label: t('Local crowd', 'Ambiente local', 'Lokales Publikum', 'Ambiance locale') },
  { key: 'tourist_friendly', kind: 'vibe', icon: 'Globe', label: t('Visitor-friendly', 'Para visitantes', 'Besucherfreundlich', 'Accueille les visiteurs') },
  { key: 'quiet', kind: 'vibe', icon: 'Moon', label: t('Quiet', 'Silencioso', 'Ruhig', 'Calme') },
  { key: 'community', kind: 'vibe', icon: 'HeartHandshake', label: t('Community', 'Comunidad', 'Community', 'Communauté') },
  { key: 'sports', kind: 'vibe', icon: 'Trophy', label: t('Sports', 'Deportes', 'Sport', 'Sport') },
  { key: 'gaming', kind: 'vibe', icon: 'Gamepad2', label: t('Gaming', 'Gaming', 'Gaming', 'Jeux vidéo') },
  { key: 'music', kind: 'vibe', icon: 'Music', label: t('Music', 'Música', 'Musik', 'Musique') },
];

export const AMENITY_TAGS: readonly TagDefinition[] = [
  { key: 'wifi', kind: 'amenity', icon: 'Wifi', label: t('Wi-Fi', 'Wi-Fi', 'WLAN', 'Wi-Fi') },
  { key: 'games', kind: 'amenity', icon: 'Dices', label: t('Board games', 'Juegos de mesa', 'Brettspiele', 'Jeux de société') },
  { key: 'pool_table', kind: 'amenity', icon: 'CircleDot', label: t('Pool table', 'Billar', 'Billardtisch', 'Billard') },
  { key: 'video_games', kind: 'amenity', icon: 'Gamepad2', label: t('Video games', 'Videojuegos', 'Videospiele', 'Jeux vidéo') },
  { key: 'terrace', kind: 'amenity', icon: 'Sun', label: t('Terrace', 'Terraza', 'Terrasse', 'Terrasse') },
  { key: 'lounge_seating', kind: 'amenity', icon: 'Sofa', label: t('Lounge seating', 'Zona lounge', 'Lounge', 'Coin salon') },
  { key: 'events', kind: 'amenity', icon: 'CalendarDays', label: t('Events', 'Eventos', 'Events', 'Événements') },
  { key: 'live_music_dj', kind: 'amenity', icon: 'Disc3', label: t('DJs & live music', 'DJs y música en vivo', 'DJs & Livemusik', 'DJ & live') },
  { key: 'food', kind: 'amenity', icon: 'UtensilsCrossed', label: t('Food', 'Comida', 'Essen', 'Restauration') },
  { key: 'coffee_drinks', kind: 'amenity', icon: 'Coffee', label: t('Coffee & drinks', 'Café y bebidas', 'Kaffee & Getränke', 'Café & boissons') },
  { key: 'dab_bar', kind: 'amenity', icon: 'Flame', label: t('Dab bar', 'Dab bar', 'Dab-Bar', 'Dab bar') },
  { key: 'workspace', kind: 'amenity', icon: 'Laptop', label: t('Work-friendly', 'Para trabajar', 'Arbeitsplätze', 'Espace de travail') },
  { key: 'sports_tv', kind: 'amenity', icon: 'Tv', label: t('Sports on TV', 'Deportes en TV', 'Sport im TV', 'Sport à la TV') },
  { key: 'art_gallery', kind: 'amenity', icon: 'Frame', label: t('Art gallery', 'Galería de arte', 'Kunstgalerie', "Galerie d'art") },
  { key: 'accessible', kind: 'amenity', icon: 'Accessibility', label: t('Step-free access', 'Accesible', 'Barrierefrei', 'Accessible') },
  { key: 'air_conditioning', kind: 'amenity', icon: 'AirVent', label: t('Air conditioning', 'Aire acondicionado', 'Klimaanlage', 'Climatisation') },
];

const BY_KEY = new Map<string, TagDefinition>([...VIBE_TAGS, ...AMENITY_TAGS].map((tag) => [`${tag.kind}:${tag.key}`, tag]));

export interface ResolvedTag {
  key: string;
  kind: TagKind;
  icon: string;
  label: string;
}

/** Maps stored keys to localized chips, dropping unknown keys. Vibes first, then amenities. */
export function resolveClubTags(
  input: { vibeTags?: readonly string[] | null; amenities?: readonly string[] | null },
  locale: Locale,
  limit?: number
): ResolvedTag[] {
  const out: ResolvedTag[] = [];
  const push = (kind: TagKind, keys: readonly string[] | null | undefined) => {
    for (const key of keys ?? []) {
      const def = BY_KEY.get(`${kind}:${key}`);
      if (def && !out.some((tag) => tag.kind === kind && tag.key === key)) {
        out.push({ key, kind, icon: def.icon, label: def.label[locale] ?? def.label.en });
      }
    }
  };
  push('vibe', input.vibeTags);
  push('amenity', input.amenities);
  return typeof limit === 'number' ? out.slice(0, limit) : out;
}
