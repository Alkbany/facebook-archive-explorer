# Project Decisions — Facebook Archive Explorer

> This is the authoritative product-decision record. It captures decisions explicitly approved by the owner. Implementation status must remain separate from intended scope: a decision in this document is not evidence that the feature is already implemented.

## 1. Product goal

Build a complete, modern Windows desktop application for exploring personal Facebook exports locally. The product has three equal goals:

1. A comprehensive personal archive for preserving and browsing the available export content.
2. An advanced data explorer for searching, filtering, comparing, and analyzing archive records.
3. A connected local social-archive experience across people, conversations, posts, media, groups, and activity.

The beta releases are intermediate milestones. The goal is a complete, usable 1.0 product, not merely a successful installer or a code-complete shell.

## 2. Required archive areas

The target product scope includes all of the following areas:

- Friends
- Messages
- Posts
- Comments
- Photos
- Videos
- Groups
- Events
- Marketplace
- Saved Items and Collections
- Reactions

A section is not complete merely because its files are discovered or preserved by a generic fallback. A section is marked supported only after its actual export structure has been reviewed, its parser preserves source provenance, and representative non-personal fixtures and tests cover the observed structure. Unsupported variants must remain visible as unsupported or fallback-preserved rather than being described as fully parsed.


### 2.1 — 1.0 delivery priority

The archive may expose many Facebook sections, but they are not equal release priorities:

- **Core 1.0 workflows:** backup discovery/import/recovery; Friends; Messages and attachments; Posts, Comments, Likes & Reactions; Photos & Videos and unified media; Exact/Fuzzy Search with Arabic normalization; Semantic Search; Visual AI Search for local image contents; local AI Assistant with evidence citations; privacy controls; and a cohesive, usable Windows desktop UI.
- **Basic coverage only before 1.0:** Marketplace, Payments/Payment History, and other low-use sections. Keep existing safe, local, bounded import/fallback behavior where available, but do not expand complex field mapping, inferred transaction semantics, dedicated advanced workflows, or specialized filters ahead of the core.
- **Required 1.0 capabilities with opt-in runtime:** Semantic Search, Visual AI Search, and the local AI Assistant must be implemented, integrated, tested, and usable in 1.0. They remain independently disabled by default and download/load models only after explicit user enablement. Their failures must never block ordinary import, browsing, or Exact/Fuzzy Search.

A low-priority section's unreviewed variants are not a 1.0 blocker unless they affect a core workflow. This prioritization changes implementation order, not the requirement to label unsupported formats honestly.

## 3. Desktop UI and UX

- Windows desktop application using Electron, React, and TypeScript.
- Windows is the supported build and validation platform. CI verification and installer packaging run on Windows GitHub-hosted runners; do not add Linux/macOS build targets or Linux-specific release tasks unless the product owner explicitly changes this decision.
- The interface must be a genuinely modern desktop application. Do not reproduce Facebook's exported HTML appearance or treat a sidebar/color refresh as a complete redesign.
- Workspaces should be cohesive and interconnected, with consistent navigation, search, filters, pagination, detail views, and source references.
- Do not remove useful existing functionality merely to simplify a redesign.
- Beta UI is a review milestone; usability and visual quality remain part of the 1.0 acceptance criteria.

## 4. Accounts, backups, and local data

- Support multiple Facebook accounts.
- Each account can have multiple independent backup snapshots.
- Keep snapshots separate; importing a new backup must not silently merge it into or overwrite another snapshot.
- Original export files and ZIP archives are read-only inputs. Read them from their selected local locations; do not upload, copy wholesale, or commit them to the source repository.
- Imported records and indexes belong in the application's local SQLite database. Media bytes remain in the original backup and are read/streamed locally.
- Preserve source paths, file/card positions, raw values, and provenance so results can be traced back to the original archive.
- Within a message card, collapse repeated attachment references that resolve to the same archive-relative file. When an `<a href>` wraps an image/audio/video element, preserve the actual media element's kind rather than inferring it from the filename or counting the wrapper link as another attachment.

## 5. Five-level search system

Search is a core product feature and has five distinct levels. These levels solve different problems and must not be conflated.

### Level 1 — Exact Search (no AI)

- Reliable literal/text search for words and exact phrases.
- Search all imported record titles, bodies, normalized text, and supported metadata, including messages and records classified sensitive. Contact fields intentionally kept outside record title/body remain excluded.
- Search file names and archive paths where appropriate.
- Support section, account/snapshot, and UTC date-range filters where the underlying date is reliable. Exclude records with missing or ambiguous `event_time_utc` values while a date filter is active; never guess a timezone.
- For legacy HTML exports, a localized date may be normalized only when the same source file contains an explicit UTC offset in its Facebook export footer and the date matches a reviewed locale format. The original date text must remain unchanged. Unsupported formats, missing/conflicting offsets, and ambiguous dates must keep `event_time_utc` null; do not infer historical daylight-saving rules from the computer's current timezone.
- Preserve the existing fast local SQLite FTS5 search as the baseline.
- Exact search remains available whether or not AI features are installed or enabled.

### Level 2 — Fuzzy Search (no LLM)

- Tolerate likely typing mistakes: missing, extra, substituted, or transposed characters.
- Include Arabic-aware normalization, including alef variants (أ, إ, آ, ا), removal of diacritics and tatweel, and other carefully tested normalization rules.
- Allow the user to tune the similarity/strictness threshold.
- Rank likely matches and distinguish fuzzy matches from exact matches in the results.
- Do not rely on an LLM or embeddings for typo tolerance.
- Avoid silently merging distinct words through overly aggressive normalization.

Example: a query such as `Alexandrea` can suggest or find `Alexandria`.

### Level 3 — Semantic Search (required 1.0 capability; opt-in local embeddings)

- Search by meaning and context, including natural-language queries whose wording differs from the archived text.
- Use a multilingual embedding model that runs locally. The embedding model is distinct from an LLM.
- When Semantic Search is enabled, generate and persist embeddings incrementally during the import pipeline for all imported records as they are saved; do not require a separate full archive re-import or an all-at-once post-import pass.
- If the user enables Semantic Search after records have already been imported, backfill the semantic index for all existing records without re-importing the original archive.
- Process embeddings in bounded batches and expose index/model progress and failure state.
- Persist checkpoints so indexing can resume after the app closes or an error occurs.
- If embedding generation fails, preserve successfully imported archive records and the other search levels. Semantic indexing errors must not turn an otherwise successful source-file import into an archive-import failure.
- Track the embedding model/version. When it changes, support a controlled rebuild of the semantic index.
- Semantic indexing is disabled by default for privacy and resource control, but the capability is required in 1.0. It consumes no model resources until enabled. Model files may be downloaded only after the user enables the feature; after installation, embedding generation and search run locally.
- Do not send archive content to an external embedding service.

### Level 4 — Visual AI Search (implemented opt-in local image analysis; hosted synthetic integration passed; real-archive validation remains open)

- Find photos by natural-language descriptions of their visual contents, not by filename alone.
- Generate short image captions locally and embed those captions with the existing multilingual E5 model so Arabic or English queries can match them.
- Persist a separate model-versioned caption/index job per eligible image; indexing must use bounded batches, resume after interruption, and expose progress and failure state.
- Read image bytes from the selected directory or ZIP only. Original files remain read-only and are not copied into the app database.
- Keep Visual AI Search disabled by default. Download its image-caption model only after explicit opt-in; keep the caption model and E5 inference local.
- Include all discovered still-image assets, including message-linked attachments, whenever Visual AI Search is enabled. The legacy message-search preference does not gate visual indexing.
- Search match scores are ranking signals, not guarantees. Caption-based retrieval may miss small/background objects, multiple objects, or relationships not mentioned in the generated caption. Validate recall and false positives against representative real photo libraries before 1.0 acceptance.
- The first implementation covers supported still-image formats; video-frame understanding is a separate capability and must not be claimed until implemented and tested.

### Level 5 — AI Assistant (required 1.0 capability; opt-in local LLM)

- Accept multi-part natural-language questions and tasks over the local archive.
- Retrieve relevant records, apply appropriate filters, and assemble evidence-grounded summaries or answers.
- Support tasks such as summarizing a topic over a date range, identifying conversation participants, finding when a subject was discussed, and comparing relevant archive records or snapshots.
- Every substantive answer must include navigable references to the source records/files and their account/snapshot context.
- The assistant must say when evidence is incomplete or unavailable; it must not invent conversations, people, dates, or facts.
- The LLM is a separate component from the embedding model. AI Assistant is required in 1.0 but independently disabled by default for privacy and resource control. Local model execution is mandatory; archive content must not be transmitted to an external AI provider automatically.
- If a model is unavailable or disabled, Exact, Fuzzy, and any enabled Semantic Search or Visual AI Search must continue to function independently.

### Unified search experience

- Provide one coherent search workspace that exposes the five levels without making them appear to be the same algorithm.
- Let users see why a result matched (exact, fuzzy, semantic, or visual) and inspect the source context.
- Keep section and snapshot filters consistent across levels wherever technically applicable.
- Search exports must retain source provenance and match type/rank where available.

## 6. Message-search compatibility and local data protection

- The earlier message-search opt-in policy was superseded by the explicit all-record local indexing decision implemented in migration 011.
- All imported message text is eligible for global Exact/Fuzzy Search and, when enabled, Semantic Search. Message-linked still images are eligible for Visual AI Search when that feature is enabled.
- The legacy message-search preference remains pinned on for compatibility with older settings and database versions; it cannot suppress indexing.
- Message content remains classified as sensitive for display, diagnostics, and security review. Never write message text, sensitive labels/values, or Search History content into logs or diagnostic exports.
- Conversation-scoped all-word search continues to use a short-lived in-memory FTS5 index for the selected conversation.
- Clearly document that local search can surface sensitive imported content; users must protect the Windows account and local SQLite database.

## 7. Import and indexing behavior

- Import supported sections sequentially and safely, with per-file progress, diagnostics, retries, and durable checkpoints.
- Keep per-file database writes atomic; a failed retry must not erase the last successful imported records.
- Build the unified standard full-text search index for every imported record, regardless of sensitivity metadata.
- Build fuzzy-search support from eligible normalized searchable text without requiring a cloud service or LLM.
- If Semantic Search is enabled, generate embeddings during import in bounded batches. Also backfill older imported records when enabled later.
- Indexing must preserve sensitivity classification but not use it as an inclusion gate; the legacy message-search setting cannot suppress global indexing.
- Search-index/embedding failures must be reported separately and recoverably, without discarding imported records or preventing non-AI search.
- The app must not fetch external URLs from the archive or transmit archive contents as part of import.
- External references may open in the operating system's default browser only after an explicit user action. Normalize Events and Saved Items URLs with the shared validator both at import time and when reading persisted records; allow only well-formed HTTP/HTTPS URLs up to 4,096 characters and reject embedded credentials. Validate again in the main-process IPC method; never enable arbitrary renderer navigation or automatic URL fetching.
- Marketplace imports may merge matching listing/detail files to fill fields such as description, price, category, and identifiers while retaining all source references. Seller and raw source fields stay in the local provenance payload unless a separately reviewed product decision explicitly approves displaying them; they are not global-search fields.

## 8. Media library

- Default to 100 items per page.
- Let the user choose 50, 100, or 250 items per page.
- Provide Grid and List views.
- Filtering and search must happen before pagination. Do not use a fixed first-N query limit that silently hides the rest of the library.
- Keep media linked to its local original source and supported archive context. Do not copy media bytes unnecessarily.

## 9. Local AI configuration (required 1.0 capability; opt-in runtime)

- Semantic Search and AI Assistant are required 1.0 product capabilities, but must not be required for core archive browsing, import, Exact Search, or Fuzzy Search to function.
- Semantic Search and AI Assistant can be independently enabled/disabled at runtime; both must be fully implemented and validated before 1.0.
- Provide clear model state, configuration, local resource controls, and recovery/re-index actions.
- Do not download large model files without the user's explicit enablement.
- No automatic cloud processing, analytics, telemetry, remote crash reporting, or archive uploads.

## 10. Development and delivery rules

- The combined **Import All** orchestration must have regression coverage that exercises supported section importers together against one synthetic snapshot, checks the resulting database records, and verifies source-file processing states. Individual importer tests remain necessary and do not replace cross-section integration coverage.

- Work directly on `main` unless a separate branch is explicitly agreed.
- Work in coherent batches and complete connected tasks without asking the owner to approve every small technical step.
- Prioritize primary archive features, importer coverage, search, and privacy correctness before UI/UX redesign.
- Promote an archive section from filename-only to sampled only after a structure sample has been reviewed; implement only the observed variant and preserve generic fallback for unknown layouts. When a section has both JSON and HTML evidence, keep the importers complementary and aggregate their results in Import All. For Groups, only the sampled title/date card variant is parsed; the alternate observed HTML layout remains generic fallback until its field structure is reviewed. Keep UI-only PR #42 deferred until core feature coverage is complete.
- Do not silently change approved product decisions. Discuss material scope or privacy changes first.
- Keep the decision record, roadmap, README, and implementation status aligned.
- Add tests and update documentation for meaningful features.
- Protect existing functionality; do not remove features simply to reduce implementation effort.
- Avoid repeated installer builds for tiny changes. Batch work, run relevant tests/type checks/builds, then verify the resulting CI run.
- Stop to ask only when a genuine product-level decision, conflict with an approved decision, or indispensable missing source sample blocks progress.
- Never ask the owner to upload a personal Facebook backup to GitHub or another external service. Use synthetic, non-personal fixtures in the repository.
- Code signing is not a substitute for finishing core product functionality and is not the priority ahead of the 1.0 feature and quality gates.

## 11. Completion and evidence rules

A feature is complete only when its implementation, tests, user-facing behavior, and documentation agree. For parser coverage, evidence must come from reviewed export structures and representative fixtures. For search quality, tests must cover Arabic and English, exact phrases, missing/extra/substituted/transposed characters, similarity thresholds, semantic paraphrases, privacy exclusions, indexing recovery, and source references. Performance and privacy checks are required before 1.0. Synthetic 50,000-record Exact/Fuzzy search measurements are useful regression evidence, but must not be presented as a substitute for timing real directory and ZIP imports, media indexing/streaming, semantic indexing, or a complete real backup. Do not use universal millisecond thresholds across different hardware; record corpus size, machine context, and observed timings.

---

## Implementation status snapshot

This section is deliberately a status snapshot, not a promise that every feature has passed real-archive validation.

**Latest verified automation (3 December 2026):**

- Verified code commit: `4dd90b59e8a215073099a42f3ff421228b437b7f`. CI [run 46989555256](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555256) and Windows installer [run 46989555265](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555265) passed; Windows validation included TypeScript, 462 tests across 75 files, PowerShell validation, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall.
- The [test artifact](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555265/artifacts/15662398907) expires 16 December 2026. Installer SHA-256: `900063a70378e6c5f603f2873ab6da43a388e6f5373a60c0f480e66875735139`; artifact digest: `bd7c054ae52db0e41861cddb264fe55e87ca47e864f3ccc0dd94423f27423ace`.
- Real model smoke [run 46869770348](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46869770348) passed hosted Windows loading and inference for multilingual E5 and Qwen. This verifies model/runtime compatibility, not search relevance, answer quality, citation entailment, or owner-device performance.
- The installer is unsigned because no trusted Authenticode certificate is configured. The latest published release remains `v0.1.0-beta.2`; package version `0.2.0` is not stable 1.0.
- Full real-archive validation and clean owner-device acceptance remain release gates.

- Implemented Exact Search: local SQLite FTS5, quoted phrase matching, Arabic normalization, section filters, metadata lookup for file paths/file names/source dates, and inclusive UTC date-range filters.
- Implemented Fuzzy Search: typo-tolerant token expansion and edit-distance scoring for insertion, deletion, substitution, and adjacent transposition, with a configurable threshold and the same reliable UTC date-range filter. Regression tests exercise Arabic alef/diacritics/yaa-maqsura normalization, compatibility ligatures, one-character fuzzy matches, and threshold-based false-positive rejection.
- Historical implementation note (superseded by migration 011): message content was excluded from global search by default and stored in a separate index only after explicit opt-in. Current behavior indexes all imported message records in unified global FTS5.
- Implemented Semantic Search foundation: multilingual local embeddings (runtime opt-in), persisted versioned vectors, incremental import-time jobs, backfill, restart recovery, retry, and UTC date-range filtering. Actual model downloads and inference passed on hosted Windows in run 46869770348. Semantic ranking quality, resource use, and performance on the owner's device and real archive remain to be validated.
- Implemented AI Assistant foundation: independently user-enabled local `onnx-community/Qwen2.5-1.5B-Instruct` Q4 runtime, local evidence retrieval, citation-ID validation, conversation context, and source-file navigation. The previous 0.5B candidate failed the product-level synthetic citation test twice; the 1.5B model passed the hosted Windows synthetic SQLite integration test in run `47057373194`, returning the expected Atlas post and its valid `[S1]` citation. The same run passed an E5 Arabic-to-English ranking test and an end-to-end Visual AI Arabic-query retrieval test on synthetic fixtures. These controlled results do not establish real-archive relevance or citation entailment, Arabic answer quality, or adversarial prompt-injection resistance. Owner-device resource use and real-archive quality remain open acceptance gates.
- Implemented hybrid AI Assistant evidence ranking: bounded lexical BM25 and optional semantic results are merged with reciprocal-rank fusion; matching records gain a combined rank contribution, and lexical retrieval remains the fallback when semantic search is unavailable.
- Implemented Events workspace for reviewed RSVP/invitation/hosted JSON formats, Marketplace listings workspace for the reviewed `items_selling_v2` + label-value pair, and Saved Items workspace for the reviewed `saves_v2` JSON collection plus the sampled HTML card layout. Other Saved Items collections and layouts remain fallback.
- Added Following and Followers HTML parsing for the sampled relationship-card variants, plus conservative JSON relationship-list parsing. HTML structure is sampled; JSON variants still need real-export validation. Both are integrated into Import All, searchable by display name, and preserve source provenance.
- Implemented the sampled Profile Information `table._4nkx` parser for one-header/one-value rows; records remain sensitive-classified but are now included in global search under migration 011, while the second sampled layout remains fallback.
- Implemented sampled Pages HTML card parsing with one searchable record per recognized page card and source provenance.
- Implemented Calls and Messages HTML card parsing for the sampled call-detail structure; records remain sensitive-classified but are now included in global FTS5 under migration 011.
- Implemented Other Activity HTML card parsing for both sampled repeated-card structures, including nested list content preserved as visible body text without assigning input semantics. Search History HTML cards are imported as sensitive title/date-only records into Other Data; their populated title field is included in global FTS5 under migration 011. The Semantic Search queue test confirms jobs are created for these sensitive records when Semantic Search is enabled and remain queued when the legacy message-search setting is turned off; the raw date remains separate metadata and is not part of the embedding text.
- Implemented media library pagination: 100 items by default, selectable 50/100/250, Grid/List views, and filtering before pagination.
- Message content in populated record title/body/normalized-text fields is eligible for global search and local AI Assistant evidence under migration 011, regardless of the legacy message-search setting. The setting remains pinned on for compatibility; neither AI feature uploads archive content to an external inference endpoint. Data retained only in `payload_json` is not automatically flattened into the full-text or assistant evidence context.


## UI workspace organization

The renderer presentation must be a true replacement, not a wrapper or CSS layer over the former UI. The current renderer mounts `workspace/ArchiveWorkspace.tsx` and imports `workspace.css` only. The previous `desktop/ArchiveDesktop.tsx` and `desktop.css` files are deleted. Overview, Messages, Media Library and Archive Files each own a different screen composition, while the controller, preload API, IPC, SQLite and local model services remain outside the presentation layer.


## Source-level privacy/security review (2026-12-02)

- [x] Confirmed the main BrowserWindow uses context isolation, disables Node integration, and enables the renderer sandbox; packaged mode loads the bundled renderer, while unexpected navigation, redirects, new windows, and browser permissions are denied.
- [x] Confirmed the renderer has a restrictive Content Security Policy and a purpose-specific preload API rather than raw filesystem or unrestricted IPC access.
- [x] Reviewed the archive-media protocol: opaque numeric asset IDs, current-snapshot scoping, MIME allowlist, validated archive-relative paths, byte-range handling, no-store/nosniff headers, and generic renderer-facing errors.
- [x] Reviewed ZIP path normalization and rejection of absolute, drive-qualified, parent-traversal, duplicate-normalized, and symbolic-link paths, plus bounded reads.
- [x] Reviewed structure-only anonymized diagnostics and integrity-checked local database backup/restore recovery. Relevant automated regression tests pass in the Windows CI suite.
- [ ] Clean-device and full real-archive validation remain required before stable 1.0.0.


## Renderer replacement decision (6 December 2026)

The previous UI must be erased, not cosmetically refreshed. Replace the presentation layer with independent, reference-led workspaces: Equa-inspired Home, Messenger Desktop Messages, Photomator Media Library and OneCommander Archive Files. Delete old reusable shell components and old CSS files. Keep the existing controller, SQLite/IPC boundaries, source provenance, pagination, read-only backup access and local model features. Never present synthetic sample identities, profile photos, messages or archive counts as actual user data.

## UI/UX implementation status (7 December 2026)

The former renderer component and stylesheet are replaced by the new `ArchiveWorkspace` presentation root and `workspace.css`. The new component uses the existing controller model and introduces independent Overview, three-pane Messages, dark Media Library, file-manager Archive Files, People, Activity, Search & AI and record browsing layouts. Import, comparison, database tools, local media streaming and local AI actions remain connected through the existing controller.

Hosted verification is recorded against commit `d84e80d5b73026f5856aab8d42732c4480bc9dee`: CI run `47728061861` passed TypeScript, 489 tests across 78 files (3 skipped), Electron build and five 1664×967 screenshot captures; Windows run `47728061898` passed TypeScript, tests, PowerShell validation, NSIS packaging, packaged-output verification and hosted install/launch/uninstall smoke testing. The personal-use installer (artifact `16020043937`) is unsigned because no Authenticode certificate is configured. Screenshot fixtures use synthetic data only. Full real-archive testing, Arabic/mixed-direction review, display scaling and owner-device visual acceptance remain open.


## Owner visual rejection and revised UI quality gate (7 December 2026)

The initial 7 December renderer replacement is not accepted visually. Although its code passed CI and its screens mounted in Electron screenshots, the owner judged the interface flat, dated, too pale and too similar to Windows XP-era software. Technical verification must not be described as design acceptance.

The design record is corrected: "Equa" was a Dribbble dashboard concept rather than an actual desktop application. It may be used only as a loose moodboard. Reference research for actual workspace behavior must use real product interfaces, including Messenger Desktop, Photomator and OneCommander.

The new visual direction is a cohesive graphite/deep-navy desktop system with purposeful surface elevation, visible layering, restrained light and blur, higher text legibility, meaningful states and page-specific information hierarchy. This is not permission to add decorative shadows without improving grouping, focus or scanability.

The depth-first CSS pass is implemented and committed in `248f7310c46817c700a14a650ac28f024e53cc66`. CI run `47755724100` passed TypeScript, 489 tests across 78 files (3 skipped), Electron production build and five 1664×967 captures. Windows run `47755724123` passed packaging and hosted install/launch/uninstall smoke testing. The full-resolution captures were inspected after download. The result is an improved design candidate, not final owner acceptance: Arabic/RTL, display scaling, real archive data and target-device review remain open. The generated 0.2.4 installer is an unsigned personal-use test build, not a stable release.


## Functional UX decisions (7 December 2026)

- Overview presents the user's primary path in order: inspect the selected export, import supported content into the local database, then explore and search imported records. Import coverage must report processed, waiting, unsupported, empty, and failed files without presenting synthetic totals as real archive data.
- The top-bar search is explicitly archive-wide. Search inside Messages is explicitly scoped to the selected conversation; changing conversations clears that conversation-local query and prior message rows so results cannot be mistaken for content from the newly selected thread.
- Message timelines are visually grouped by the local calendar day represented by each exported timestamp. Pagination must preserve the active conversation-local query and expose first / previous / next / last navigation.
- Ctrl+K focuses the archive-wide search field. This shortcut must not change the search scope or trigger a search until the user submits the query.
- These changes are presentation and navigation improvements only. They do not change import schemas, message ordering, SQLite pagination, search-index policy, or the read-only nature of original archive files.


## Functional UX implementation verification (7 December 2026)

The first functional UX pass is committed in `414830e8cd6eeabdd318541e48c4489a1defa6e1`. It adds an explicit inspect → import → search path in Overview, import inventory coverage and follow-up actions, scoped search labels and Ctrl+K global-search focus. Messages groups the visible timeline by calendar day, displays conversation-local match / page ranges, and preserves the local query across first / previous / next / last pagination. Switching conversations or changing the local search clears stale content and the previous thread query.

Verification: CI run `47769988383` passed TypeScript, 490 tests across 78 files (3 skipped), Electron production build, and five 1664×967 preview captures. Windows run `47769988425` passed TypeScript, tests, PowerShell validation, NSIS packaging, packaged-output verification and hosted install / launch / uninstall smoke testing. The preview images are synthetic HTML fixtures mounted into Electron and styled with current workspace CSS; they are not live React interaction tests, real-archive screenshots, or owner-device acceptance. No import schema, database query, pagination contract, search-index policy, or original-archive write behavior changed.


## Aurora Glass renderer and component-kit status (9 December 2026)

PR [#48](https://github.com/Alkbany/facebook-archive-explorer/pull/48) replaced the former renderer presentation with the Aurora Glass shell, typed feature screens, reusable UI primitives and Night/Day themes. Follow-ups [#49](https://github.com/Alkbany/facebook-archive-explorer/pull/49)–[#53](https://github.com/Alkbany/facebook-archive-explorer/pull/53) added grouped local search and actions to Ctrl+K, centralized the command-palette copy, and expanded the development-only component kit with Select, Switch, Tabs/TabPanel, Toast, Tooltip, Skeleton and keyboard-accessible Menu.

PR #53 was squash-merged into `main` as commit [`2048f85`](https://github.com/Alkbany/facebook-archive-explorer/commit/2048f852a0c891f30974e71c5b7c5d74828e1653). Post-merge CI and installer verification are tracked in [the workflow runs](https://github.com/Alkbany/facebook-archive-explorer/actions); do not treat a merge as a passing build until those checks complete.

These renderer and component-kit changes preserve the existing local-first architecture, read-only original archives, typed preload boundary, import pipeline, SQLite ownership and local AI services. The component-kit showcase does not imply complete production-screen migration. Modal/dialog and drawer primitives, further state-hook decomposition, real-archive review, Arabic/RTL and Windows accessibility acceptance remain open.
