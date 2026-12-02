# Roadmap

> **Latest passing Windows integration baseline (2026-12-02):** current `main` commit [`038c9e9`](https://github.com/Alkbany/facebook-archive-explorer/commit/038c9e9e9b078e9b7eed452867b38e91ec00c3a1) passed [Windows CI](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46858173950) and the [Windows installer workflow](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46858173952). Both workflows completed successfully on this exact commit. The installer workflow includes NSIS packaging and hosted install/launch/uninstall smoke tests; it does not replace manual clean-device testing. Completed parser items mean reviewed implementation plus automated fixtures, not validation against every real Facebook export variant.

> **Current search privacy behavior (2026-12-02):** Sampled sensitive sections have independent global Exact/Fuzzy Search opt-ins. The default remains off; section-scoped searches scan their own sensitive records on demand. These records are not added to FTS5 or Semantic Search embeddings. Exact Search applies normalized filters in SQLite before pagination. Ordinary indexed Fuzzy Search checks at most 3,000 vocabulary candidates per query term; opted-in sensitive-section Fuzzy Search scans at most 50,000 records on demand. The sensitive Fuzzy boundary has a regression test, while large-section latency and false-positive quality still need wider benchmark coverage.

> **Versioning:** `v0.1.0-beta.1` and `v0.1.0-beta.2` are candidates for the same `0.1.0` milestone. The next feature milestone begins at `v0.2.0-beta.1`; later feature milestones advance the minor number. `.beta.n` counts repeated candidates for one target version. `v1.0.0` remains gated on the stable-release checklist.

## Milestone 0 — Foundation

- [x] Confirm Electron + React + TypeScript architecture.
- [x] Run application verification CI on `windows-latest`; keep the product build and installer validation Windows-focused with no Linux build target.
- [x] Upgrade the app runtime from end-of-life Electron 37 to supported Electron 45.4.1; CI verifies the sandboxed preload, tests, renderer/main build, and Windows installer.
- [x] Define local-first privacy and repository safety rules.
- [x] Build the desktop shell and verify its production build in CI.
- [x] Add the section evidence catalogue and Arabic search normalization.
- [x] Add the SQLite runtime, versioned migrations, and initial FTS5 schema.
- [x] Add a safe archive-relative path resolver and unit tests.

## Milestone 1 — Storage and discovery

- [x] Select a local export directory through the native folder picker.
- [x] Inventory filenames and basic file formats without opening file contents.
- [x] Persist account labels, independent backup snapshots, discovery runs, and source-file metadata.
- [x] Show saved backup inventories from the local database.
- [x] Validate each file-open path component and reject symbolic links.
- [x] Add SQLite driver, migration runner, and repositories.
- [x] Add one-click sequential import orchestration for the reviewed Friends, Messages, Posts, Comments, Likes & Reactions, and sampled Photos & Videos importers.
- [x] Add a cross-section Import All integration test that runs the reviewed Events, Marketplace, and Saved Items JSON importers together and verifies stored records plus completed source-file states.
- [x] Report live per-file progress from all supported section importers over a narrow IPC event channel.
- [x] Serialize import requests and prevent backup switching while an import is active.
- [x] Recover interrupted section imports and Import All runs across all snapshots during application startup, with safe Diagnostics and an atomic SQLite savepoint.
- [x] Persist each source-file result atomically so completed files are durable checkpoints and interrupted files can be retried safely.
- [x] Tag generic JSON/HTML/text fallback results and migrate existing fallback records so future reviewed parsers can promote them once without repeatedly retrying unsupported layouts.
- [x] Replace a source file's previous records atomically on retry, removing obsolete full-text search rows and media links while retaining the last successful data when a retry fails.
- [x] Keep per-file record counts and saved-backup summary totals aligned with the records currently stored, not historical import attempts.
- [x] Add user-controlled pause/resume at file boundaries without interrupting an active file transaction.
- [x] Add archive integrity reporting for record-count mismatches, cross-snapshot records/media links, missing media sources, invalid media metadata, and unfinished import markers.
- [x] Add ZIP selection and streaming ZIP entry discovery.
- [x] Commit discovery batches atomically so late ZIP validation failures roll back the entire inventory rather than leaving partial rows.
- [x] Read HTML/JSON-sized entries from ZIP archives on demand without extraction.
- [x] Stream ZIP media from the original archive with byte-range support, including deflated entries.
- [x] Share the same nested Facebook export section-path classifier between directory and ZIP discovery.
- [x] Classify the previously listed legacy root-level Facebook sections consistently, including the `security_and_login` alias, with regression coverage for unknown sections.

## Milestone 2 — First reliable parsers

- [x] Implement and test the five known Friends HTML file structures.
- [x] Classify the current nested Accounts Center directory layout into the app's archive sections.
- [x] Parse the observed TNG `connections/friends/your_friends.json` `friends_v2` collection into the searchable Friends directory while keeping raw contact fields out of search.
- [x] Parse the observed TNG Groups `group_posts_v2`, `group_comments_v2`, and `groups_joined_v2` collections into the local Groups workspace, preserving the original JSON payload.
- [x] Add synthetic, non-personal HTML fixtures for the Friends parser and importer.
- [x] Store Friends records with source-card provenance; keep optional contact details outside FTS5.
- [x] Report missing-name cards and unrecognized Friends page structures.
- [x] Implement and test the observed message HTML structure and local media references.
- [x] Render Messenger sender names and message bodies with automatic bidirectional text direction and start-aligned multiline text for Arabic/English conversations.
- [x] Parse the observed Accounts Center Messenger `message_*.json` chunks and link only local photo/sticker media without enabling global message search.
- [x] Add synthetic fixtures for message cards, reactions, call-event text, and attachments.
- [x] Deduplicate linked message attachments by archive-relative path and retain the media type from the actual image/audio/video element instead of the enclosing link.
- [x] Implement the sampled Posts card parser/importer with local media references and searchable activity browsing.
- [x] Parse the observed TNG `your_posts__check_ins__photos_and_videos` timeline JSON chunks into the Posts workspace and link only discovered local post media.
- [x] Implement the sampled Comments activity-card parser/importer with separate activity, group, body, and raw-date fields.
- [x] Add a sampled Pages HTML importer for the standard `div.pam._3-95` card and the schema-v2 page heading/secondary `div._3-8y._3-95` layout. The additional heading and detail text are stored as generic searchable records without retaining hrefs or media paths; unknown layouts remain in generic fallback.
- [x] Add a privacy-preserving Calls and Messages HTML card importer for the sampled repeated `div.pam._3-95` + `div._2let` structure; preserve call details and raw dates as sensitive records excluded from global FTS5.
- [x] Add a conservative Other Activity HTML card importer for both sampled repeated-card layouts, preserving one searchable record per card with title, body, raw date, and source-card provenance. The nested-list variant is retained as visible body text, not parsed into semantically labeled fields; unknown layouts remain in generic fallback.
- [x] Expose reviewed Other Activity cards in a dedicated paginated Activity feed with section-scoped title/body/path/raw-date filtering.
- [x] Add sampled Ads HTML card parsing for both observed repeated-card variants: `div._2lek` action label and `div._3-96._2pio` title; retain raw dates and keep external hrefs out of imported text.
- [x] Add sampled Apps & Websites HTML card parsing using the observed repeated card + `div._3-96._2pio` title + raw-date structure.
- [x] Add Marketplace HTML card parsing using the sampled repeated card + `div._3-96._2pio` title + `div._3-96._2let` details + raw date, in addition to the reviewed Marketplace JSON importer.
- [x] Add Groups HTML card parsing for the sampled repeated `div.pam._3-95` cards with `div._3-96._2pio` group titles and `div._3-94._2lem` raw dates, alongside the existing Groups TNG JSON importer; unrecognized Groups HTML remains in generic fallback.
- [x] Add the sampled Events HTML importer for nested `div._2let > div._3-95` cards and aggregate it with Events JSON for Import All and the standalone Events action. HTML records appear in the Events workspace with visible text and raw dates only.
- [x] Add sampled About You HTML two-cell table parsing; preserve label/value locally as sensitive records excluded from global FTS5.
- [x] Add the sampled Search History HTML importer for 741 repeated `div.pam._3-95` cards with `div._3-96._2pio` titles and `div._3-94._2lem` raw dates. Store title/date only as sensitive records, omit all body/link content, keep global FTS and Semantic Search embeddings disabled, and expose the records through Other Data.
- [ ] Implement additional activity-card sections beyond the reviewed Posts, Comments, Likes & Reactions, and Other Activity structures.
- [x] Add a bounded local-only anonymized HTML/JSON structure-sample exporter so real archive layouts can be reviewed without uploading the full backup; sample selection is round-robin across known sections so large sections cannot starve smaller ones, and unknown folder labels share one capped bucket; review remains required before sharing.
- [x] Review the uploaded 2026-12-01 anonymized structure sample (45 files across 22 section labels); document the six files skipped by the sampler's 256 KiB ceiling and distinguish that diagnostic ceiling from the import readers' limits. The sample confirms Messenger HTML contains image/audio/video elements but does not establish parser compatibility for every card.
- [x] Review the uploaded 2026-12-02 schema-v2 sample (45 entries across 22 section labels). It confirms both Following & Followers HTML name variants across three files, a Saved Items HTML card layout with 90 repeated cards, Search History with 741 repeated title/date cards, a second Other Activity card layout with nested list content, and three Photos & Videos HTML layouts including two-cell per-photo metadata tables. No Following & Followers JSON file was sampled, so that JSON shape remains unverified.
- [x] Implement the observed Likes & Reactions card parser and snapshot-scoped importer.
- [x] Add a schema-agnostic JSON fallback importer that preserves source values, safely extracts text, and keeps unreviewed sections out of full-text search.
- [x] Report accurate JSON fallback truncation diagnostics, including exact skipped-entry counts, without flagging files that contain exactly the configured limit.
- [x] Report exact per-file truncation diagnostics for reviewed Events, Marketplace, Saved Items, and Groups importers, applying record caps across the full source file.
- [x] Report exact nested external-context omissions when an individual Saved Item exceeds its 100-reference limit.
- [x] Display safe numeric truncation details in Import Diagnostics while keeping raw issue context JSON and archive payloads private.
- [x] Add a bounded generic HTML fallback for unreviewed sections, preserving visible text and source provenance while keeping sensitive sections out of full-text search.
- [x] Keep the standalone Saved Items action in parity with Import All: import both reviewed `saves_v2` JSON and sampled HTML cards, aggregate progress/results, and cover the dedicated HTML path with synthetic tests.
- [x] Keep the standalone Marketplace action in parity with Import All: import reviewed JSON listings/details and sampled HTML cards, show HTML records in the Marketplace workspace, aggregate progress/results, and cover the HTML path with synthetic tests.
- [x] Add the sampled Security & Login Information HTML table parser: separate two-cell table rows into local label/value records, retain provenance, keep the section excluded from global search, and promote prior generic fallback records; preserve non-table layouts through generic fallback.
- [x] Add the sampled Profile Information HTML table parser: one record per label/value row, local field provenance, sensitive classification, and no global search indexing; cover the observed table shape with synthetic fixtures.
- [x] Add sampled Following & Followers HTML card parsing (the reviewed div.pam._3-95 variants) and conservative JSON relationship-list parsing, with display-name-only indexing, optional UTC timestamps, unsupported-shape fallback, and synthetic parser/Import All fixtures. Filename/path classification supports both followers_and_following and following_and_followers directory spellings; the JSON importer is explicitly labelled unverified because no JSON file was present in the reviewed sample.
- [x] Upgrade the local anonymized diagnostic exporter to schema v3 with bounded HTML nesting paths, text-length buckets, link-kind counts, table-shape summaries, and 256 KiB HTML-prefix sampling for larger files; keep oversized JSON explicitly skipped rather than parsing truncated JSON, and continue excluding all text values, hrefs, attributes, and original paths.
- [x] Add a dedicated Groups workspace for the three reviewed TNG activity collections, with group/author fields shown only where present in the observed source objects. Keep it isolated from the generic Other Data section selector.
- [x] Add a paginated Other Data workspace for browsing preserved HTML/JSON/text records by section, with source provenance and sensitivity labels.
- [x] Add a bounded plain-text fallback for discovered `.txt` files, preserving original text while limiting full-text indexing and respecting section sensitivity.
- [x] Add a conservative HTML importer for the sampled Payment History card layout; preserve visible values and raw date as sensitive local records without inferring transaction semantics, and keep the records out of global FTS5/Semantic Search.
- [ ] Add schema-specific JSON importers and parser fixtures for additional Marketplace listing formats, collections beyond saves_v2, additional Groups/Pages formats, and remaining sections. Use the local anonymized structure-sample exporter to collect representative shapes without sharing original content.

## Milestone 3 — Media and remaining activity

- [x] Index all discovered image, video, and audio files in one browsable media library, including unlinked media.
- [x] Classify `.mp4` files under Messenger `audio` path segments as audio for both directory and ZIP inventories, while keeping MP4 files in other folders classified as video.
- [x] Serve path-classified MP4 voice clips with the audio MIME type while retaining video MIME for ordinary MP4 videos; cover both cases with regression tests.
- [x] Parse sampled album captions, photo dates, and comment authors/text/dates across the styled and compact card variants; retain observed two-cell per-photo table values as ordered raw pairs without inventing field semantics.
- [x] Read image dimensions from PNG, JPEG, GIF, WebP, Windows BMP, classic TIFF, BigTIFF, HEIC/HEIF, and AVIF headers using bounded 256 KiB prefix reads in batches of 50 when the media gallery opens; resolve HEIF dimensions through the primary item's `pitm`/`ipma` association to `ispe`, reject malformed/ambiguous metadata, and never decode full image pixels. HEIF/AVIF are also enabled in bounded local message previews.
- [x] Stream original gallery images, album covers, and inline conversation image/sticker thumbnails through the local `archive-media` protocol instead of base64-loading them into renderer memory; allow the scheme in `img-src` and `media-src` only, never script or network directives.
- [x] Persist image/video metadata scan attempts in SQLite so invalid or unsupported files do not block later batches across application restarts.
- [x] Read MP4/MOV/M4V/3GP/3GPP ISO-BMFF durations, AVI `avih` durations, and WebM/Matroska Segment Info durations from bounded 2 MiB prefixes (plus a 2 MiB suffix for ISO-BMFF files with end-positioned `moov`); scan up to 10 unscanned videos per gallery opening without loading whole videos.
- [x] Paginate the unified media gallery in SQLite (target: 100 distinct files by default, with selectable 50/100/250 page sizes and Grid/List views), with media-kind filtering and literal file-name/archive-path search performed in the database rather than loading a fixed first 1,000 results into React.
- [x] Paginate photo album indexes and each album's imported photo cards in SQLite (100 per page), with database-side album text/path filtering and total counts instead of fixed 1,000-album / 2,000-photo result caps.
- [x] Link photos parsed from supported album-detail pages to local media assets; unsupported album layouts remain unlinked.
- [x] Import TNG `posts/album/{id}.json` files into the existing album browser with local cover/photo links and preserved raw metadata.
- [x] Events: reviewed TNG JSON variants for responses (`event_responses_v2`), invitations (`events_invited_v2`), and hosted event lists (`your_events_v2` / label-value event blocks), with RSVP preservation, duplicate merging, source provenance, and fallback for unknown shapes.
- [x] Normalize reviewed Groups activity Unix timestamps into UTC when unambiguous, while retaining original values and leaving unsupported timestamps unconverted.
- [x] Marketplace listing support: import `items_selling_v2` from `items_sold.json` and join `your_marketplace_items.json` label/value details by normalized title + UTC creation time. Unknown Marketplace files and conversation/search-history formats remain generic fallback.
- [x] Fill missing Marketplace description fields from the matched label/value details record when the primary listing record omits them; preserve the combined source provenance and keep seller data out of the rendered/searchable listing fields.
- [x] Saved Items JSON support: import `saves_v2` from `your_saved_items.json`, preserving external-context names, source domains, and validated HTTP(S) links.
- [x] Add the sampled Saved Items HTML card importer for repeated `div.pam._3-95` cards with `div._3-96._2pio` titles, `div._3-94._2lem` raw dates, and optional visible details under `div._3-96._2let`; save as `saved_item` records in the dedicated workspace, omit anchor hrefs, and combine HTML + JSON counts in Import All. Unrecognized layouts remain generic fallback.
- [ ] Expand coverage for additional Marketplace listing variants, Saved Items collections beyond the reviewed `saves_v2` JSON and sampled HTML card layout, and additional Groups export formats. The reviewed Groups HTML coverage now also preserves the sampled compact `div._2pin` layout as generic line-by-line text, without assigning field semantics; the observed Groups TNG collections (`group_posts_v2`, `group_comments_v2`, `groups_joined_v2`) already have a reviewed importer.

## Milestone 4 — Browsing and search

- [x] Conversation directory with SQLite-side name/path filtering and 50-conversation pagination; source-order message timeline with 50-message pagination, bounded per-page attachment previews, stale-request protection, and conversation-scoped exact message search.
- [x] Paginated Friends directory with category filters, name/date/path search, and functional workspace navigation.
- [x] Read-only Archive Files browser with status/section filters, path and error-code search, and pagination.
- [x] Standalone Photos & Videos import action reusing the album-index and referenced album-detail import pipeline.
- [x] In-app preview for supported image and sticker attachments (4 MB per-image limit and eight automatic previews per conversation).
- [x] On-demand in-app image/audio/video viewer with native playback controls (24 MB audio/video preview limit).
- [x] Message attachment library with SQLite-backed pages of 100, media-kind filtering, full-library text filtering, and conversation/sender context (no fixed 300-reference cap).
- [x] Stream audio/video directly from original files with byte-range seeking and snapshot-scoped IDs.
- [x] Exact Search: FTS5 literal-term and quoted-phrase search, Arabic-aware normalization, section filters, exact metadata/path search, and JSON export.
- [x] Exact metadata search for archive paths, file names, and raw/normalized dates where the source date is reliable.
- [x] Fuzzy Search (no LLM): local token-vocabulary candidate lookup and Damerau-style distance scoring for missing, extra, substituted, and adjacent-transposed characters, with adjustable similarity threshold and per-result match labels.
- [x] Message global-search privacy control: an independent opt-in setting, off by default, with a separate local FTS5 index; disabling it clears message text from that index. Direct conversation search remains available through a short-lived in-memory FTS5 index scoped to one conversation; it is emptied after each query and does not populate the global index.
- [x] Unified Search UI exposes Exact, Fuzzy, and optional Semantic Search distinctly, with source file/card provenance, match labels, and 250-result offset pagination for large result sets.
- [x] Bound Semantic Search result ranking to the requested page window with deterministic record-ID tie-breaking, avoiding repeated sorted-array insertion for large indexed snapshots.
- [x] Apply inclusive UTC calendar-date filters in Exact, Fuzzy, and Semantic Search; exclude records without a reliable normalized `event_time_utc` while a date filter is active.
- [x] Add database-level Arabic Fuzzy Search regression coverage for alef/diacritic normalization, a one-character typo, and a stricter threshold that rejects the same near-match.
- [x] Extend end-to-end Exact/Fuzzy Search regression coverage to Arabic yaa maqsura normalization, compatibility ligatures, Arabic diacritics, and a stricter typo threshold.
- [ ] Broader Search quality and performance validation against large, complete Arabic/English Facebook exports, including false-positive analysis and date-format edge cases. Exact sensitive-section matching now filters in SQLite before pagination, and a boundary regression verifies the 50,000-record sensitive Fuzzy scan limit; large-section latency and false-positive quality still need broader benchmark coverage.
- [x] Add per-section opt-in controls for sampled sensitive sections in unified Exact/Fuzzy Search, off by default; scan opted-in records on demand without FTS5 or semantic indexing. Keep section-scoped Other Data search independent.
- [x] Apply shared Arabic normalization to section-scoped Other Data filtering at query time, including sensitive sections, without adding sensitive content to global FTS5 or Semantic Search.
- [x] Add section-first Other Data navigation cards with record counts and sensitive-section indicators; retain the dedicated Groups workspace.
- [x] Store normalized UTC event timestamps for unambiguous Unix seconds/milliseconds and timezone-qualified ISO values in Posts, Comments, Likes & Reactions, and reviewed Groups activity imports; retain raw source values unchanged.
- [x] Add date-range controls to Posts, Comments, and Likes & Reactions using stored normalized UTC timestamps. Records with only raw/localized date strings are excluded while a date range is active rather than assigned a guessed timezone.
- [x] Normalize the observed Arabic D/M/YYYY 12-hour HTML dates in Posts, Comments, Likes & Reactions, and Messages only when the same file's Facebook footer explicitly supplies a valid UTC offset; preserve raw dates and leave unsupported/missing-offset values unnormalized.
- [x] Strictly validate timezone-qualified ISO timestamps before UTC conversion, rejecting impossible calendar dates, clock values, and offsets while preserving each original raw value.
- [x] Reuse the same strict timezone-qualified ISO validation in the generic JSON fallback; invalid calendar dates and offsets stay as raw source timestamps instead of receiving permissive JavaScript date normalization.
- [x] Recognize additional common generic JSON date-key aliases for creation, update, last-modified, sent, and event timestamps while preserving raw source values.
- [ ] Validate and expand additional localized HTML date formats, offsets, and historical daylight-saving semantics only when the source export supplies sufficient evidence.
- [x] Searchable Likes & Reactions activity panel with snapshot-scoped results.
- [x] Paginate Posts, Comments, and Likes & Reactions feeds in SQLite-backed pages of 100, with database-side text/date filtering and total counts instead of silent fixed 1,000/2,000-record caps.
- [x] Sampled Photos & Videos root album index import, searchable album summaries, and cover-image association.
- [x] Sampled album-detail parsing, photo captions/dates, comment records, and local photo browsing.
- [x] Aggregate archive comparison for imported records from two snapshots of the same account.
- [x] Snapshot-scoped Import Diagnostics with severity counts, safe messages, and source-file/card references.
- [x] Per-section Import Coverage separating content processing states from media inventory.
- [x] Show parser capability separately from file processing status.
- [x] JSON export of current search results through the native save dialog.
- [x] Detailed diff browsing with before/after values, filters, pagination, and CSV/JSON export.
- [x] Open saved-item and event source links only on explicit user action through validated main-process HTTP/HTTPS handling; keep arbitrary renderer navigation and new windows blocked.

## Milestone 5 — Optional local AI

- [x] **Semantic Search foundation:** local multilingual `Xenova/multilingual-e5-small` feature-extraction runtime, persisted 384-dimensional vectors, and a separate semantic retrieval mode.
- [x] Generate embeddings incrementally between Import All sections and after individual section imports, in bounded batches that do not fail the archive import.
- [x] Backfill eligible existing records when Semantic Search is enabled later; no archive re-import is required.
- [x] Persist model-versioned jobs and vectors in SQLite; reset interrupted processing jobs on restart and allow failed jobs to be retried.
- [x] Show model download/loading/indexing state and progress; Semantic Search is disabled by default and starts downloading only after explicit enablement.
- [ ] Validate actual model download, inference, Arabic/English semantic relevance, storage usage, and performance on a clean Windows device with a representative archive.
- [x] **AI Assistant foundation:** separate opt-in local Qwen2.5-0.5B-Instruct runtime, independent from Semantic Search.
- [x] Retrieve local archive evidence, answer through a bounded local conversation context, and validate citation IDs before exposing navigable source cards.
- [x] Exclude sensitive message content unless the independent message-search setting is enabled; no archive text is sent to a cloud inference provider.
- [ ] Validate real model inference, Arabic response quality, citation completeness, and grounding against adversarial/instruction-like text inside archived content. The small model may be less reliable than larger local models.
- [x] Combine bounded lexical BM25 and optional semantic retrieval rankings with reciprocal-rank fusion, deduplicating records and assigning citation IDs only after final ranking.
- [x] Add question-focused AI Assistant comparison across two saved backups of the same account, with separate evidence retrieval and snapshot-labelled source citations. A synthetic integration test verifies retrieval, labels, prompt scope, and citation provenance; the complete diff remains in the dedicated archive comparison view.
- [x] Require every generated sentence or non-heading line to include at least one valid retrieved citation; withhold the complete answer when coverage is incomplete.
- [x] Add regression coverage that instruction-like text in archived bodies, record titles, source paths, and comparison backup names remains inside JSON-encoded untrusted data and is not promoted into system instructions. Real-model resistance still requires adversarial inference testing.
- [x] Keep Exact and Fuzzy Search independent of the AI Assistant enable/disable setting; model loading and inference remain optional paths.
- [x] Add automated fault-injection coverage proving assistant model-load and inference failures leave archive evidence browsing, Exact Search, and Fuzzy Search usable.
- [ ] Validate the same failure paths manually on a clean Windows device with the packaged application.



## Milestone 6 — Windows release

- [x] Build and publish a clearly labelled unsigned personal-use Windows NSIS test installer from `main` after type-checking and unit tests; signing is not required for personal testing, but Smart App Control may block unrecognised unsigned binaries.
- [x] Configure pull-request validation to build and upload a Windows NSIS test installer before beta changes can be merged.
- [x] Verify SQLite database backup/restore and interrupted-import recovery tests on Windows CI.
- [x] Export and restore the local application database with integrity checks and a pre-restore recovery point.
- [x] Add a repeatable 50,000-record synthetic SQLite/FTS benchmark for Arabic and English Exact/Fuzzy Search, including diacritic/Alif normalization and one-character typo queries; report observed timings without hardware-independent pass/fail speed thresholds. This synthetic benchmark does not replace validation against a real full backup.
- [ ] Benchmark full real directory and ZIP backups, including import, media indexing/streaming, search, and recovery; complete an end-to-end pass with a real Facebook Backup. Synthetic search benchmarks and unit/build checks do not replace this validation.
- [x] Add Windows CI lifecycle smoke coverage for silent install, application process startup, and uninstall of the generated NSIS installer.
- [x] Pass the hosted Windows lifecycle smoke test after verifying the application process tree exits and NSIS completes file cleanup (latest main build: [Windows installer workflow run `46180382074`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46180382074), including install, launch, uninstall, and cleanup).
- [ ] Manual install, launch, upgrade, and uninstall smoke tests on a clean Windows device. The hosted-runner smoke test does not replace a clean-device manual pass.
- [x] Support optional trusted Authenticode signing and verify all packaged Windows executable binaries when signing credentials are configured; publish clearly labelled unsigned personal-use builds and beta releases otherwise.
- [ ] (Only if public distribution is planned) Configure a trusted signing identity and complete code-signing provider onboarding. Personal-use builds do not require a paid certificate, but unsigned binaries may be blocked by Smart App Control.
- [ ] (Only if public distribution is planned) Verify signed release behavior on a clean Windows 11 device.
- [x] Attach a Windows installer SHA-256 verification record to main-branch test artifacts and versioned GitHub Releases.
- [x] Publish early-access pre-releases [v0.1.0-beta.1](https://github.com/Alkbany/facebook-archive-explorer/releases/tag/v0.1.0-beta.1) and [v0.1.0-beta.2](https://github.com/Alkbany/facebook-archive-explorer/releases/tag/v0.1.0-beta.2); reserve v1.0.0 for the stable release gate.
- [x] Permit the custom `archive-media:` scheme under renderer `media-src` only, with a regression test keeping scripts, images, and general connections restricted.
- [x] Ensure packaged applications always load their bundled renderer; restrict the development renderer override to unauthenticated loopback HTTP.
- [x] Block cross-origin renderer redirects and subframe redirects; explicitly deny browser permission requests and checks in the default session.
- [ ] Final privacy/security review and release checklist.

## Current build verification (2026-12-02)

- Main commit: [`387043407c90f4274b9728ed29a8c61d1e02cd99`](https://github.com/Alkbany/facebook-archive-explorer/commit/387043407c90f4274b9728ed29a8c61d1e02cd99).
- Windows CI [run `46836867786`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46836867786) passed TypeScript type-check, all 411 tests across 69 files, and the Electron application build.
- Windows installer [run `46836867818`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46836867818) passed TypeScript, all 411 tests, PowerShell validation, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall lifecycle smoke tests.
- Installer SHA-256: `fd88aade454ce7fdc2cbf49feb929a3dc632352a6bb87ece6ba42a66e4bab692`.
- Uploaded [`facebook-archive-explorer-windows-test` artifact](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46836867818/artifacts/15582127871) ZIP SHA-256: `a35dae266f64b70dcf8c28587ded8cf82194968b064099391c6d4dd040017c0d`. Artifact ID: `15582127871`.
- This verifies the hosted Windows build and lifecycle only. It is not a stable 1.0 release and does not replace real-archive validation, clean-device manual testing, or the final privacy/security review.

## Windows renderer/preload packaging regression

- Build the preload explicitly as a sandbox-compatible CommonJS `out/preload/index.cjs` bundle.
- Resolve the packaged preload using that exact filename.
- The Windows installer smoke test launches the installed app with `--smoke-test` and fails unless the preload bridge exposes `desktopApi.onImportProgress` and the React root mounts. A process-only startup check is insufficient because it can pass while the user sees a blank window.

## Stable 1.0.0 release gate

The beta release is not the product's completion point. Do not tag v1.0.0 until the supported archive scope has passed the complete real-export end-to-end test, the large-archive and recovery checks, clean Windows install/upgrade/uninstall smoke tests, and the final privacy/security checklist. Features that have not been verified against an actual export structure must remain explicitly unsupported rather than being advertised as complete.

## Next implementation order

0. **Core-first release scope:** focus on reliable import/recovery, Friends, Messages and attachments, Posts/Comments/Reactions, Photos & Videos, unified media, Exact/Fuzzy Search (including Arabic), privacy, and usable navigation/UI. Keep the main user journey simple and fast.
1. **Close evidenced core parser gaps:** add only structures supported by reviewed archive evidence and synthetic regression fixtures. Prefer core sections and media layouts over expanding low-use sections.
2. **Search and dates:** validate Arabic/English relevance, false positives, and reliable date filters; never infer timezone or historical DST rules from raw dates.
3. **Scale and recovery:** exercise large directory and ZIP backups, retries, interruption recovery, and media streaming. Use bounded anonymized structure samples when a parser needs evidence; never require uploading a full personal backup.
4. **Windows release readiness:** complete clean-device install/upgrade/uninstall checks, final privacy/security review, and the 1.0.0 checklist.

**Explicitly de-prioritized for 1.0:** Marketplace variants, Payments/Payment History enrichment, and other low-use sections. Keep existing basic import/fallback behavior safe and local, but do not add complex field mapping, dedicated screens, transaction interpretation, or advanced filtering unless a demonstrated core requirement depends on it. These sections must not delay the stable release.

**Evidence rule:** when a section's export structure has not been inspected, keep it clearly marked as fallback/unsupported. Do not promote filename discovery or generic text preservation to verified parser support. Ask for a representative export sample only when implementation of that exact section requires it; never commit personal export data or fixtures derived from it.
# Roadmap

> **Latest passing Windows integration baseline (2026-12-02):** current `main` commit [`038c9e9`](https://github.com/Alkbany/facebook-archive-explorer/commit/038c9e9e9b078e9b7eed452867b38e91ec00c3a1) passed [Windows CI](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46858173950) and the [Windows installer workflow](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46858173952). Both workflows completed successfully on this exact commit. The installer workflow includes NSIS packaging and hosted install/launch/uninstall smoke tests; it does not replace manual clean-device testing. Completed parser items mean reviewed implementation plus automated fixtures, not validation against every real Facebook export variant.

> **Current search privacy behavior (2026-12-02):** Sampled sensitive sections have independent global Exact/Fuzzy Search opt-ins. The default remains off; section-scoped searches scan their own sensitive records on demand. These records are not added to FTS5 or Semantic Search embeddings. Exact Search applies normalized filters in SQLite before pagination. Ordinary indexed Fuzzy Search checks at most 3,000 vocabulary candidates per query term; opted-in sensitive-section Fuzzy Search scans at most 50,000 records on demand. The sensitive Fuzzy boundary has a regression test, while large-section latency and false-positive quality still need wider benchmark coverage.

> **Versioning:** `v0.1.0-beta.1` and `v0.1.0-beta.2` are candidates for the same `0.1.0` milestone. The next feature milestone begins at `v0.2.0-beta.1`; later feature milestones advance the minor number. `.beta.n` counts repeated candidates for one target version. `v1.0.0` remains gated on the stable-release checklist.

## Milestone 0 — Foundation

- [x] Confirm Electron + React + TypeScript architecture.
- [x] Run application verification CI on `windows-latest`; keep the product build and installer validation Windows-focused with no Linux build target.
- [x] Upgrade the app runtime from end-of-life Electron 37 to supported Electron 45.4.1; CI verifies the sandboxed preload, tests, renderer/main build, and Windows installer.
- [x] Define local-first privacy and repository safety rules.
- [x] Build the desktop shell and verify its production build in CI.
- [x] Add the section evidence catalogue and Arabic search normalization.
- [x] Add the SQLite runtime, versioned migrations, and initial FTS5 schema.
- [x] Add a safe archive-relative path resolver and unit tests.

## Milestone 1 — Storage and discovery

- [x] Select a local export directory through the native folder picker.
- [x] Inventory filenames and basic file formats without opening file contents.
- [x] Persist account labels, independent backup snapshots, discovery runs, and source-file metadata.
- [x] Show saved backup inventories from the local database.
- [x] Validate each file-open path component and reject symbolic links.
- [x] Add SQLite driver, migration runner, and repositories.
- [x] Add one-click sequential import orchestration for the reviewed Friends, Messages, Posts, Comments, Likes & Reactions, and sampled Photos & Videos importers.
- [x] Add a cross-section Import All integration test that runs the reviewed Events, Marketplace, and Saved Items JSON importers together and verifies stored records plus completed source-file states.
- [x] Report live per-file progress from all supported section importers over a narrow IPC event channel.
- [x] Serialize import requests and prevent backup switching while an import is active.
- [x] Recover interrupted section imports and Import All runs across all snapshots during application startup, with safe Diagnostics and an atomic SQLite savepoint.
- [x] Persist each source-file result atomically so completed files are durable checkpoints and interrupted files can be retried safely.
- [x] Tag generic JSON/HTML/text fallback results and migrate existing fallback records so future reviewed parsers can promote them once without repeatedly retrying unsupported layouts.
- [x] Replace a source file's previous records atomically on retry, removing obsolete full-text search rows and media links while retaining the last successful data when a retry fails.
- [x] Keep per-file record counts and saved-backup summary totals aligned with the records currently stored, not historical import attempts.
- [x] Add user-controlled pause/resume at file boundaries without interrupting an active file transaction.
- [x] Add archive integrity reporting for record-count mismatches, cross-snapshot records/media links, missing media sources, invalid media metadata, and unfinished import markers.
- [x] Add ZIP selection and streaming ZIP entry discovery.
- [x] Commit discovery batches atomically so late ZIP validation failures roll back the entire inventory rather than leaving partial rows.
- [x] Read HTML/JSON-sized entries from ZIP archives on demand without extraction.
- [x] Stream ZIP media from the original archive with byte-range support, including deflated entries.
- [x] Share the same nested Facebook export section-path classifier between directory and ZIP discovery.
- [x] Classify the previously listed legacy root-level Facebook sections consistently, including the `security_and_login` alias, with regression coverage for unknown sections.

## Milestone 2 — First reliable parsers

- [x] Implement and test the five known Friends HTML file structures.
- [x] Classify the current nested Accounts Center directory layout into the app's archive sections.
- [x] Parse the observed TNG `connections/friends/your_friends.json` `friends_v2` collection into the searchable Friends directory while keeping raw contact fields out of search.
- [x] Parse the observed TNG Groups `group_posts_v2`, `group_comments_v2`, and `groups_joined_v2` collections into the local Groups workspace, preserving the original JSON payload.
- [x] Add synthetic, non-personal HTML fixtures for the Friends parser and importer.
- [x] Store Friends records with source-card provenance; keep optional contact details outside FTS5.
- [x] Report missing-name cards and unrecognized Friends page structures.
- [x] Implement and test the observed message HTML structure and local media references.
- [x] Render Messenger sender names and message bodies with automatic bidirectional text direction and start-aligned multiline text for Arabic/English conversations.
- [x] Parse the observed Accounts Center Messenger `message_*.json` chunks and link only local photo/sticker media without enabling global message search.
- [x] Add synthetic fixtures for message cards, reactions, call-event text, and attachments.
- [x] Deduplicate linked message attachments by archive-relative path and retain the media type from the actual image/audio/video element instead of the enclosing link.
- [x] Implement the sampled Posts card parser/importer with local media references and searchable activity browsing.
- [x] Parse the observed TNG `your_posts__check_ins__photos_and_videos` timeline JSON chunks into the Posts workspace and link only discovered local post media.
- [x] Implement the sampled Comments activity-card parser/importer with separate activity, group, body, and raw-date fields.
- [x] Add a sampled Pages HTML importer for the standard `div.pam._3-95` card and the schema-v2 page heading/secondary `div._3-8y._3-95` layout. The additional heading and detail text are stored as generic searchable records without retaining hrefs or media paths; unknown layouts remain in generic fallback.
- [x] Add a privacy-preserving Calls and Messages HTML card importer for the sampled repeated `div.pam._3-95` + `div._2let` structure; preserve call details and raw dates as sensitive records excluded from global FTS5.
- [x] Add a conservative Other Activity HTML card importer for both sampled repeated-card layouts, preserving one searchable record per card with title, body, raw date, and source-card provenance. The nested-list variant is retained as visible body text, not parsed into semantically labeled fields; unknown layouts remain in generic fallback.
- [x] Expose reviewed Other Activity cards in a dedicated paginated Activity feed with section-scoped title/body/path/raw-date filtering.
- [x] Add sampled Ads HTML card parsing for both observed repeated-card variants: `div._2lek` action label and `div._3-96._2pio` title; retain raw dates and keep external hrefs out of imported text.
- [x] Add sampled Apps & Websites HTML card parsing using the observed repeated card + `div._3-96._2pio` title + raw-date structure.
- [x] Add Marketplace HTML card parsing using the sampled repeated card + `div._3-96._2pio` title + `div._3-96._2let` details + raw date, in addition to the reviewed Marketplace JSON importer.
- [x] Add Groups HTML card parsing for the sampled repeated `div.pam._3-95` cards with `div._3-96._2pio` group titles and `div._3-94._2lem` raw dates, alongside the existing Groups TNG JSON importer; unrecognized Groups HTML remains in generic fallback.
- [x] Add the sampled Events HTML importer for nested `div._2let > div._3-95` cards and aggregate it with Events JSON for Import All and the standalone Events action. HTML records appear in the Events workspace with visible text and raw dates only.
- [x] Add sampled About You HTML two-cell table parsing; preserve label/value locally as sensitive records excluded from global FTS5.
- [x] Add the sampled Search History HTML importer for 741 repeated `div.pam._3-95` cards with `div._3-96._2pio` titles and `div._3-94._2lem` raw dates. Store title/date only as sensitive records, omit all body/link content, keep global FTS and Semantic Search embeddings disabled, and expose the records through Other Data.
- [ ] Implement additional activity-card sections beyond the reviewed Posts, Comments, Likes & Reactions, and Other Activity structures.
- [x] Add a bounded local-only anonymized HTML/JSON structure-sample exporter so real archive layouts can be reviewed without uploading the full backup; sample selection is round-robin across known sections so large sections cannot starve smaller ones, and unknown folder labels share one capped bucket; review remains required before sharing.
- [x] Review the uploaded 2026-12-01 anonymized structure sample (45 files across 22 section labels); document the six files skipped by the sampler's 256 KiB ceiling and distinguish that diagnostic ceiling from the import readers' limits. The sample confirms Messenger HTML contains image/audio/video elements but does not establish parser compatibility for every card.
- [x] Review the uploaded 2026-12-02 schema-v2 sample (45 entries across 22 section labels). It confirms both Following & Followers HTML name variants across three files, a Saved Items HTML card layout with 90 repeated cards, Search History with 741 repeated title/date cards, a second Other Activity card layout with nested list content, and three Photos & Videos HTML layouts including two-cell per-photo metadata tables. No Following & Followers JSON file was sampled, so that JSON shape remains unverified.
- [x] Implement the observed Likes & Reactions card parser and snapshot-scoped importer.
- [x] Add a schema-agnostic JSON fallback importer that preserves source values, safely extracts text, and keeps unreviewed sections out of full-text search.
- [x] Report accurate JSON fallback truncation diagnostics, including exact skipped-entry counts, without flagging files that contain exactly the configured limit.
- [x] Report exact per-file truncation diagnostics for reviewed Events, Marketplace, Saved Items, and Groups importers, applying record caps across the full source file.
- [x] Report exact nested external-context omissions when an individual Saved Item exceeds its 100-reference limit.
- [x] Display safe numeric truncation details in Import Diagnostics while keeping raw issue context JSON and archive payloads private.
- [x] Add a bounded generic HTML fallback for unreviewed sections, preserving visible text and source provenance while keeping sensitive sections out of full-text search.
- [x] Keep the standalone Saved Items action in parity with Import All: import both reviewed `saves_v2` JSON and sampled HTML cards, aggregate progress/results, and cover the dedicated HTML path with synthetic tests.
- [x] Keep the standalone Marketplace action in parity with Import All: import reviewed JSON listings/details and sampled HTML cards, show HTML records in the Marketplace workspace, aggregate progress/results, and cover the HTML path with synthetic tests.
- [x] Add the sampled Security & Login Information HTML table parser: separate two-cell table rows into local label/value records, retain provenance, keep the section excluded from global search, and promote prior generic fallback records; preserve non-table layouts through generic fallback.
- [x] Add the sampled Profile Information HTML table parser: one record per label/value row, local field provenance, sensitive classification, and no global search indexing; cover the observed table shape with synthetic fixtures.
- [x] Add sampled Following & Followers HTML card parsing (the reviewed div.pam._3-95 variants) and conservative JSON relationship-list parsing, with display-name-only indexing, optional UTC timestamps, unsupported-shape fallback, and synthetic parser/Import All fixtures. Filename/path classification supports both followers_and_following and following_and_followers directory spellings; the JSON importer is explicitly labelled unverified because no JSON file was present in the reviewed sample.
- [x] Upgrade the local anonymized diagnostic exporter to schema v3 with bounded HTML nesting paths, text-length buckets, link-kind counts, table-shape summaries, and 256 KiB HTML-prefix sampling for larger files; keep oversized JSON explicitly skipped rather than parsing truncated JSON, and continue excluding all text values, hrefs, attributes, and original paths.
- [x] Add a dedicated Groups workspace for the three reviewed TNG activity collections, with group/author fields shown only where present in the observed source objects. Keep it isolated from the generic Other Data section selector.
- [x] Add a paginated Other Data workspace for browsing preserved HTML/JSON/text records by section, with source provenance and sensitivity labels.
- [x] Add a bounded plain-text fallback for discovered `.txt` files, preserving original text while limiting full-text indexing and respecting section sensitivity.
- [x] Add a conservative HTML importer for the sampled Payment History card layout; preserve visible values and raw date as sensitive local records without inferring transaction semantics, and keep the records out of global FTS5/Semantic Search.
- [ ] Add schema-specific JSON importers and parser fixtures for additional Marketplace listing formats, collections beyond saves_v2, additional Groups/Pages formats, and remaining sections. Use the local anonymized structure-sample exporter to collect representative shapes without sharing original content.

## Milestone 3 — Media and remaining activity

- [x] Index all discovered image, video, and audio files in one browsable media library, including unlinked media.
- [x] Classify `.mp4` files under Messenger `audio` path segments as audio for both directory and ZIP inventories, while keeping MP4 files in other folders classified as video.
- [x] Serve path-classified MP4 voice clips with the audio MIME type while retaining video MIME for ordinary MP4 videos; cover both cases with regression tests.
- [x] Parse sampled album captions, photo dates, and comment authors/text/dates across the styled and compact card variants; retain observed two-cell per-photo table values as ordered raw pairs without inventing field semantics.
- [x] Read image dimensions from PNG, JPEG, GIF, WebP, Windows BMP, classic TIFF, BigTIFF, HEIC/HEIF, and AVIF headers using bounded 256 KiB prefix reads in batches of 50 when the media gallery opens; resolve HEIF dimensions through the primary item's `pitm`/`ipma` association to `ispe`, reject malformed/ambiguous metadata, and never decode full image pixels. HEIF/AVIF are also enabled in bounded local message previews.
- [x] Stream original gallery images, album covers, and inline conversation image/sticker thumbnails through the local `archive-media` protocol instead of base64-loading them into renderer memory; allow the scheme in `img-src` and `media-src` only, never script or network directives.
- [x] Persist image/video metadata scan attempts in SQLite so invalid or unsupported files do not block later batches across application restarts.
- [x] Read MP4/MOV/M4V/3GP/3GPP ISO-BMFF durations, AVI `avih` durations, and WebM/Matroska Segment Info durations from bounded 2 MiB prefixes (plus a 2 MiB suffix for ISO-BMFF files with end-positioned `moov`); scan up to 10 unscanned videos per gallery opening without loading whole videos.
- [x] Paginate the unified media gallery in SQLite (target: 100 distinct files by default, with selectable 50/100/250 page sizes and Grid/List views), with media-kind filtering and literal file-name/archive-path search performed in the database rather than loading a fixed first 1,000 results into React.
- [x] Paginate photo album indexes and each album's imported photo cards in SQLite (100 per page), with database-side album text/path filtering and total counts instead of fixed 1,000-album / 2,000-photo result caps.
- [x] Link photos parsed from supported album-detail pages to local media assets; unsupported album layouts remain unlinked.
- [x] Import TNG `posts/album/{id}.json` files into the existing album browser with local cover/photo links and preserved raw metadata.
- [x] Events: reviewed TNG JSON variants for responses (`event_responses_v2`), invitations (`events_invited_v2`), and hosted event lists (`your_events_v2` / label-value event blocks), with RSVP preservation, duplicate merging, source provenance, and fallback for unknown shapes.
- [x] Normalize reviewed Groups activity Unix timestamps into UTC when unambiguous, while retaining original values and leaving unsupported timestamps unconverted.
- [x] Marketplace listing support: import `items_selling_v2` from `items_sold.json` and join `your_marketplace_items.json` label/value details by normalized title + UTC creation time. Unknown Marketplace files and conversation/search-history formats remain generic fallback.
- [x] Fill missing Marketplace description fields from the matched label/value details record when the primary listing record omits them; preserve the combined source provenance and keep seller data out of the rendered/searchable listing fields.
- [x] Saved Items JSON support: import `saves_v2` from `your_saved_items.json`, preserving external-context names, source domains, and validated HTTP(S) links.
- [x] Add the sampled Saved Items HTML card importer for repeated `div.pam._3-95` cards with `div._3-96._2pio` titles, `div._3-94._2lem` raw dates, and optional visible details under `div._3-96._2let`; save as `saved_item` records in the dedicated workspace, omit anchor hrefs, and combine HTML + JSON counts in Import All. Unrecognized layouts remain generic fallback.
- [ ] Expand coverage for additional Marketplace listing variants, Saved Items collections beyond the reviewed `saves_v2` JSON and sampled HTML card layout, and additional Groups export formats. The reviewed Groups HTML coverage now also preserves the sampled compact `div._2pin` layout as generic line-by-line text, without assigning field semantics; the observed Groups TNG collections (`group_posts_v2`, `group_comments_v2`, `groups_joined_v2`) already have a reviewed importer.

## Milestone 4 — Browsing and search

- [x] Conversation directory with SQLite-side name/path filtering and 50-conversation pagination; source-order message timeline with 50-message pagination, bounded per-page attachment previews, stale-request protection, and conversation-scoped exact message search.
- [x] Paginated Friends directory with category filters, name/date/path search, and functional workspace navigation.
- [x] Read-only Archive Files browser with status/section filters, path and error-code search, and pagination.
- [x] Standalone Photos & Videos import action reusing the album-index and referenced album-detail import pipeline.
- [x] In-app preview for supported image and sticker attachments (4 MB per-image limit and eight automatic previews per conversation).
- [x] On-demand in-app image/audio/video viewer with native playback controls (24 MB audio/video preview limit).
- [x] Message attachment library with SQLite-backed pages of 100, media-kind filtering, full-library text filtering, and conversation/sender context (no fixed 300-reference cap).
- [x] Stream audio/video directly from original files with byte-range seeking and snapshot-scoped IDs.
- [x] Exact Search: FTS5 literal-term and quoted-phrase search, Arabic-aware normalization, section filters, exact metadata/path search, and JSON export.
- [x] Exact metadata search for archive paths, file names, and raw/normalized dates where the source date is reliable.
- [x] Fuzzy Search (no LLM): local token-vocabulary candidate lookup and Damerau-style distance scoring for missing, extra, substituted, and adjacent-transposed characters, with adjustable similarity threshold and per-result match labels.
- [x] Message global-search privacy control: an independent opt-in setting, off by default, with a separate local FTS5 index; disabling it clears message text from that index. Direct conversation search remains available through a short-lived in-memory FTS5 index scoped to one conversation; it is emptied after each query and does not populate the global index.
- [x] Unified Search UI exposes Exact, Fuzzy, and optional Semantic Search distinctly, with source file/card provenance, match labels, and 250-result offset pagination for large result sets.
- [x] Bound Semantic Search result ranking to the requested page window with deterministic record-ID tie-breaking, avoiding repeated sorted-array insertion for large indexed snapshots.
- [x] Apply inclusive UTC calendar-date filters in Exact, Fuzzy, and Semantic Search; exclude records without a reliable normalized `event_time_utc` while a date filter is active.
- [x] Add database-level Arabic Fuzzy Search regression coverage for alef/diacritic normalization, a one-character typo, and a stricter threshold that rejects the same near-match.
- [x] Extend end-to-end Exact/Fuzzy Search regression coverage to Arabic yaa maqsura normalization, compatibility ligatures, Arabic diacritics, and a stricter typo threshold.
- [ ] Broader Search quality and performance validation against large, complete Arabic/English Facebook exports, including false-positive analysis and date-format edge cases. Exact sensitive-section matching now filters in SQLite before pagination, and a boundary regression verifies the 50,000-record sensitive Fuzzy scan limit; large-section latency and false-positive quality still need broader benchmark coverage.
- [x] Add per-section opt-in controls for sampled sensitive sections in unified Exact/Fuzzy Search, off by default; scan opted-in records on demand without FTS5 or semantic indexing. Keep section-scoped Other Data search independent.
- [x] Apply shared Arabic normalization to section-scoped Other Data filtering at query time, including sensitive sections, without adding sensitive content to global FTS5 or Semantic Search.
- [x] Add section-first Other Data navigation cards with record counts and sensitive-section indicators; retain the dedicated Groups workspace.
- [x] Store normalized UTC event timestamps for unambiguous Unix seconds/milliseconds and timezone-qualified ISO values in Posts, Comments, Likes & Reactions, and reviewed Groups activity imports; retain raw source values unchanged.
- [x] Add date-range controls to Posts, Comments, and Likes & Reactions using stored normalized UTC timestamps. Records with only raw/localized date strings are excluded while a date range is active rather than assigned a guessed timezone.
- [x] Normalize the observed Arabic D/M/YYYY 12-hour HTML dates in Posts, Comments, Likes & Reactions, and Messages only when the same file's Facebook footer explicitly supplies a valid UTC offset; preserve raw dates and leave unsupported/missing-offset values unnormalized.
- [x] Strictly validate timezone-qualified ISO timestamps before UTC conversion, rejecting impossible calendar dates, clock values, and offsets while preserving each original raw value.
- [x] Reuse the same strict timezone-qualified ISO validation in the generic JSON fallback; invalid calendar dates and offsets stay as raw source timestamps instead of receiving permissive JavaScript date normalization.
- [x] Recognize additional common generic JSON date-key aliases for creation, update, last-modified, sent, and event timestamps while preserving raw source values.
- [ ] Validate and expand additional localized HTML date formats, offsets, and historical daylight-saving semantics only when the source export supplies sufficient evidence.
- [x] Searchable Likes & Reactions activity panel with snapshot-scoped results.
- [x] Paginate Posts, Comments, and Likes & Reactions feeds in SQLite-backed pages of 100, with database-side text/date filtering and total counts instead of silent fixed 1,000/2,000-record caps.
- [x] Sampled Photos & Videos root album index import, searchable album summaries, and cover-image association.
- [x] Sampled album-detail parsing, photo captions/dates, comment records, and local photo browsing.
- [x] Aggregate archive comparison for imported records from two snapshots of the same account.
- [x] Snapshot-scoped Import Diagnostics with severity counts, safe messages, and source-file/card references.
- [x] Per-section Import Coverage separating content processing states from media inventory.
- [x] Show parser capability separately from file processing status.
- [x] JSON export of current search results through the native save dialog.
- [x] Detailed diff browsing with before/after values, filters, pagination, and CSV/JSON export.
- [x] Open saved-item and event source links only on explicit user action through validated main-process HTTP/HTTPS handling; keep arbitrary renderer navigation and new windows blocked.

## Milestone 5 — Optional local AI

- [x] **Semantic Search foundation:** local multilingual `Xenova/multilingual-e5-small` feature-extraction runtime, persisted 384-dimensional vectors, and a separate semantic retrieval mode.
- [x] Generate embeddings incrementally between Import All sections and after individual section imports, in bounded batches that do not fail the archive import.
- [x] Backfill eligible existing records when Semantic Search is enabled later; no archive re-import is required.
- [x] Persist model-versioned jobs and vectors in SQLite; reset interrupted processing jobs on restart and allow failed jobs to be retried.
- [x] Show model download/loading/indexing state and progress; Semantic Search is disabled by default and starts downloading only after explicit enablement.
- [ ] Validate actual model download, inference, Arabic/English semantic relevance, storage usage, and performance on a clean Windows device with a representative archive.
- [x] **AI Assistant foundation:** separate opt-in local Qwen2.5-0.5B-Instruct runtime, independent from Semantic Search.
- [x] Retrieve local archive evidence, answer through a bounded local conversation context, and validate citation IDs before exposing navigable source cards.
- [x] Exclude sensitive message content unless the independent message-search setting is enabled; no archive text is sent to a cloud inference provider.
- [ ] Validate real model inference, Arabic response quality, citation completeness, and grounding against adversarial/instruction-like text inside archived content. The small model may be less reliable than larger local models.
- [x] Combine bounded lexical BM25 and optional semantic retrieval rankings with reciprocal-rank fusion, deduplicating records and assigning citation IDs only after final ranking.
- [x] Add question-focused AI Assistant comparison across two saved backups of the same account, with separate evidence retrieval and snapshot-labelled source citations. A synthetic integration test verifies retrieval, labels, prompt scope, and citation provenance; the complete diff remains in the dedicated archive comparison view.
- [x] Require every generated sentence or non-heading line to include at least one valid retrieved citation; withhold the complete answer when coverage is incomplete.
- [x] Add regression coverage that instruction-like text in archived bodies, record titles, source paths, and comparison backup names remains inside JSON-encoded untrusted data and is not promoted into system instructions. Real-model resistance still requires adversarial inference testing.
- [x] Keep Exact and Fuzzy Search independent of the AI Assistant enable/disable setting; model loading and inference remain optional paths.
- [x] Add automated fault-injection coverage proving assistant model-load and inference failures leave archive evidence browsing, Exact Search, and Fuzzy Search usable.
- [ ] Validate the same failure paths manually on a clean Windows device with the packaged application.



## Milestone 6 — Windows release

- [x] Build and publish a clearly labelled unsigned personal-use Windows NSIS test installer from `main` after type-checking and unit tests; signing is not required for personal testing, but Smart App Control may block unrecognised unsigned binaries.
- [x] Configure pull-request validation to build and upload a Windows NSIS test installer before beta changes can be merged.
- [x] Verify SQLite database backup/restore and interrupted-import recovery tests on Windows CI.
- [x] Export and restore the local application database with integrity checks and a pre-restore recovery point.
- [x] Add a repeatable 50,000-record synthetic SQLite/FTS benchmark for Arabic and English Exact/Fuzzy Search, including diacritic/Alif normalization and one-character typo queries; report observed timings without hardware-independent pass/fail speed thresholds. This synthetic benchmark does not replace validation against a real full backup.
- [ ] Benchmark full real directory and ZIP backups, including import, media indexing/streaming, search, and recovery; complete an end-to-end pass with a real Facebook Backup. Synthetic search benchmarks and unit/build checks do not replace this validation.
- [x] Add Windows CI lifecycle smoke coverage for silent install, application process startup, and uninstall of the generated NSIS installer.
- [x] Pass the hosted Windows lifecycle smoke test after verifying the application process tree exits and NSIS completes file cleanup (latest main build: [Windows installer workflow run `46180382074`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46180382074), including install, launch, uninstall, and cleanup).
- [ ] Manual install, launch, upgrade, and uninstall smoke tests on a clean Windows device. The hosted-runner smoke test does not replace a clean-device manual pass.
- [x] Support optional trusted Authenticode signing and verify all packaged Windows executable binaries when signing credentials are configured; publish clearly labelled unsigned personal-use builds and beta releases otherwise.
- [ ] (Only if public distribution is planned) Configure a trusted signing identity and complete code-signing provider onboarding. Personal-use builds do not require a paid certificate, but unsigned binaries may be blocked by Smart App Control.
- [ ] (Only if public distribution is planned) Verify signed release behavior on a clean Windows 11 device.
- [x] Attach a Windows installer SHA-256 verification record to main-branch test artifacts and versioned GitHub Releases.
- [x] Publish early-access pre-releases [v0.1.0-beta.1](https://github.com/Alkbany/facebook-archive-explorer/releases/tag/v0.1.0-beta.1) and [v0.1.0-beta.2](https://github.com/Alkbany/facebook-archive-explorer/releases/tag/v0.1.0-beta.2); reserve v1.0.0 for the stable release gate.
- [x] Permit the custom `archive-media:` scheme under renderer `media-src` only, with a regression test keeping scripts, images, and general connections restricted.
- [x] Ensure packaged applications always load their bundled renderer; restrict the development renderer override to unauthenticated loopback HTTP.
- [x] Block cross-origin renderer redirects and subframe redirects; explicitly deny browser permission requests and checks in the default session.
- [ ] Final privacy/security review and release checklist.

## Current build verification (2026-12-02)

- Main commit: [`387043407c90f4274b9728ed29a8c61d1e02cd99`](https://github.com/Alkbany/facebook-archive-explorer/commit/387043407c90f4274b9728ed29a8c61d1e02cd99).
- Windows CI [run `46836867786`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46836867786) passed TypeScript type-check, all 411 tests across 69 files, and the Electron application build.
- Windows installer [run `46836867818`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46836867818) passed TypeScript, all 411 tests, PowerShell validation, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall lifecycle smoke tests.
- Installer SHA-256: `fd88aade454ce7fdc2cbf49feb929a3dc632352a6bb87ece6ba42a66e4bab692`.
- Uploaded [`facebook-archive-explorer-windows-test` artifact](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46836867818/artifacts/15582127871) ZIP SHA-256: `a35dae266f64b70dcf8c28587ded8cf82194968b064099391c6d4dd040017c0d`. Artifact ID: `15582127871`.
- This verifies the hosted Windows build and lifecycle only. It is not a stable 1.0 release and does not replace real-archive validation, clean-device manual testing, or the final privacy/security review.

## Windows renderer/preload packaging regression

- Build the preload explicitly as a sandbox-compatible CommonJS `out/preload/index.cjs` bundle.
- Resolve the packaged preload using that exact filename.
- The Windows installer smoke test launches the installed app with `--smoke-test` and fails unless the preload bridge exposes `desktopApi.onImportProgress` and the React root mounts. A process-only startup check is insufficient because it can pass while the user sees a blank window.

## Stable 1.0.0 release gate

The beta release is not the product's completion point. Do not tag v1.0.0 until the supported archive scope has passed the complete real-export end-to-end test, the large-archive and recovery checks, clean Windows install/upgrade/uninstall smoke tests, and the final privacy/security checklist. Features that have not been verified against an actual export structure must remain explicitly unsupported rather than being advertised as complete.

## Next implementation order

0. **Priority:** finish the primary import, browsing, search, and privacy features first. UI-only PR #42 is deliberately deferred; do not merge UI polish ahead of core feature coverage.
1. **Parser coverage:** the 2026-12-02 sample confirms both Following & Followers HTML title variants across three files; no Following & Followers JSON file was sampled, so keep JSON compatibility marked unverified. Saved Items now supports the reviewed `saves_v2` JSON and sampled HTML card layout. Continue inspecting remaining sections and add only evidenced variants with synthetic fixtures.
2. **Activity and date handling:** the alternate Other Activity card structure now has regression coverage, and Search History is imported with sensitive-field rules. Continue date-format validation only for sections where export timezone evidence exists; do not infer UTC for raw Search History dates.
3. **Media completeness:** broaden album-layout recognition and safely improve metadata coverage while retaining bounded reads and original-file references.
4. **Reliability at scale:** benchmark large directory and ZIP backups, test retries/recovery, and run a complete real-backup end-to-end pass.
5. **Windows release readiness:** complete clean-device install/upgrade/uninstall checks, validate optional Authenticode signing on a trusted Windows 11 device, review privacy/security, and finish the 1.0.0 release checklist.

**Evidence rule:** when a section's export structure has not been inspected, keep it clearly marked as fallback/unsupported. Do not promote filename discovery or generic text preservation to verified parser support. Ask for a representative export sample only when implementation of that exact section requires it; never commit personal export data or fixtures derived from it.
