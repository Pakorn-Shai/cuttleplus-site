-- Add performance indexes for hot query paths (idempotent)
CREATE INDEX IF NOT EXISTS "Content_status_scheduledAt_idx" ON "Content"("status", "scheduledAt");
CREATE INDEX IF NOT EXISTS "Content_deletedAt_idx" ON "Content"("deletedAt");
CREATE INDEX IF NOT EXISTS "Content_agentKeyId_idx" ON "Content"("agentKeyId");

CREATE INDEX IF NOT EXISTS "ContentTag_tagId_idx" ON "ContentTag"("tagId");
CREATE INDEX IF NOT EXISTS "SeriesItem_contentId_idx" ON "SeriesItem"("contentId");
CREATE INDEX IF NOT EXISTS "CollectionItem_contentId_idx" ON "CollectionItem"("contentId");

CREATE INDEX IF NOT EXISTS "ContentRelation_targetContentId_idx" ON "ContentRelation"("targetContentId");
CREATE INDEX IF NOT EXISTS "ContentRelation_relationType_idx" ON "ContentRelation"("relationType");

CREATE INDEX IF NOT EXISTS "Source_contentId_idx" ON "Source"("contentId");

CREATE INDEX IF NOT EXISTS "AIJob_status_createdAt_idx" ON "AIJob"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "AIJob_contentId_idx" ON "AIJob"("contentId");

CREATE INDEX IF NOT EXISTS "AISuggestion_status_createdAt_idx" ON "AISuggestion"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "AISuggestion_contentId_status_idx" ON "AISuggestion"("contentId", "status");
CREATE INDEX IF NOT EXISTS "AISuggestion_jobId_idx" ON "AISuggestion"("jobId");

CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX IF NOT EXISTS "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

CREATE INDEX IF NOT EXISTS "PageView_date_path_idx" ON "PageView"("date", "path");
