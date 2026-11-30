import type { Metadata } from 'next';
import { buildNoIndexMetadata } from '@/lib/seo';
import DictionaryScope from '@/components/i18n/DictionaryScope';

export const metadata: Metadata = buildNoIndexMetadata();

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return (
    <DictionaryScope lang={lang} prefixes={['admin', 'club_panel']}>
      {children}
    </DictionaryScope>
  );
}
