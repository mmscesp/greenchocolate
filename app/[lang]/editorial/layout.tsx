import type { ReactNode } from 'react';
import DictionaryScope from '@/components/i18n/DictionaryScope';
import { ROUTE_DICTIONARY_PREFIXES } from '@/lib/client-dictionary';

/** Editorial-concierge blocks (FAQ, roadmap, EligibilityFlow) read the route-scoped `landing` namespace. */
export default async function EditorialLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return (
    <DictionaryScope lang={lang} prefixes={['landing.eligibility', 'landing.editorial_faq', 'landing.community_roadmap', ...ROUTE_DICTIONARY_PREFIXES['editorial']]}>
      {children}
    </DictionaryScope>
  );
}
