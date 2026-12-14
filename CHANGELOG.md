# Changelog

Notable user-facing changes for Facebook Archive Explorer. The implementation plan and completion checklist live in [docs/ROADMAP.md](docs/ROADMAP.md). Earlier beta release notes are available in the [GitHub Releases](https://github.com/Alkbany/facebook-archive-explorer/releases) page.

## Unreleased — 0.2.4

### Import progress and large-result accessibility
- Announce import starts, 25% progress milestones and completion summaries through a polite live status region; do not announce every individual file update.
- Mark import progress and integrity refresh regions as busy while work is running.
- Give Files, Media, Conversations, Activity, People and preserved archive record lists named regions with loading state and result-count announcements.
- Expose pagination as navigation and announce the current visible range when pages change.

### Accessible dialogs and drawers
- Add a reusable Dialog primitive with dialog semantics, initial focus, Escape and backdrop dismissal, Tab/Shift+Tab focus containment, background scroll locking and focus restoration to the opener.
- Add a Drawer primitive on the same behavior contract, with a labelled heading and explicit close action.
- Migrate the command palette, keyboard-shortcuts overlay and Media lightbox to Dialog; use Drawer for compact-width Messages conversation details while retaining the desktop inspector panel.
- Add Dialog/Drawer examples to the development UI kit and regression checks for keyboard, focus, scroll lock, migration wiring and responsive overlay styles.

### Centralized renderer screen copy
- Add a typed static-copy catalog for all 12 primary workspaces: Home, Messages, Media, People, Activity, Search, Files, Sections, Imports, Compare, Backups and Settings.
- Move screen labels, descriptions, empty states, status captions, buttons, filter labels and repeated count/grammar formatters into workspace-specific namespaces.
- Keep archive-provided content (message bodies, participant names, imported titles/descriptions, source paths and personal data) in the archive model; do not add user archive content to the static catalog.
- Add regression coverage requiring each primary workspace to consume its namespace and verifying archive-provided values remain outside the catalog.

### Activity state ownership
- Extract Posts, Comments, Reactions and Other Activity pagination, filters, date ranges, loading flags, request gates and list actions into `useArchiveActivity`.
- Reset and invalidate all four activity request gates when changing the selected archive, preventing stale activity responses from updating the new backup view. Importer result/status state and import orchestration remain in the central controller.

### Feature-domain state ownership
- Extract media gallery, album, cover-streaming and preview-overlay state/effects/actions from the central archive controller into `useArchiveMedia`.
- Keep the `ArchiveModel` surface, local-media streaming URLs, page/filter defaults, 180-character query bound and existing IPC calls unchanged. This is the first focused domain extraction; other controller domains remain queued.

### Overview, media and conversation usability
- Count only import warnings and errors in the Overview and shell review indicator; informational diagnostics are not presented as items needing review.
- Prefer non-sticker items in the Home recent-media strip when other media is available, while retaining stickers when they are the only available media.
- Add path-based shortcuts for chat, Facebook photo/video export, and legacy photos/ and videos/ locations. The all-sources view remains the complete inventory; path shortcuts may overlap when a chat attachment lives under a matching folder name. The Albums view continues to list named Facebook albums only.
- Keep long group-conversation labels readable by showing up to three participant names and a remaining-participant count; expose the full participant list in the details pane and full names through tooltips.
- Fall back to the local archive-media stream when a message image attachment has no precomputed preview URL.
- Emit renderer assets as files instead of small data URLs, keeping bundled font assets compatible with the renderer local-only Content Security Policy.
- Add regression coverage for dashboard issue counts, media path shortcuts and compact conversation titles.
- Verified on Windows: [CI run 49273175430](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/49273175430) and [installer run 49273175432](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/49273175432) passed on the final UI-fix head, including TypeScript, unit tests, Electron build, 76 synthetic screenshots, NSIS packaging, package verification and install/launch/uninstall smoke tests.
### Workspace interaction and responsive fixes
- Fix the Home assistant prompt so it submits the current controlled value rather than a stale React state value; support Enter and disable submission while empty or busy.
- Make the Files status selector load the status just selected instead of the previous render's state value.
- Consolidate the first-run folder/ZIP chooser into one accurately labelled action matching the native picker.
- Make the automatic reading direction follow the system locale and improve Arabic/RTL line height.
- Restore the Files grid column alignment, and add missing styles for People rows, Settings navigation, and Compare selectors.
- Give active media, activity, people and comparison filters accessible pressed states; label settings switches and disable AI controls while they update.
- Expand live Electron screenshot capture coverage to all 16 screens in both themes at 1664×967 and 1024×700, plus six representative workspaces at 1280×800. These are synthetic preview captures, not real-archive acceptance.
- Improve the Home hero's light-theme text contrast and reduce its heading size at compact widths so the account suffix does not wrap onto an isolated line.
- Stack Settings label/description pairs with a clear gap, separate Compare counts from their labels, pluralize the backup-account count correctly, and keep compact topbar section titles on one line.
- Keep topbar import-review chips and their label on one line at compact widths instead of wrapping the review count across two rows.

### Aurora UI kit keyboard-accessible Menu — PR #53
- Add a reusable Menu primitive with trigger/menu/menuitem semantics, generated IDs, disabled and danger item states, and keyboard navigation (Arrow Up/Down, Home/End, Escape with trigger-focus restoration, Tab close, and focus-leave dismissal).
- Demonstrate menu actions in the development-only `#/kit` route and add regression coverage for keyboard handling, focus restoration, disabled items, and danger state.
- Merge PR [#53](https://github.com/Alkbany/facebook-archive-explorer/pull/53) into `main` on 9 December 2026 (squash commit [`2048f85`](https://github.com/Alkbany/facebook-archive-explorer/commit/2048f852a0c891f30974e71c5b7c5d74828e1653)).
- Post-merge Windows CI and installer workflows are running; do not treat this merge as verified until both complete successfully.
- Modal/dialog, drawer primitives and production-screen integration remain follow-up work.


### Verify local AI models and enforce grounded assistant citations
- Replace the Qwen2.5-0.5B-Instruct assistant candidate after it repeatedly omitted valid citations in the product-level synthetic SQLite test; use Qwen2.5-1.5B-Instruct Q4 instead.
- When the generated answer fails citation validation, allow one constrained repair pass using only the original retrieved evidence and valid source IDs. Revalidate the repaired answer; never append or invent source IDs in application code, and withhold an answer if validation still fails.
- Add a deterministic synthetic SQLite integration test in normal CI and a gated real-model integration test that calls the production `askLocalArchiveAssistant` service.
- Add a gated real E5 Semantic Search integration test that indexes a synthetic SQLite archive and checks Arabic-to-English top-result ranking and source provenance.
- Add a gated product-level Visual AI integration test that captions a public JPEG, stores its E5 caption vector through the visual indexing service, and retrieves the image through the actual visual-search service with an Arabic query.
- Hosted Windows verification passed for E5 Arabic/English embeddings and synthetic Arabic-to-English semantic ranking (the matching photo-archive record ranked first at 0.8701), Qwen 1.5B generation and a valid source citation through the product service, and Visual AI end-to-end Arabic retrieval of a public corgi JPEG (similarity 0.8469) through the product indexing/search services ([model smoke run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194)).
- Fix the Visual AI smoke script's invalid template-literal escaping so the caption model test can execute.
- Keep real-archive answer quality, Arabic assistant quality, citation entailment, prompt-injection testing, and owner-device RAM/VRAM/latency checks as 1.0 release gates.

### Start local Visual AI Search implementation
- Add a separate opt-in image-caption index for still images using the local `Xenova/vit-gpt2-image-captioning` model and the existing multilingual E5 embedding space for Arabic/English search queries.
- Add model-versioned caption jobs and embeddings, bounded resumable processing, image-result provenance, and a retry/status path; preserve original media in directory/ZIP backups.
- Include all discovered still-image assets, including sensitive-classified and message-linked attachments, whenever the independently opt-in Visual AI index is enabled; the legacy message-search preference does not gate image indexing.
- Add database, semantic-caption helper, ranking, and privacy regression tests plus a manual Windows real-model smoke test using a public corgi sample.
- This is feature work, not a completed accuracy claim: hosted model smoke checks now pass on a synthetic public fixture, but real-archive recall/false-positive testing and owner-device resource checks remain pending.

### Structure conversations and archive data into readable workspaces
- Separate each conversation list entry into a clear participant label plus message-count and conversation-type metadata; keep the original source path available as a tooltip rather than mixing it into the visible list text.
- Give each message a consistent participant identity marker, timestamp, optional call-event label, body, attachments, and reactions. Participant colors are stable within the conversation and do not imply who owns the account.
- Increase message readability and establish a clear two-pane conversation layout with a scrollable conversation directory and a separate message timeline.
- Group preserved fallback records in responsive section-based cards. Keep extracted text and original JSON/HTML/text payloads behind explicit expanders and expose date, source path, and source item as separate metadata chips.
- Improve Archive Files row density, typography, source-path readability, and status hierarchy.
- Present Posts, Comments, Reactions, and Other Activity in separate responsive record cards with readable body text and source metadata; raise the Friends directory row, filter, and status hierarchy.
- Add source-level regression checks for the message directory/timeline, expandable fallback content, responsive layout, file browser styling, Activity records, and Friends rows.
- The work is the first UI/UX pass, not the final full-workspace redesign or 1.0 acceptance.
- Package version 0.2.4 is a personal-use test build, not a stable release.

## Unreleased — 0.2.3

### Fix Overview metric-card layout and start final UI/UX pass
- Preserve the Overview's intended CSS layout primitives after the workspace visibility reset: the inventory metrics render as a responsive grid, the inventory heading remains flex-aligned, the Import All action remains horizontal, and the footer retains its flex layout.
- Add regression assertions for the display modes so the visibility rules cannot silently collapse these components into block layout again.
- Extend the installed Windows renderer smoke check to assert computed Overview display modes (flex/grid), not only element visibility.
- The broader workspace visual redesign remains open: information hierarchy, typography, density, file browsing organization, consistent spacing, and end-to-end usability must be reviewed before stable 1.0.
- Package version 0.2.3 is a personal-use test build, not a stable release.

## Unreleased — 0.2.2

### Fix hidden Overview inventory panel
- Correct the focused-workspace CSS rule so it excludes the inventory panel from the blanket `display: none !important` selector. The former visibility override had lower specificity and could not reveal the panel.
- Keep the inventory summary and Import All action visible after successful discovery.
- Correct a stale progress-copy assertion so automated tests validate the actual renderer text.
- Bump the personal-use test package to 0.2.2; it is not a stable 1.0 release.

### Honest ZIP inventory progress and distinguishable test build
- Replace the premature selected-backup success state with a visible indeterminate progress panel while discovery and local inventory setup are running.
- Show the success state only after the archive inspection result has returned.
- Clear a previously selected backup before starting another inspection.
- Reveal the inventory and its Import All action after discovery completes; keep the welcome/status panel visible so navigation does not land on an empty screen.
- Bump the package version to 0.2.1 so the corrected personal-use build is distinguishable from the earlier 0.2.0 installer.


### Prevent a blank Overview after selecting a backup
- Keep the selected-backup status visible while ZIP/directory inventory inspection runs and distinguish a selected source from a completed inventory.
- Remove automatic scrolling to the inventory panel so the Overview cannot move past its visible status during a failed or incomplete render.
- Keep the Overview selection/status panel visible alongside the inventory summary.
- Add a renderer error boundary with an on-device recovery action and local-only diagnostic logging.
- Expand regression tests to cover the visible selection state and renderer recovery boundary.

### Show the archive inventory after selecting a backup
- Return to Overview and automatically bring the inventory panel into view after a successful folder or ZIP inspection.
- Hide the initial selection panel while a backup is active, so the inventory summary and Import All action are not pushed below the welcome screen.
- Show the selected-backup success label only after inventory inspection succeeds; failed inspection remains an error instead of a false success.
- Add regression coverage for the post-inspection inventory visibility flow.

### Semantic ranking integrity

- Reject embedding model batches containing non-finite values before storing vectors.
- Validate query vectors and similarity thresholds, and ignore corrupted persisted embeddings that produce invalid cosine scores.
- Add regression tests for invalid model output, invalid query vectors, and corrupted stored vectors.


### Incomplete archive inventory remains visible

- Persist the inventory truncation flag, skipped symbolic-link count, and unreadable-directory count with each backup snapshot.
- Restore inventory warnings when reopening a saved backup instead of losing them after application restart.
- Keep snapshots partial when discovery stopped at the safety limit or could not read a directory, even if every discovered file imports successfully.
- Add migration and regression coverage for discovery metadata persistence and Import All status handling.


### Documentation and release-status refresh

- Reworked the README into a concise product overview, Windows setup guide, core capability summary, known-limitations section, and release-readiness summary.
- Updated the architecture guide to show the implemented source layout instead of a planned layout.
- Synchronized the roadmap, project decisions, release-candidate checklist, and Windows signing guide with the 2 December 2026 CI, installer, and local-model smoke results.
- Replaced stale Windows installer references and removed the outdated claim that the UI workspace foundation was still deferred.
- Clarified that package version 0.2.0 and successful hosted checks do not mean stable 1.0 or complete real-archive acceptance.


### Real local-model verification
- Add a Windows-hosted real-model smoke test for the exact Semantic Search and AI Assistant model IDs used by the app.
- Verify Arabic/English 384-dimensional embeddings, non-empty Arabic generation, and disposal of both model pipelines; the hosted Windows run passed.
- Keep real-archive relevance, answer grounding/citations, and owner-device resource benchmarking as release-candidate experiments.

### Workspace navigation and responsive fixes
- Route first-time Friends, Files, Conversations, and Photos navigation to stable destinations even before records have been imported.
- Scope Posts, Comments, and Reactions import feedback to the Activity workspace.
- Reduce the minimum window width to 900px so the responsive navigation breakpoint is reachable in the desktop app.
- Add dedicated workspace navigation regression tests for current destination, stable targets, status placement, and window width.

### Focused workspace navigation and renderer usability
- Replace the crowded all-sections view with focused workspaces for Overview, Friends, Files, Conversations, Attachments, Photos & Videos, Activity, Events, Marketplace, Saved Items, Search, Groups, and Other Data.
- Add a named navigation landmark, visible current-workspace state, keyboard skip link, destination-specific headings, and shared error feedback.
- Load the file inventory when Files is selected and show a first-run/loading/retry state.
- Add responsive sidebar wrapping and reduced-motion handling for narrower Windows windows.
- Add regression tests for the sampled Events HTML parser; unrecognised layouts remain on generic fallback.

### Local model resource lifecycle
- Dispose the Semantic Search embedding pipeline and AI Assistant text-generation pipeline when their respective settings are turned off.
- Wait for active indexing, query embedding, or answer generation to finish before releasing a pipeline; retain local model files and persisted semantic vectors for faster re-enablement.
- Add mocked-runtime tests verifying both pipelines are disposed and status returns to disabled.

### Semantic Search query failure reporting
- Report semantic query-embedding inference failures as an error state instead of leaving the model status stuck at “Loading”.
- Preserve model-load failure codes and keep the AI Assistant's lexical-evidence fallback independent from semantic retrieval failures.
- Add synthetic success, query-inference failure, and extractor-loading failure coverage for semantic query embeddings.

### 1.0 AI and Semantic Search scope
- Promote Semantic Search and the local AI Assistant to required 1.0 capabilities while keeping each runtime opt-in and disabled by default.
- Update the roadmap and project decisions to prioritize real-model validation, resource usage, Arabic/English quality, evidence grounding, and final UI/UX work before stable release.

### Browse Other Activity cards
- Add a dedicated paginated Other Activity feed to the Activity workspace.
- Search only reviewed Other Activity importer records by normalized title/body, raw date, or source path; generic fallback records remain in Other Data.
- Preserve original raw dates without inventing UTC offsets and retain source file/card provenance.

### Larger HTML files in anonymized structural samples
- Upgrade diagnostic sample output to schema v3.
- Summarize a bounded 256 KiB prefix of larger HTML files instead of skipping the entire file; mark these entries as `sampled_prefix`.
- Keep oversized JSON marked `too_large` because partial JSON cannot be safely parsed as a complete document.
- Continue excluding original text, href values, and media bytes from the diagnostic output.

### Strict timestamps in generic JSON fallback
- Reuse the shared calendar-validating Facebook timestamp converter instead of permissive JavaScript date parsing for timezone-qualified ISO strings.
- Keep malformed dates, invalid clock values/offsets, localized strings, and timezone-free timestamps in their original raw field without assigning UTC.
- Recognize additional common Facebook JSON date keys, including creation, update, last-modified, message-sent, and event timestamps.
- Add regression coverage for timestamp-key aliases, valid ISO, leap day, impossible calendar dates, invalid offsets, timezone-free values, and Unix seconds/milliseconds.

### Harden local AI archive-data boundaries
- Explicitly classify every archive-derived field (titles, excerpts, filenames/paths, section labels, dates, and backup names/metadata) as untrusted data.
- Encode comparison backup labels and timestamps as JSON data rather than interpolating them as plain-text prompt instructions.
- Expand regression coverage with instruction-like text in archived bodies, titles, source paths, and backup names; real-model adversarial inference remains a release validation task.



### Expanded Pages HTML layout
- Preserve the sampled page-level `h1._19ea` heading and secondary `div._3-8y._3-95` detail card as generic searchable records alongside the existing `pam` activity card.
- Keep only visible text and source layout provenance; do not retain href values or media paths from the secondary layout.
- Added a synthetic regression fixture for the complete observed schema-v2 page structure.



### Conservative Payment History HTML import
- Added the sampled generic Payment History card importer for visible title/details and raw date only.
- Persist records as sensitive, with no normalized search text and no global FTS5/Semantic Search indexing.
- Keep payment and transaction meanings unclassified because the anonymized structure sample contains no source values; external href values are not retained.



### Additional Groups HTML layout
- Added support for the sampled compact `div._2pin` Groups export layout.
- Preserve each visible line as a generic searchable `Group export text` record and keep the observed layout class in provenance.
- Do not infer group names, membership states, dates, or external link targets.

### Stream gallery images directly from the backup
- Added safe local image MIME mappings to the `archive-media` protocol for JPEG, PNG, GIF, WebP, BMP, TIFF, HEIC, HEIF, and AVIF.
- Changed the media viewer, album cover thumbnails, and inline conversation image/sticker thumbnails to use local stream URLs instead of copying original image bytes into base64 renderer strings.
- Extended the renderer CSP to permit the custom scheme in `img-src` while continuing to block it from script and network connections.
- Kept the separate bounded data-URL preview IPC as a fallback API; active conversation thumbnails now stream through the local protocol instead.

### HEIF and AVIF local image previews
- Added HEIF/HEIC and AVIF MIME mappings to the bounded local message attachment preview path.
- Added a regression test for local HEIF and AVIF data URLs, closing the gap between archive classification, image dimensions, and preview rendering.

### HEIF, HEIC, and AVIF image dimensions
- Added bounded ISO-BMFF image metadata parsing for HEIF/HEIC and AVIF.
- Resolve width and height from the `ispe` property associated with the `pitm` primary item through `ipma`; thumbnail or auxiliary-image dimensions are not used as a fallback.
- Added AVIF/HEIF extension classification and synthetic tests for primary-item selection and malformed associations.

### Expanded video duration metadata
- Added bounded duration readers for AVI RIFF/AVIH and WebM/Matroska EBML Segment Info headers.
- Extended the existing ISO-BMFF duration indexer to 3GP/3GPP files as well as MP4/MOV/M4V.
- Keep the per-gallery scan batch limited to 10 videos and 2 MiB prefixes/suffixes; unsupported or incomplete files remain unknown.

### Photos & Videos album details
- Added the compact album photo-card variant found in the 2026-12-02 schema-v2 sample, including its shorter comment container class.
- Preserve each observed two-cell table row as an ordered pair of raw values, store it locally, and show it in the album detail workspace without guessing labels or semantics.
- Keep relative image linking local-only; external href values are not stored or fetched.

### Bounded image metadata
- Extended dimension extraction to Windows BMP, classic TIFF, and BigTIFF in addition to PNG, JPEG, GIF, and WebP.
- Support little- and big-endian TIFF metadata and top-down BMP headers without decoding pixels or loading the complete source image.
- Bound all reads to the existing 256 KiB prefix and reject malformed offsets, zero values, and unreasonable dimensions; added synthetic format/endian regression fixtures.

### Events HTML import
- Added the reviewed nested-card Events HTML importer and combined it with Events JSON in Import All and the standalone Events action.
- Preserve visible card text and raw dates without inventing event IDs, RSVP status, locations, or UTC timestamps. Records appear in the existing Events workspace.
- Added regression coverage for importer aggregation, workspace visibility, raw date preservation, and exclusion of external href values. Unknown HTML layouts remain available to generic fallback.

### ZIP archive safety
- Make archive discovery atomic across all bounded database batches; if a late ZIP validation error occurs, earlier inventory rows are rolled back instead of leaving a misleading partial inventory.
- Reject ZIP archives containing duplicate file paths after slash normalization, rather than allowing ambiguous inventory-to-read resolution.
- Added a regression fixture for slash/backslash aliases.

### Sensitive global search correctness
- Exact Search now applies normalized term/phrase filters inside SQLite before the result limit, so matches beyond the former 50,000-row prefilter window are not silently missed. Fuzzy sensitive search remains deliberately bounded to 50,000 candidates.
- Preserved quoted-phrase matching for opted-in sensitive sections during on-demand global Exact Search; unquoted multi-term searches continue to require every term.
- Added regression coverage proving phrase queries do not match separated words in sensitive records.

### Date parsing correctness
- Fixed ISO timestamp parsing for fractional seconds (1–3 digits), which previously failed closed because the decimal-point matcher was over-escaped.
- Added regression coverage for fractional precision, timezone offsets, and rejection of unsupported four-digit fractions.

### Section-scoped search
- Added Arabic-normalized filtering for preserved HTML/JSON/text records in Other Data, including sensitive sections. Normalization runs only during the selected-section query; sensitive records remain outside global FTS5 and Semantic Search.

### Import capability accuracy and Windows verification
- Corrected the Following & Followers capability label: the sampled HTML parser is evidenced, while the conservative JSON importer remains explicitly marked as unverified because no JSON example was present in the reviewed structure sample.
- Verified commit `03aea13` on Windows CI and installer workflows: type-check, 405 tests across 69 files, Electron build, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke test all passed.

### Search privacy and archive browsing
- Added independent opt-in controls for sampled sensitive sections in unified Exact/Fuzzy Search. Opt-ins default off; selected records are scanned on demand from local SQLite and are not copied into FTS5 or Semantic Search embeddings. Other Data section-scoped browsing remains separate.
- Added section-first cards with per-section record counts and sensitive labels in Other Data, while keeping Groups in its dedicated workspace.
- Increased Vitest test and hook timeouts to 15 seconds to avoid false failures on slower Windows hosted runners during filesystem-heavy backup and media-indexing tests.

### Sensitive section search controls
- Added independent opt-in switches for sampled sensitive sections in global Exact/Fuzzy Search; all remain off by default.
- Opted-in sensitive records are scanned on demand from local SQLite instead of being copied into FTS5 or Semantic Search embeddings. Section-scoped searches remain available without global opt-in.
- Added IPC validation and persisted the per-section choices locally.

### Import action consistency
- Fixed the standalone Saved Items action to import both the reviewed `saves_v2` JSON collection and sampled HTML cards, matching Import All without running unrelated personal-section importers.
- Combined file/record/error totals and forwarded progress from both importers; added a synthetic regression test for the dedicated HTML import path.
- Fixed the standalone Marketplace action to import both reviewed JSON listing/detail files and sampled HTML cards. Marketplace workspace queries now include the imported HTML records, retaining their visible details and source provenance without inventing absent structured fields.

### Additional reviewed HTML importers
- Added the sampled Profile Information HTML `table._4nkx` label/value parser; records remain sensitive, are visible in Other Data, and are excluded from global search. Unknown layouts remain fallback.
- Added a Groups HTML card importer for the sampled group-title/date cards, alongside the existing Groups TNG JSON importer.
- Added a complementary Saved Items HTML card importer for the sampled repeated title/date cards, including optional visible details; it writes to the existing Saved Items workspace beside `saves_v2` JSON records and omits external hrefs.
- Added a Search History HTML importer for the sampled 741 title/date cards; imports title/date only as sensitive records visible in Other Data and excludes them from global FTS and Semantic Search embeddings. Added explicit regression coverage for both privacy boundaries.
- Added About You table-row import from the sampled two-cell HTML table. Values remain sensitive and excluded from global FTS5.
- Added Ads card import using the sampled repeated card and action-label/date fields.
- Added Apps & Websites card import using the sampled title/date fields.
- Added Marketplace HTML card import using the sampled title/details/date fields alongside the existing Marketplace JSON importer.
- Expanded Ads parsing to support both sampled card variants (`_2lek` action label and `_3-96._2pio` title).
- Integrated all three into Import All with bounded reads, per-file savepoints, fallback for unrecognized layouts, and synthetic parser/privacy integration tests.
- Updated the section evidence catalogue and all import/data/architecture/decision/roadmap documentation.

### Archive import coverage
- Added a Following & Followers HTML importer for the sampled relationship-card structure.
- Added conservative Following & Followers JSON import support for recognized relationship-list filenames and entry shapes.
- Added a Pages HTML importer that stores one searchable record per sampled page card.
- Added an Other Activity HTML importer that stores one searchable record per observed activity card, with regression coverage for the alternate variant containing nested list content; list/input semantics are preserved as visible text only.
- Extended Import All regression coverage to run the Saved Items HTML and JSON importers together and verify both appear in the Saved Items repository with the correct source provenance.
- Added a Calls and Messages HTML importer that stores local call details as sensitive records excluded from global FTS5.
- Integrated the new importers into Import All with bounded file reads, per-file savepoints, source provenance, retry behavior, diagnostics, and generic fallback for unrecognized layouts. Search History stays excluded from global FTS because of its sensitive classification.

### Search quality regression coverage
- Extended Arabic Exact/Fuzzy Search tests for yaa maqsura, compatibility ligatures, diacritics, and configurable threshold rejection.

### Privacy and search
- Calls and Messages records retain their source details for local section browsing but remain excluded from global full-text indexing.
- Relationship and Pages HTML parsers do not import or fetch external profile/page hrefs.
- Raw dates remain separate from normalized UTC timestamps; no timezone is inferred when the export does not provide enough evidence.

### Quality and documentation
- Added synthetic parser fixtures, section-registry coverage, and Import All integration tests for the new importers.
- Updated the README, architecture, data model, import-pipeline guide, project decisions, and roadmap alongside the implementation.
- Windows CI passed type-check, 401 tests across 68 files, and Electron build; the Windows installer workflow also passed NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke tests for commit `e47f0b9`; all 402 tests across 68 files passed, including the Profile Information import coverage.
