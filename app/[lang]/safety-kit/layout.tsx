import type { ReactNode } from 'react';
import DictionaryScope from '@/components/i18n/DictionaryScope';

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
    <DictionaryScope lang={lang} prefixes={['landing.featured_vault', 'safety_kit']}>
      {children}
    </DictionaryScope>
  );
}
