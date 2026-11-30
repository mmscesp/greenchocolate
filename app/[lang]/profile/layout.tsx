import type { Metadata } from 'next';
import DictionaryScope from '@/components/i18n/DictionaryScope';
import { ROUTE_DICTIONARY_PREFIXES } from '@/lib/client-dictionary';
import { buildNoIndexMetadata } from '@/lib/seo';
import ProfileLayoutClient from './ProfileLayoutClient';

export const metadata: Metadata = buildNoIndexMetadata();

export default async function ProfileLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return (
    <DictionaryScope lang={lang} prefixes={ROUTE_DICTIONARY_PREFIXES.profile}>
      <ProfileLayoutClient>{children}</ProfileLayoutClient>
    </DictionaryScope>
  );
}
