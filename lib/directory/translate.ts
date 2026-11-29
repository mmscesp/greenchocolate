export type DirectoryTranslator = (key: string, vars?: Record<string, string | number>) => string;

/** Flat-dictionary translator with `{{var}}` interpolation (server components). */
export function createDirectoryTranslator(dictionary: Record<string, unknown>): DirectoryTranslator {
  return (key, vars) => {
    const value = dictionary[key];
    const template = typeof value === 'string' ? value : key;
    if (!vars) return template;
    return Object.entries(vars).reduce(
      (acc, [name, replacement]) => acc.replaceAll(`{{${name}}}`, String(replacement)),
      template
    );
  };
}

const INTL_LOCALE: Record<string, string> = { en: 'en-GB', es: 'es-ES', fr: 'fr-FR', de: 'de-DE' };

export function toIntlLocale(lang: string): string {
  return INTL_LOCALE[lang] ?? 'en-GB';
}

/** "Nov 2026" style date for "last checked" labels. */
export function formatCheckedDate(value: Date | string | null | undefined, lang: string): string | null {
  if (!value) return null;
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(toIntlLocale(lang), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Madrid' }).format(date);
}

export function formatRating(rating: number, lang: string): string {
  return new Intl.NumberFormat(toIntlLocale(lang), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(rating);
}

export function formatCount(count: number, lang: string): string {
  return new Intl.NumberFormat(toIntlLocale(lang)).format(count);
}
