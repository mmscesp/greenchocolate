import { cache } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Footprints, Handshake, Landmark, Scale, ShieldAlert, type LucideIcon } from 'lucide-react';
import guideCopy from '@/data/guides/how-to-join-a-cannabis-club.json';
import { SectionHeader } from '@/components/home/HomeSections';
import { SectionHeading, ds } from '@/components/directory/ui';
import { getAllBlogArticles } from '@/lib/blog-content';
import { getDictionary } from '@/lib/dictionary';
import { howToJoinGuidePath } from '@/lib/directory/hubs';
import {
  HOW_TO_JOIN,
  getRelatedGuideCandidates,
  pickRelatedGuides,
  type RelatedGuidesContext,
} from '@/lib/directory/related-guides';
import { createDirectoryTranslator, type DirectoryTranslator } from '@/lib/directory/translate';
import { i18n, type Locale } from '@/lib/i18n-config';
import { cn } from '@/lib/utils';

type GuideKind = 'guide' | 'legal' | 'etiquette' | 'safety' | 'culture';

export interface RelatedGuideCard {
  slug: string;
  href: string;
  title: string;
  dek: string;
  readTime: number;
  kind: GuideKind;
}

const KIND_ICONS: Record<GuideKind, LucideIcon> = {
  guide: Footprints,
  legal: Scale,
  etiquette: Handshake,
  safety: ShieldAlert,
  culture: Landmark,
};

const CATEGORY_KIND: Record<string, GuideKind> = {
  Legal: 'legal',
  Etiquette: 'etiquette',
  'Harm Reduction': 'safety',
  Safety: 'safety',
  Culture: 'culture',
};

/** Reading meter: one tick per minute, capped, so length is visible at a glance. */
const METER_TICKS = 10;

type GuideCopy = (typeof guideCopy)['en'];

/** Rough reading time of the how-to-join guide page (220 wpm, like the article store). */
function estimateGuideMinutes(copy: GuideCopy): number {
  const text = [
    copy.answer,
    ...copy.steps.flatMap((step) => [step.title, step.body]),
    ...copy.bring,
    ...copy.routes.flatMap((route) => [route.route, route.how, route.best, route.watch]),
    ...copy.mistakes,
    ...copy.faq.flatMap((item) => [item.q, item.a]),
  ].join(' ');
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 220));
}

const loadArticles = cache((locale: Locale) => getAllBlogArticles(locale));

/** Resolves the context's guides into card data (server only). */
export async function getRelatedGuideCards(lang: Locale, context: RelatedGuidesContext, limit = 4): Promise<RelatedGuideCard[]> {
  const articles = await loadArticles(lang).catch(() => []);
  const bySlug = new Map(articles.map((article) => [article.slug, article]));
  const copy = (guideCopy as Record<string, GuideCopy>)[lang] ?? guideCopy.en;

  const available = [
    { slug: HOW_TO_JOIN, translated: true },
    ...articles.map((article) => ({ slug: article.slug, translated: article.localeState.shouldIndex })),
  ];
  const slugs = pickRelatedGuides(getRelatedGuideCandidates(context), available, limit);

  return slugs.flatMap((slug): RelatedGuideCard[] => {
    if (slug === HOW_TO_JOIN) {
      return [
        {
          slug,
          href: `/${lang}${howToJoinGuidePath()}`,
          title: copy.h1,
          dek: copy.subtitle,
          readTime: estimateGuideMinutes(copy),
          kind: 'guide',
        },
      ];
    }
    const article = bySlug.get(slug);
    if (!article) return [];
    return [
      {
        slug,
        href: `/${lang}/editorial/${article.slug}`,
        title: article.title,
        dek: article.excerpt,
        readTime: article.readTime,
        kind: CATEGORY_KIND[article.category] ?? 'culture',
      },
    ];
  });
}

function GuideCard({ card, t, headingLevel }: { card: RelatedGuideCard; t: DirectoryTranslator; headingLevel: 'h3' | 'h4' }) {
  const Icon = KIND_ICONS[card.kind];
  const Heading = headingLevel;
  const filled = Math.min(METER_TICKS, Math.max(1, card.readTime));
  return (
    <article className={cn('group relative flex h-full flex-col p-4', ds.cardInteractive, card.kind === 'guide' && 'border-brand/30 bg-brand/[0.05]')}>
      <span className="flex items-center gap-2.5">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand/25 bg-brand/[0.08] text-brand">
          <Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
        </span>
        <span className={ds.micro}>{t(`directory.guides.kind.${card.kind}`)}</span>
      </span>
      <Heading className="mt-3 line-clamp-2 font-serif text-[17px] font-bold leading-[1.3] text-white transition-colors group-hover:text-brand">
        <Link
          href={card.href}
          className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand"
        >
          {card.title}
        </Link>
      </Heading>
      <p className="mt-1.5 line-clamp-1 text-[13px] leading-5 text-zinc-400">{card.dek}</p>
      <span className="mt-auto flex items-center justify-between gap-3 pt-4">
        <span className="inline-flex items-center gap-1.5 text-[13px] tabular-nums text-zinc-300">
          <Clock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
          {t('directory.guides.read_time', { minutes: card.readTime })}
        </span>
        <span aria-hidden="true" className="flex items-center gap-[3px]">
          {Array.from({ length: METER_TICKS }, (_, index) => (
            <span key={index} className={cn('h-2.5 w-[3px] rounded-full', index < filled ? 'bg-brand/80' : 'bg-white/10')} />
          ))}
        </span>
      </span>
    </article>
  );
}

export interface RelatedGuidesProps {
  lang: string;
  context: RelatedGuidesContext;
  /** 2-4 cards. */
  limit?: number;
  /** "home" uses the homepage's large serif section header; "section" the directory H2. */
  variant?: 'home' | 'section';
  /** Cap the grid at 2 columns in narrow layouts (club pages). */
  maxColumns?: 2 | 4;
  className?: string;
}

/**
 * Compact rail of 2-4 guide cards (title, one-line dek, reading time, category) chosen for the page
 * context. Swipe rail on phones, grid from sm up. Async server component: renders nothing when no
 * guide resolves, so it is safe to drop into any directory page.
 */
export default async function RelatedGuides({ lang: rawLang, context, limit = 4, variant = 'section', maxColumns = 4, className }: RelatedGuidesProps) {
  const lang: Locale = (i18n.locales as readonly string[]).includes(rawLang) ? (rawLang as Locale) : 'en';
  const count = Math.min(4, Math.max(2, limit));
  const [cards, dictionary] = await Promise.all([getRelatedGuideCards(lang, context, count), getDictionary(lang)]);
  if (cards.length < 2) return null;
  const t = createDirectoryTranslator(dictionary as Record<string, unknown>);
  const headingId = `related-guides-${context.kind}`;
  const allLink = (
    <Link href={`/${lang}/editorial`} className={cn(ds.textLink, 'shrink-0')}>
      {t('directory.guides.all')}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );

  return (
    <section aria-labelledby={headingId} className={className}>
      {variant === 'home' ? (
        <div className="flex flex-wrap items-end justify-between gap-x-6">
          <SectionHeader id={headingId} title={t('directory.guides.title_home')} lead={t('directory.guides.lead_home')} />
          <span className="-mt-3 mb-5 sm:mb-8 sm:mt-0">{allLink}</span>
        </div>
      ) : (
        <SectionHeading id={headingId} action={allLink}>
          <span className="inline-flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-brand" aria-hidden="true" />
            {t('directory.guides.title')}
          </span>
        </SectionHeading>
      )}
      <ul
        className={cn(
          '-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden',
          'sm:grid-cols-2',
          maxColumns === 2 ? null : cards.length >= 4 ? 'lg:grid-cols-4' : cards.length === 3 ? 'lg:grid-cols-3' : null
        )}
      >
        {cards.map((card) => (
          <li key={card.slug} className="w-[78%] shrink-0 snap-start sm:w-auto">
            <GuideCard card={card} t={t} headingLevel="h3" />
          </li>
        ))}
      </ul>
    </section>
  );
}
