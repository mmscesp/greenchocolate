import type { ReactNode } from 'react';
import { DictionaryExtension } from '@/hooks/useLanguage';
import { pickDictionaryPrefixes } from '@/lib/client-dictionary';
import { getDictionary } from '@/lib/dictionary';
import { i18n, isLocale } from '@/lib/i18n-config';

/**
 * Server component: makes route-scoped dictionary entries (see lib/client-dictionary) available to
 * the client components below it, without shipping them on every other page. `prefixes` are
 * namespaces ('admin') or narrower key prefixes ('landing.eligibility').
 */
export default async function DictionaryScope({
  lang,
  prefixes,
  children,
}: {
  lang: string;
  prefixes: readonly string[];
  children: ReactNode;
}) {
  const dictionary = await getDictionary(isLocale(lang) ? lang : i18n.defaultLocale);
  return <DictionaryExtension entries={pickDictionaryPrefixes(dictionary, prefixes)}>{children}</DictionaryExtension>;
}
