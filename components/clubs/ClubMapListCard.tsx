'use client';

import type { ClubCard } from '@/app/actions/clubs';
import { ClubRowCard, type MetaItem } from '@/components/directory/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { cleanCardTagline } from '@/lib/directory/card-tagline';
import { MAX_WALKING_MINUTES, estimateWalkingMinutes, formatDistance } from '@/lib/geo/distance';
import { isLocale } from '@/lib/i18n-config';
import { getCardLocationLabel, getClubStatusLabel, sanitizePublicClubCopy } from '@/lib/public-club-safety';

interface ClubMapListCardProps {
  club: ClubCard;
  /** Lit up from the map (pin hover / selection). */
  highlighted?: boolean;
  onHoverChange?: (clubId: string, hovered: boolean) => void;
  rank?: number | null;
  score?: number | null;
  /** "650 m" once the visitor used "Near me" (ignored when `meters` is given). */
  distanceLabel?: string | null;
  /** Straight-line distance from the visitor: shown as walking minutes ("8 min walk"), else km. */
  meters?: number | null;
  className?: string;
  headingLevel?: 'h2' | 'h3';
}

/** "8 min walk" up to 45 minutes, then the distance ("4.2 km"). */
export function formatWalkLabel(meters: number, language: string, template: string): string {
  const minutes = estimateWalkingMinutes(meters);
  if (minutes <= MAX_WALKING_MINUTES && template.includes('{{minutes}}')) return template.replace('{{minutes}}', String(minutes));
  return formatDistance(meters, language);
}

/** Card tagline: localized one-liner, else the legacy short description (never the long description). */
export function getClubCardTagline(club: Pick<ClubCard, 'taglines' | 'shortDescription'>, language: string): string | null {
  const localized = isLocale(language) ? club.taglines?.[language] : undefined;
  return cleanCardTagline(localized || club.taglines?.en || club.shortDescription);
}

const formatRating = (value: number, language: string) =>
  new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value);

const formatCompact = (value: number, language: string) =>
  new Intl.NumberFormat(language, { notation: 'compact', maximumFractionDigits: 1 }).format(value);

/** Directory list card (map view): the shared club card anatomy, synced with the map on hover. */
export default function ClubMapListCard({
  club,
  highlighted = false,
  onHoverChange,
  score,
  distanceLabel,
  meters,
  className,
  headingLevel,
}: ClubMapListCardProps) {
  const { t, language } = useLanguage();
  const verified = getClubStatusLabel(club) === 'Verified Profile';
  const locationLabel = getCardLocationLabel({ neighborhood: club.neighborhood, cityName: club.cityName });
  const rawTagline = getClubCardTagline(club, language);
  const tagline = rawTagline ? sanitizePublicClubCopy(rawTagline, locationLabel ?? club.cityName) : null;
  const rating = club.googleRatingSnapshot ?? null;
  const reviews = club.googleReviewCountSnapshot ?? null;

  const meta: MetaItem[] = [];
  const walkText = typeof meters === 'number' ? formatWalkLabel(meters, language, t('directory.walk_minutes')) : distanceLabel;
  if (walkText) meta.push({ kind: 'walk', text: walkText, strong: true });
  else if (locationLabel) meta.push({ kind: 'area', text: locationLabel });
  if (rating) {
    const ratingText = formatRating(rating, language);
    meta.push({
      kind: 'rating',
      rating: ratingText,
      count: reviews ? formatCompact(reviews, language) : null,
      label: t('directory.card.google_aria').replace('{{rating}}', ratingText).replace('{{count}}', reviews ? String(reviews) : '0'),
    });
  }

  return (
    <ClubRowCard
      dataId={club.id}
      href={`/${language}/clubs/${club.slug}`}
      name={club.name}
      logoUrl={club.logoUrl}
      meta={meta}
      tagline={tagline}
      score={verified ? null : score ?? null}
      verified={verified}
      rank={null}
      labels={{
        verified: t('directory.card.verified'),
        scoreAria: (value) => t('directory.card.score_aria').replace('{{score}}', String(value)),
      }}
      highlighted={highlighted}
      onHoverChange={onHoverChange ? (hovered) => onHoverChange(club.id, hovered) : undefined}
      className={className}
      headingLevel={headingLevel}
    />
  );
}
