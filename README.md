# Knowledge & Creation Hub

## Consolidated Blueprint --- Phase I & Phase II

**Document version:** 1.0 (Working Blueprint)\
**Prepared:** 9 December 2026\
**Status:** Phase I completed; Phase II scope consolidated, technical
decisions still open\
**Purpose:** Consolidate the original Knowledge Hub project, prior
Notion planning, the earlier Personal Knowledge Web plan, and the
decisions made in the current discussion into one working blueprint.

------------------------------------------------------------------------

# 1. Executive Summary

Knowledge & Creation Hub is a personal knowledge and publishing website
with four clear public sections:

1.  **Knowledge Base** --- an article library presented as Cards, sorted
    newest to oldest, with search and filters for Category and Series.
2.  **Learning Hub** --- a video-first learning area. YouTube is the
    primary teaching medium. Mathematics is the first subject area;
    other subjects may be added later.
3.  **Web Tools** --- a focused collection of small online tools,
    initially limited to Typing Tools, Randomizer, and Quiz & Games.
4.  **Portfolio** --- an online resume and portfolio presenting the
    owner's profile, professional experience, skills, education, and
    selected projects.

The public homepage will use the **From Sketch to Reality** concept: a
book and pencil form the visual story across four scroll-driven scenes,
each leading to one of the four main sections.

The Backend will continue to provide a separate administration
experience. A major requirement is **external AI-Agent-driven content
production**: an AI Agent creates article content, generated
illustrations, diagrams, code/query examples, tables, and other
structured content, then submits a complete draft package and media to
the website through an authenticated API. The website does not need to
host its own AI model. The owner reviews the draft and approves
publication.

The project should remain deliberately focused. It is not intended to
become a full Notion clone, a full Learning Management System, a
database simulator, or a large collection of unrelated utilities.

## 1.1 Product principles

-   Readability and usefulness come before visual effects or SEO.
-   Public pages and the administration area remain separate.
-   The website has four main public sections; new sections are not
    added without a clear need.
-   The homepage uses a restrained, bright visual style and only four
    main scenes.
-   AI Agents create and submit content; the CMS stores, validates,
    previews, and publishes it.
-   AI-created material is always a draft until reviewed by a person.
-   Prefer reusable native content blocks, SVG, and structured data over
    turning every visual into a flat image.
-   Build small, validate real value, and expand later.
-   Prefer established libraries and APIs before introducing MCP. MCP is
    optional and belongs to the agent/development workflow, not a
    requirement of the public website.
-   Prefer open-source or low-cost options where they meet the
    requirements.
-   Keep the system portable and avoid unnecessary provider lock-in.

------------------------------------------------------------------------

# 2. Project History and Phase Status

## 2.1 Phase I --- Completed

The Notion Project Tracker records **Knowledge Hub** as **Completed**
(updated 11 September 2026). The recorded Phase I activity was:

-   Move articles from Notion into the Knowledge Hub.
-   Continue adding and updating knowledge regularly (the original note
    suggested approximately 30--60 minutes per day).
-   Establish the initial personal knowledge collection.

The previous project context also describes Phase I as the initial
working knowledge hub and migration of existing knowledge.

### Phase I completion boundary

The available Notion project record confirms completion of the initial
Knowledge Hub activity. It does not provide a detailed implementation
inventory or a verified list of every deployed technical feature.
Therefore, this Blueprint treats Phase I as the completed
knowledge-collection foundation and does not assume that every feature
in the older technical plan was implemented.

Before development begins, the existing website and its current content
should be audited to establish what can be retained, improved, migrated,
or replaced.

## 2.2 Phase II --- Current project

The original Notion page **Personal Knowledge & Creation Hub --- Phase
II** proposed expanding the Hub to include knowledge publishing,
learning content, small web tools, and creative projects. It also
recorded useful constraints:

-   Use VS Code + Codex as the main development workflow.
-   Prefer libraries and APIs before MCP.
-   Use MCP only when it provides a real capability advantage.
-   Do not require GitHub integration for routine website content
    management.
-   Keep individual tools independently testable and integrate them into
    the Hub when ready.
-   Avoid a central login or shared database for every tool unless a
    real need is demonstrated.
-   Protect uploaded files and personal data; process temporary files
    temporarily and remove them when no longer needed.
-   Build small, verify real value, and integrate later.

This consolidated Blueprint replaces the older Phase II public-site
structure where it conflicts with the decisions in this document.

## 2.3 Legacy documents and decisions that need careful interpretation

-   The older `personal-knowledge-web-project-plan.md` (30 July 2026)
    contains useful technical ideas such as a Block Editor, revisions,
    visibility rules, import/export, backups, SEO, theme contracts, and
    a Next.js/PostgreSQL candidate stack.
-   That older plan also proposed a broader private knowledge workspace,
    collections, semantic search, and a more general AI assistant. These
    are not all automatically part of the current Phase II MVP.
-   The original Notion Phase II page used **CurioHarbor** as a proposed
    brand name. This is a legacy proposal, not a confirmed final website
    brand.
-   A separate Notion page titled "Phase I" contains older CSS learning
    material; it is not treated as the Phase I completion record for
    this product. The Knowledge Hub project entry marked Completed is
    the relevant Phase I status record.

------------------------------------------------------------------------

# 3. Product Structure --- Four Public Sections

## 3.1 Knowledge Base

**Purpose:** A browsable article library for useful knowledge, technical
explanations, guides, references, and ideas.

This is an article publishing system, not a general-purpose Wiki
interface.

### Main listing page

-   Display articles as Cards.
-   Sort by publication date, newest first, oldest last.
-   Search article titles and content.
-   Filter by Category.
-   Filter by Series.
-   Allow a combined Category + Series filter.
-   Provide pagination or Load More.
-   Keep the layout responsive for desktop, tablet, and mobile.
-   Make the active filters and result count clear.
-   Provide a clear empty state when no articles match.

### Article Card fields

Recommended fields:

-   Cover image.
-   Category.
-   Article title.
-   Short excerpt.
-   Publication date.
-   Optional estimated reading time.
-   Optional Series label.

### Article detail page

Support:

-   Title, subtitle, cover image, Category, optional Series, publication
    date, and updated date.
-   Table of Contents generated from headings.
-   Readable article typography and sensible content width.
-   Images with captions and alt text.
-   YouTube embeds and other approved video embeds.
-   File attachments where appropriate.
-   Code blocks with syntax highlighting and Copy action.
-   Tables, callouts, quotations, formulas, diagrams, charts, and
    structured examples.
-   Related articles.
-   Other articles in the same Series, with previous/next navigation
    when appropriate.
-   Source references and credits.

### Category and Series are different

-   **Category** answers: "What subject is this article about?"
-   **Series** answers: "Which ordered set of articles does this article
    belong to?"

A single article has a Category. Series membership is optional. A Series
has an ordered list of articles. A Series may contain articles from a
consistent topic or learning sequence.

### Candidate Category groups

The following are suggested starting categories, not a final taxonomy:

-   Programming
-   Data & BI
-   Artificial Intelligence
-   Technology
-   Business
-   Digital Creation
-   General Knowledge
-   Resources

The final names, descriptions, hierarchy, and whether categories are
nested must be decided before implementation.

### Tags

Tags may be retained as internal metadata to help administration and
related-content recommendations. The current public discovery
requirement explicitly prioritizes Category and Series filters. A public
Tag filter is not required unless later approved.

### Content statuses

Recommended minimum:

-   Draft
-   In Review
-   Published
-   Archived

Optional future statuses:

-   Scheduled
-   Unlisted
-   Private / Internal

Public visibility and editorial status should be separate concepts. A
draft must never appear in public listings or search results.

------------------------------------------------------------------------

## 3.2 Learning Hub

**Purpose:** Teach topics through structured lessons, with video as the
primary medium.

Learning Hub is separate from Knowledge Base:

-   Knowledge Base is for reading and looking up articles.
-   Learning Hub is for following a lesson or learning sequence.

### Initial subject

**Mathematics** is the first subject area. The initial direction is to
organize lessons around Thai secondary-school levels M.1--M.6. The
detailed curriculum and exact lesson list remain to be finalized.

### Future subjects

The name Learning Hub is intentionally broader than Math Learning. Other
subjects may be added later without changing the main navigation.

### Video-first lesson format

-   Use YouTube as the primary video source.
-   Embed the video in the lesson page.
-   Add written explanations to clarify or extend the video.
-   Include formulas, diagrams, worked examples, and practice questions
    where useful.
-   Add downloadable material only when it provides value.
-   Link to related Knowledge Base articles when relevant.
-   Keep the lesson page readable on mobile.

### Suggested information structure

``` text
Learning Hub
└── Subject
    └── Level / Course
        └── Chapter / Topic
            └── Lesson
                ├── YouTube video
                ├── Explanation
                ├── Formula / Diagram
                ├── Worked example
                ├── Exercise
                └── Related material
```

### Out of scope for the initial version

-   Full LMS functionality.
-   Student enrollment and classroom management.
-   Complex grading and teacher workflows.
-   Mandatory user accounts and learning-progress tracking.

These may be reconsidered only if actual usage creates a need.

------------------------------------------------------------------------

## 3.3 Web Tools

**Purpose:** Provide useful browser-based tools developed by the
project.

The initial public scope is intentionally limited to three groups. Other
utility categories are excluded for now and may be considered later.

### A. Typing Tools

Initial items:

-   Thai Typing Lab.
-   Cantonese Typing Trainer.

The existing Thai Typing Lab project should be inspected and extended or
linked where appropriate; it should not be recreated without first
checking the existing implementation.

Typing tools may include:

-   Lessons and practice.
-   Speed tests.
-   Accuracy measurement.
-   Results and progress display where supported by the individual tool.
-   Language-specific input guidance.

The Cantonese Typing Trainer is a separate planned learning tool. Its
detailed implementation remains subject to its own plan.

### B. Randomizer

Initial concept:

-   Random name picker.
-   Lucky-winner selection.
-   Random food or restaurant selection.
-   Import an Excel file and select a column or list to randomize.
-   Display the selected result clearly.
-   Consider repeat selection or removal of already-selected items if
    needed.

Privacy requirements carried forward from the original Notion plan:

-   Prefer processing Excel files inside the browser.
-   If server processing is unavoidable, use temporary storage only.
-   Do not retain uploaded source files or personal data permanently.
-   Delete temporary data when the session ends or expires.
-   Do not send uploaded lists or personal data to advertising or
    analytics systems.
-   Test empty rows, duplicate values, multiple sheets, unusual file
    formats, and invalid files.

### C. Quiz & Games

Initial concept: **Category Quiz Challenge**.

Requirements carried forward from the earlier Phase II Notion plan:

-   The player chooses a question category and level.
-   A round lasts one minute.
-   A correct answer adds one point.
-   An incorrect answer resets the score to zero, then the round
    continues.
-   Reaching ten correct answers ends the round immediately.
-   A leaderboard records at least category, level, score, and elapsed
    time.
-   The question bank, category, level, game rules, and leaderboard data
    should be separated from the UI.
-   Questions should not repeat within the same round unless explicitly
    allowed.

Still to confirm:

-   What is saved when the one-minute timer expires.
-   Whether a player must enter a name or can play anonymously.
-   Whether leaderboard rankings are separate by category and level or
    combined.
-   Whether leaderboard data is public and how long it is retained.

The detailed UI and gameplay polish can follow after the core rules are
validated.

### Web Tools integration principle

Tools may be separate applications or modules. Do not force all tools
into one codebase, shared database, or shared login before there is a
demonstrated need. The Hub can present a consistent directory and link
to each tool.

------------------------------------------------------------------------

## 3.4 Portfolio

**Purpose:** Combine a professional online resume with a showcase of
selected personal and studio projects.

The Portfolio should present both the person behind the work and the
work itself.

### Suggested sections

-   About Me.
-   Work Experience.
-   Education.
-   Skills.
-   Certificates and courses.
-   Selected Projects.
-   Achievements, where relevant.
-   Resume download (PDF).
-   Contact and professional links.

### Project showcase

Projects may be grouped by type, for example:

-   BI and Data.
-   Business Automation / Google Apps Script.
-   Software and Web Applications.
-   Game Development.
-   3D and Animation.
-   Digital Art and other creative work.

Each project page may contain:

-   Project name and short description.
-   Problem or objective.
-   Role and contribution.
-   Main features.
-   Technology used.
-   Screenshots, images, or video.
-   Status (completed, prototype, in progress, or archived).
-   Live demo, source code, or download link where appropriate.

### Privacy

Only information intentionally selected for public display should be
shown. Do not publish private home address, personal identifiers,
confidential employer information, internal business data, or other
sensitive details.

### Brand relationship

The Portfolio may represent the owner professionally and also showcase
selected Ideorin Studio projects. Whether the site itself is branded as
Ideorin Studio, a separate product brand, or both remains an open
decision.

------------------------------------------------------------------------

# 4. Homepage Experience --- From Sketch to Reality

## 4.1 Concept

**From Sketch to Reality**\
*Every idea begins with a blank page.*

Use one recurring visual story: an open book and a pencil. The pencil
draws ideas on the page; the sketches gradually become clear
representations of the four website sections.

The animation should feel elegant, restrained, and understandable. It
should not become a large 3D universe or a series of unrelated visual
effects.

## 4.2 Four scenes

### Scene 1 --- Knowledge Base / Discover

-   Begin with a closed or partly opened book and a pencil.
-   The book opens as the user scrolls.
-   The pencil draws lines, headings, and simple article-related symbols
    on the page.
-   The scene introduces the article library.

### Scene 2 --- Learning Hub / Learn

-   The pencil continues drawing on the same book.
-   A mathematical formula, graph, and geometric sketch appear.
-   The 2D drawing may lift slightly from the page to suggest a learning
    visual.
-   The scene introduces video lessons and explanatory material.

### Scene 3 --- Web Tools / Apply

-   A sketch transforms into simple tool interfaces or objects.
-   Visual examples may include a keyboard, a randomizer wheel, and a
    quiz card.
-   The transition communicates that knowledge can be used through
    practical tools.

### Scene 4 --- Portfolio / Create

-   The drawings and objects settle into a clean portfolio or
    project-board composition.
-   Show selected work, professional profile, and resume as the final
    destination.
-   End with clear navigation to Portfolio and the other sections.

## 4.3 Visual and motion rules

-   Use the same book and pencil motif across all four scenes.
-   Keep the number of scenes at four.
-   Prefer SVG and CSS for line drawing and 2D motion.
-   Use lightweight 3D only where it materially improves the "sketch
    becomes real" transition.
-   Three.js is optional, not mandatory for every scene.
-   GSAP + ScrollTrigger is a candidate for complex scroll choreography;
    confirm during a technical prototype.
-   Do not require externally sourced stock images for the homepage
    animation. The main graphics should be created from code/vector
    assets and simple project-owned models.
-   Do not make the whole site depend on 3D rendering.
-   Avoid excessive glow, particles, heavy shadows, and dark/cinematic
    effects.
-   Keep text and navigation accessible even when motion is disabled.

## 4.4 Color palette

The following palette is the accepted visual direction:

  Role              Color
  ----------------- -----------
  Background        `#F7F5F0`
  Paper / Surface   `#E8DFD0`
  Accent            `#F28C38`
  Main Text         `#252525`
  Secondary Text    `#929292`

Use the warm off-white as the main background, paper beige for surfaces,
orange as the main accent, and dark charcoal for readable text.
Additional category colors should be subtle and must not overpower the
core palette.

## 4.5 Accessibility and performance

-   Respect `prefers-reduced-motion`.
-   Provide a static or simplified fallback for reduced-motion settings
    and devices that cannot render the animation smoothly.
-   Do not hijack browser scrolling or prevent users from controlling
    the page.
-   Avoid scroll-jacking and excessive pinned sections.
-   Lazy-load 3D assets and heavy components.
-   Keep the homepage text and links available in normal HTML.
-   Test mobile and desktop separately.

------------------------------------------------------------------------

# 5. Content and Media System

## 5.1 Article content model

Recommended article metadata:

-   Title.
-   Slug.
-   Subtitle (optional).
-   Excerpt.
-   Cover image.
-   Category.
-   Series (optional).
-   Series order (when in a Series).
-   Tags (optional metadata).
-   Author / editor.
-   Source references.
-   Publication date.
-   Updated date.
-   Status.
-   Visibility.
-   SEO title and description.
-   Open Graph image.
-   Estimated reading time.

The public listing must use publication date for newest-to-oldest
ordering unless a different editorial rule is explicitly selected.

## 5.2 Rich content blocks

The article reader and editor should support structured blocks such as:

-   Paragraph and headings.
-   Ordered and unordered lists.
-   Quote.
-   Callout / note / warning.
-   Table.
-   Image with alt text and caption.
-   YouTube embed and approved video embed.
-   File attachment.
-   Code block with language, syntax highlighting, and Copy action.
-   Formula / mathematical notation.
-   Diagram.
-   Infographic.
-   Chart.
-   Before / After comparison.
-   Query Example.
-   Related-content link.

Use native structured blocks for content that needs to remain editable,
searchable, accessible, or responsive. Do not turn every example into an
image.

## 5.3 AI-generated images and visual assets

AI-generated visuals are intended for article content and are created by
an external AI Agent workflow.

Possible asset types:

-   Cover illustrations.
-   Concept illustrations.
-   Technical illustrations.
-   Infographics.
-   Explanatory diagrams.
-   Supporting visual examples.

Requirements:

-   The Agent proposes where a visual would improve the article.
-   The Agent creates the visual asset using an available
    image-generation tool/provider.
-   The Agent supplies a useful file name, alt text, caption, and
    intended insertion point.
-   The asset is uploaded to the website's Media Library.
-   The owner can replace, regenerate, edit, or remove the asset before
    publishing.
-   Generated text, numbers, formulas, and technical labels inside
    images must be checked. Prefer rendering exact labels as HTML/SVG
    rather than relying on image-generation models to spell them
    correctly.
-   Preserve prompt/provenance metadata where practical.

## 5.4 Practical examples: code, SQL, query output, and data

Some technical articles cannot be understood from decorative images
alone. The system must support concrete examples.

A Query Example block should be able to show:

1.  The SQL or code sample.
2.  A small example input dataset or table.
3.  The expected output table.
4.  A short explanation of what changed and why.
5.  Optional chart generated from the structured example data.

Important boundary:

-   This requirement is for educational examples and clearly labelled
    sample data/output.
-   A live database simulator, database playground, or connection to a
    real database is **not** part of the current scope.
-   Sample results must be consistent with the displayed query and
    sample data.
-   Do not imply that a query was executed against a real database when
    it was not.
-   If automated validation is introduced later, it must run in an
    isolated, restricted environment and must never connect to
    production data by default.

## 5.5 Charts and diagrams

-   Charts should be generated from explicit structured data, not
    guessed values.
-   Diagrams should use editable SVG or another structured format where
    possible.
-   AI can propose the structure and labels, but the rendered values and
    labels must be validated.
-   Use raster images for visual storytelling or illustration, not as a
    substitute for data that should be readable or editable.

## 5.6 Media Library

Support images and attachments, with a controlled upload policy. Video
strategy should distinguish:

-   Learning Hub: YouTube embed is the primary delivery method.
-   Knowledge Base: support YouTube/video embeds and approved uploaded
    media where useful.
-   Portfolio: allow project images and demonstration videos.

The exact self-hosted video limits, storage provider, file size limits,
transcoding needs, and retention policy remain open.

------------------------------------------------------------------------

# 6. External AI Agent Content Workflow

## 6.1 Core decision

AI content creation is **Agent-driven and external to the CMS**.

The website does not need to contain its own AI model or depend on a
built-in AI writing button. The external Agent is responsible for
creating the article package and submitting it to the CMS.

Possible agents include ChatGPT, Codex-based agents, or another
compatible AI Agent. No specific provider is mandatory.

## 6.2 Agent responsibilities

The Agent may:

-   Research and outline a topic.
-   Draft the article.
-   Organize headings and sections.
-   Suggest Category and Series.
-   Generate excerpt, slug, SEO metadata, and image alt text.
-   Generate or request cover and supporting illustrations.
-   Create diagrams and infographics.
-   Create structured charts from supplied data.
-   Create code examples and SQL Query Examples.
-   Create sample input and output tables for educational examples.
-   Attach sources and references.
-   Package all content into the CMS-supported structured format.
-   Upload media and submit a Draft through the API.

The Agent must not publish, permanently delete content, modify site-wide
settings, or change user permissions in the initial workflow.

## 6.3 Draft-first workflow

``` text
Topic / Source Material
        ↓
External AI Agent
        ↓
Research and Article Outline
        ↓
Article Draft + Structured Blocks
        ↓
Image / Diagram / Example Generation
        ↓
Content and Asset Validation
        ↓
Authenticated CMS API
        ↓
Media Upload + Draft Creation
        ↓
Admin Preview and Human Review
        ↓
Edit / Approve / Reject
        ↓
Publish by Owner
```

## 6.4 CMS API responsibilities

The CMS should provide a controlled API for:

-   Creating a draft article.
-   Updating a draft article.
-   Uploading media.
-   Associating uploaded assets with content blocks.
-   Setting Category and optional Series.
-   Supplying SEO metadata.
-   Checking the result and draft status.
-   Retrieving a draft for review where authorized.

The final endpoint names and payload schema are not decided yet.

## 6.5 API security

-   Use dedicated credentials for AI Agents.
-   Give each credential limited scopes.
-   Initial Agent scope: create/update draft and upload approved media
    only.
-   Do not grant publish, delete, user-management, or site-settings
    permissions.
-   Support credential revocation and rotation.
-   Log Agent identity, actions, timestamps, content IDs, and result
    status.
-   Validate payload schema and file types.
-   Enforce upload size limits and rate limits.
-   Use idempotency or request IDs to prevent duplicate articles on
    retries.
-   Handle partial failures without losing already uploaded or saved
    content.
-   Never expose CMS secrets in prompts, generated content, public
    pages, or logs.

## 6.6 Structured output contract

The CMS should accept a versioned content package, not arbitrary
executable code.

A future package schema should define:

-   Schema version.
-   Article metadata.
-   Ordered content blocks.
-   Block type and validated properties.
-   Media references.
-   Category and Series references.
-   Source list.
-   SEO metadata.
-   Agent job/request identifier.

Do not execute arbitrary JavaScript, HTML, SQL, shell commands, or
embedded scripts submitted by the Agent. Render only approved block
types and sanitize untrusted content.

## 6.7 AI quality and editorial rules

-   No fabricated citations or sources.
-   Distinguish verified facts, assumptions, and examples.
-   Do not invent query results or numerical facts.
-   Label mock/sample data clearly.
-   Preserve technical meaning and code.
-   Include source URLs and access dates where appropriate.
-   Flag uncertain or conflicting information for human review.
-   Do not use an AI-generated image as proof of a real event, product,
    or technical result.
-   The owner is responsible for final editorial approval.

## 6.8 Provider independence

The CMS should not depend on a single Agent or AI provider. The Agent
may use different language models, image-generation services, or tools,
while the CMS only validates and stores the submitted package.

MCP may be used by an Agent if useful, but it is not required inside the
public website.

------------------------------------------------------------------------

# 7. Frontend and Backend Scope

## 7.1 Frontend --- public website

Primary navigation:

-   Knowledge
-   Learning
-   Tools
-   Portfolio

Main public routes (working proposal):

``` text
/
 /knowledge
 /knowledge/[slug]
 /categories/[slug]
 /series/[slug]
 /search
 /learning
 /learning/[subject]
 /learning/[subject]/[lesson]
 /tools
 /tools/typing
 /tools/randomizer
 /tools/quiz-games
 /portfolio
 /portfolio/projects/[slug]
 /resume
 /contact
```

Route names may change during design, but the four-section information
architecture should remain stable.

## 7.2 Backend --- Admin CMS

Initial admin capabilities:

-   Owner login.
-   Dashboard with content status and recent activity.
-   Article manager.
-   Draft and review queue.
-   Block Editor.
-   Category manager.
-   Series manager and ordering.
-   Optional Tag manager.
-   Media Library.
-   Agent API intake and logs.
-   Preview before publication.
-   Revision history and restore.
-   SEO metadata editor.
-   Navigation and homepage settings.
-   Site settings.
-   Backup/export and audit log.

The Admin interface should remain consistent and should not be
controlled by the public theme.

## 7.3 User and role model

The previous technical plan assumed a single owner/admin. This remains a
reasonable initial model but must be confirmed.

Proposed initial permissions:

  Actor               Allowed actions
  ------------------- --------------------------------------------
  Owner / Admin       Full content and site administration
  External AI Agent   Create/update drafts and upload media only
  Public Reader       Read public content and use public tools

Multi-editor collaboration, public member accounts, and user-generated
content are not part of the initial scope unless later requested.

------------------------------------------------------------------------

# 8. Existing Content and Tool Integration

## 8.1 Notion migration and content portability

Carry forward the earlier requirement to preserve content portability:

-   Import existing Notion content where required.
-   Support bulk Markdown import.
-   Export individual articles.
-   Export a complete content archive.
-   Preserve media references and metadata where possible.
-   Report unsupported blocks rather than silently dropping them.
-   Keep backup and restore procedures testable.

The exact migration source of truth and cutover point must be decided
after auditing the current content and website.

## 8.2 Existing projects

-   Inspect the existing Knowledge Hub / Cuttleplus implementation
    before deciding whether to extend, refactor, or rebuild.
-   Inspect the existing Thai Typing Lab before integration.
-   Treat Cantonese Typing Trainer as a separate planned tool.
-   Do not duplicate an existing working project without a reason.
-   Tools may remain independently deployed and be linked from Web
    Tools.

------------------------------------------------------------------------

# 9. Design System

## 9.1 Public design direction

-   Minimal, warm, bright, and readable.
-   Generous whitespace.
-   Clear typography and restrained card styling.
-   Orange used as a highlight, not as a large background everywhere.
-   Avoid a gloomy or heavily futuristic appearance.
-   Keep the article reading experience simpler than the homepage
    animation.

## 9.2 Palette

  Token                  Value
  ---------------------- -----------
  `--color-background`   `#F7F5F0`
  `--color-paper`        `#E8DFD0`
  `--color-accent`       `#F28C38`
  `--color-text`         `#252525`
  `--color-secondary`    `#929292`

## 9.3 Theme handling

The original Notion plan said an existing theme system should be
improved rather than automatically replaced. The older technical plan
proposed a Theme Contract/Registry so the public presentation could
evolve without changing content logic.

Current direction:

-   Preserve or improve the existing theme capability after a code
    audit.
-   Keep public design tokens separate from business logic.
-   Keep the Admin design system stable.
-   Start with the approved bright palette and a coherent default theme.
-   Do not build a theme marketplace or arbitrary theme upload system in
    the initial release.
-   Whether multiple switchable public themes are required in Phase II
    remains open.

------------------------------------------------------------------------

# 10. Technical Architecture --- Candidate, Not Yet Locked

The older technical plan proposed the following candidate stack. It is
retained as a starting point for technical evaluation, not as a final
commitment.

  -----------------------------------------------------------------------
  Layer                   Candidate direction     Decision status
  ----------------------- ----------------------- -----------------------
  Frontend                React / Next.js         Candidate

  Admin and public app    Shared application with Candidate
                          separated route/layout
                          boundaries

  Editor                  BlockNote or equivalent Candidate
                          block editor

  Database                PostgreSQL              Candidate

  ORM                     Prisma                  Candidate

  Media storage           S3-compatible storage / Candidate
                          Cloudflare R2

  Hosting                 Vercel or Cloudflare;   Open
                          evaluate compatibility
                          and cost

  Search                  Database full-text      Candidate
                          search for initial
                          release

  Homepage motion         SVG/CSS; GSAP           Candidate
                          ScrollTrigger where
                          useful

  3D                      Three.js only for       Optional
                          selected transitions

  Development             VS Code + Codex         Preferred workflow

  AI content creation     External AI Agent +     Agreed direction
                          authenticated CMS API
  -----------------------------------------------------------------------

### Architecture principles

-   Keep content, rendering, theme, storage, and authentication concerns
    separated.
-   Use server-rendered public content where practical for speed and
    discoverability.
-   Do not load the rich editor bundle on public article pages.
-   Use lazy loading for video embeds and heavy visuals.
-   Use provider adapters for storage and deployment-specific services
    where practical.
-   Avoid choosing a hosting provider before testing the required
    editor, database, media, and rendering libraries.
-   Use APIs and libraries before MCP.
-   No requirement to connect GitHub to the public website for content
    management.

------------------------------------------------------------------------

# 11. Search, SEO, AEO, GEO, and Publishing Quality

## 11.1 Search

Initial Knowledge Base search should support:

-   Article title.
-   Article excerpt and body text.
-   Category filter.
-   Series filter.
-   Newest-to-oldest sort.
-   Search result highlighting where practical.

Semantic search, embeddings, and "Ask My Knowledge" are future
enhancements, not prerequisites for launch.

## 11.2 SEO and structured content

For public content, prepare:

-   Page title and description.
-   Canonical URL.
-   Open Graph metadata.
-   Sitemap and robots rules.
-   Correct heading structure.
-   Alt text for images.
-   Internal links.
-   Breadcrumbs where useful.
-   Structured data that accurately reflects visible page content.

Private or draft content must not appear in public search indexes or
sitemaps.

## 11.3 AEO / GEO

Retain the earlier goal of making useful public content understandable
and citable by search engines and AI systems. Focus on:

-   Original and useful content.
-   Clear direct explanations.
-   Verified examples and sources.
-   Semantic HTML and clear headings.
-   Relevant internal links.
-   Accurate author and update information.
-   Tool pages that explain purpose, capabilities, and limitations.

No approach can guarantee that an AI search system will mention or cite
the site.

## 11.4 GEO monitoring

The original Phase II plan proposed a future GEO Monitoring proof of
concept. Keep it as a later idea:

-   Test neutral questions related to the site's actual content and
    tools.
-   Record genuine mentions and citation URLs.
-   Compare with Search Console, Webmaster Tools, analytics, and server
    logs.
-   Do not use spam, fake mentions, or platform-violating scraping.
-   Build a dashboard only if the test proves useful.

## 11.5 Monetization and partnerships

The older Notion plan included advertising, sponsorship, affiliate
links, and recommended resources. Preserve these as future
possibilities, not launch blockers.

Principles:

-   Prefer restrained banner placements.
-   Do not interrupt typing, randomizer, or quiz interactions.
-   Do not cover YouTube players with site ads.
-   Label sponsored and affiliate content clearly.
-   Review advertisers and destination sites.
-   Keep privacy, consent, and advertising data separated.
-   Never send uploaded Excel files, randomized lists, or personal tool
    data to advertising systems.
-   User experience and trust take priority over ad placement.

The site is not assumed to have active ads or sponsorships at launch.

------------------------------------------------------------------------

# 12. Privacy, Security, Reliability, and Accessibility

## 12.1 Content and API security

-   Protect Admin routes with authentication and authorization.
-   Restrict AI Agent API credentials to draft creation/update and media
    upload.
-   Validate all content package schemas.
-   Sanitize rendered content and uploaded SVG/HTML where applicable.
-   Do not execute Agent-provided scripts.
-   Rate-limit API requests and uploads.
-   Keep secrets out of source control, prompts, content, and logs.
-   Record important admin and Agent actions in an audit log.

## 12.2 Media and upload safety

-   Validate file extension, MIME type, actual file signature, and file
    size.
-   Generate safe file names.
-   Scan or sanitize files where appropriate.
-   Separate public and private media.
-   Use signed URLs for private files.
-   Provide a cleanup process for orphaned and temporary uploads.
-   Define backup and restore coverage for both database and object
    storage.

## 12.3 Reliability

-   Autosave or reliable draft saving.
-   Revision history.
-   Safe retry behavior for Agent API submissions.
-   Idempotency to avoid duplicate drafts.
-   Clear upload and processing status.
-   Backup and tested restore.
-   Error messages that do not discard user content.

## 12.4 Accessibility and motion

-   Keyboard navigation for essential controls.
-   Visible focus states.
-   Sufficient text contrast.
-   Meaningful alt text.
-   Correct heading hierarchy.
-   Reduced-motion support.
-   Static alternatives for scroll animations.
-   Mobile-first testing for all public sections.

------------------------------------------------------------------------

# 13. Phase II Delivery Plan

The stages below are a proposed implementation sequence. They are not a
promise of a fixed timeline. Some work may proceed in parallel after
dependencies are clear.

## Stage 0 --- Audit and decisions

-   Inspect the current Knowledge Hub / Cuttleplus codebase.
-   Inventory existing Phase I content and features.
-   Identify existing theme, editor, database, media, and hosting
    capabilities.
-   Inspect the existing Thai Typing Lab.
-   Confirm the product/site brand and domain direction.
-   Confirm which legacy features should be retained.
-   Produce technical decision records for unresolved architecture
    choices.

**Exit criteria:** Current-state report, retained/replaced feature list,
and agreed implementation baseline.

## Stage 1 --- Visual and UX foundation

-   Define the public navigation and four-section information
    architecture.
-   Create the default design system using the accepted palette.
-   Prototype the four-scene From Sketch to Reality homepage.
-   Design article Cards, article detail, Learning Hub lesson, Web Tools
    directory, and Portfolio.
-   Test responsive and reduced-motion behavior.

**Exit criteria:** Approved page layouts and a working homepage motion
prototype.

## Stage 2 --- CMS and Knowledge Base

-   Build or improve Admin authentication and layout.
-   Implement article CRUD and Draft/Review/Published states.
-   Implement Category and Series management.
-   Implement Card-based article listing, newest-first sorting, search,
    and filters.
-   Implement article detail rendering.
-   Implement rich content blocks and Media Library.
-   Implement preview, revision history, and restore.

**Exit criteria:** Owner can create, edit, preview, publish, search, and
manage articles reliably.

## Stage 3 --- External AI Agent publishing

-   Define and version the content package schema.
-   Define authenticated API permissions.
-   Implement draft creation/update and media upload endpoints.
-   Implement validation, idempotency, error recovery, and Agent audit
    logs.
-   Test an end-to-end Agent workflow with text, generated image,
    diagram, code, and Query Example blocks.
-   Ensure the Agent cannot publish or delete content.

**Exit criteria:** An external Agent can submit a complete draft package
and the owner can review it in Admin before publishing.

## Stage 4 --- Learning Hub, Web Tools, and Portfolio

-   Create Learning Hub structure and YouTube lesson pages.
-   Start with Mathematics content.
-   Integrate or link the existing Thai Typing Lab.
-   Add the Cantonese Typing Trainer when ready.
-   Build or integrate Randomizer.
-   Build or integrate Quiz & Games after confirming unresolved gameplay
    rules.
-   Build Portfolio and resume pages.

**Exit criteria:** The four public sections are usable and their initial
content/tool set is available.

## Stage 5 --- Production readiness

-   SEO metadata, sitemap, robots, canonical URLs, and structured data.
-   Security and privacy review.
-   Backup and restore test.
-   Performance and accessibility tests.
-   Mobile and browser testing.
-   Broken-link and media checks.
-   Production deployment and monitoring.

**Exit criteria:** No critical security, privacy, data-loss, or
usability defects remain.

## Stage 6 --- Later enhancements

Only after the core site is in use:

-   Additional Learning Hub subjects.
-   More Web Tools categories, if justified.
-   Semantic search and Knowledge Assistant.
-   GEO monitoring.
-   Analytics improvements.
-   Ads, sponsorships, affiliate links, and Recommended Resources.
-   More advanced themes.
-   Additional interactive learning content.

------------------------------------------------------------------------

# 14. Acceptance Criteria by Main Section

## Knowledge Base

-   Articles appear as Cards.
-   Default sort is newest to oldest.
-   Search works across article titles and body text.
-   Category and Series filters work independently and together.
-   Series articles display in the configured order.
-   Article pages render all approved block types.
-   Draft and private content are not publicly exposed.
-   Images and attachments load correctly on desktop and mobile.

## Learning Hub

-   The Hub can list subjects and learning sequences.
-   YouTube is the primary lesson medium.
-   Each lesson can include explanatory text and supporting material.
-   Mathematics is the initial subject.
-   The structure allows other subjects to be added later.
-   Video embeds do not break mobile layouts.

## Web Tools

-   The directory shows only Typing Tools, Randomizer, and Quiz & Games
    initially.
-   Each tool has a clear description and entry point.
-   Excel uploads are handled according to the privacy rules.
-   Quiz rules are tested against the confirmed game specification.
-   Tools remain usable on mobile and are not interrupted by ads.

## Portfolio

-   Public profile information is intentional and reviewed.
-   Work experience, education, skills, projects, and resume are
    accessible.
-   Project pages clearly identify project status and the owner's
    contribution.
-   Private or confidential information is not exposed.

## Homepage

-   Exactly four primary scenes map to the four main sections.
-   Book and pencil remain the recurring visual motif.
-   The accepted palette is used consistently.
-   The page works without external stock imagery for the main
    animation.
-   Reduced-motion and mobile fallbacks are provided.
-   Navigation remains accessible throughout.

## AI Agent Workflow

-   The Agent can create a draft through the API.
-   The Agent can upload and associate images and other media.
-   Structured content is validated before storage.
-   Code and Query Example blocks preserve their formatting.
-   Sample data and output are clearly labelled.
-   The Agent cannot publish, delete, or change site settings.
-   Failed or repeated requests do not create duplicate or corrupted
    articles.
-   The owner can preview, edit, approve, reject, and publish.

------------------------------------------------------------------------

# 15. Explicitly Out of Scope for the Current Blueprint

The following are not part of the initial Phase II scope unless
explicitly added later:

-   Database simulator or live SQL playground.
-   Connection to real production databases for public article examples.
-   Full LMS with enrollment, grading, and classroom administration.
-   Public member accounts or user-generated articles.
-   Community, comments, forums, and social networking.
-   Theme marketplace or arbitrary theme uploads.
-   A large set of unrelated Web Tools categories.
-   Advanced semantic search and AI Knowledge Assistant as launch
    requirements.
-   GEO monitoring dashboard as a launch requirement.
-   Active advertising or affiliate monetization as a launch
    requirement.
-   A full 3D homepage or 3D animation on every article.
-   Mandatory MCP integration inside the website.

------------------------------------------------------------------------

# 16. Open Decisions --- Items Not Yet Fully Discussed

This section is intentionally a working checklist. The items below
should be discussed and added to the Blueprint as decisions are made.

## 16.1 Product identity and brand

-   [ ] What is the final public website/product name?
-   [ ] Is the website directly branded as Ideorin Studio, a separate
    product brand, or a sub-brand?
-   [ ] Is CurioHarbor retired, retained as a candidate, or used for
    something else?
-   [ ] Which domain will be used?
-   [ ] Is the existing logo/brand identity intended to carry over?

## 16.2 Existing implementation and migration

-   [ ] Should the current Cuttleplus / Knowledge Hub codebase be
    extended, substantially refactored, or rebuilt?
-   [ ] Which Phase I features are currently working and must be
    retained?
-   [ ] Which existing content should be migrated to the new Knowledge
    Base?
-   [ ] During migration, which system is the source of truth: Notion,
    the existing website, or the new CMS?
-   [ ] Is there a required cutover date or a period of parallel
    operation?

## 16.3 Frontend design

-   [ ] What typography/font family should be used for Thai and English?
-   [ ] Is dark mode needed, or should the site remain bright by
    default?
-   [ ] Should the four homepage scenes be full-screen pinned scenes or
    normal scroll sections?
-   [ ] What exact copy/headline should appear in each scene?
-   [ ] Should each scene transition into a live preview/card or simply
    link to its section?
-   [ ] How much 3D is desired in the final homepage: SVG/2D only,
    selective 3D, or a more prominent 3D transition?
-   [ ] What are the mobile-specific scene layouts?
-   [ ] Should the public theme remain switchable, given the previous
    theme-system requirement?

## 16.4 Knowledge Base content rules

-   [ ] Final Category list and whether categories can have
    subcategories.
-   [ ] Are Tags visible to readers or used only internally?
-   [ ] Can an article belong to more than one Series?
-   [ ] Can a Series contain articles from different Categories?
-   [ ] Should Series have a dedicated landing page and ordered
    navigation?
-   [ ] Should article cards show reading time, author, updated date,
    and/or Series?
-   [ ] Which pagination behavior is preferred: page numbers or Load
    More?
-   [ ] Should the listing support a featured article or pinned content?
-   [ ] What is the policy for sources, citations, author attribution,
    and article review?

## 16.5 AI Agent and publishing

-   [ ] Which AI Agent(s) will be used first?
-   [ ] Will one Agent orchestrate text, image generation, diagrams, and
    examples, or will specialist tools be called by the Agent?
-   [ ] Which image-generation provider(s) are acceptable, and what is
    the image budget?
-   [ ] Should the Agent research sources automatically, or only use
    sources supplied by the owner?
-   [ ] What source quality and citation rules are mandatory?
-   [ ] Should the Agent be able to revise existing published articles,
    always by creating a new draft revision?
-   [ ] What exact content package format and API authentication method
    should be used?
-   [ ] Should API submission be synchronous or handled through
    background jobs?
-   [ ] What limits should apply to file size, number of images, and
    content length?
-   [ ] Is a second human reviewer ever required, or is owner approval
    sufficient?

## 16.6 Practical examples and interactive content

-   [ ] Should Query Examples always include sample input and expected
    output?
-   [ ] Which languages should be supported first (SQL Server T-SQL,
    PostgreSQL SQL, MySQL, Python, JavaScript, etc.)?
-   [ ] Should code examples be static, or should some examples later
    become runnable sandboxes?
-   [ ] What validation method should be used to check SQL outputs
    without connecting to a real database?
-   [ ] Which diagram formats should be supported (SVG, Mermaid, flow
    diagrams, custom blocks)?
-   [ ] Which chart types are needed initially?
-   [ ] Should AI-generated visuals follow one consistent illustration
    style across the whole site?

## 16.7 Learning Hub

-   [ ] Is Mathematics M.1--M.6 the only initial curriculum?
-   [ ] What curriculum or textbook reference should the lessons follow?
-   [ ] Will videos be original, curated from other YouTube channels, or
    a mixture?
-   [ ] How should third-party video sources and attribution be shown?
-   [ ] What is the exact hierarchy: subject → level → chapter → lesson?
-   [ ] Are exercises simple downloadable questions, interactive
    quizzes, or both?
-   [ ] Is learning-progress tracking needed later?

## 16.8 Web Tools

-   [ ] Which Thai Typing Lab features are already complete and which
    need integration?
-   [ ] What is the target scope and input method for Cantonese Typing
    Trainer?
-   [ ] For Randomizer, which Excel formats and maximum file sizes
    should be supported?
-   [ ] Should Randomizer support multiple sheets, selected columns,
    duplicate handling, and exclusion of previous winners?
-   [ ] For Quiz & Games, confirm the timer-expiry rule, player
    identity, leaderboard scope, and retention policy.
-   [ ] Should tools be hosted on the same domain or separate
    subdomains?
-   [ ] Will tools share any account or database, or remain independent?

## 16.9 Portfolio

-   [ ] Which work experience and projects may be published?
-   [ ] Which skills should be highlighted for BI roles versus
    software/creative work?
-   [ ] Should the Portfolio present the owner and Ideorin Studio
    together or separately?
-   [ ] Which certificates and links should be public?
-   [ ] Should the resume be generated from Portfolio data or uploaded
    as a PDF?
-   [ ] Which contact details and social/professional links should be
    shown?

## 16.10 Backend, accounts, and operations

-   [ ] Confirm single-owner Admin or multiple Editors.
-   [ ] Confirm authentication method (Google OAuth, email/password,
    passkey, etc.).
-   [ ] Confirm whether AI Agent credentials are separate per agent.
-   [ ] Define backup frequency, retention, and restore objectives.
-   [ ] Define hosting, database, storage, and monthly operating budget.
-   [ ] Define domain, staging, and production environments.
-   [ ] Decide whether scheduled publishing is required.
-   [ ] Decide whether comments or reader feedback are needed; not
    currently in scope.

## 16.11 SEO, analytics, and monetization

-   [ ] Which analytics platform should be used, and what privacy level
    is required?
-   [ ] Is Google Search Console and Bing Webmaster Tools setup required
    at launch?
-   [ ] Which SEO/structured-data checks are mandatory before
    publishing?
-   [ ] When should GEO monitoring be reconsidered?
-   [ ] Are banner ads still desired, and at what stage?
-   [ ] Are sponsorships, affiliate links, and Recommended Resources
    still desired?
-   [ ] What advertising categories should be blocked or reviewed?

## 16.12 Delivery and priorities

-   [ ] Which Stage 0--5 activities should be done first?
-   [ ] What is the first release target: Knowledge Base first, or all
    four sections together?
-   [ ] Which content and tools are required for the first public
    launch?
-   [ ] What is the expected development timeline and available effort?
-   [ ] What is the minimum acceptable quality/performance target?

------------------------------------------------------------------------

# 17. Recommended Discussion Order for Completing the Blueprint

To avoid discussing every detail at once, resolve open decisions in this
order:

1.  **Brand and current-codebase strategy** --- determines whether to
    extend or rebuild and what identity the site uses.
2.  **Homepage and four-section UI** --- establish the public experience
    and responsive design.
3.  **Knowledge Base content model** --- Category, Series, Cards,
    article blocks, media, and sources.
4.  **External AI Agent contract** --- permissions, package format, API,
    media uploads, and draft review.
5.  **Learning Hub and Web Tools details** --- confirm initial content
    and tool behavior.
6.  **Portfolio content and privacy** --- decide what is public.
7.  **Hosting, database, storage, security, and backup** --- finalize
    after the technical audit and spike.
8.  **SEO, analytics, and monetization** --- prepare the essentials and
    defer non-critical enhancements.

------------------------------------------------------------------------

# 18. Source Notes

This Blueprint consolidates and reconciles the following project
sources:

1.  Notion project **Knowledge Hub**, recorded as Completed on 11
    September 2026:\
    https://app.notion.com/p/3d889fd06f2b81f9baa5d30b0daa40cf

2.  Notion project **Personal Knowledge & Creation Hub --- Phase II**,
    created 4 November 2026:\
    https://app.notion.com/p/40e89fd06f2b81708f57c2f31f94ba45

3.  Earlier technical plan **personal-knowledge-web-project-plan.md**,
    dated 30 July 2026, retrieved from the user's Library. It
    contributes candidate architecture and requirements for block
    editing, content metadata, revisions, themes, security, search, SEO,
    import/export, backup, and testing. Its older scope is not treated
    as automatically approved.

4.  Current discussion decisions through 9 December 2026:

    -   Four public sections: Knowledge Base, Learning Hub, Web Tools,
        Portfolio.
    -   Knowledge Base uses article Cards, newest-first ordering,
        search, Category filter, and Series filter.
    -   Learning Hub is video-first with YouTube as the main medium;
        Mathematics is the initial subject, with room for future
        subjects.
    -   Web Tools initially includes only Typing Tools, Randomizer, and
        Quiz & Games.
    -   Portfolio combines online resume, personal profile, experience,
        skills, and projects.
    -   Homepage concept is From Sketch to Reality, with a book and
        pencil across four scroll-driven scenes.
    -   Accepted palette: `#F7F5F0`, `#E8DFD0`, `#F28C38`, `#252525`,
        `#929292`.
    -   External AI Agent creates articles, images, and structured
        examples, then submits Drafts through an authenticated API.
        Human approval is required before publishing.
    -   No database simulator is included in the current scope.

## Change control

This is a consolidated **working Blueprint**, not a claim that every
open item has been approved. Confirmed decisions, carried-forward
requirements, candidate technical choices, and unresolved questions are
intentionally separated. Update this document as decisions are made; do
not silently convert proposals into requirements.


## Implementation and delivery

See [the rollout and Agent API guide](docs/phase-ii-rollout.md) for
staging, Notion migration, owner publishing, and enabling each public
section.
