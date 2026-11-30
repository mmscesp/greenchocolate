'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { Club as ClubModel } from '@/lib/types';
import type { ClubCard as ClubCardData } from '@/app/actions/clubs';
import { ClubLogo } from '@/components/directory/ClubLogo';
import { GoogleRatingInline, InstagramButton, TagChips, VerifiedPill } from '@/components/directory/card-parts';
import { useLanguage } from '@/hooks/useLanguage';
import { buildClubMediaItems, getClubPrimaryMediaImage } from '@/lib/club-media';
import { getInstagramUrlFromSocialMedia } from '@/lib/directory/instagram';
import { cleanCardTagline } from '@/lib/directory/card-tagline';
import { resolveClubTags } from '@/lib/directory/tags';
import { isLocale } from '@/lib/i18n-config';
import { ArrowRight, MapPin } from '@/lib/icons';
import { getCardLocationLabel, getClubStatusLabel, sanitizePublicClubCopy } from '@/lib/public-club-safety';
import { cn } from '@/lib/utils';

type ClubCardEntity = ClubModel | ClubCardData;

interface ClubCardProps {
  club: ClubCardEntity;
  className?: string;
}

function readTagline(club: ClubCardEntity, language: string): string | null {
  const taglines = 'taglines' in club ? club.taglines : undefined;
  const localized = isLocale(language) ? taglines?.[language] : undefined;
  return cleanCardTagline(localized || taglines?.en || club.shortDescription);
}

/**
 * Directory card: the club's logo tile is the card image. Only an SCM Verified profile (which has its own
 * vetted media) shows a venue cover; nobody gets a stock or illustrated photo.
 */
export default function ClubCard({ club, className = '' }: ClubCardProps) {
  const { t, language } = useLanguage();
  const locale = isLocale(language) ? language : 'en';
  const verificationStatus = 'verificationStatus' in club ? club.verificationStatus : undefined;
  const verified = getClubStatusLabel({ isVerified: club.isVerified, verificationStatus }) === 'Verified Profile';
  const cityName = 'cityName' in club ? club.cityName : 'Barcelona';
  const locationLabel = getCardLocationLabel({ neighborhood: club.neighborhood, cityName });
  const rawTagline = readTagline(club, language);
  const tagline = rawTagline ? sanitizePublicClubCopy(rawTagline, locationLabel ?? cityName) : null;
  const tags = resolveClubTags(club, locale, 3);
  const href = `/${language}/clubs/${club.slug}`;
  const instagramUrl =
    'instagramUrl' in club && club.instagramUrl !== undefined
      ? club.instagramUrl
      : getInstagramUrlFromSocialMedia('socialMedia' in club ? club.socialMedia : null);
  const googleRating = 'googleRatingSnapshot' in club ? club.googleRatingSnapshot : null;
  const googleReviews = 'googleReviewCountSnapshot' in club ? club.googleReviewCountSnapshot : null;
  const ratingText = googleRating
    ? new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(googleRating)
    : null;
  const reviewText = googleReviews ? new Intl.NumberFormat(language).format(googleReviews) : null;

  const cover = verified
    ? getClubPrimaryMediaImage(
        buildClubMediaItems({
          slug: club.slug,
          name: club.name,
          images: club.images,
          citySlug: 'citySlug' in club ? club.citySlug : null,
          neighborhood: club.neighborhood,
          district: 'district' in club ? club.district : undefined,
          isVerified: club.isVerified,
          verificationStatus,
        })
      )
    : null;

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-white/[0.03] transition-colors duration-300',
        verified ? 'border-brand/45 hover:border-brand/75' : 'border-white/[0.08] hover:border-brand/35 hover:bg-white/[0.05]',
        className
      )}
    >
      {cover ? (
        <div className="relative min-h-[13rem] flex-1 overflow-hidden">
          <Image
            src={cover}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        </div>
      ) : null}

      <div className={cn('flex flex-col gap-4 p-5', cover ? 'flex-none' : 'flex-1')}>
        <div className="flex items-start gap-4">
          <ClubLogo
            name={club.name}
            logoUrl={club.logoUrl ?? null}
            size={cover ? 64 : 72}
            className={cover ? '-mt-12 shadow-xl ring-white/20' : undefined}
          />
          <div className="min-w-[0px] flex-1">
            <h3 className="font-serif text-xl font-bold leading-tight text-white transition-colors group-hover:text-brand">
              <Link
                href={href}
                className="line-clamp-1 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-brand/70"
              >
                {club.name}
              </Link>
            </h3>
            <p className="mt-1 flex min-w-[0px] flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
              {locationLabel ? (
                <span className="inline-flex min-w-[0px] items-center gap-1">
                  <MapPin weight="fill" className="h-3.5 w-3.5 shrink-0 text-brand/70" aria-hidden="true" />
                  <span className="truncate">{locationLabel}</span>
                </span>
              ) : null}
              {ratingText ? (
                <GoogleRatingInline
                  rating={ratingText}
                  count={reviewText}
                  label={t('directory.card.google_aria').replace('{{rating}}', ratingText).replace('{{count}}', reviewText ?? '0')}
                />
              ) : null}
            </p>
            {verified ? <VerifiedPill label={t('directory.card.verified')} className="mt-2" /> : null}
          </div>
        </div>

        {tagline ? <p className="line-clamp-1 text-sm text-zinc-300">{tagline}</p> : null}
        <TagChips tags={tags} />

        <div className="mt-auto flex items-center gap-2 pt-1">
          <span
            aria-hidden="true"
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-brand/25 bg-brand/[0.08] text-sm font-semibold text-brand transition-colors group-hover:bg-brand group-hover:text-black"
          >
            {t('clubs.card.explore_this_club')}
            <ArrowRight className="h-3.5 w-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
          </span>
          {instagramUrl ? (
            <InstagramButton href={instagramUrl} label={t('directory.card.instagram').replace('{{name}}', club.name)} />
          ) : null}
        </div>
      </div>
    </article>
  );
}
