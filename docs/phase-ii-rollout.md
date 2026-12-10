# Phase II rollout

## Staging and deployment

- Use the existing Next.js Node runtime with PostgreSQL. Configure a separate staging database, site URL, owner password, session secret, and storage bucket. Leave `STORAGE_PRIVATE_BUCKET` empty only for local development. A production private bucket must have public access disabled and must differ from `STORAGE_BUCKET`. The latter is for the legacy public objects.
- Check the database used by the currently deployed site. The older Cuttleplus app uses `Post`, `Worksheet`, and `Game`; its database is not a Knowledge Hub migration target. Use a separate database and reproduce the approved content from exports in that case. Test the complete migration chain against the staging database. Use the seed only for a disposable local database.
- Run `npm ci`, `npm run db:generate`, `npm run db:validate`, `npm run db:migrate`, `npm run typecheck`, `npm run lint`, and `npm run build`. Check `/api/health` using the deployed staging URL. Match the upload limits of your host or reverse proxy to the app limits. Split Notion exports when the host allows a smaller request.
- Take a matched Database JSON and Media ZIP from **Admin → คลังสื่อ** while editorial writes are paused. The Media ZIP handles libraries up to 25 MB of uncompressed media. Larger sites should use a PostgreSQL snapshot and a versioned bucket snapshot, including both legacy and private objects. Backups contain draft data. Store them outside the Git repository in access-controlled storage.
- Rehearse using a separate database and private bucket. Validate and restore the Database JSON first. Upload the Media ZIP in the media admin, run the checksum check, then restore. Compare article counts, media URLs, revisions, and identifiers. A media restore converts legacy Media rows and known article references to the access-controlled media route. Old public copies remain in the original bucket or `public/uploads`. After inventorying legacy file consumers and verifying the copied objects, revoke anonymous access to private originals before cutover and keep their protected backup. A private media bucket policy must forbid direct public reads.
- Use the existing URL and approved branding for the pilot. Verify redirects, canonical URLs, and the sitemap on staging. Keep the previous deployment and its synchronized database and storage snapshots available for rollback. Confirm which article IDs and external URLs will be used during cutover. Review the `agent/*` branch in GitHub before merging.

## Notion pilot and editorial review

Export only the selected Notion pages as **Markdown & CSV**, including attachments. Use **Admin → เนื้อหาทั้งหมด → Import Markdown → นำเข้าจาก Notion** to upload the ZIP and provide a selection manifest. For example

```json
[
  {
    "pageId": "0123456789abcdef0123456789abcdef",
    "categorySlug": "programming",
    "existingSlug": "the-existing-article"
  },
  {
    "pageId": "abcdef0123456789abcdef0123456789",
    "filePath": "Guides/A new article.md",
    "categorySlug": "data"
  }
]
```

Use `existingSlug` after checking that the Notion page and current article are the same work. Use `filePath` if the exported Markdown filename does not contain the Notion page ID. Preview the batch first. The report lists unmatched links, forms of Markdown that need editing, and unsupported assets. The importer creates private drafts and stores the source page ID, so repeating the batch returns the existing articles. An existing published article stays live until the owner approves the imported draft. Its established URL, publication date, and revisions are retained when the import is published.

Edit each draft in BlockNote, check its links and media in Preview, and choose **ส่งเข้าคิวตรวจทาน**. Open Preview again and choose **ยืนยันเผยแพร่**. If a matched CMS article changed during the draft process, compare both versions and confirm the refreshed match before reviewing again. After cutover, make editorial updates in the CMS. The importer does not synchronize later Notion edits.

## External Agent API v1

Set `AGENT_API_CREDENTIALS` to a server-side JSON array. Each entry holds `id`, `tokenSha256` as 64 hexadecimal characters, and `scopes` chosen from `drafts:read`, `drafts:write`, and `media:write`. Use a randomly generated bearer token of at least 32 URL-safe characters and pass the plaintext only to the Agent. Rotate by adding a second digest for the same Agent ID, switching the Agent to the new token, and removing the old digest. Keep the owner session secret configured so API rate limits work.

| Method and path | Request | Result |
| --- | --- | --- |
| `POST /api/agent/v1/media` | Bearer, `Idempotency-Key`, multipart `file` and `altText` for images | Private `mediaId`, filename, MIME type, byte count |
| `POST /api/agent/v1/drafts` | Bearer, `Idempotency-Key`, JSON package | Draft ID, slug, status, version and ETag |
| `GET /api/agent/v1/drafts/{id}` | Bearer with draft read scope | Current status, metadata, saved blocks, and ETag for the Agent's article |
| `PATCH /api/agent/v1/drafts/{id}` | Bearer, new `Idempotency-Key`, latest ETag in `If-Match`, full replacement package | Updated draft and new ETag while it is still in Draft |

Repeat a mutation with the same key and payload after a timeout. A conflicting key, stale version, non-draft state, or occupied slug/series position returns HTTP 409. Unknown category, series, or draft media returns 422. Owner editing, review, publishing, scheduling, deletion, and settings use the existing owner session. Agents can link only their own uploaded files. The media service checks JPEG, PNG, WebP, GIF, and PDF. The browser downloads PDFs as attachments.

```json
{
  "schemaVersion": 1,
  "title": "Understanding GROUP BY",
  "slug": "understanding-group-by",
  "excerpt": "Count sample rows per category.",
  "categorySlug": "data",
  "series": { "slug": "sql-fundamentals", "position": 1 },
  "seo": { "title": "Understanding GROUP BY", "description": "A short SQL example with sample data." },
  "sources": [],
  "blocks": [
    { "id": "intro", "type": "paragraph", "text": "GROUP BY combines rows that share the same value." },
    {
      "id": "query",
      "type": "query-example",
      "language": "sql",
      "code": "SELECT category, COUNT(*) FROM sample GROUP BY category;",
      "input": { "type": "table", "columns": ["category"], "rows": [["A"], ["A"], ["B"]] },
      "output": { "type": "table", "columns": ["category", "count"], "rows": [["A", 2], ["B", 1]] },
      "explanation": "Two sample rows share category A."
    }
  ]
}
```

Specify an optional `coverMediaId`. Image blocks accept `{ "id", "type": "image", "mediaId", "alt", "caption" }`; attachments accept `{ "id", "type": "attachment", "mediaId", "fileName" }`. Use the stored block schemas for code, tables, flow diagrams, charts, mathematics, comparisons, and written content. Query Example data is editorial sample data and no execution is performed.

## Release the new public sections

Use **Admin → หมวดเว็บสาธารณะ**. These settings are stored in the database. A section appears in navigation and the homepage when its `published` flag is true. Stage the sections with approved material before enabling them.

- **Learning** uses `subjects`, each with `courses`, `chapters`, and `lessons`. Begin with subject slug `mathematics`. Use course slugs such as `m1` through `m6` for levels with ready content. Each lesson has `slug`, `title`, `summary`, `youtubeUrl`, and `blocks`. Optionally provide `videoCredit`, `resources` as label/URL pairs, and public Knowledge article slugs in `relatedArticles`.
- **Tools** accepts `thaiTypingUrl` and `cantoneseTypingUrl` for separately deployed apps. Set each URL only after verifying the deployment. Randomizer processes Excel in the browser. Quiz stores ten anonymous results per category and level on that browser.
- **Portfolio** takes `name`, `role`, and `bio`, with optional `experience`, `education`, `skills`, `certificates`, `projects`, `resumeUrl`, and `contact`. Each project has `slug`, `title`, `summary`, `description`, `contribution`, and `status`. Include only links and details approved for publication.

The public site uses the four-section structure from the first release: Knowledge, Learning, Tools, and Portfolio stay in the main navigation, and the homepage always shows the four matching book-and-pencil scenes. Unpublished Learning and Portfolio data stays private; their routes show a clear preparation state until approved material is ready. Randomizer and Quiz are available from Tools, while Typing links stay inactive until their separate app URLs are configured.
