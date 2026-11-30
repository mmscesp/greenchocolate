import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CalendarCheck, Footprints, IdCard, Landmark, MapPin, ShieldAlert, TrainFront, Trophy } from 'lucide-react';
import type { DirectoryMapPin } from '@/components/directory/DirectoryMap';
import { FaqSection } from '@/components/directory/FaqSection';
import { HubExplorer } from '@/components/directory/HubExplorer';
import { Disclosure, PageHeader, SectionHeading, ds } from '@/components/directory/ui';
import type { FaqItem } from '@/lib/directory/scm-score';
import type { ResolvedTag } from '@/lib/directory/tags';
import type { DirectoryTranslator } from '@/lib/directory/translate';
import { cn } from '@/lib/utils';

/**
 * Shared server-rendered anatomy for landmark hubs (/near/{landmark}) and neighbourhood hubs
 * (/clubs/{area}): short answer + chips above the fold, map + club cards, then tips, FAQ and
 * a collapsed "about" block lower down (crawlable, never above the fold).
 */

export interface HubCardItem {
  id: string;
  href: string;
  name: string;
  logoUrl: string | null;
  rank: number | null;
  score: number | null;
  verifiedPick: boolean;
  tagline: string | null;
  tags: ResolvedTag[];
  rating: string | null;
  reviewCount: string | null;
  ratingLabel: string | null;
  /** Landmark hubs: "≈ 5 min walk" + "330 m". */
  walkLabel: string | null;
  distanceLabel: string | null;
  /** Neighbourhood hubs: nearest metro from the club profile. */
  metro: { station: string; lines: string[] } | null;
  instagramUrl: string | null;
}

export interface HubLinkItem {
  href: string;
  label: string;
  meta?: string;
}

export interface HubChip {
  icon: 'count' | 'landmark' | 'checked';
  label: string;
}

export interface HubPageProps {
  t: DirectoryTranslator;
  breadcrumbs: Array<{ name: string; href?: string }>;
  eyebrow: string;
  h1: string;
  answer: string;
  chips: HubChip[];
  listHeading: string;
  cards: HubCardItem[];
  mapPins: DirectoryMapPin[];
  landmark?: { lat: number; lng: number; label: string } | null;
  metroStops: Array<{ station: string; lines: string[]; count: number }>;
  tips: string[];
  faq: FaqItem[];
  aboutText: string;
  guide: HubLinkItem;
  related: { landmarks: HubLinkItem[]; areas: HubLinkItem[]; more: HubLinkItem[] };
  /** Related editorial guides (a <RelatedGuides /> server component), shown after the FAQ. */
  guides?: ReactNode;
}

const CHIP_ICONS = { count: Trophy, landmark: Landmark, checked: CalendarCheck } as const;
const TIP_ICONS = [IdCard, ShieldAlert, MapPin, Footprints];

export function HubLinkChips({ items, className }: { items: HubLinkItem[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <ul className={cn('flex flex-wrap gap-2', className)}>
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className={cn(ds.chip, ds.chipIdle, 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand')}
          >
            {item.label}
            {item.meta ? <span className="text-xs tabular-nums text-zinc-400">{item.meta}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function HubPage({
  t,
  breadcrumbs,
  h1,
  answer,
  chips,
  listHeading,
  cards,
  mapPins,
  landmark = null,
  metroStops,
  tips,
  faq,
  aboutText,
  guide,
  related,
  guides = null,
}: HubPageProps) {
  // The guide already has its own button under the list.
  const moreLinks = related.more.filter((item) => item.href !== guide.href);
  return (
    <main className="min-h-screen bg-bg-base pb-20 text-white">
      {/* Compact header: H1, the one-line answer, one quiet meta line */}
      <PageHeader
        breadcrumbs={breadcrumbs}
        title={h1}
        lead={answer}
        containerClassName="mx-auto w-full max-w-7xl px-4 pb-6 pt-24 sm:px-6 sm:pb-8 sm:pt-28 lg:px-8"
        meta={
          chips.length > 0
            ? chips.map((chip) => {
                const Icon = CHIP_ICONS[chip.icon];
                return (
                  <span key={chip.label} className={cn('inline-flex items-center gap-1.5', chip.icon === 'count' && 'font-semibold text-zinc-200')}>
                    <Icon className={cn('h-4 w-4 shrink-0', chip.icon === 'count' ? 'text-brand' : 'text-zinc-500')} aria-hidden="true" />
                    {chip.label}
                  </span>
                );
              })
            : null
        }
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <HubExplorer
          cards={cards}
          mapPins={mapPins}
          landmark={landmark}
          labels={{
            listHeading,
            mapTitle: t('seo.hub.map_title'),
            verified: t('directory.card.verified'),
            scoreAria: t('directory.card.score_aria'),
          }}
          footer={
            <Link href={guide.href} className={cn(ds.btnPrimary, 'mt-4 w-full sm:w-auto')}>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              {guide.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        <div className="mt-16 max-w-3xl space-y-12">
          {/* Getting there / tips */}
          <section aria-labelledby="hub-tips-heading">
            <SectionHeading id="hub-tips-heading">{t('seo.hub.tips_heading')}</SectionHeading>
            <div className={cn(ds.card, 'p-4 sm:p-5')}>
              {metroStops.length > 0 ? (
                <div className="mb-5">
                  <h3 className="text-[13px] font-semibold text-zinc-400">{t('seo.hub.tips_metro')}</h3>
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {metroStops.map((stop) => (
                      <li
                        key={stop.station}
                        className="inline-flex h-10 items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.03] px-3.5 text-sm text-zinc-200"
                      >
                        <TrainFront className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                        <span className="font-medium text-white">{stop.station}</span>
                        {stop.lines.map((line) => (
                          <span key={line} className="rounded bg-white/10 px-1.5 text-[11px] font-semibold text-zinc-200">
                            {line}
                          </span>
                        ))}
                        {stop.count > 1 ? <span className="text-xs text-zinc-400">{t('seo.hub.tips_metro_count', { count: stop.count })}</span> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <ul className="space-y-3">
                {tips.map((tip, index) => {
                  const Icon = TIP_ICONS[index % TIP_ICONS.length];
                  return (
                    <li key={tip} className="flex gap-3 text-[15px] leading-6 text-zinc-300">
                      <Icon className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      <span>{tip}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          <FaqSection title={t('seo.hub.faq_heading')} items={faq} openFirst={false} />

          {guides}

          {/* Crawlable context, collapsed */}
          <Disclosure title={t('seo.hub.more_heading')}>
            <p>{aboutText}</p>
          </Disclosure>

          {/* Internal links: other hubs, ranked page, guide */}
          <nav aria-label={t('seo.hub.related_more')} className="space-y-6 border-t border-white/[0.08] pt-8">
            {related.landmarks.length > 0 ? (
              <div>
                <h2 className="mb-3 text-[15px] font-semibold text-white">{t('seo.hub.related_landmarks')}</h2>
                <HubLinkChips items={related.landmarks} />
              </div>
            ) : null}
            {related.areas.length > 0 ? (
              <div>
                <h2 className="mb-3 text-[15px] font-semibold text-white">{t('seo.hub.related_areas')}</h2>
                <HubLinkChips items={related.areas} />
              </div>
            ) : null}
            {moreLinks.length > 0 ? (
              <div>
                <h2 className="mb-3 text-[15px] font-semibold text-white">{t('seo.hub.related_more')}</h2>
                <HubLinkChips items={moreLinks} />
              </div>
            ) : null}
          </nav>
        </div>
      </div>
    </main>
  );
}
