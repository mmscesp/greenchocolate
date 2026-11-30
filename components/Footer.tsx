'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { useLanguage } from '@/hooks/useLanguage';
import { i18n, type Locale } from '@/lib/i18n-config';
import { Logo } from '@/components/ui/logo';
import { Instagram, Twitter, TikTok } from '@/lib/icons';
import CookieSettingsButton from '@/components/consent/CookieSettingsButton';

export default function Footer() {
  const { language, setLanguage, t } = useLanguage();
  const shouldReduceMotion = useReducedMotion();
  const withLocale = (path: string) => `/${language}${path}`;
  const columns: Array<{ title: string; links: Array<{ href: string; label: string }>; cookieSettings?: boolean }> = [
    {
      title: t('footer.new.columns.explore'),
      links: [
        { href: '/spain/barcelona/clubs', label: t('footer.new.explore.directory') },
        { href: '/spain/barcelona', label: t('footer.new.explore.barcelona') },
        { href: '/events', label: t('footer.new.explore.events') },
      ],
    },
    {
      title: t('footer.new.columns.learn'),
      links: [
        { href: '/editorial', label: t('footer.new.learn.all_guides') },
        { href: '/safety-kit', label: t('footer.new.learn.safety_kit') },
        { href: '/editorial/legal', label: t('footer.new.learn.legal_explainer') },
        { href: '/verification', label: t('footer.new.about.verification_standard') },
      ],
    },
    {
      title: t('footer.new.columns.about'),
      links: [
        { href: '/mission', label: t('footer.new.about.our_story') },
        { href: '/contact', label: t('footer.new.about.contact') },
        { href: '/privacy', label: t('footer.new.about.privacy_policy') },
        { href: '/terms', label: t('footer.new.about.terms_of_service') },
        { href: '/cookies', label: t('footer.new.about.cookie_policy') },
      ],
      cookieSettings: true,
    },
  ];

  return (
    <footer className="bg-bg-base text-white relative overflow-hidden border-t border-white/10">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-bg-surface/20 via-bg-base to-bg-base pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -bottom-24 right-[5%] h-[400px] w-[400px] rounded-full bg-gold/5 blur-[120px]" />
      </div>

      {/* [motion] */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
        whileInView={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 relative z-10"
      >
        {/* One link per destination: the old "Start here" column repeated Learn/Explore/About links. */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4 lg:gap-12">
          {/* Column 1: Brand */}
          <div className="col-span-2 lg:col-span-1">
            <div className="mb-6">
              <Logo href={withLocale('/')} size="md" showText={true} />
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed mb-5 font-medium">{t('footer.new.description')}</p>
            <p className="mb-5 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-[11px] leading-5 text-zinc-500">
              {t('footer.new.compliance')}
            </p>
            <div className="flex items-center gap-4">
              {/* [motion] */}
              <motion.a
                href="https://www.instagram.com/socialclubsmaps"
                target="_blank"
                rel="noreferrer"
                whileHover={shouldReduceMotion ? undefined : { rotate: 5, scale: 1.1 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-brand hover:border-brand/30 hover:bg-brand/5 transition-all duration-300"
                aria-label={t('footer.social.instagram_aria')}
              >
                <Instagram className="h-4 w-4" />
              </motion.a>
              {/* [motion] */}
              <motion.a
                href="https://x.com/socialclubsmaps"
                target="_blank"
                rel="noreferrer"
                whileHover={shouldReduceMotion ? undefined : { rotate: 5, scale: 1.1 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-brand hover:border-brand/30 hover:bg-brand/5 transition-all duration-300"
                aria-label={t('footer.social.twitter_aria')}
              >
                <Twitter className="h-4 w-4" />
              </motion.a>
              {/* [motion] */}
              <motion.a
                href="https://www.tiktok.com/@socialclubsmaps"
                target="_blank"
                rel="noreferrer"
                whileHover={shouldReduceMotion ? undefined : { rotate: 5, scale: 1.1 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-brand hover:border-brand/30 hover:bg-brand/5 transition-all duration-300"
                aria-label={t('footer.social.tiktok_aria')}
              >
                <TikTok className="h-4 w-4" />
              </motion.a>
            </div>
          </div>

          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-brand">{column.title}</h3>
              <ul className="space-y-1">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={withLocale(link.href)}
                      prefetch={false}
                      className="inline-flex min-h-[2.5rem] items-center text-sm text-zinc-400 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                {column.cookieSettings ? (
                  <li>
                    <CookieSettingsButton className="inline-flex min-h-[2.5rem] items-center text-sm text-zinc-400 transition-colors hover:text-white">
                      {t('footer.new.about.cookie_settings')}
                    </CookieSettingsButton>
                  </li>
                ) : null}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/5 mt-12 pt-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 text-center md:text-left">
              {t('footer.new.copyright_prefix')} {new Date().getFullYear()} {t('brand.name')}. {t('footer.new.copyright_body')}
            </p>
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest">
              {i18n.locales.map((loc, index) => (
                <div key={loc} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setLanguage(loc as Locale)}
                    className={`px-2 py-1 rounded transition-colors ${
                      language === loc 
                        ? "text-black bg-brand" 
                        : "text-zinc-500 hover:text-brand"
                    }`}
                  >
                    {loc.toUpperCase()}
                  </button>
                  {index < i18n.locales.length - 1 && <span className="text-zinc-800 mx-1">·</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </footer>
  );
}
