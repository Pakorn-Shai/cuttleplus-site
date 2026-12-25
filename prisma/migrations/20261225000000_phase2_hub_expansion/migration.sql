-- Phase II Hub Expansion: SEO/Agent metadata on Content, Category link on Series,
-- AgentApiKey, LearningSubject, LearningLesson, and PortfolioProject.

-- CreateEnum
CREATE TYPE "LearningTrack" AS ENUM ('PRIMARY', 'LOWER_SECONDARY', 'UPPER_SECONDARY', 'WORK_SKILLS');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('COMPLETED', 'IN_PROGRESS', 'PROTOTYPE', 'ARCHIVED');

-- AlterTable: Content
ALTER TABLE "Content"
  ADD COLUMN IF NOT EXISTS "seoTitle" TEXT,
  ADD COLUMN IF NOT EXISTS "seoDescription" TEXT,
  ADD COLUMN IF NOT EXISTS "ogImageUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "agentKeyId" TEXT,
  ADD COLUMN IF NOT EXISTS "agentRequestId" TEXT;

-- AlterTable: Series
ALTER TABLE "Series"
  ADD COLUMN IF NOT EXISTS "categoryId" TEXT;

-- CreateTable: AgentApiKey
CREATE TABLE "AgentApiKey" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "keyPrefix" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "scopes" TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastUsedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgentApiKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable: LearningSubject
CREATE TABLE "LearningSubject" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "track" "LearningTrack" NOT NULL DEFAULT 'LOWER_SECONDARY',
    "gradeLevel" TEXT,
    "icon" TEXT,
    "color" TEXT,
    "coverUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "visibility" "Visibility" NOT NULL DEFAULT 'PUBLIC',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningSubject_pkey" PRIMARY KEY ("id")
);

-- CreateTable: LearningLesson
CREATE TABLE "LearningLesson" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "chapter" TEXT,
    "gradeLevel" TEXT,
    "position" INTEGER NOT NULL DEFAULT 1,
    "summary" TEXT,
    "youtubeUrl" TEXT,
    "contentJson" JSONB NOT NULL,
    "contentHtml" TEXT NOT NULL DEFAULT '',
    "plainText" TEXT NOT NULL DEFAULT '',
    "relatedContentSlugs" TEXT[],
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "visibility" "Visibility" NOT NULL DEFAULT 'PUBLIC',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningLesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable: PortfolioProject
CREATE TABLE "PortfolioProject" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "problem" TEXT,
    "role" TEXT,
    "features" TEXT[],
    "technologies" TEXT[],
    "coverUrl" TEXT,
    "demoUrl" TEXT,
    "repoUrl" TEXT,
    "videoUrl" TEXT,
    "status" "ProjectStatus" NOT NULL DEFAULT 'COMPLETED',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "visibility" "Visibility" NOT NULL DEFAULT 'PUBLIC',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioProject_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Content_agentRequestId_key" ON "Content"("agentRequestId");
CREATE INDEX "Content_publishedAt_idx" ON "Content"("publishedAt");
CREATE INDEX "Series_categoryId_idx" ON "Series"("categoryId");
CREATE UNIQUE INDEX "AgentApiKey_keyHash_key" ON "AgentApiKey"("keyHash");
CREATE UNIQUE INDEX "LearningSubject_slug_key" ON "LearningSubject"("slug");
CREATE INDEX "LearningSubject_track_sortOrder_idx" ON "LearningSubject"("track", "sortOrder");
CREATE UNIQUE INDEX "LearningLesson_subjectId_slug_key" ON "LearningLesson"("subjectId", "slug");
CREATE INDEX "LearningLesson_subjectId_position_idx" ON "LearningLesson"("subjectId", "position");
CREATE INDEX "LearningLesson_status_visibility_idx" ON "LearningLesson"("status", "visibility");
CREATE UNIQUE INDEX "PortfolioProject_slug_key" ON "PortfolioProject"("slug");
CREATE INDEX "PortfolioProject_status_visibility_idx" ON "PortfolioProject"("status", "visibility");
CREATE INDEX "PortfolioProject_sortOrder_idx" ON "PortfolioProject"("sortOrder");

-- AddForeignKey
ALTER TABLE "Content" ADD CONSTRAINT "Content_agentKeyId_fkey" FOREIGN KEY ("agentKeyId") REFERENCES "AgentApiKey"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Series" ADD CONSTRAINT "Series_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LearningLesson" ADD CONSTRAINT "LearningLesson_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "LearningSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
