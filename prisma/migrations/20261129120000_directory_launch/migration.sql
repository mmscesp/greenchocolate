-- Directory launch: additive only. No drops, no data rewrites.

-- New photo source for Google Business Profile imagery imported from owner research.
ALTER TYPE "ClubPhotoSource" ADD VALUE IF NOT EXISTS 'GOOGLE_BUSINESS';

-- Relax NOT NULL on fields public-listing imports cannot fill truthfully
-- (avoids invented placeholder values). Existing rows keep their values.
ALTER TABLE "Club"
  ALTER COLUMN "contactEmail" DROP NOT NULL,
  ALTER COLUMN "openingHours" DROP NOT NULL,
  ALTER COLUMN "priceRange" DROP NOT NULL,
  ALTER COLUMN "capacity" DROP NOT NULL,
  ALTER COLUMN "foundedYear" DROP NOT NULL;

-- Indexing is decoupled from verification; ranking + localized content.
ALTER TABLE "Club"
  ADD COLUMN "seoIndexable" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "scmRank" INTEGER,
  ADD COLUMN "scmScore" INTEGER,
  ADD COLUMN "scmScoreBreakdown" JSONB,
  ADD COLUMN "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "minAge" INTEGER,
  ADD COLUMN "localizedContent" JSONB,
  ADD COLUMN "dataProvenance" JSONB;

CREATE INDEX "Club_seoIndexable_isActive_idx" ON "Club"("seoIndexable", "isActive");
CREATE INDEX "Club_scmRank_idx" ON "Club"("scmRank");
