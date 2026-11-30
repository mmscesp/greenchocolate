'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { ArrowRight, Building2, MapPin, Star } from '@/lib/icons';
import { H2, H3, Text } from '@/components/typography';
import { CANONICAL_DIRECTORY_PATH } from '@/lib/seo-policy';

interface CityPageClientProps {
  lang: string;
  cityName: string;
  country: string;
}

/**
 * Coming-soon page for cities without a directory. The live city (Barcelona) never renders
 * here: `/[lang]/spain/barcelona` 308s to its directory (see ./page.tsx).
 */
export default function CityPageClient({ lang, cityName, country }: CityPageClientProps) {
  const { t } = useLanguage();
  const description = t('city.coming_soon.description_fallback')
    .replace('{{city}}', cityName)
    .replace('{{brand}}', t('brand.name'));

  return (
    <div className="relative min-h-screen bg-background">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 h-[500px] w-full bg-gradient-to-b from-primary/5 to-transparent" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-24 sm:px-6 md:pt-32 lg:px-8">
        <motion.section
          className="mb-12 rounded-3xl border bg-card p-8 shadow-lg shadow-primary/5 md:p-12"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="mb-6 flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <span className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-bold text-primary">
              {country}
            </span>
            <span className="rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-xs font-bold text-brand">
              {t('common.coming_soon')}
            </span>
          </div>

          <H2 className="mb-6">
            {t('city.title_prefix')} <span className="text-primary">{cityName}</span>
          </H2>

          <Text variant="muted" className="mb-8 max-w-3xl text-lg leading-8">
            {description}
          </Text>
        </motion.section>

        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border bg-card p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <h2 className="mb-2 text-xl font-bold text-foreground">{t('city.cards.directory.title')}</h2>
            <Text size="sm" variant="muted">
              {t('city.coming_soon.cards.directory_description').replace('{{city}}', cityName)}
            </Text>
          </div>

          <div className="rounded-2xl border bg-card p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Star className="h-6 w-6 text-primary" />
            </div>
            <H3 className="mb-2">{t('city.coming_soon.cards.explore_title')}</H3>
            <Text size="sm" variant="muted" className="mb-6">
              {t('city.coming_soon.cards.explore_description')}
            </Text>
            <Button asChild className="rounded-xl">
              <Link href={`/${lang}${CANONICAL_DIRECTORY_PATH}`}>
                {t('city.coming_soon.cards.explore_button')} <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
