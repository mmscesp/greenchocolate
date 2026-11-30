import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { buildNoIndexMetadata } from '@/lib/seo';
import DictionaryScope from '@/components/i18n/DictionaryScope';

export const metadata: Metadata = buildNoIndexMetadata();

interface ClubPanelLayoutProps {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}

export default async function ClubPanelLayout({ children, params }: ClubPanelLayoutProps) {
  const { lang } = await params;
  return (
    <DictionaryScope lang={lang} prefixes={['club_panel', 'club_dashboard', 'admin']}>
      {children}
    </DictionaryScope>
  );
}
