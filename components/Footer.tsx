'use client';

import { useId, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/hooks/useLanguage';
import { i18n, type Locale } from '@/lib/i18n-config';
import { Logo } from '@/components/ui/logo';
import { ChevronDown, Instagram, TikTok, Twitter } from '@/lib/icons';
import CookieSettingsButton from '@/components/consent/CookieSettingsButton';
import { cn } from '@/lib/utils';
import { BCN_DISTRICTS_LITE } from '@/lib/geo/barcelona-districts-lite';
import { CANONICAL_DIRECTORY_PATH } from '@/lib/seo-policy';
import { BARCELONA_RANKED_PAGE_PATH } from '@/lib/seo/club-indexing';
import { howToJoinGuidePath, landmarkHubIndexPath } from '@/lib/directory/hubs';
import type { FooterHubLink, FooterHubs } from '@/lib/directory/footer-hubs';

/**
 * Site-wide footer.
 *
 * - Brand + one-line promise + the trust line, then three link groups: Explore Barcelona (directory,
 *   ranking, how-to-join, and the busiest landmark / neighbourhood hubs: internal links for SEO),
 *   Learn, About. Every destination appears once.
 * - Signature: a hairline Barcelona district outline (Open Data BCN). Each hub chip has a dot on it;
 *   hovering or focusing a chip lights its dot, so the links read as places, not a link wall.
 * - Mobile: groups collapse into disclosure rows. Links stay in the HTML (hidden, not unmounted).
 * - `hubs` comes from the locale layout (cached server read); without it the hub chips are omitted.
 */

const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
  fr: 'Français',
};

const SOCIAL_LINKS = [
  { href: 'https://www.instagram.com/socialclubsmaps', Icon: Instagram, ariaKey: 'footer.social.instagram_aria' },
  { href: 'https://x.com/socialclubsmaps', Icon: Twitter, ariaKey: 'footer.social.twitter_aria' },
  { href: 'https://www.tiktok.com/@socialclubsmaps', Icon: TikTok, ariaKey: 'footer.social.tiktok_aria' },
] as const;

const MAP_SYMBOL_ID = 'scm-footer-bcn';

/** District geometry, defined once and drawn with <use> wherever the map appears. */
function MapSymbol() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none absolute h-0 w-0 overflow-hidden">
      <defs>
        <symbol id={MAP_SYMBOL_ID} viewBox="0 0 1000 1038">
          {BCN_DISTRICTS_LITE.map((district) => (
            <path key={district.code} d={district.d} />
          ))}
        </symbol>
      </defs>
    </svg>
  );
}

function DistrictMap({
  dots,
  activeSlug,
  className,
}: {
  dots: Array<FooterHubLink & { label: string }>;
  activeSlug: string | null;
  className?: string;
}) {
  const active = dots.find((dot) => dot.slug === activeSlug && dot.dot);
  return (
    <svg viewBox="0 0 1000 1038" aria-hidden="true" focusable="false" className={className}>
      <use
        href={`#${MAP_SYMBOL_ID}`}
        width="1000"
        height="1038"
        fill="hsl(var(--brand) / 0.035)"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      {dots.map((hub) =>
        hub.dot ? (
          <circle
            key={hub.slug}
            cx={hub.dot.x}
            cy={hub.dot.y}
            r={hub.slug === activeSlug ? 18 : 11}
            className={cn(
              'transition-[r,fill,opacity] duration-200 ease-out motion-reduce:transition-none',
              hub.slug === activeSlug ? 'fill-brand' : activeSlug ? 'fill-brand/25' : 'fill-brand/60'
            )}
          />
        ) : null
      )}
      {active?.dot ? (
        <g className="pointer-events-none">
          <circle cx={active.dot.x} cy={active.dot.y} r={34} fill="none" stroke="hsl(var(--brand))" strokeOpacity={0.45} strokeWidth={2.5} />
          <text
            x={active.dot.x > 640 ? active.dot.x - 46 : active.dot.x + 46}
            y={active.dot.y + 12}
            textAnchor={active.dot.x > 640 ? 'end' : 'start'}
            className="fill-white font-sans text-[38px] font-semibold"
            paintOrder="stroke"
            stroke="hsl(var(--bg-base))"
            strokeWidth={10}
          >
            {active.label}
          </text>
        </g>
      ) : null}
    </svg>
  );
}

/** Heading + links. Below lg it is a disclosure row; from lg up it is always open. */
function FooterGroup({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <section className={cn('border-b border-white/[0.08] lg:border-0', className)}>
      <h2 className="font-serif text-[1.0625rem] font-semibold tracking-[-0.01em] text-white lg:mb-4 lg:text-[1.125rem]">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-[3.25rem] w-full items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/70 lg:hidden"
        >
          {title}
          <ChevronDown
            aria-hidden="true"
            className={cn('h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-180')}
          />
        </button>
        <span className="hidden lg:block">{title}</span>
      </h2>
      <div id={panelId} className={cn('pb-5 lg:block lg:pb-0', open ? 'block' : 'hidden')}>
        {children}
      </div>
    </section>
  );
}

const linkClass =
  'inline-flex min-h-[2.5rem] items-center text-[0.9375rem] text-zinc-400 transition-colors hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:underline lg:min-h-[2.25rem] lg:text-sm';

export default function Footer({ hubs }: { hubs?: FooterHubs }) {
  const { language, setLanguage, t } = useLanguage();
  const [activeHub, setActiveHub] = useState<string | null>(null);
  const locale = (i18n.locales as readonly string[]).includes(language) ? (language as Locale) : i18n.defaultLocale;
  const withLocale = (path: string) => `/${locale}${path}`;

  const landmarks = (hubs?.landmarks ?? []).map((hub) => ({ ...hub, label: hub.names[locale] ?? hub.names.en }));
  const areas = (hubs?.areas ?? []).map((hub) => ({ ...hub, label: hub.names[locale] ?? hub.names.en }));
  const mapDots = [...landmarks, ...areas];

  const exploreLinks = [
    { href: CANONICAL_DIRECTORY_PATH, label: t('footer.v2.directory') },
    { href: BARCELONA_RANKED_PAGE_PATH, label: t('footer.v2.ranked') },
    { href: howToJoinGuidePath(), label: t('footer.v2.how_to_join') },
  ];
  const learnLinks = [
    { href: '/editorial', label: t('footer.new.learn.all_guides') },
    { href: '/safety-kit', label: t('footer.new.learn.safety_kit') },
    { href: '/editorial/legal', label: t('footer.new.learn.legal_explainer') },
    { href: '/verification', label: t('footer.new.about.verification_standard') },
  ];
  const aboutLinks = [
    { href: '/mission', label: t('footer.new.about.our_story') },
    { href: '/contact', label: t('footer.new.about.contact') },
    { href: '/privacy', label: t('footer.new.about.privacy_policy') },
    { href: '/terms', label: t('footer.new.about.terms_of_service') },
    { href: '/cookies', label: t('footer.new.about.cookie_policy') },
  ];

  const hubChip = (hub: (typeof mapDots)[number]) => (
    <li key={hub.slug}>
      <Link
        href={withLocale(hub.path)}
        prefetch={false}
        onMouseEnter={() => setActiveHub(hub.slug)}
        onMouseLeave={() => setActiveHub((current) => (current === hub.slug ? null : current))}
        onFocus={() => setActiveHub(hub.slug)}
        onBlur={() => setActiveHub((current) => (current === hub.slug ? null : current))}
        className="group inline-flex min-h-[2.5rem] items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.025] py-1.5 pl-3.5 pr-2 text-[0.8125rem] text-zinc-300 transition-colors hover:border-brand/40 hover:bg-brand/[0.07] hover:text-white focus-visible:border-brand/60 focus-visible:text-white focus-visible:outline-none"
      >
        <span>{hub.label}</span>
        <span className="min-w-[1.5rem] rounded-full bg-white/[0.06] px-1.5 py-0.5 text-center text-[0.6875rem] font-semibold tabular-nums text-zinc-400 transition-colors group-hover:bg-brand/20 group-hover:text-brand group-focus-visible:text-brand">
          {hub.count}
        </span>
      </Link>
    </li>
  );

  return (
    <footer className="relative overflow-hidden border-t border-white/[0.08] bg-bg-base text-white">
      <MapSymbol />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[22rem] bg-[radial-gradient(60%_100%_at_85%_0%,hsl(var(--brand)/0.10),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 md:pt-16 lg:px-8 lg:pb-10 lg:pt-20">
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-10">
          {/* Brand, promise, trust */}
          <div className="lg:col-span-4">
            <div className="flex items-start justify-between gap-6">
              <Logo href={withLocale('/')} size="md" showText={true} />
              <DistrictMap dots={mapDots} activeSlug={activeHub} className="-mt-2 h-auto w-[5.5rem] shrink-0 opacity-80 lg:hidden" />
            </div>
            <p className="mt-6 max-w-[22ch] font-serif text-[1.75rem] font-bold leading-[1.08] tracking-[-0.02em] text-white [text-wrap:balance] sm:text-[2rem] lg:text-[2.25rem]">
              {t('footer.v2.promise')}
            </p>
            <p className="mt-5 max-w-[36ch] text-sm leading-6 text-zinc-300">{t('footer.new.copyright_body')}</p>
            <p className="mt-3 max-w-[44ch] text-xs leading-5 text-zinc-500">{t('footer.new.compliance')}</p>
            <ul className="mt-6 flex items-center gap-2" aria-label={t('footer.v2.follow')}>
              {SOCIAL_LINKS.map(({ href, Icon, ariaKey }) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t(ariaKey)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition-colors hover:border-brand/40 hover:text-brand focus-visible:border-brand focus-visible:text-brand focus-visible:outline-none"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Link groups */}
          <div className="border-t border-white/[0.08] lg:col-span-8 lg:border-0">
            <div className="lg:grid lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-12">
              <FooterGroup title={t('footer.v2.explore_title')} className="lg:col-span-2">
                <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_13rem] lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_15rem]">
                  <div>
                    <ul className="flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-8">
                      {exploreLinks.map((link) => (
                        <li key={link.href}>
                          <Link href={withLocale(link.href)} prefetch={false} className={cn(linkClass, 'font-medium text-zinc-200')}>
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>

                    {landmarks.length > 0 ? (
                      <div className="mt-5">
                        <h3 className="mb-2.5 text-[0.8125rem] font-medium text-zinc-500">
                          <Link href={withLocale(landmarkHubIndexPath())} prefetch={false} className="transition-colors hover:text-white">
                            {t('footer.v2.near_title')}
                          </Link>
                        </h3>
                        <ul className="flex flex-wrap gap-2">{landmarks.map(hubChip)}</ul>
                      </div>
                    ) : null}

                    {areas.length > 0 ? (
                      <div className="mt-5">
                        <h3 className="mb-2.5 text-[0.8125rem] font-medium text-zinc-500">{t('footer.v2.areas_title')}</h3>
                        <ul className="flex flex-wrap gap-2">{areas.map(hubChip)}</ul>
                      </div>
                    ) : null}
                  </div>

                  <DistrictMap dots={mapDots} activeSlug={activeHub} className="hidden h-auto w-full self-center lg:block" />
                </div>
              </FooterGroup>

              <FooterGroup title={t('footer.new.columns.learn')}>
                <ul className="grid sm:grid-cols-2 lg:grid-cols-1">
                  {learnLinks.map((link) => (
                    <li key={link.href}>
                      <Link href={withLocale(link.href)} prefetch={false} className={linkClass}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </FooterGroup>

              <FooterGroup title={t('footer.new.columns.about')}>
                <ul className="grid sm:grid-cols-2">
                  {aboutLinks.map((link) => (
                    <li key={link.href}>
                      <Link href={withLocale(link.href)} prefetch={false} className={linkClass}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <CookieSettingsButton className={linkClass}>{t('footer.new.about.cookie_settings')}</CookieSettingsButton>
                  </li>
                </ul>
              </FooterGroup>
            </div>
          </div>
        </div>

        {/* Bottom bar: language + copyright */}
        <div className="mt-8 flex flex-col gap-5 border-white/[0.08] lg:mt-16 lg:border-t lg:pt-6 lg:flex-row-reverse lg:items-center lg:justify-between">
          <div role="group" aria-label={t('footer.v2.language')} className="grid grid-cols-4 rounded-full border border-white/10 p-1 lg:inline-grid">
            {i18n.locales.map((loc) => (
              <button
                key={loc}
                type="button"
                lang={loc}
                aria-pressed={locale === loc}
                onClick={() => setLanguage(loc as Locale)}
                className={cn(
                  'min-h-[2.5rem] rounded-full px-3 text-[0.8125rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/70 lg:min-h-[2.25rem] lg:px-4',
                  locale === loc ? 'bg-brand text-bg-base' : 'text-zinc-400 hover:text-white'
                )}
              >
                {LOCALE_NAMES[loc as Locale]}
              </button>
            ))}
          </div>
          <p className="text-xs text-zinc-500">
            {t('footer.new.copyright_prefix')} {new Date().getFullYear()} {t('brand.name')}
          </p>
        </div>
      </div>
    </footer>
  );
}
