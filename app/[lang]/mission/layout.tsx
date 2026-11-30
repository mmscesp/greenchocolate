import type { ReactNode } from 'react';
import DictionaryScope from '@/components/i18n/DictionaryScope';
import { ROUTE_DICTIONARY_PREFIXES } from '@/lib/client-dictionary';

/** FeaturedVault reads the route-scoped `landing` namespace. */
export default async function MissionLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return (
    <DictionaryScope lang={lang} prefixes={['landing.featured_vault', ...ROUTE_DICTIONARY_PREFIXES['mission']]}>
      {children}
    </DictionaryScope>
  );
}
