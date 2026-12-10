ALTER TABLE "Content" ADD COLUMN "seoTitle" TEXT,
    ADD COLUMN "seoDescription" TEXT,
    ADD COLUMN "agentId" TEXT,
    ADD COLUMN "notionPageId" TEXT,
    ADD COLUMN "importTargetId" TEXT,
    ADD COLUMN "importTargetUpdatedAt" TIMESTAMP(3);

ALTER TABLE "Media" ADD COLUMN "agentId" TEXT;

CREATE UNIQUE INDEX "Content_notionPageId_key" ON "Content" ("notionPageId");
CREATE UNIQUE INDEX "Content_importTargetId_key" ON "Content" ("importTargetId");
CREATE INDEX "Content_status_visibility_publishedAt_id_idx"
    ON "Content" ("status", "visibility", "publishedAt", "id");
CREATE INDEX "Content_agentId_idx" ON "Content" ("agentId");

CREATE TABLE "AgentRequest" (
    "agentId" TEXT NOT NULL,
    "requestKey" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "response" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AgentRequest_pkey" PRIMARY KEY ("agentId", "requestKey")
);

CREATE INDEX "AgentRequest_createdAt_idx" ON "AgentRequest" ("createdAt");
