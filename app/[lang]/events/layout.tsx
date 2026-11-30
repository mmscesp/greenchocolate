import type { ReactNode } from 'react';
import DictionaryScope from '@/components/i18n/DictionaryScope';
import { ROUTE_DICTIONARY_PREFIXES } from '@/lib/client-dictionary';

/** Client translations this section reads on top of the core dictionary (see lib/client-dictionary). */
export default async function EventsLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return (
    <DictionaryScope lang={lang} prefixes={ROUTE_DICTIONARY_PREFIXES['events']}>
      {children}
    </DictionaryScope>
  );
}
