import { getDictionary } from '@/lib/dictionary';
import { buildCoreClientDictionary } from '@/lib/client-dictionary';
import { i18n, type Locale } from '@/lib/i18n-config';
import { LanguageProvider } from '@/hooks/useLanguage';
import { notFound } from 'next/navigation';
import { AuthProvider } from '@/components/auth/AuthProvider';
import MotionProvider from '@/components/MotionProvider';
import RouteTransition from '@/components/motion/RouteTransition';
import ScrollRestoration from '@/components/ScrollRestoration';
import Navbar from '@/components/layout/Navbar';
import ConditionalFooter from '@/components/layout/ConditionalFooter';
import PlatformBackground from '@/components/layout/PlatformBackground';
import LegalDisclaimerModal from '@/components/trust/LegalDisclaimerModal';
import PendingApplicationProcessor from '@/components/clubs/PendingApplicationProcessor';
import LanguageUpdater from '@/components/LanguageUpdater';
import CookieConsentManager from '@/components/consent/CookieConsentManager';
import type { FooterHubs } from '@/lib/directory/footer-hubs';

export async function generateStaticParams() {
  return i18n.locales.map((lang) => ({ lang }));
}

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps) {
  const { lang } = await params;
  if (!i18n.locales.includes(lang as Locale)) {
    notFound();
  }
  // Dynamic import: the hub read is server-only (Prisma); a static import would also load it in
  // the generateStaticParams worker, which crashes on `server-only`.
  const [dictionary, footerHubs] = await Promise.all([
    getDictionary(lang as Locale),
    import('@/lib/directory/footer-hubs').then(({ getFooterHubs }): Promise<FooterHubs> => getFooterHubs()),
  ]);

  return (
    // Only the client-side part of the dictionary is serialised into the page (lib/client-dictionary).
    <LanguageProvider locale={lang as Locale} dictionary={buildCoreClientDictionary(dictionary)}>
      <LanguageUpdater />
      <AuthProvider>
        <PendingApplicationProcessor />
        <MotionProvider>
          <ScrollRestoration />
          <div className="min-h-screen flex flex-col">
            {/* Fixed overlays first: they are the first thing a new visitor sees, so they must not wait
                for the whole page's HTML to stream in (they used to paint last on slow connections). */}
            <LegalDisclaimerModal />
            <CookieConsentManager />
            <Navbar />
            <PlatformBackground />
            <main className="flex-1">
              <RouteTransition>{children}</RouteTransition>
            </main>
            <ConditionalFooter hubs={footerHubs} />
          </div>
        </MotionProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
