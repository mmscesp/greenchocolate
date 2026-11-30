import type { ReactNode } from 'react';
import DictionaryScope from '@/components/i18n/DictionaryScope';
import { ROUTE_DICTIONARY_PREFIXES } from '@/lib/client-dictionary';

/** EditorialFAQ / FeaturedVault read the route-scoped `landing` namespace. */
export default async function ContactLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return (
    <DictionaryScope lang={lang} prefixes={['landing.editorial_faq', 'landing.featured_vault', ...ROUTE_DICTIONARY_PREFIXES['contact']]}>
      {children}
    </DictionaryScope>
  );
}
