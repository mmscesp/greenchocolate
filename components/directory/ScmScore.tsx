import Link from 'next/link';
import { SCM_INDEX_SIZE, SCM_SCORE_CATEGORIES, SCM_SCORE_MAX, type ScmScoreBreakdown } from '@/lib/directory/scm-score';
import type { DirectoryTranslator } from '@/lib/directory/translate';
import { ArrowRight, TrophyIcon } from '@/lib/icons';
import { cn } from '@/lib/utils';

interface ScmScoreBarsProps {
  breakdown: ScmScoreBreakdown;
  t: DirectoryTranslator;
  variant?: 'full' | 'mini';
  className?: string;
}

/** Five category bars (Google /40, Reputation /25, Facilities /15, Community /10, Access /10). */
export function ScmScoreBars({ breakdown, t, variant = 'full', className }: ScmScoreBarsProps) {
  const mini = variant === 'mini';

  return (
    <dl className={cn(mini ? 'grid grid-cols-5 gap-1.5' : 'space-y-3', className)}>
      {SCM_SCORE_CATEGORIES.map(({ key, max }) => {
        const value = breakdown[key];
        const percent = Math.round((value / max) * 100);
        const label = t(`directory.score.category.${key}`);

        if (mini) {
          return (
            <div key={key} className="min-w-0" title={`${label}: ${value}/${max}`}>
              <dt className="truncate text-[9px] font-bold uppercase tracking-[0.08em] text-zinc-500">{label}</dt>
              <dd className="mt-1">
                <span className="block h-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
                </span>
                <span className="mt-1 block text-[10px] font-semibold tabular-nums text-zinc-300">
                  {value}/{max}
                </span>
              </dd>
            </div>
          );
        }

        return (
          <div key={key}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <dt className="text-zinc-300">{label}</dt>
              <dd className="font-semibold tabular-nums text-white">
                {value}
                <span className="text-zinc-500">/{max}</span>
              </dd>
            </div>
            <div
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"
              role="img"
              aria-label={`${label}: ${value}/${max}`}
            >
              <div className="h-full rounded-full bg-gradient-to-r from-brand/70 to-brand" style={{ width: `${percent}%` }} />
            </div>
          </div>
        );
      })}
    </dl>
  );
}

interface ScmScoreCardProps {
  rank: number;
  score: number;
  breakdown: ScmScoreBreakdown | null;
  cityName: string;
  rankedPageHref: string;
  t: DirectoryTranslator;
}

export function ScmScoreCard({ rank, score, breakdown, cityName, rankedPageHref, t }: ScmScoreCardProps) {
  return (
    <section
      aria-labelledby="scm-score-heading"
      className="rounded-[2rem] border border-brand/25 bg-gradient-to-br from-brand/[0.12] via-white/[0.03] to-transparent p-6 md:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-brand">
            <TrophyIcon className="mr-1.5 inline h-4 w-4 align-[-3px]" aria-hidden="true" />
            <span id="scm-score-heading">{t('directory.score.title')}</span>
          </p>
          <p className="mt-3 text-sm font-semibold text-white">
            {t('directory.score.rank_of', { rank, total: SCM_INDEX_SIZE, city: cityName })}
          </p>
        </div>
        <p className="shrink-0 text-right font-serif text-4xl font-bold leading-none text-white">
          {score}
          <span className="font-sans text-base font-semibold text-zinc-500">/{SCM_SCORE_MAX}</span>
        </p>
      </div>

      {breakdown ? <ScmScoreBars breakdown={breakdown} t={t} className="mt-6" /> : null}

      <div className="mt-6 flex flex-col gap-2 border-t border-white/10 pt-4 text-sm">
        <Link href={`${rankedPageHref}#methodology`} className="inline-flex items-center gap-2 font-semibold text-brand hover:underline">
          {t('directory.score.methodology_link')}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link href={rankedPageHref} className="inline-flex items-center gap-2 text-zinc-300 hover:text-white">
          {t('directory.score.ranked_link', { city: cityName })}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
