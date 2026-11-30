/**
 * Card taglines must not carry a rank ("Ranked #7 of 50 in SCM's 2026 index.", "Puesto 7 en el índice…"):
 * ranks move, and the card already shows the live rank. Drops such a trailing sentence.
 */
const RANK_SENTENCE = /\s*(?:Ranked|Puesto|Platz|Rang|Class[ée]e?)\s*(?:#|n\.?\s*º\s*)?\d+[^.]*\.?\s*$/i;

export function cleanCardTagline(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const cleaned = trimmed.replace(RANK_SENTENCE, '').trim();
  return cleaned || trimmed;
}
