# Facebook Archive Explorer

A local-first Windows desktop application for exploring personal Facebook data exports.

> **Status: active implementation on `main`.**
>
> **Packaging note:** the preload bundle is built explicitly as CommonJS at `out/preload/index.cjs` to keep Electron's sandboxed preload compatible with `sandbox: true`. The Windows installer smoke test verifies that `window.desktopApi.onImportProgress` is exposed and that the React root mounts before the build is accepted.
>
> **Latest verified main build (2026-12-02):** commit [`08aa607`](https://github.com/Alkbany/facebook-archive-explorer/commit/08aa6076a9b67f4346bc036f056fd631e8686928), package version `0.2.0`. [Windows CI run `46871447009`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46871447009) passed TypeScript, all 458 unit tests across 75 files, and the Electron build. [Windows installer run `46871447014`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46871447014) on the same commit passed NSIS packaging, packaged-output verification, and hosted install/launch/uninstall tests. The installer is attached as [artifact `15598936040`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46871447014/artifacts/15598936040) (233,866,413 bytes; expires 2026-12-16). Installer SHA-256: `124606637e6a046f5135df3ba832c9e604b6eb22db6da1549caa356608a7f760`; uploaded artifact digest: `4df0ab7aa044cb0491718ea672f1284b395bb3312d95f5fa3345f9cd7d4ab435`. [Real-model Windows smoke run `46869770348`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46869770348) downloaded and ran both production model IDs, verified 384-dimensional Arabic/English embeddings and non-empty Arabic text generation, then disposed both pipelines. These are hosted Windows checks, not a stable 1.0 release or owner-device/real-archive validation. The installer is unsigned because no trusted certificate is configured; Smart App Control may block unrecognised unsigned binaries. The latest versioned release remains `v0.1.0-beta.2`.


## Product decisions

- Windows desktop application built with Electron.
- React + TypeScript renderer; Node.js + TypeScript main process.
- SQLite with FTS5 for local metadata and search.
- Multiple Facebook accounts and multiple independent backups per account.
- Original export files are read-only inputs. Media remains in its original location.
- Semantic Search and the local AI Assistant are required 1.0 capabilities. They are independently user-enabled and disabled by default for privacy/resource control.
- No project server, cloud API, analytics, telemetry, remote crash reporting, CDN assets, or automatic external URL fetching.

## Repository safety

This repository stores source code and generic documentation only. Never commit Facebook export folders or ZIPs, extracted HTML/JSON, personal photos/videos/audio, local databases, indexes, thumbnails, caches, model files, credentials, or secrets. The root `.gitignore` is a safeguard, not a substitute for reviewing staged files.

## Requirements

- Node.js 22.19 or later
- npm
- Windows 10/11 (initial target)

## Development

`npm run smoke:models` downloads and runs the actual Semantic Search and AI Assistant model pipelines without opening a Facebook archive. The hosted Windows smoke test passed for both models; running it locally is optional and downloads several GB of model files on the first run. See [Local AI](docs/LOCAL-AI.md).

```bash
npm install
npm run dev
```

Useful checks:

```bash
npm run typecheck
npm test
npm run build
npm run package:win
```

The development dependency installation requires an internet connection. The application is designed to process selected archives locally once installed.

## Windows builds and release versions

The project uses Semantic Versioning with separate beta and stable channels:

- **Beta:** [`v0.1.0-beta.1`](https://github.com/Alkbany/facebook-archive-explorer/releases/tag/v0.1.0-beta.1) is the first early-access release. [`v0.1.0-beta.2`](https://github.com/Alkbany/facebook-archive-explorer/releases/tag/v0.1.0-beta.2) adds the Electron 45 security update and the dedicated Groups workspace. The next feature milestone starts at `v0.2.0-beta.1`; later feature milestones advance the minor number (`v0.3.0-beta.1`, `v0.4.0-beta.1`, and so on). The `.beta.n` suffix increments only for repeated candidates of the same target version.
- **Stable:** `v1.0.0` remains the first stable release and will be published only after the real-export, large-archive, clean-Windows, and privacy/security release checklist is complete. Before 1.0, compatible feature milestones advance the minor version, compatible fixes advance the patch version, and breaking changes advance the major version.

The Windows workflow supports optional Authenticode signing. Without a trusted signing certificate, the main-branch test installer and beta releases are unsigned; the release page clearly identifies that status. **Smart App Control may block unsigned files that Microsoft does not already recognize.** It has no per-app allow-list. For personal testing on the owner's device, Smart App Control can be turned off in Windows Security while keeping Microsoft Defender Antivirus enabled. This is a local device choice, not a workaround for public distribution.

The latest verified main-branch test installer is available from [Windows installer run #46871447014](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46871447014) as the `facebook-archive-explorer-windows-test` artifact ZIP. Download artifact [15598936040](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46871447014/artifacts/15598936040) (created 2026-12-02; expires 2026-12-16). Installer SHA-256: `124606637e6a046f5135df3ba832c9e604b6eb22db6da1549caa356608a7f760`; uploaded artifact digest: `4df0ab7aa044cb0491718ea672f1284b395bb3312d95f5fa3345f9cd7d4ab435`.

## Current capabilities

- A browsable Friends directory with separate current-friend, received-request, sent-request, rejected-request, and removed-friend filters; name/date/path search; and paginated results. Contact information remains excluded from the directory view and full-text index.
- Detailed snapshot comparisons with record-level before/after values, change-type and section filters, text/path search, pagination, and native CSV or JSON export. CSV output neutralizes spreadsheet formula-leading text.
- The Marketplace workspace includes the reviewed `items_selling_v2` JSON listings, matching label/value detail records, and sampled HTML cards; HTML cards retain their visible title/details/raw date and source reference. The standalone Marketplace action and Import All both run the JSON and HTML importers. Seller/raw payload fields remain local provenance data and are not exposed in Marketplace search or cards.
- Groups HTML imports include both the reviewed title/date cards and the sampled compact `div._2pin` layout. The latter is preserved as generic line-by-line text records without inferring group names, memberships, dates, or external links.
- Both the standalone **Import Saved Items** action and Import All combine the reviewed `saves_v2` JSON collection with the sampled HTML card list. HTML cards preserve their title, visible details, raw date, and source position in the Saved Items workspace; anchor URLs are not retained or fetched.
- Sampled Payment History HTML cards are imported as sensitive records preserving the visible title, details, raw date, and source provenance only. No transaction semantics or payment identifiers are inferred; records are excluded from global search.
- Sampled Search History HTML cards are imported into Other Data with title and raw date only. They are classified as sensitive, excluded from global full-text search, and their date timezone is not inferred.
- Saved-item source URLs and Facebook event links open in the system browser only after an explicit click. The Electron main process validates the URL scheme and rejects malformed, credential-bearing, or non-HTTP(S) values.
- A read-only Archive Files browser showing all discovered source paths, formats, import states, record counts, safe diagnostic codes, and file sizes when discovery metadata is available, with section/status filters, search, and pagination. This includes files in unsupported sections.
- The local anonymized structure-sample exporter summarizes bounded prefixes of large HTML files, while explicitly skipping oversized JSON that cannot be parsed as a complete document; exported diagnostics do not contain HTML text, JSON string values, original paths, href values, or media bytes.
- A standalone **Import Photos & Videos** action that runs the same reviewed album-index and explicitly linked album-detail importers as Import All; it shares the global import lock and reports progress and diagnostics.
- A unified media library that filters by media kind, searches file names/archive paths, and paginates 100 distinct files by default, with selectable 50/100/250 page sizes and Grid/List views, directly from SQLite. Search and filtering happen before pagination; browsing is not limited to the first 1,000 media references. MP4/MOV/M4V/3GP/3GPP, AVI, WebM, and Matroska duration scans use bounded file prefixes; ISO-BMFF files may also use a bounded suffix.
- Functional sidebar navigation to Overview, Friends, Conversations, Photos & Videos, Activity, and Search. Navigation entries no longer advertise implemented modules as “Soon”.
- Global Exact Search preserves quoted-phrase semantics for opted-in sensitive sections and filters those records in SQLite before pagination; sensitive values remain outside persistent FTS5 and Semantic Search indexes. Fuzzy sensitive search scans at most 50,000 records per request; ordinary indexed Fuzzy Search limits vocabulary lookup to 3,000 candidate tokens per query term.
- Automated search performance testing includes a repeatable 50,000-record synthetic Arabic/English archive benchmark for Exact and Fuzzy Search, including diacritic/Alif normalization and one-character typo matching. It records timings without imposing machine-dependent speed thresholds; it is not a full-backup import/media benchmark.
- Local AI Assistant combines lexical BM25 and, when enabled, semantic retrieval rankings with reciprocal-rank fusion. Records matched by both methods receive a combined rank contribution, and lexical retrieval remains available when Semantic Search is disabled or unavailable.
- Generic JSON fallback recognizes common creation/update/event timestamp keys, preserves the original date value, and normalizes only unambiguous Unix timestamps or strict, calendar-valid ISO timestamps with an explicit timezone; invalid or localized dates are not assigned a guessed UTC value.

- Electron desktop shell with a narrow, typed preload API and secure window defaults.
- Native selection of a local export directory or ZIP archive and a user-defined account label.
- Bounded, streaming inventory of directory and ZIP central-directory entries; discovery does not open file contents or extract ZIP entries.
- Independent backup snapshots persisted in SQLite, with a complete saved-backup history view (no fixed 20-snapshot limit).
- A symlink-aware archive text reader with path containment and file-size checks for directory and ZIP sources.
- DOM parsing for the five known Friends exports: current friends, received requests, sent requests, rejected requests, and removed friends.
- Explicit **Import Friends** action and one-click **Import All Supported Data** workflow, which sequentially runs Friends, Messages, Posts, Comments, Likes & Reactions, Photos & Videos, the reviewed Groups, Events, Marketplace, Saved Items JSON/HTML, and Search History HTML importers before bounded fallback processing.
- The combined import reports file/record/media/error totals and live per-file progress for Friends, Messages, Posts, Comments, Likes & Reactions, Photos & Videos, Groups, Events, Marketplace listings, Saved Items, and Search History; progress events contain counts and section names only. A cross-section integration fixture runs the reviewed importers together through the same Import All pipeline and verifies their stored records and source-file completion states. A main-process lock prevents overlapping imports and backup switching while an import is active. Completed files are skipped on subsequent runs and failed or unsupported files remain eligible for retry.
- Snapshot-scoped Import Diagnostics lists safe error/warning/notices with source-file and card-position references; the latest 250 issues are shown while severity totals cover the full report.
- Per-section Import Coverage separates content files from media inventory and shows completed, unsupported, failed, not processed, empty, and skipped file states. It also labels known HTML imports, sample-based parsers, media-only indexing, and sections with no importer yet.
- Application startup repairs source files and import runs left in a `processing`/`running` state across every saved backup inside one SQLite savepoint, records safe `IMPORT_INTERRUPTED` diagnostics, and makes affected files eligible for retry from an individual importer or Import All. Each source file is committed atomically, completed files are skipped on retry, and pause/resume waits for the active file transaction to finish. Import Coverage includes consistency checks for records, media references, metadata, and unfinished work.
- Contact information from the current friends page is stored separately in the local record payload and is not added to FTS5.
- DOM parsing and explicit **Import Messages** action for discovered conversation HTML in inbox, archived, filtered, and request folders.
- DOM parsing and explicit **Import Posts** action for the sampled `posts/*.html` card structure; raw author labels/dates and local photo/video/audio references are preserved.
- Searchable local Posts and Likes & Reactions activity panels, scoped to the selected backup. The sampled Other Activity cards now have their own paginated Activity feed with section-local search across normalized text, raw dates, and source paths; generic fallback records remain in Other Data.
- Conversation browser with SQLite-filtered, 50-item conversation directory pages, source-order message timeline, raw timestamps, reactions, streamed local image/sticker thumbnails, and paginated all-word search inside the selected conversation. This direct search works while global message search remains disabled and does not add message content to the global index.
- A unified media library that indexes all discovered image, video, and audio files across the backup, including album preview images linked by the imported Photos & Videos index; results are filtered before database pagination, with 100 items per page by default.
- In-app image and sticker preview plus local streaming audio/video playback with byte-range seeking. This works for directory backups and ZIP backups without extraction; deflated ZIP media is streamed through decompression to satisfy byte ranges.
- Message records are marked sensitive and excluded from FTS5 by default.
- Message attachment references are resolved locally and linked only when the file exists in the discovered backup inventory; original media bytes are not copied. Duplicate HTML references to the same attachment are collapsed to one media link, while the actual image/audio/video element determines its type.
- Exact, Fuzzy, and Semantic Search share offset-based result pages of up to 250 records, with previous/next navigation and JSON export of the currently displayed page. Semantic retrieval keeps only the requested top-result window in bounded memory while scanning the selected snapshot. Search remains snapshot-scoped, uses section/date filters, and respects the separate opt-in message index. For the observed Arabic HTML date format, Posts, Comments, Likes & Reactions, and Messages are normalized only when the same export footer explicitly supplies a UTC offset; raw dates are preserved and unsupported/missing-offset dates remain unnormalized. Semantic Search adds local embeddings; a separate local AI Assistant can answer questions using retrieved records and source citations.
- Snapshot comparison for two backups of the same account, matching section, source-relative path, and original card index and reporting aggregate changes.
- Verified local application-database export and restore, using SQLite's online backup API, integrity/foreign-key/schema checks, a pre-restore recovery copy, and interrupted-swap recovery. The database backup contains indexes and imported records, not the original Facebook media.

## Delivery priority

The 1.0 release is driven by everyday archive workflows, not by making every Facebook export section equally sophisticated:

1. **Core release scope:** reliable backup discovery/import/recovery; Friends; Messages and local attachments; Posts, Comments, Likes & Reactions; Photos & Videos and the unified media library; Exact/Fuzzy Search (including Arabic normalization); privacy controls; and a clear, usable Windows desktop experience.
2. **Keep basic and safe:** Marketplace, Payments/Payment History, and other infrequently used sections. Preserve bounded visible data and source provenance where already supported, but do not build complex dedicated workflows, inferred transaction fields, or advanced filters for them before the core is solid. Their unfinished variants are not 1.0 blockers unless a core workflow depends on them.
3. **Required 1.0 capability gate:** Semantic Search and the local AI Assistant must both ship in 1.0 with working local model download/inference, Arabic/English quality validation, resource controls, and grounded source citations. They remain independently opt-in at runtime and must never block ordinary import, browsing, or Exact/Fuzzy Search.

Do not spend implementation time polishing low-value section edge cases while a core workflow, import reliability, search correctness, media browsing, or the main UI remains incomplete.

## Not implemented yet

The following work is still required for a complete 1.0 release. A discovered filename or a generic fallback record is **not** counted as a verified section parser:

- More verified field-level parsers for activity-card sections and export formats. Events now supports the sampled nested-card HTML layout as well as the reviewed JSON variants; Search History supports sampled HTML title/date cards and remains sensitive and excluded from global full-text search. Other unreviewed sections and alternate layouts remain in fallback until their structures are reviewed.
- Pages HTML now preserves the sampled `h1._19ea` page heading and secondary `div._3-8y._3-95` detail card as generic text records alongside the existing `div.pam._3-95` activity card. It does not keep page hrefs or media paths from the secondary layout.
- Remaining parser gaps include other Marketplace listing files and variants, Saved Items collections beyond `saves_v2`, additional Groups/Pages/Other Activity layouts, and other unreviewed activity sections. Events JSON + sampled HTML are now both imported into the Events workspace; Marketplace JSON + sampled HTML and Saved Items JSON + sampled HTML are also covered. Generic fallbacks preserve bounded content and source provenance but do not guarantee correct field mapping, relationships, or complete extraction.
- Broader Photos & Videos coverage for album layouts and media metadata not currently recognized. The 2026-12-02 sample's compact photo-card variant and its ordered two-cell metadata rows are now supported; other unobserved album layouts remain evidence-gated. Image dimensions and local media gallery streaming cover PNG/JPEG/GIF/WebP/BMP/classic TIFF/BigTIFF/HEIC/HEIF/AVIF; HEIF dimensions use the primary item's associated spatial-extent property rather than a thumbnail's dimensions. Video duration is read from bounded MP4/MOV/M4V/3GP/3GPP, AVI, WebM, and Matroska headers (2 MiB prefix, plus a 2 MiB suffix for ISO-BMFF files).
- Broader localized date coverage beyond the observed Arabic 12-hour HTML format with explicit export-footer UTC offsets; other locales, DST interpretation, and unsupported date formats still require evidence. Original date strings are always retained.
- Durable checkpoints within a single large source file. Current recovery is atomic per file; pause/resume takes effect after the active file transaction finishes.
- Four distinct search levels have implementation foundations: Exact Search, Fuzzy Search, local Semantic Search (multilingual embeddings), and a separate local AI Assistant (LLM). Semantic Search and AI are required 1.0 capabilities, not post-core extras; real-model inference, relevance, and complete real-export validation remain release gates. Runtime enablement remains opt-in; see [approved project decisions](docs/PROJECT-DECISIONS.md).
- Full large-archive performance benchmarks and end-to-end validation against a complete real Facebook export. The synthetic 50,000-record benchmark covers Exact/Fuzzy retrieval only; it does not replace real directory/ZIP import, media, or full-backup measurements.
- Manual install, launch, upgrade, and uninstall checks on a clean Windows device remain outstanding. The hosted Windows CI installer test already passes install, launch, and uninstall, but does not replace manual clean-device validation. The final privacy/security review and release checklist also remain outstanding.
- UI/UX redesign and usability polish remain deferred until core feature coverage is complete (see deferred UI-only PR #42).
- A trusted Windows signing identity and provider onboarding are optional for personal-use builds but remain required before a signed public release. The current installer is unsigned; Smart App Control behavior still needs validation on a clean Windows 11 device.

The detailed snapshot-comparison browser and CSV/JSON comparison export, Archive Files browser, Friends directory, Groups workspace, Other Data browser, Photos & Videos import action, Import Diagnostics, Import Coverage, and functional workspace navigation are implemented. See [the roadmap](docs/ROADMAP.md) for the authoritative implementation checklist.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Privacy and security](docs/PRIVACY-AND-SECURITY.md)
- [Import pipeline](docs/IMPORT-PIPELINE.md)
- [Data model](docs/DATA-MODEL.md)
- [Roadmap](docs/ROADMAP.md)
- [Approved project decisions](docs/PROJECT-DECISIONS.md)
- [Local AI features and privacy](docs/LOCAL-AI.md)
- [UI/UX redesign and acceptance checklist](docs/UI-UX-REDESIGN.md)
- [Release-candidate validation checklist](docs/RELEASE-CANDIDATE-VALIDATION.md)
- [Windows code signing](docs/CODE-SIGNING.md)


## Current import support

Directory and ZIP backups can be selected, inventoried, reopened, and read on demand without extracting the original archive. Reviewed parsers share the same archive-relative reader for directory and ZIP sources.

- **Friends:** five known HTML export files, plus the reviewed Accounts Center TNG `friends_v2` JSON collection.
- **Messages:** observed conversation HTML and Accounts Center `message_*.json` chunks. The conversation directory filters names/paths in SQLite and loads 50 conversations per page instead of sending the entire conversation inventory to React. Timelines load 50 messages per page in original export order instead of loading an entire long thread at once; conversation-scoped all-word exact-token search uses a temporary in-memory FTS5 index for only the selected thread, returns 50 matches per page, and clears that index after the query without enabling global message search; image/sticker previews are bounded to eight per displayed page. When users switch conversations or backups, late responses from an older request are ignored so the selected thread cannot be overwritten by stale data. Local photo/sticker/audio/video references are linked only when their source files exist in the same backup. Repeated link-plus-media references collapse to one attachment, and the media element determines its type. Message text remains excluded from global search by default.
- **Posts:** sampled legacy post-card HTML and observed TNG timeline JSON chunks, with source provenance and links to verified local media.
- **Comments:** sampled activity-card HTML and the observed TNG `comments_v2` collection.
- **Likes & Reactions:** sampled HTML cards and the observed TNG reaction JSON variants.
- **Groups:** reviewed `group_posts_v2`, `group_comments_v2`, and `groups_joined_v2` JSON collections in a dedicated workspace.
- **Events:** reviewed JSON support for `event_responses_v2`, `events_invited_v2`, and hosted-event list/label-value forms, plus the sampled nested-card HTML layout. JSON records preserve RSVP/source references; HTML records preserve visible text and the raw date only, without inferring RSVP, location, or UTC time.
- **Marketplace:** partial support for `items_selling_v2` in `items_sold.json`, joined with matching `your_marketplace_items.json` label/value details. Missing listing descriptions can be filled from the matched details file. Seller/raw payload fields remain local provenance and are not exposed as listing search fields.
- **Saved Items:** imports the reviewed `saves_v2` JSON collection and the sampled HTML card layout. Other collection formats remain fallback-preserved.
- **Photos & Videos:** the root album index and explicitly referenced album-detail pages are parsed into searchable albums and photo cards with local image links, captions, raw dates, photo comments, and two-cell exported metadata values from the observed compact card variant. Metadata values remain ordered raw pairs without guessed field names. The observed TNG `posts/album/{id}.json` files are also supported. Media bytes remain in the original backup.
- **Unified media library:** all discovered image, video, and audio files are indexed, including unlinked media. Image dimensions cover PNG/JPEG/GIF/WebP/BMP/classic TIFF/BigTIFF/HEIC/HEIF/AVIF with bounded header reads; MP4/MOV/M4V/3GP/3GPP, AVI, WebM, and Matroska durations use bounded metadata scans. Gallery images, album covers, and inline conversation image/sticker thumbnails stream directly from directory or ZIP backups; audio/video also stream with byte-range seeking.
- **Other Data:** bounded HTML, JSON, and text fallbacks preserve unsupported records and source provenance for local browsing. A generic fallback is not treated as verified field-level parsing.

For the observed Arabic legacy HTML date form, Posts, Comments, Likes & Reactions, and Messages are normalized to UTC only when that same source file has one valid explicit UTC offset in its Facebook export footer. Raw dates are preserved. Missing/conflicting offsets and unsupported formats remain unnormalized and are excluded from UTC date filters. This does not infer historical daylight-saving rules.

Events and Saved Items source links open only after an explicit user click through validated HTTP/HTTPS handling in the Electron main process. Import never fetches external links automatically.

The Posts and Comments card parsers remain sample-based and all reviewed parser variants still need a complete real-backup end-to-end pass. Unreviewed Marketplace listing variants, Saved Items collections, Groups/Pages structures, other activity sections, and additional media layouts remain unsupported or fallback-preserved until their actual structures are reviewed and tested.
