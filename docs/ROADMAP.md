## Renderer feature-domain hook extraction — 14 December 2026

- [x] Extract Media gallery, album, cover and preview-overlay state/effects/actions into `useArchiveMedia` while preserving the existing `ArchiveModel` contract and IPC behavior.
- [x] Extract Posts, Comments, Reactions and Other Activity state/effects/actions into `useArchiveActivity`; invalidate outstanding requests and clear filters when the selected backup changes.
- [ ] Extract the next feature-domain state/effect owners from `useArchive.ts` without changing import semantics.
- [x] Centralize primary workspace copy in `ui/strings.en.ts` across all 12 screens, including repeated count/grammar formatters; retain archive-provided text in the data model and add a catalog-consumption regression suite.
- [x] Add shared Dialog/Drawer primitives with accessible dialog semantics, Escape/backdrop dismissal, Tab focus containment, opener-focus restoration and background scroll locking.
- [x] Migrate command palette, keyboard shortcuts and Media lightbox to Dialog; migrate compact-width Messages details to Drawer and add Dialog/Drawer states to `#/kit`.
- [ ] Review other production workflows for additional dialogs/drawers only where existing behavior requires them; account rename and new destructive flows are not invented.
- [x] Add polite import progress announcements at start, 25% milestones and completion; keep per-file updates out of the live region.
- [x] Label large Files, Media, Conversations, Activity, People and preserved-record result regions; expose `aria-busy` during loads and announce result counts.
- [x] Expose pagination as a navigation landmark and announce the current visible result range.
- [ ] Complete manual keyboard-only and screen-reader validation (Windows Narrator/NVDA), including long-running imports, page changes, 10k+ result inventories, real directory/ZIP archives, RTL content and Windows display scaling.

---

## Renderer workspace usability refinements — 10 December 2026

**Implementation:** merged through PR [#54](https://github.com/Alkbany/facebook-archive-explorer/pull/54) into `main` on 14 December 2026; renderer-only usability pass. It does not change archive parsing, SQLite schemas, preload/IPC contracts, original-file handling or search-index policy. The final UI-fix head was validated by [Windows CI run 49273175430](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/49273175430) and [Windows installer run 49273175432](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/49273175432), both successful.

- [x] Correct Overview and shell review indicators to count warning and error diagnostics, not unsupported-file totals or informational diagnostics.
- [x] Prefer non-sticker items in Home's Recent media strip when other media exists.
- [x] Add path-based media shortcuts for chat, Facebook export media, and legacy photos/videos folders; preserve All sources as the complete result set and retain named Albums as a separate view.
- [x] Keep group conversation names readable while retaining participant details and a full-name tooltip.
- [x] Fall back to the local streamed media URL if an image attachment has no precomputed preview.
- [x] Emit renderer assets as files to remain compatible with the local-only font Content Security Policy.
- [x] Add regression checks for dashboard issue counts, source filters, conversation titles, Home assistant submission and Files status filtering.
- [x] Fix the stale Home assistant prompt submission and the stale selected-file-status load.
- [x] Consolidate the first-run backup selector into one button because the native dialog already accepts folders and ZIP files.
- [x] Make automatic direction follow the system language; increase Arabic/RTL line height for legibility.
- [x] Restore the Files CSS grid, add missing People/Settings/Compare layout styles, and add accessible selected states to filter groups and labels to settings switches.
- [x] Expand the Electron preview matrix to 76 captures: 16 screens in Night and Day at 1664×967 and 1024×700, plus six core screens in both themes at 1280×800.
- [x] Fix the Home hero title's low contrast in the light theme and its isolated suffix wrapping at compact widths; add assertions for the theme token and responsive typography.
- [x] Fix Settings label/description collisions, add spacing between Compare summary values and labels, correct singular/plural account wording, and keep compact topbar titles to a single line.
- [x] Prevent the import-review chip from wrapping its count and label at the 1024px compact workspace width.
- [x] Complete Windows TypeScript, unit tests, Electron build, all 76 synthetic screenshot captures and installer packaging checks on the final UI-fix head (CI run 49273175430; installer run 49273175432). The installer was installed, launched and uninstalled successfully.
- [x] Visually inspect representative compact screenshots from Home, Settings and Compare in both themes; fix hero contrast/wrapping, settings label collisions, comparison spacing and compact topbar badge wrapping.
- [ ] Validate the app against real directory/ZIP backups, including mixed Arabic/English content, RTL, owner-device Windows scaling and all media source path layouts.

---
## Aurora Glass renderer replacement — merged 9 December 2026

**Current state:** Aurora Glass PR [#48](https://github.com/Alkbany/facebook-archive-explorer/pull/48), command-palette search/actions PR [#49](https://github.com/Alkbany/facebook-archive-explorer/pull/49), palette-copy centralization PR [#50](https://github.com/Alkbany/facebook-archive-explorer/pull/50), selection/feedback PR [#51](https://github.com/Alkbany/facebook-archive-explorer/pull/51), Tooltip/Skeleton PR [#52](https://github.com/Alkbany/facebook-archive-explorer/pull/52), and keyboard-accessible Menu PR [#53](https://github.com/Alkbany/facebook-archive-explorer/pull/53) are merged into `main`. The renderer replacement, command-palette search/actions, bounded copy extraction, and current component-kit primitives are complete. Real-archive acceptance, production-screen migration, modal/dialog and drawer primitives, and the other follow-up gaps remain open. Earlier renderer replacement/depth-first/functional UX notes below are historical checkpoints and are superseded by this section.

- [x] Complete Phases 0–8 of the Aurora Glass prompt: baseline inventory; renderer replacement; tokens/themes; typed archive model; shared components; shell/navigation; feature screens; source/design/test/screenshot verification; and documentation/PR.
- [x] Synchronize the redesign branch with the latest `main` history without force-pushing, then merge PR #48.
- [x] Verify the merged source head `05e19502f6fbd33bec5f0c3b67ab7688ea33426f` with [Windows CI run 48034002845](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002845): TypeScript, **489 tests passed / 3 skipped across 78 files**, Electron build and 36 synthetic Night/Day/compact screenshot captures passed.
- [x] Verify Windows packaging on the same source head with [Windows installer run 48034002714](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002714): type-check, tests, PowerShell checks, NSIS packaging, packaged-output verification and install/launch/uninstall smoke tests passed.
- [x] Publish the latest screenshot set as [artifact 16156046098](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002845/artifacts/16156046098). These previews use synthetic models and do not establish real-archive correctness.
- [ ] Run the app against the owner's real directory and ZIP archives; verify source files remain unchanged and every core workflow behaves correctly.
- [ ] Complete Arabic RTL and mixed-direction review, Windows 100%/125%/150% scaling, 200% zoom, keyboard-only, screen-reader and forced-colors review.
- [ ] Profile large lists (including 20k-row cases), and validate local AI quality, RAM/VRAM, disk use and latency on the target device.
- [ ] Complete owner visual acceptance and the separate stable 1.0 release checklist.

### Latest merged command-palette verification — 9 December 2026

**Merged:** PR [#49](https://github.com/Alkbany/facebook-archive-explorer/pull/49), merge commit [`416881a`](https://github.com/Alkbany/facebook-archive-explorer/commit/416881ae4cd6878a139a0e131a3ab1d7853e796d).

- [x] Land grouped local Exact Search results for Messages, People, Media and Files, plus archive file name/path matches and safe quick actions.
- [x] Verify [Windows CI run 48229640915](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640915): design audit, TypeScript, **494 passed / 3 skipped across 79 test files**, Electron production build and 36 synthetic screenshot captures succeeded.
- [x] Publish [screenshot artifact 16249002269](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640915/artifacts/16249002269); preview fixtures use synthetic data only.
- [x] Verify [Windows installer run 48229640951](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640951): type-check, tests, PowerShell release checks, NSIS packaging, packaged-output verification and hosted install/launch/uninstall smoke all succeeded.
- [ ] Review command-palette results, open-result navigation and action behavior against the owner's real directory and ZIP archives. PR CI does not replace owner-device acceptance.

The installer-signature verification and installer artifact uploads were skipped on this pull-request run; no Authenticode certificate/release publication was configured. The successful installer run verifies packaging and hosted smoke behavior, not that a downloadable signed installer was published.

### Command palette local search and actions — 9 December 2026

- [x] Replace route-only Ctrl+K results with grouped local archive search across Messages, People, Media and Files.
- [x] Search archive file paths/names alongside indexed records; preserve existing result navigation (message anchors or source-file inspection).
- [x] Add quick actions for backup selection, supported import, pause/resume, database backup export, Compare, Settings and keyboard shortcuts. Destructive restore is intentionally excluded.
- [x] Add debounced requests, stale-request cancellation, immediate stale-result clearing, partial failure handling, result caps, disabled states, and Arrow Up/Down + Enter keyboard selection with listbox semantics; use `WindowEventMap['keydown']` for the global listener and the React-specific event type for the input handler.
- [x] Keep searches local through existing desktop API methods; no IPC, database schema, parser, importer or model changes.
- [x] Add source-contract regression tests and update the design/source documentation in the same change set; align result-limit assertions with the actual `recordResult` / `fileResult` variable names.
- [ ] Review command-palette usability and search relevance on the owner's real archive after Windows CI and installer validation.

The query uses Exact Search across eligible indexed records and a separate file-inventory name/path search. It does not invoke Semantic/Visual models from the palette; those remain explicit choices in the Search workspace.


### Latest merged copy-centralization verification — 9 December 2026

**Merged:** PR [#50](https://github.com/Alkbany/facebook-archive-explorer/pull/50), merge commit [`b253951`](https://github.com/Alkbany/facebook-archive-explorer/commit/b25395153aadd82084286b214788dc4d0eba564b).

- [x] Centralize command-palette groups, actions, descriptions, search feedback, dialog copy, and keyboard hints in `paletteStrings` within `src/renderer/src/ui/strings.en.ts`.
- [x] Derive `PaletteGroupName` from the shared dictionary; add tests that protect dictionary usage and avoid hardcoded group labels.
- [x] Verify [Windows CI run 48230874811](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48230874811): TypeScript and Electron build passed, **495 tests passed / 3 skipped across 79 test files**, and all 36 synthetic screenshot captures completed.
- [x] Verify [Windows installer run 48230874788](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48230874788): type-check, unit tests, PowerShell validation, NSIS packaging, package verification and install/launch/uninstall smoke passed.
- [ ] Continue centralizing text in the remaining screens, shared components and shell. PR #50 covers only the command palette; it does not complete application-wide localization.

Signing validation and release artifact uploads were skipped for this pull-request run; no signed or downloadable installer is claimed from this check.

### Command-palette copy centralization — 9 December 2026

- [x] Move Ctrl+K group names, dialog/input labels, placeholder text, search feedback, footer hints, action labels/descriptions and action keywords into `src/renderer/src/ui/strings.en.ts`.
- [x] Keep `ArchiveShell.tsx` consuming the shared strings object; derive the group-name union from that object rather than duplicating visible labels, and leave route IDs, controller behavior and keyboard semantics unchanged.
- [x] Extend command-palette regression tests to verify shared-string usage.
- [ ] Continue extracting screen-specific copy and remaining shell labels. This is a bounded first slice, not completion of the application-wide localization task.

### Latest merged UI kit controls — 9 December 2026

**Merged:** PR [#51](https://github.com/Alkbany/facebook-archive-explorer/pull/51), merge commit [`fc3993e`](https://github.com/Alkbany/facebook-archive-explorer/commit/fc3993e2b86256ff2475173075b695c4c5f8fe98).

- [x] Add reusable Select, Switch, Tabs/TabPanel and Toast primitives with labelled, disabled, validation and live-announcement states.
- [x] Add keyboard navigation and roving focus to Tabs (Arrow Left/Right, Home/End, disabled-tab skipping).
- [x] Demonstrate the controls and states in the development-only `#/kit` page.
- [x] Add source-contract regression tests for ARIA relationships, keyboard branches, disabled/error states and semantic live regions.
- [x] Verify [Windows CI run 48232003972](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003972): design audit, TypeScript, **502 tests passed / 3 skipped across 80 files**, Electron build and 36 screenshots succeeded. [Screenshot artifact 16250641013](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003972/artifacts/16250641013).
- [x] Verify [Windows installer run 48232003933](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003933): PowerShell validation, NSIS, packaged-output verification and install/launch/uninstall smoke passed.
- [ ] Add the remaining menu/modal/drawer/tooltip/skeleton states, then migrate individual production screens where their interaction contracts need these primitives.

Installer signature validation and release uploads were skipped because this was a pull-request validation, not a signed release workflow.

### UI kit selection and feedback primitives — 9 December 2026

- [x] Add a labelled native Select with placeholder, disabled options, hint and validation error states.
- [x] Add a controlled Switch with checked/unchecked/disabled state and accessible label/hint relationships.
- [x] Add a keyboard-operable Tabs/TabPanel pair with roving tab stop, Arrow Left/Right, Home/End, disabled-tab skipping and explicit ARIA relationships.
- [x] Add Toast feedback for success/info/warning/error, with polite announcements and assertive error announcements.
- [x] Extend the development-only `#/kit` page with interactive examples and error/disabled states.
- [x] Add server-rendered accessibility/state regression tests for the new primitives.
- [ ] Integrate each primitive into real screens only when a feature's interaction contract calls for it; this commit does not claim every legacy screen has been migrated to the kit.

### UI kit tooltip and skeleton follow-up — 9 December 2026

- [x] Add a Tooltip render-prop API so the actual focusable trigger receives `aria-describedby`; show its description on hover or keyboard focus.
- [x] Add decorative Text/Line/Avatar/Card Skeleton variants, hidden from assistive technology.
- [x] Respect `prefers-reduced-motion` by removing the skeleton shimmer animation.
- [x] Extend the development-only kit showcase.
- [x] Add source-contract regression tests for Tooltip trigger relationships, Skeleton variants and reduced-motion behavior.
- [x] Complete Windows CI, installer verification and merge via PR #52.
- [ ] Continue with menus, modal/dialog, drawer and production-screen integration; those gaps remain open.

### Latest merged Tooltip/Skeleton verification — 9 December 2026

**Merged:** PR [#52](https://github.com/Alkbany/facebook-archive-explorer/pull/52), merge commit [`284639c`](https://github.com/Alkbany/facebook-archive-explorer/commit/284639cc45fa2a2746e74bda3437250fdbaafa38).

- [x] Merge Tooltip and Skeleton primitives into `main`; both are demonstrated in the development-only `#/kit` page.
- [x] Verify [Windows CI run 48233475211](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48233475211): design audit, TypeScript, **504 passed / 3 skipped across 80 test files**, Electron build and 36 screenshot captures succeeded. [Artifact 16252115467](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48233475211/artifacts/16252115467).
- [x] Verify [Windows installer run 48233475218](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48233475218): type-check, tests, PowerShell validation, NSIS packaging, package verification and install/launch/uninstall smoke passed.
- [ ] Add menus, modal/dialog and drawer primitives, then migrate production screens only where their behavior requires them.

Signing verification and release uploads were skipped because this was PR validation, not a signed release workflow.

### UI kit Menu follow-up — 9 December 2026

- [x] Add a Menu primitive with trigger/menu/menuitem ARIA semantics, generated IDs and explicit disabled/danger item states.
- [x] Support Arrow Up/Down, Home/End, Escape-to-close with focus restoration, Tab close, focus-leave dismissal and outside-pointer dismissal.
- [x] Demonstrate the menu and action callbacks in the development-only kit page.
- [x] Add source-contract tests for keyboard behavior, focus management, disabled items, danger states and outside-pointer dismissal. The first CI run exposed a stale assertion (`firstEnabled`); it now checks the actual `enabledIndexes[0]` implementation.
- [x] Merge PR [#53](https://github.com/Alkbany/facebook-archive-explorer/pull/53) into `main` as squash commit [`2048f85`](https://github.com/Alkbany/facebook-archive-explorer/commit/2048f852a0c891f30974e71c5b7c5d74828e1653).
- [ ] Complete post-merge Windows CI and installer verification (both workflows are running).
- [ ] Continue with modal/dialog, drawer and production-screen integration.

### Aurora follow-up backlog

These are disclosed gaps from the merged UI specification, not completed features. Address them incrementally and keep this list synchronized with the implementation:

1. Split the remaining state/effect ownership in `useArchive.ts` into genuine feature-domain hooks without changing IPC or import behavior.
2. Continue centralizing all user-facing screen/component strings in `ui/strings.en.ts`. The command-palette action labels, descriptions, groups, feedback and keyboard hints were merged in PR #50; other screens and most shell labels still contain inline copy.
3. Continue component-kit state coverage. PR #51 merged Select, Switch, Tabs/TabPanel and Toast; PR #52 added Tooltip and Skeleton; PR #53 added the keyboard-accessible Menu. Modal/dialog, drawers and screen-by-screen migration remain open.
4. [x] Extend the command palette to local Exact Search results grouped by Messages, People, Media and Files, matching archive file paths, and supported actions. Arrow Up/Down and Enter select results; search uses the existing local desktop API without changing IPC or the search index. Merged in [PR #49](https://github.com/Alkbany/facebook-archive-explorer/pull/49); hosted Windows CI/installer verification passed. Real-archive acceptance remains open.
5. Complete keyboard/focus/ARIA behaviors, including roving tab stops, import progress announcements and large-list accessibility semantics.
6. Keep account rename deferred until an explicit product decision and a supported controller/API operation are designed; do not add UI-only fake behavior.

The original owner-supplied phase prompt remains preserved in [AURORA-GLASS-PROMPT.md](AURORA-GLASS-PROMPT.md). The redesign is a merged UI milestone, not a claim that all manual acceptance gates or the stable 1.0 product are complete.

---

> **Current UI replacement (7 December 2026):** The old `ArchiveDesktop.tsx` component and `desktop.css` stylesheet are deleted. The new `ArchiveWorkspace.tsx` root and sole `workspace.css` stylesheet provide separate Overview, Messages, Media Library, Archive Files, People, Activity, Search & AI, and preserved-data screens. The existing controller, preload API, importers, SQLite, source provenance, media streaming, and local AI remain in place.

> **Latest verified Renderer and Windows test build (7 December 2026):** Code commit [`d84e80d`](https://github.com/Alkbany/facebook-archive-explorer/commit/d84e80d5b73026f5856aab8d42732c4480bc9dee). [CI run 47728061861](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47728061861) passed TypeScript, **489 tests across 78 files (3 skipped)**, Electron build, and five Electron screenshots at 1664×967. [Windows installer run 47728061898](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47728061898) passed TypeScript, unit tests, PowerShell release-script validation, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke tests. The personal-use installer is version 0.2.4.0 with SHA-256 `348353641f69d19e84ec6591a80523cee9db5032089c9f7494a9066c498d5902`; [artifact 16020043937](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47728061898/artifacts/16020043937), digest `d741f332804dc7b7ba90e13bf00ba6c6e16300e6a2bb675da70949225e906bf5`. The build is unsigned because no trusted Authenticode certificate is configured. The five screenshot fixtures use synthetic sample data, not a personal archive. Real-archive, Arabic/RTL, scaling, and owner-device acceptance remain release gates.

> **Last fully verified Windows build before the 0.2.4 UI pass (3 December 2026):** Code commit [`4dd90b5`](https://github.com/Alkbany/facebook-archive-explorer/commit/4dd90b59e8a215073099a42f3ff421228b437b7f). [CI run 46989555256](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555256) and [Windows installer run 46989555265](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555265) passed; Windows validation included TypeScript, **462 tests across 75 files**, PowerShell release-script validation, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall. [Test artifact 15662398907](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555265/artifacts/15662398907) expires 16 December 2026. Installer SHA-256: `900063a70378e6c5f603f2873ab6da43a388e6f5373a60c0f480e66875735139`; uploaded artifact digest: `bd7c054ae52db0e41861cddb264fe55e87ca47e864f3ccc0dd94423f27423ace`. Real model smoke [46869770348](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46869770348) also passed hosted Windows inference for both production models. Real-backup and owner-device acceptance remain release gates.

> **Current search inclusion policy (3 December 2026):** By explicit product decision, all imported record title/body/normalized-text fields—including messages, Search History titles, and records classified sensitive—are eligible for local global Exact/Fuzzy Search. Migration 011 backfills existing records and indexes future inserts/updates. Semantic Search queues all records when enabled; Visual AI queues all still images, including message attachments, when enabled. The legacy message-search preference cannot disable these indexes. This increases the importance of protecting the local database and Windows account; sensitive values must still be excluded from logs and diagnostics.

> **Active Search and Visual AI validation (3 December 2026):** Local caption-based Visual AI Search and all-record global Exact/Fuzzy indexing are implemented on `main`. The hosted CI, Windows installer, and synthetic local model checks are recorded in Current build verification. Real-archive recall/false-positive review, semantic and visual ranking quality, large-library latency, and owner-device resource measurements remain open. Exact Search applies normalized filters in SQLite before pagination; indexed Fuzzy Search checks at most 3,000 vocabulary candidates per query term. Caption matching can miss small/background objects, and videos are not covered by the first visual implementation.

> **Versioning:** `v0.1.0-beta.1` and `v0.1.0-beta.2` are candidates for the same `0.1.0` milestone. The next feature milestone begins at `v0.2.0-beta.1`; later feature milestones advance the minor number. `.beta.n` counts repeated candidates for one target version. The current package version `0.2.4` is a personal-use UI test candidate, not a stable release. `v1.0.0` remains gated on the stable-release checklist.

> **0.2.4 UI pass (3 December 2026):** Historical checkpoint only. It retained too much of the previous page composition and is superseded by the full Renderer replacement dated 6 December 2026 below.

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
- [x] Persist inventory truncation, skipped-symlink, and unreadable-directory diagnostics so reopened backups retain the warning and an incomplete inventory cannot be marked fully completed after Import All.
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
- [x] Add a privacy-preserving Calls and Messages HTML card importer for the sampled repeated `div.pam._3-95` + `div._2let` structure; preserve call details and raw dates as sensitive-classified records; migration 011 now includes their imported text in local global FTS5.
- [x] Add a conservative Other Activity HTML card importer for both sampled repeated-card layouts, preserving one searchable record per card with title, body, raw date, and source-card provenance. The nested-list variant is retained as visible body text, not parsed into semantically labeled fields; unknown layouts remain in generic fallback.
- [x] Expose reviewed Other Activity cards in a dedicated paginated Activity feed with section-scoped title/body/path/raw-date filtering.
- [x] Add sampled Ads HTML card parsing for both observed repeated-card variants: `div._2lek` action label and `div._3-96._2pio` title; retain raw dates and keep external hrefs out of imported text.
- [x] Add sampled Apps & Websites HTML card parsing using the observed repeated card + `div._3-96._2pio` title + raw-date structure.
- [x] Add Marketplace HTML card parsing using the sampled repeated card + `div._3-96._2pio` title + `div._3-96._2let` details + raw date, in addition to the reviewed Marketplace JSON importer.
- [x] Add Groups HTML card parsing for the sampled repeated `div.pam._3-95` cards with `div._3-96._2pio` group titles and `div._3-94._2lem` raw dates, alongside the existing Groups TNG JSON importer; unrecognized Groups HTML remains in generic fallback.
- [x] Add the sampled Events HTML importer for nested `div._2let > div._3-95` cards and aggregate it with Events JSON for Import All and the standalone Events action. HTML records appear in the Events workspace with visible text and raw dates only.
- [x] Add sampled About You HTML two-cell table parsing; preserve label/value locally as sensitive-classified records; migration 011 now includes imported values in local global FTS5.
- [x] Add the sampled Search History HTML importer for 741 repeated `div.pam._3-95` cards with `div._3-96._2pio` titles and `div._3-94._2lem` raw dates. Store title/date only as sensitive records, omit all body/link content, and expose the records through Other Data. Under migration 011, the populated title field is eligible for global FTS5 and Semantic Search indexing despite its sensitive classification; the raw date remains separate metadata.
- [x] Define the 1.0 activity-parser boundary: reviewed Posts, Comments, Likes & Reactions, and Other Activity are implemented; other activity cards remain safely preserved in Other Data until their structures are evidenced. Additional activity coverage is post-1.0.
- [x] Add a bounded local-only anonymized HTML/JSON structure-sample exporter so real archive layouts can be reviewed without uploading the full backup; sample selection is round-robin across known sections so large sections cannot starve smaller ones, and unknown folder labels share one capped bucket; review remains required before sharing.
- [x] Review the uploaded 2026-12-01 anonymized structure sample (45 files across 22 section labels); document the six files skipped by the sampler's 256 KiB ceiling and distinguish that diagnostic ceiling from the import readers' limits. The sample confirms Messenger HTML contains image/audio/video elements but does not establish parser compatibility for every card.
- [x] Review the uploaded 2026-12-02 schema-v2 sample (45 entries across 22 section labels). It confirms both Following & Followers HTML name variants across three files, a Saved Items HTML card layout with 90 repeated cards, Search History with 741 repeated title/date cards, a second Other Activity card layout with nested list content, and three Photos & Videos HTML layouts including two-cell per-photo metadata tables. No Following & Followers JSON file was sampled, so that JSON shape remains unverified.
- [x] Implement the observed Likes & Reactions card parser and snapshot-scoped importer.
- [x] Add a schema-agnostic JSON fallback importer that preserves source values, safely extracts text, and keeps unreviewed sections out of full-text search.
- [x] Report accurate JSON fallback truncation diagnostics, including exact skipped-entry counts, without flagging files that contain exactly the configured limit.
- [x] Report exact per-file truncation diagnostics for reviewed Events, Marketplace, Saved Items, and Groups importers, applying record caps across the full source file.
- [x] Report exact nested external-context omissions when an individual Saved Item exceeds its 100-reference limit.
- [x] Display safe numeric truncation details in Import Diagnostics while keeping raw issue context JSON and archive payloads private.
- [x] Add a bounded generic HTML fallback for unreviewed sections, preserving visible text and source provenance; migration 011 also globally indexes populated title/body fields from sensitive sections.
- [x] Keep the standalone Saved Items action in parity with Import All: import both reviewed `saves_v2` JSON and sampled HTML cards, aggregate progress/results, and cover the dedicated HTML path with synthetic tests.
- [x] Keep the standalone Marketplace action in parity with Import All: import reviewed JSON listings/details and sampled HTML cards, show HTML records in the Marketplace workspace, aggregate progress/results, and cover the HTML path with synthetic tests.
- [x] Add the sampled Security & Login Information HTML table parser: separate two-cell table rows into local label/value records, retain provenance, classify the section as sensitive, and promote prior generic fallback records; migration 011 includes its imported text in local global search; preserve non-table layouts through generic fallback.
- [x] Add the sampled Profile Information HTML table parser: one record per label/value row, local field provenance, sensitive classification, and global indexing of populated searchable fields under migration 011; cover the observed table shape with synthetic fixtures.
- [x] Add sampled Following & Followers HTML card parsing (the reviewed div.pam._3-95 variants) and conservative JSON relationship-list parsing, with display-name-only indexing, optional UTC timestamps, unsupported-shape fallback, and synthetic parser/Import All fixtures. Filename/path classification supports both followers_and_following and following_and_followers directory spellings; the JSON importer is explicitly labelled unverified because no JSON file was present in the reviewed sample.
- [x] Upgrade the local anonymized diagnostic exporter to schema v3 with bounded HTML nesting paths, text-length buckets, link-kind counts, table-shape summaries, and 256 KiB HTML-prefix sampling for larger files; keep oversized JSON explicitly skipped rather than parsing truncated JSON, and continue excluding all text values, hrefs, attributes, and original paths.
- [x] Add a dedicated Groups workspace for the three reviewed TNG activity collections, with group/author fields shown only where present in the observed source objects. Keep it isolated from the generic Other Data section selector.
- [x] Add a paginated Other Data workspace for browsing preserved HTML/JSON/text records by section, with source provenance and sensitivity labels.
- [x] Add a bounded plain-text fallback for discovered `.txt` files, preserving original text with bounded per-record indexing; sensitivity remains classification metadata and does not suppress populated searchable fields.
- [x] Add a conservative HTML importer for the sampled Payment History card layout; preserve visible values and raw date as sensitive local records without inferring transaction semantics; populated title/body fields remain eligible for global FTS5 and Semantic Search under migration 011.
- [x] Define the 1.0 low-use-section boundary: unsupported Marketplace variants, additional Saved collections, and unreviewed Groups/Pages variants remain in generic fallback; dedicated expansion is post-1.0 and requires new export evidence.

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
- [x] Keep unreviewed Marketplace, Saved Items, and Groups structures in safe generic fallback instead of claiming unsupported field-level parsing. Additional variants are outside the 1.0 release scope.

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
- [x] Historical message-search opt-in control and separate message FTS5 index were superseded by migration 011. The compatibility setting is pinned on; all imported message records now use the unified global index. Direct conversation search still uses a short-lived in-memory FTS5 index scoped to one conversation.
- [x] Unified Search UI exposes Exact, Fuzzy, and Semantic Search distinctly, with source file/card provenance, match labels, and 250-result offset pagination for large result sets.
- [x] Bound Semantic Search result ranking to the requested page window with deterministic record-ID tie-breaking, avoiding repeated sorted-array insertion for large indexed snapshots.
- [x] Reject non-finite embedding model output before saving vectors; validate query vectors and cosine score bounds, and skip corrupted stored embeddings rather than letting invalid scores enter Semantic Search rankings.
- [x] Apply inclusive UTC calendar-date filters in Exact, Fuzzy, and Semantic Search; exclude records without a reliable normalized `event_time_utc` while a date filter is active.
- [x] Add database-level Arabic Fuzzy Search regression coverage for alef/diacritic normalization, a one-character typo, and a stricter threshold that rejects the same near-match.
- [x] Extend end-to-end Exact/Fuzzy Search regression coverage to Arabic yaa maqsura normalization, compatibility ligatures, Arabic diacritics, and a stricter typo threshold.
- [ ] Broader Search quality and performance validation against large, complete Arabic/English Facebook exports, including false-positive analysis, date-format edge cases, and large-index latency.
- [x] Historical per-section sensitive-search opt-ins were removed when the all-record policy was adopted. All imported records are globally searchable; section-scoped Other Data browsing remains available.
- [x] Apply shared Arabic normalization to section-scoped Other Data filtering at query time; migration 011 separately makes all imported record text eligible for global FTS5 and Semantic indexing.
- [x] Add section-first Other Data navigation cards with record counts and sensitive-section indicators; retain the dedicated Groups workspace.
- [x] Store normalized UTC event timestamps for unambiguous Unix seconds/milliseconds and timezone-qualified ISO values in Posts, Comments, Likes & Reactions, and reviewed Groups activity imports; retain raw source values unchanged.
- [x] Add date-range controls to Posts, Comments, and Likes & Reactions using stored normalized UTC timestamps. Records with only raw/localized date strings are excluded while a date range is active rather than assigned a guessed timezone.
- [x] Normalize the observed Arabic D/M/YYYY 12-hour HTML dates in Posts, Comments, Likes & Reactions, and Messages only when the same file's Facebook footer explicitly supplies a valid UTC offset; preserve raw dates and leave unsupported/missing-offset values unnormalized.
- [x] Strictly validate timezone-qualified ISO timestamps before UTC conversion, rejecting impossible calendar dates, clock values, and offsets while preserving each original raw value.
- [x] Reuse the same strict timezone-qualified ISO validation in the generic JSON fallback; invalid calendar dates and offsets stay as raw source timestamps instead of receiving permissive JavaScript date normalization.
- [x] Recognize additional common generic JSON date-key aliases for creation, update, last-modified, sent, and event timestamps while preserving raw source values.
- [x] Preserve raw values for unrecognised or ambiguous localized date formats; add timezone conversion only for explicit offsets evidenced in the source export. Further historical-date expansion is evidence-driven and post-1.0.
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

## Milestone 5 — Required 1.0 Semantic Search, Visual AI Search, and local AI

- [x] **Semantic Search foundation:** local multilingual `Xenova/multilingual-e5-small` feature-extraction runtime, persisted 384-dimensional vectors, and a separate semantic retrieval mode.
- [x] Generate embeddings incrementally between Import All sections and after individual section imports, in bounded batches that do not fail the archive import.
- [x] Backfill eligible existing records when Semantic Search is enabled later; no archive re-import is required.
- [x] Persist model-versioned jobs and vectors in SQLite; reset interrupted processing jobs on restart and allow failed jobs to be retried.
- [x] Show model download/loading/indexing state and progress; Semantic Search is disabled by default and starts downloading only after explicit enablement.
- [x] Verify actual download, load, inference, output dimensions, and disposal for both production model IDs on a hosted Windows runner (`46869770348`). Owner-device storage/performance and real-archive relevance remain in the external validation checklist.
- [x] **Visual AI Search foundation:** separate opt-in local `Xenova/vit-gpt2-image-captioning` Q8 runtime; generate local image captions and reuse multilingual E5 passage embeddings for Arabic/English query matching.
- [x] Persist model-versioned visual caption jobs and vector BLOBs in SQLite; backfill previously discovered still images after opt-in, queue later images, process small resumable batches, expose status, and allow retry.
- [x] Restrict the first visual index to supported still-image types and bounded image reads; preserve the original folder/ZIP media and store only caption text plus vectors in the database. Video frames are not covered.
- [x] Include all still-image media assets, including message-linked attachments, in the Visual AI index when the feature is enabled; the legacy message-search preference no longer gates visual indexing.
- [x] Add regression coverage for default-off behavior, backfill, new-image queuing, result ranking, invalid query vectors, and all-media indexing; add a manual Windows real-model smoke script for a public corgi fixture.
- [x] Pass current Windows type-check, unit-test, and Electron-build CI for the Visual AI implementation ([run `47057373077`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373077), 487 tests across 77 files).
- [x] Run the Windows Visual AI model smoke: Q8 caption model recognized the public corgi fixture (`a dog is playing with a ball in the grass`) and the pipeline was disposed ([run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194)).
- [ ] Validate Arabic/English Visual AI query relevance, recall, false positives, background/small-object misses, large-library latency, and owner-laptop resource use against a representative real photo archive. Caption matching is not a guarantee that every object in every image is found.
- [x] **AI Assistant foundation:** separate opt-in local Qwen2.5-Instruct runtime, independent from Semantic Search. Qwen2.5-1.5B-Instruct Q4 passed the hosted product-level synthetic SQLite test with a valid `[S1]` source citation; real-archive answer quality, citation entailment, adversarial grounding, and owner-device resources remain open.
- [x] Retrieve local archive evidence, answer through a bounded local conversation context, and validate citation IDs before exposing navigable source cards.
- [x] Retrieve evidence from all imported record types, including sensitive-classified messages, under the all-record local search policy; no archive text is sent to a cloud inference provider.
- [x] Verify production Qwen model loading and Arabic generation on hosted Windows (`46869770348`). Arabic answer quality, citation entailment/completeness, and adversarial real-archive grounding remain external validation gates.
- [x] Combine bounded lexical BM25 and optional semantic retrieval rankings with reciprocal-rank fusion, deduplicating records and assigning citation IDs only after final ranking.
- [x] Add question-focused AI Assistant comparison across two saved backups of the same account, with separate evidence retrieval and snapshot-labelled source citations. A synthetic integration test verifies retrieval, labels, prompt scope, and citation provenance; the complete diff remains in the dedicated archive comparison view.
- [x] Require every generated sentence or non-heading line to include at least one valid retrieved citation; withhold the complete answer when coverage is incomplete.
- [x] Add regression coverage that instruction-like text in archived bodies, record titles, source paths, and comparison backup names remains inside JSON-encoded untrusted data and is not promoted into system instructions. Real-model resistance still requires adversarial inference testing.
- [x] Keep Exact and Fuzzy Search independent of the AI Assistant enable/disable setting; model loading and inference are isolated runtime paths, while the AI capability itself remains required for 1.0.
- [x] Add automated fault-injection coverage proving assistant model-load and inference failures leave archive evidence browsing, Exact Search, and Fuzzy Search usable.
- [x] Verify the packaged installer builds and passes hosted install/launch/uninstall smoke tests (`46871447014`). Manual owner-device failure recovery and upgrade checks remain external.



## Milestone 6 — Windows release

- [x] Build and publish a clearly labelled unsigned personal-use Windows NSIS test installer from `main` after type-checking and unit tests; signing is not required for personal testing, but Smart App Control may block unrecognised unsigned binaries.
- [x] Configure pull-request validation to build and upload a Windows NSIS test installer before beta changes can be merged.
- [x] Verify SQLite database backup/restore and interrupted-import recovery tests on Windows CI.
- [x] Export and restore the local application database with integrity checks and a pre-restore recovery point.
- [x] Add a repeatable 50,000-record synthetic SQLite/FTS benchmark for Arabic and English Exact/Fuzzy Search, including diacritic/Alif normalization and one-character typo queries; report observed timings without hardware-independent pass/fail speed thresholds. This synthetic benchmark does not replace validation against a real full backup.
- [x] Record the hosted-runner measurement from CI run `46989555256`: on the same 50,000-record in-memory fixture, English Exact/Fuzzy returned 250 results in 139.64/759.58 ms, and Arabic Exact/Fuzzy returned 250 results in 56.24/853.17 ms. These are one runner's observations, not owner-laptop or real-archive performance guarantees.
- [ ] Benchmark full real directory and ZIP backups, including import, media indexing/streaming, search, and recovery; complete an end-to-end pass with a real Facebook Backup. Synthetic search benchmarks and unit/build checks do not replace this validation.
- [x] Add Windows CI lifecycle smoke coverage for silent install, application process startup, and uninstall of the generated NSIS installer.
- [x] Pass the hosted Windows lifecycle smoke test after verifying the application process tree exits and NSIS completes file cleanup ([Windows installer workflow run `46989555265`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555265), including install, launch, uninstall, and cleanup).
- [ ] Manually install, launch, upgrade over the current version, and uninstall on the owner's clean Windows 11 device; hosted install/launch/uninstall already passes.
- [x] Support optional trusted Authenticode signing and verify all packaged Windows executable binaries when signing credentials are configured; publish clearly labelled unsigned personal-use builds and beta releases otherwise.
- [x] Defer trusted Authenticode signing unless public signed distribution is approved; unsigned personal-use behavior is documented.
- [x] Defer signed-release Smart App Control verification until public signed distribution is planned.
- [x] Attach a Windows installer SHA-256 verification record to main-branch test artifacts and versioned GitHub Releases.
- [x] Publish early-access pre-releases [v0.1.0-beta.1](https://github.com/Alkbany/facebook-archive-explorer/releases/tag/v0.1.0-beta.1) and [v0.1.0-beta.2](https://github.com/Alkbany/facebook-archive-explorer/releases/tag/v0.1.0-beta.2); reserve v1.0.0 for the stable release gate.
- [x] Permit the custom `archive-media:` scheme under renderer `media-src` only, with a regression test keeping scripts, images, and general connections restricted.
- [x] Ensure packaged applications always load their bundled renderer; restrict the development renderer override to unauthenticated loopback HTTP.
- [x] Block cross-origin renderer redirects and subframe redirects; explicitly deny browser permission requests and checks in the default session.
- [x] Complete the source-level privacy/security review and associated automated checks; final packaged-app/device acceptance remains in Remaining release-candidate validation.

## Current build verification (3 December 2026)

- Verified code commit: `01b9d3fb707c4123f6281245cf873f95d28e1397`.
- CI [run `47057373077`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373077) passed TypeScript, **487 tests across 77 files** (3 model integration tests intentionally skipped in ordinary CI), Electron build, and UI screenshot capture.
- Windows installer [run `47057373125`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373125) passed TypeScript, tests, PowerShell validation, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke tests.
- Personal-use installer: `Facebook Archive Explorer Setup 0.2.4.exe`; SHA-256: `d98e33bbdff6dcc1487680d92667e005e9170601a3f4170aa77aca8a87fde041`.
- Uploaded [Windows test artifact `15695526357`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373125/artifacts/15695526357); ZIP size 233,876,526 bytes, SHA-256 digest `0bf440f2534efcca80da8c2ec265a8af047db732f0cfb388b585283f92be354f`; expires 17 December 2026.
- Hosted model verification [run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194) passed E5 Arabic-to-English Semantic retrieval, Qwen2.5-1.5B product-level assistant citation, and Visual AI end-to-end image indexing/retrieval from an Arabic query, in addition to standalone model checks.
- No trusted Authenticode certificate is configured; signing was skipped. This is an unsigned personal-use test build, not a stable release. Smart App Control may block unrecognised unsigned installers.
- Hosted checks do not prove owner-device resource use, real Facebook export compatibility, real-archive search/AI quality, clean-device upgrade behavior, final UI/RTL usability, or 1.0 acceptance.


## Windows renderer/preload packaging regression

- Build the preload explicitly as a sandbox-compatible CommonJS `out/preload/index.cjs` bundle.
- Resolve the packaged preload using that exact filename.
- The Windows installer smoke test launches the installed app with `--smoke-test` and fails unless the preload bridge exposes `desktopApi.onImportProgress` and the React root mounts. A process-only startup check is insufficient because it can pass while the user sees a blank window.

## Stable 1.0.0 release gate

The beta release is not the product's completion point. Do not tag v1.0.0 until the supported archive scope has passed the complete real-export end-to-end test, the large-archive and recovery checks, clean Windows install/upgrade/uninstall smoke tests, and the final privacy/security checklist. Features that have not been verified against an actual export structure must remain explicitly unsupported rather than being advertised as complete.

## Remaining release-candidate validation

The core search, local AI models, and their synthetic Windows integration checks now pass on the recorded commit. Visual AI has passed one public corgi caption smoke, and Semantic Search has passed one Arabic-to-English ranking smoke against three synthetic SQLite records. These controlled checks do not establish production relevance or final 1.0 UI quality; real-archive and owner-device acceptance remain.

- [x] Automated CI: TypeScript, 487 tests across 77 files (2 intentionally skipped), Electron build, and UI screenshot capture on commit `5c109dbae061cb5502a7fb420d48e86686ca01b9`.
- [x] Windows packaging: NSIS installer, packaged-output verification, install/launch/uninstall smoke test on the same commit.
- [x] Actual local model smoke on hosted Windows: multilingual E5 Arabic/English embeddings and Qwen 1.5B Arabic generation; both pipelines disposed after inference ([run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194)).
- [x] Visual AI model smoke on hosted Windows: `Xenova/vit-gpt2-image-captioning` loaded with Q8 weights, captioned a public corgi fixture, returned a dog-related caption, and disposed the pipeline ([run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194)).
- [x] Real multilingual E5 synthetic integration smoke: indexed three English records into an in-memory SQLite snapshot, queried in Arabic, ranked the correct photo-archive record first at cosine similarity `0.8701`, and preserved its source file/card provenance ([run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194)).
- [x] Product-level local AI Assistant synthetic SQLite smoke: the 1.5B Qwen model answered through `askLocalArchiveAssistant` and returned the valid `[S1]` citation for the expected synthetic record ([run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194)).
- [x] Source-level privacy/security audit: sandboxed Electron window, restricted preload/CSP/navigation/permissions, local media protocol validation, ZIP traversal/symlink protections, anonymized diagnostic sample, and local database recovery controls; corresponding regression suites pass.
- [x] Workspace navigation foundation: dedicated destinations, stable initial navigation targets, import-status scoping, responsive navigation breakpoint, and regression tests.
- [x] First UI restructuring pass: separate the conversation directory from its message timeline; label messages by participant with timestamps and individually organized attachments/reactions; group preserved data by archive section and keep raw payloads expandable; improve file-row hierarchy; present Activity records in distinct cards; improve Friends filters and rows; preserve Overview grid/flex layout primitives.
- [ ] Production UI/UX acceptance: complete the visual redesign and manual/automated usability review across every workspace. Remaining scope includes unified typography/spacing, Arabic/English and mixed-direction review, media/gallery navigation, Friends and Activity presentation, accessibility/keyboard states, responsive density, empty/loading/error states, and regression coverage for navigation and interactions. The message/data changes are an initial pass only; do not treat them as final 1.0 design acceptance.

The remaining release-candidate experiments:

1. **Owner's hardware:** run the Semantic Search, Visual AI captioning/E5, and AI Assistant pipelines on the actual laptop; record peak RAM/VRAM, CPU/GPU use, cache/storage size, latency, behavior when disabling a model, and whether ordinary browsing/search remains responsive.
2. **Real archive:** import one complete directory backup and one ZIP backup; compare inventory and imported counts, browse Messages and attachments, photos/videos and 100-item pagination, and confirm source files remain unchanged.
3. **Search quality:** use known Arabic and English queries to test Exact, Fuzzy, Arabic normalization, Semantic results, and Visual AI image retrieval (including dog images and related concepts); measure caption recall, missed small/background objects, false positives, date filters where applicable, and large-library response times.
4. **AI grounding:** verify answer usefulness, every citation opens the correct source, cited records support the generated claims, and instruction-like text inside archived content is treated as data rather than instructions.
5. **Windows UX/recovery:** manually install, launch, upgrade over the previous version, and uninstall on Windows 11; inspect all workspaces at 100%, 125%, and 150% display scaling, keyboard navigation, small-window layout, and Arabic RTL. Interrupt an import and confirm recovery/retry.
6. **Release owner sign-off:** complete the final privacy/security checklist and only then tag `v1.0.0`.

Signing is optional for personal use; a trusted Authenticode certificate and signed Smart App Control verification are required only if the product is being publicly distributed as a signed Windows application.

**Explicitly de-prioritized for 1.0:** Marketplace variants, Payments/Payment History enrichment, and other low-use sections. Keep existing basic import/fallback behavior safe and local, but do not add complex field mapping, dedicated screens, transaction interpretation, or advanced filtering unless a demonstrated core requirement depends on it. These sections must not delay the stable release.

**Evidence rule:** when a section's export structure has not been inspected, keep it clearly marked as fallback/unsupported. Do not promote filename discovery or generic text preservation to verified parser support. Ask for a representative export sample only when implementation of that exact section requires it; never commit personal export data or fixtures derived from it.


## Global search inclusion policy (3 December 2026)

- [x] User decision: local global search includes all imported records and media, without message/sensitive-section opt-ins or per-section exclusions.
- [x] Add migration 011 to backfill all existing records into the unified FTS5 index and index future inserts/updates regardless of sensitivity metadata.
- [x] Include all existing and future records in Semantic Search indexing when the local semantic model is enabled.
- [x] Include all still-image assets, including message-linked attachments, in Visual AI indexing when the local visual model is enabled.
- [x] Remove message/sensitive-section exclusion controls from the global search UI.
- [x] Run full TypeScript, unit, Electron build, and Windows installer CI after the all-record indexing changes; latest hosted Windows verification passed on commit `e4d09f5` with 482 tests and installer lifecycle smoke coverage.
- [x] Verify legacy database migration from version 10 to 11 with pre-existing sensitive message text and a linked image; regression coverage confirms FTS5 backfill, legacy message-index backfill, semantic queue creation, and Visual AI image-job creation when those optional features are enabled.
- [ ] Verify exact, fuzzy, semantic, visual, and AI Assistant retrieval against a representative real archive. Binary media that has not been captioned/OCR-processed/transcribed is not automatically semantically searchable; unsupported file formats remain explicit limitations.


## Conversation search navigation requirement (3 December 2026)

- [x] Add a validated message-record anchor to conversation loading; calculate the containing 50-record page by exact record identity and reject anchors outside the selected conversation.
- [x] Resolve conversation summaries directly by source-file ID, so search/AI deep links can open conversations even when they are beyond the first 50-item conversation-directory page.
- [x] Add an Open original record action to global search results; message results open the owning conversation at the exact record and scroll that record into view.
- [x] Route AI Assistant message citations through the same exact-record conversation navigation; non-message citations continue to open their source file.
- [x] Add a shared Back to search results action for both Messages conversations and non-message Archive Files views. Global search results and AI Assistant citations set the return target before opening the original source; returning only switches workspace navigation and preserves the mounted query, mode, filters, result list, and page. Renderer regression tests cover both source-open routes and verify the Back action does not reset search state.
- [ ] Verify deep links with long conversations, paginated history, duplicate message text, attachments, and Arabic RTL layouts. Automated coverage now checks exact-record page calculation, direct conversation lookup, workspace activation before DOM anchor lookup, and failure cleanup; real-archive and manual RTL checks remain.


## Synthetic local AI inference check (3 December 2026)

- [x] Add a deterministic synthetic SQLite assistant test in normal CI, covering database retrieval, production prompt assembly, citation validation, and source-record provenance through `askLocalArchiveAssistant` with a controlled model response.
- [x] Run the actual production Qwen model against a synthetic SQLite archive through the production assistant service, with all fixture data generated in memory and no user archive opened.
- [x] Record the observed Qwen2.5-0.5B failure: the model retrieved the expected synthetic post and stated the correct fact but omitted `[S1]`; its single citation-repair answer omitted the marker again, so the application correctly withheld the answer.
- [x] Replace the 0.5B assistant candidate with `onnx-community/Qwen2.5-1.5B-Instruct` Q4 and retain the strict product-level evidence/citation assertions. The Q4 ONNX file is listed at approximately 1.79 GB; model loading and owner-device resource use must be checked.
- [x] Pass the real-model product-level synthetic SQLite test using the 1.5B model: the application service retrieved the synthetic Atlas post, generated the expected fact, and returned the matching `[S1]` citation on hosted Windows ([run `47052316961`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47052316961)).
- [x] Run a real multilingual E5 ranking smoke against a synthetic SQLite archive: indexed three English posts, queried in Arabic, ranked `Project Atlas photo archive` first at cosine similarity `0.8701`, and preserved its source file/card provenance ([run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194)). This is a model-quality smoke only, not a substitute for real-archive relevance testing.
- [x] Run a real Visual AI product-level smoke: index the public corgi JPEG through `processVisualIndexQueue`, embed its caption with E5, and retrieve the same image using Arabic query `كلب يلعب في العشب`; result `photos/corgi.jpg` ranked at cosine similarity `0.8469` ([run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194)). This verifies integration, not full visual recall.
- [ ] Verify Arabic answer quality, citation entailment, prompt-injection resistance, and CPU/RAM/VRAM/cache usage on the owner's laptop before 1.0 acceptance.
- [x] Run the Visual AI model smoke independently; its separate successful caption result is recorded in [run `47057373194`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47057373194).


## Latest hosted verification (3 December 2026)

See **Current build verification** above for the latest verified code commit, CI, Windows installer, artifact checksum, and hosted model results. The separate model-run output includes the actual Arabic-to-English Semantic Search ranking and AI Assistant citation response.


## Windows local-model GPU provider (3 December 2026)

- [x] Add a Windows DirectML execution-provider preference to Semantic Search, Visual AI captioning, and the local AI Assistant through Transformers.js 4.3.2.
- [x] Detect whether the installed ONNX backend exposes `dml`; use CPU directly when it does not.
- [x] Retry an individual model load with CPU when its DirectML pipeline initialization fails.
- [x] Expose the selected primary provider and fallback reason in the three local AI statuses and settings UI.
- [x] Add synthetic provider-selection and CPU-fallback regression tests.
- [ ] Confirm on the owner's Windows 11 laptop that DirectML initializes for all three models and record the actual adapter. DirectML's default adapter may be the integrated GPU on a hybrid laptop; this change does not guarantee selection of the NVIDIA RTX 4060.
- [ ] Measure process RAM, GPU engine use, dedicated/shared GPU memory, indexing throughput, and assistant latency on the owner's hardware. A successful DML session does not prove all graph operators execute on GPU.

## Latest dark UI and local-model provider work (3 December 2026)

- Latest code commit: 4b5b1e410ab5a85a92dfc33e93b59c0ab7d9ab50.
- [x] Add the dark desktop theme foundation and apply contrast fixes to Conversations, Other Data, Activity, Archive Files, Friends, and AI Assistant surfaces.
- [x] Fix low-contrast message text caused by a higher-specificity legacy selector.
- [x] Align the document minimum width with the Electron window minimum (900px) and remove horizontal overflow from the captured conversation layout.
- [x] CI passed TypeScript, 494 tests across 78 files (3 intentionally skipped model integration tests), Electron build, and the three UI screenshot captures. CI run 47083043244.
- [x] Windows installer run 47083043237 passed TypeScript, unit tests, PowerShell release-script validation, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke tests. A personal-use Windows test artifact was uploaded; it is unsigned because no trusted Authenticode certificate is configured.
- [x] Add DirectML preference with CPU fallback and surface each model's selected primary provider. Visual AI now reports the captioner and E5 embedding providers separately.
- [ ] Confirm DirectML initialization and actual adapter selection on the owner's Windows laptop; the hosted Windows probe fell back to CPU for E5, Qwen, and Visual AI.
- [ ] Record measured RAM, dedicated/shared GPU memory, GPU engine use, indexing throughput, and assistant latency on the owner's hardware.
- [ ] Complete visual acceptance across every workspace, with imported data, Arabic/English mixed-direction messages, and Windows 100%/125%/150% display scaling.

## Historical renderer pass (3 December 2026)

The 3 December implementation was an incomplete intermediate pass: it changed the sidebar, styles and workspace panels but preserved too much of the previous visual structure. It is superseded by the fresh Renderer replacement of 6 December. Its successful CI/Windows checks remain historical evidence for that earlier code only.
## Full Renderer replacement (7 December 2026)

- [x] Add a new `ArchiveWorkspace` React presentation root in `src/renderer/src/workspace/`.
- [x] Add a new `workspace.css` as the sole renderer stylesheet.
- [x] Delete the former `desktop/ArchiveDesktop.tsx` and `desktop.css` files rather than wrapping or extending them.
- [x] Keep `App.tsx` as the controller and use its existing typed preload/IPC interactions.
- [x] Rebuild Overview, Messages, Media Library and Archive Files as distinct compositions guided by Equa, Messenger Desktop, Photomator and OneCommander.
- [x] Keep People, Activity, Search & AI, Groups, Events, Marketplace, Saved Items and Other Data accessible.
- [x] Preserve import, comparison, local database backup/restore, message attachment, media streaming and search-source navigation behaviors in the new UI.
- [x] Replace the Electron screenshot fixtures with fixtures matching the new class system and layout.
- [x] Confirm TypeScript, the full test suite (489 passed, 3 skipped across 78 files), Electron build, five 1664×967 screenshot captures, Windows NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke test on commit `d84e80d`.
- [ ] Review the app with a real imported archive, including Arabic/English mixed-direction content and 100%/125%/150% display scaling.
- [ ] Obtain owner approval on the target Windows device.

## Owner visual review correction and depth-first redesign (7 December 2026)

The owner reviewed the renderer replacement and rejected its visual quality: it looked flat and dated, had insufficient depth, relied on similar pale cards, used undersized text, and did not convincingly translate the reference applications' interface patterns. The prior CI screenshot checks established rendering and layout only; they did not establish visual quality. Do not describe that visual pass as accepted.

- [x] Record the owner's visual rejection as a real release/acceptance blocker.
- [x] Correct the reference notes: "Equa" was a Dribbble dashboard concept, not a shipping desktop application; retain it as moodboard only.
- [x] Implement a new depth-first design-system pass in `workspace.css`, preserving the React controller, IPC, import/search/AI behavior, and source-read-only rules.
- [x] Capture and inspect all five post-change Electron screenshots at full size (1664×967); verify contrast, clipping and primary workspace layouts.
- [x] Re-run TypeScript, all tests and the Electron production build on the visual-pass commit.
- [x] Pass Windows NSIS packaging, packaged-output verification and hosted install/launch/uninstall smoke testing.
- [ ] Accept the result only after owner review on the target Windows device, Arabic/RTL review and 100%/125%/150% scaling checks.

The depth-first style pass is committed as [`248f731`](https://github.com/Alkbany/facebook-archive-explorer/commit/248f7310c46817c700a14a650ac28f024e53cc66). CI run [47755724100](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47755724100) passed TypeScript, 489 tests across 78 files (3 skipped), Electron production build and five 1664×967 screenshot captures. Windows run [47755724123](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47755724123) passed NSIS packaging and install/launch/uninstall smoke tests. The screenshots were inspected and the visual structure is materially deeper than the rejected pale pass. Owner visual acceptance, real-archive content review, Arabic/RTL and 100%/125%/150% display scaling remain open. The installer is an unsigned 0.2.4 personal-use test build, not a stable release.


## Functional UX pass — 7 December 2026

- [x] Make the Overview a clear inspect → import → explore workflow with import coverage, pending-file and review counts.
- [x] Distinguish archive-wide search from conversation-local search and add a Ctrl+K shortcut for the global search field.
- [x] Add day separators, local-search result counts, and first / previous / next / last pagination to Messages.
- [x] Clear thread-local search and stale message rows when the owner opens another conversation or changes the local search.
- [x] Complete TypeScript, automated tests, Electron production build, five 1664×967 Electron-hosted preview captures, and Windows installer packaging / install / launch / uninstall verification for this UX batch.
- [ ] Review with real archive data, Arabic / mixed RTL content, and 100% / 125% / 150% display scaling on the target Windows device.

This is a functional workflow pass, not a third visual theme redesign. It preserves the existing archive inventory, importer, paginated message API, local-only search, and read-only source contract.


Verification evidence for the functional UX pass: [CI run 47769988383](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988383) passed TypeScript, **490 tests across 78 files (3 skipped)**, Electron production build and five preview captures; [Windows run 47769988425](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988425) passed Windows NSIS packaging, packaged-output verification and install / launch / uninstall smoke tests. The screenshots are synthetic HTML preview fixtures mounted in Electron and styled with the current workspace CSS; they do not exercise live React behavior or a real backup. Real archive, Arabic / RTL, display scaling and owner-device review are still required.
