import Image from 'next/image';
import Link from 'next/link';
import type { DirectoryTranslator } from '@/lib/directory/translate';
import { SCM_SCORE_MAX } from '@/lib/directory/scm-score';
import { sanitizePublicLocationText } from '@/lib/public-club-safety';
import { ArrowRight, TrophyIcon } from '@/lib/icons';

export interface RankedTeaserItem {
  rank: number;
  slug: string;
  name: string;
  neighborhood: string;
  score: number | null;
  image: string;
}

interface RankedTeaserProps {
  lang: string;
  rankedPageHref: string;
  items: RankedTeaserItem[];
  t: DirectoryTranslator;
}

/** "Top 10" strip linking into the ranked page (server component). */
export function RankedTeaser({ lang, rankedPageHref, items, t }: RankedTeaserProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-labelledby="ranked-teaser-heading"
      className="rounded-[1.75rem] border border-brand/25 bg-gradient-to-br from-brand/[0.1] via-white/[0.02] to-transparent p-5 sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-brand">
            <TrophyIcon className="mr-1.5 inline h-4 w-4 align-[-3px]" aria-hidden="true" />
            {t('directory.ranked.eyebrow')}
          </p>
          <h2 id="ranked-teaser-heading" className="mt-2 font-serif text-2xl font-bold text-white">
            {t('directory.ranked.teaser_title')}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-400">{t('directory.ranked.teaser_body')}</p>
        </div>
        <Link href={rankedPageHref} className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-brand hover:underline">
          {t('directory.ranked.teaser_cta')}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <ol className="-mx-5 mt-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-5">
        {items.map((item) => (
          <li key={item.slug} className="w-[70%] shrink-0 snap-start sm:w-auto">
            <Link
              href={`/${lang}/clubs/${item.slug}`}
              className="group flex h-full items-center gap-3 rounded-2xl border border-white/10 bg-bg-base/70 p-2.5 transition-colors hover:border-brand/40"
            >
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-bg-surface">
                <Image src={item.image} alt="" fill loading="lazy" sizes="56px" className="object-cover" />
                <span className="absolute left-1 top-1 rounded-full bg-bg-base/85 px-1.5 text-[10px] font-bold text-white">#{item.rank}</span>
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-white group-hover:text-brand">{item.name}</span>
                <span className="block truncate text-xs text-zinc-500">
                  {sanitizePublicLocationText(item.neighborhood) ?? 'Barcelona'}
                  {item.score !== null ? ` · ${item.score}/${SCM_SCORE_MAX}` : ''}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
