/**
 * Normalises a stored Instagram value (full URL, instagram.com/handle, @handle or bare handle)
 * into a public profile URL. Returns null for anything that is not a plausible Instagram profile.
 */
export function toInstagramProfileUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/([A-Za-z0-9._]{1,30})\/?(?:[?#].*)?$/i);
  if (urlMatch) return `https://www.instagram.com/${urlMatch[1]}/`;
  if (/instagram\.com/i.test(trimmed) || /^https?:\/\//i.test(trimmed)) return null;

  const handle = trimmed.replace(/^@/, '').replace(/\/+$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? `https://www.instagram.com/${handle}/` : null;
}

/** Reads `socialMedia.instagram` from the Club.socialMedia Json column. */
export function getInstagramUrlFromSocialMedia(socialMedia: unknown): string | null {
  if (!socialMedia || typeof socialMedia !== 'object' || Array.isArray(socialMedia)) return null;
  return toInstagramProfileUrl((socialMedia as Record<string, unknown>).instagram);
}
