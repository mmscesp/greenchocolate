import type { ReactNode } from 'react';
import DictionaryScope from '@/components/i18n/DictionaryScope';
import { ROUTE_DICTIONARY_PREFIXES } from '@/lib/client-dictionary';

/** SafetyKitFunnel and the page read the route-scoped `landing` / `safety_kit` namespaces. */
export default async function SafetyKitLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return (
    <DictionaryScope lang={lang} prefixes={['landing.featured_vault', 'safety_kit', ...ROUTE_DICTIONARY_PREFIXES['safety-kit']]}>
      {children}
    </DictionaryScope>
  );
}
