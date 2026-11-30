import type { ReactNode } from 'react';
import DictionaryScope from '@/components/i18n/DictionaryScope';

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
    <DictionaryScope lang={lang} prefixes={['landing.featured_vault']}>
      {children}
    </DictionaryScope>
  );
}
