# Facebook Archive Explorer

A local-first **Windows desktop application** for exploring personal Facebook data exports. It reads extracted export folders and ZIP backups in place, imports reviewed data into a local SQLite database, and provides browsing, search, media playback, backup comparison, and optional local AI.

> **Aurora Glass renderer — merged into `main` on 9 December 2026 (PR [#48](https://github.com/Alkbany/facebook-archive-explorer/pull/48)).** The former renderer presentation was replaced by the Aurora shell, typed screen modules, Night / Day themes and reusable glass surfaces. The merge commit is [`d7b4706`](https://github.com/Alkbany/facebook-archive-explorer/commit/d7b470634b4c50ed010a323208829dabc8333c8f).
> - [Post-sync Windows CI run 48034002845](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002845) passed TypeScript, the unit suite (**489 passed, 3 skipped across 78 files**), Electron build and the complete 36-image screenshot suite.
> - [Post-sync Windows installer run 48034002714](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002714) passed type-checking, tests, PowerShell validation, NSIS packaging, package verification and install / launch / uninstall smoke tests.
> - [36-image screenshot artifact 16156046098](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002845/artifacts/16156046098) contains 16 screens in Night and Day at 1664×967, plus compact Messages and Media at 1024×700 in both themes. Previews use synthetic data only.
> - The installer remains unsigned because no Authenticode certificate is configured. Real-archive, Arabic RTL, Windows scaling, accessibility and owner-device acceptance remain open; this is not a stable 1.0 release.
> - The redesign preserves the read-only archive, import pipeline, SQLite, IPC/preload contract and local AI runtime. `Ctrl+K` now searches local indexed records and archive file paths, grouped into Messages, People, Media and Files, and exposes supported quick actions such as choosing a backup, importing, pausing/resuming, comparing and exporting a database recovery copy. The shell and screens are under `src/renderer/src/ui/` and `src/renderer/src/screens/`; the central typed archive/controller model remains in `src/renderer/src/state/useArchive.ts`.
> - See the [UI/UX specification](docs/UI-UX-SPEC.md), [redesign implementation record](docs/UI-UX-REDESIGN.md), and [roadmap](docs/ROADMAP.md) for remaining follow-up work.

> **Command palette follow-up — merged into `main` on 9 December 2026 (PR [#49](https://github.com/Alkbany/facebook-archive-explorer/pull/49)).** `Ctrl+K` searches eligible local indexed records with Exact Search and archive file names/paths, grouped into Messages, People, Media and Files, and exposes supported quick actions. Its English labels and command descriptions are centralized in `src/renderer/src/ui/strings.en.ts`. It reuses the existing local desktop API; Semantic, Visual and Assistant queries remain in the Search workspace.
> - Merge commit: [`416881a`](https://github.com/Alkbany/facebook-archive-explorer/commit/416881ae4cd6878a139a0e131a3ab1d7853e796d).
> - [Windows CI run 48229640915](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640915) passed the Aurora design audit, TypeScript, **494 tests across 79 files (3 skipped)**, Electron build and all 36 Night/Day/compact screenshot captures. [Screenshot artifact 16249002269](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640915/artifacts/16249002269) contains synthetic previews only.
> - [Windows installer run 48229640951](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640951) passed TypeScript, unit tests, PowerShell validation, NSIS packaging, packaged-output verification and install/launch/uninstall smoke tests. Signing verification and installer artifact publication were skipped for this pull-request run.
> - Real-archive search relevance, Arabic RTL/mixed-direction content, owner-device interaction and accessibility acceptance remain manual checks.
> **Command-palette copy centralization — merged into `main` on 9 December 2026 (PR [#50](https://github.com/Alkbany/facebook-archive-explorer/pull/50)).** Group labels, action labels/descriptions/keywords, dialog and input text, result feedback and keyboard hints now come from the shared typed `paletteStrings` dictionary in `src/renderer/src/ui/strings.en.ts`; `ArchiveShell.tsx` derives its group-name type from that dictionary.
> - Merge commit: [`b253951`](https://github.com/Alkbany/facebook-archive-explorer/commit/b25395153aadd82084286b214788dc4d0eba564b).
> - [Windows CI run 48230874811](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48230874811) passed TypeScript, **495 tests / 3 skipped across 79 files**, Electron build and 36 synthetic screenshot captures.
> - [Windows installer run 48230874788](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48230874788) passed TypeScript, tests, PowerShell validation, NSIS packaging, packaged-output verification and install/launch/uninstall smoke tests. Signing validation and release artifact uploads were skipped for this PR run.
> - This is a bounded palette-copy extraction, not application-wide localization. Other screen/component text remains inline and is still tracked in the roadmap.
> **UI kit controls — merged into `main` on 9 December 2026 (PR [#51](https://github.com/Alkbany/facebook-archive-explorer/pull/51)).** Added accessible Select, Switch, Tabs/TabPanel and Toast primitives, including disabled/error states, keyboard navigation and live-region behavior. The development-only `#/kit` page demonstrates them.
> - Merge commit: [`fc3993e`](https://github.com/Alkbany/facebook-archive-explorer/commit/fc3993e2b86256ff2475173075b695c4c5f8fe98).
> - [Windows CI run 48232003972](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003972) passed TypeScript, **502 tests / 3 skipped across 80 files**, Electron build, design audit and 36 screenshot captures. [Screenshot artifact 16250641013](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003972/artifacts/16250641013).
> - [Windows installer run 48232003933](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003933) passed TypeScript, tests, PowerShell validation, NSIS packaging, output verification and install/launch/uninstall smoke tests. Signing checks and release uploads were skipped for this PR run.
> - Broader kit states and production-screen migration remain open; this does not mean the entire app now uses the new controls.

> **Tooltip and Skeleton controls — merged into `main` on 9 December 2026 (PR [#52](https://github.com/Alkbany/facebook-archive-explorer/pull/52)).** The Tooltip links its description to the actual focusable trigger using `aria-describedby`; Skeleton provides text/line/avatar/card placeholders, is hidden from assistive technology, and disables shimmer under reduced-motion preferences. Both are demonstrated in the development-only `#/kit` route.
> - Merge commit: [`284639c`](https://github.com/Alkbany/facebook-archive-explorer/commit/284639cc45fa2a2746e74bda3437250fdbaafa38).
> - [Windows CI run 48233475211](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48233475211) passed the design audit, TypeScript, **504 tests / 3 skipped across 80 files**, Electron build and 36 screenshot captures. [Screenshot artifact 16252115467](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48233475211/artifacts/16252115467).
> - [Windows installer run 48233475218](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48233475218) passed TypeScript, tests, PowerShell validation, NSIS packaging, packaged-output verification and install/launch/uninstall smoke tests. Signing/release upload steps were skipped for this PR run.
> - Menus, modal/dialog, drawers and production-screen migration remain open; this is not a claim that the whole component kit or all screens are complete.

> **Keyboard-accessible Menu follow-up — in progress on `followup/ui-kit-menu`.** The new Menu primitive provides menu/menuitem semantics, arrow and Home/End navigation, Escape-to-close with focus restoration, click-outside dismissal, disabled items and danger styling. It is demonstrated in the development-only `#/kit` route; checks and merge are pending.




## What it does

- Keeps multiple Facebook accounts and multiple independent backup snapshots per account.
- Reads a selected directory backup or ZIP backup without extracting or modifying the original export.
- Imports reviewed Friends, Messages, Posts, Comments, Likes & Reactions, Photos & Videos, Groups, Events, Marketplace, Saved Items, and other sampled sections.
- Preserves unsupported files in a bounded, local fallback browser instead of pretending their contents were fully understood.
- Provides Aurora Glass workspaces for Home, Messages, Media, People, Activity, Search, Files, Sections, Imports, Compare, Backups and Settings, with backward-compatible route keys for archive sections. Shared shell, screens, reusable components and Night / Day styles live under `src/renderer/src/ui/`, `src/renderer/src/screens/` and `src/renderer/src/ui/styles/`.
- Messages use a conversation directory, chronological timeline, and participant/media details pane. Long group names are shortened in the list while the full participant list remains available in details. Unsupported archive entries remain grouped by section with expandable source payloads.
- Streams local images, audio, and video from directory and ZIP backups; one unified media library includes full-backup assets and message attachments, paginated locally (100 items per page by default). Path shortcuts cover chat folders, Facebook's photos_and_videos/ export folder, and legacy photos/ and videos/ paths. The separate Albums view lists named Facebook photo albums.
- Compares two snapshots belonging to the same account and exports comparison results as CSV or JSON.
- Exports and restores the app's local SQLite database with integrity checks and a recovery copy.

## Search and local AI

The search system has five complementary capabilities:

| Capability | Purpose |
|---|---|
| Exact Search | Phrase and token search over eligible local records |
| Fuzzy Search | Typo-tolerant matching, including Arabic normalization |
| Semantic Search | Finds conceptually related text records using local multilingual embeddings |
| Visual AI Search | Finds images from locally generated captions and natural-language queries |
| AI Assistant | Answers questions using retrieved archive records and navigable source citations |

**Semantic Search, Visual AI Search, and the AI Assistant are implemented local-first capabilities, each independently enabled by the user and disabled by default.** Visual AI Search uses a local image-captioning model and the multilingual E5 text-embedding model to match Arabic or English queries against generated image captions. Real-archive quality and owner-device resource use still require validation; captions can miss small or background objects, and videos are not indexed by this first implementation. Model files are downloaded only after the corresponding feature is explicitly enabled. Archive content stays on the device.

Migration 011 makes populated title/body/normalized-text fields on all imported records eligible for local Exact/Fuzzy search, including messages and sensitive-classified sections. Values stored only in arbitrary `payload_json` fields are not automatically flattened into the full-text index. Semantic Search indexes all records when enabled, and Visual AI indexes all still images—including message attachments—when enabled. The legacy message-search preference remains for compatibility and cannot suppress these indexes. This means local search can surface sensitive archive text; protect the Windows account and local database accordingly.

See [Local AI](docs/LOCAL-AI.md) for model IDs, resource behavior, privacy boundaries, and known limitations.

## Privacy and safety

- Original Facebook export files are read-only inputs. The app does not move, rename, or delete them.
- Import, database storage, indexing, search, and media browsing happen locally.
- There is no project server, analytics, telemetry, remote crash reporting, CDN asset dependency, or automatic fetching of URLs found inside an export.
- External links are opened only after an explicit user action and URL validation.
- All imported record title/body/normalized-text fields are eligible for local global indexing after migration 011, including sensitive-classified records and messages. Semantic and Visual AI indexing are separate optional local features.
- Never commit personal exports, extracted HTML/JSON, media, databases, indexes, caches, model files, credentials, or secrets to this repository.

Read [Privacy and Security](docs/PRIVACY-AND-SECURITY.md) and [SECURITY.md](SECURITY.md) before contributing.

## Requirements

- Windows 10 or Windows 11 (initial supported desktop target)
- Node.js 22.19 or later
- npm

This is a Windows desktop app built with Electron, React, TypeScript, and SQLite/FTS5. Linux and macOS are not supported project targets.

## Run locally

From a Windows terminal in the repository:

```powershell
npm install
npm run dev
```

Useful checks and build commands:

```powershell
npm run typecheck
npm test
npm run build
npm run package:win
```

The first dependency installation requires internet access. After installation, archive processing is local.

### Optional local-model smoke test

```powershell
npm run smoke:models
npm run smoke:visual
```

`smoke:models` downloads and runs the Semantic Search and AI Assistant models without opening an archive. `smoke:visual` downloads the Visual AI caption model and checks that it recognizes a public corgi image. These commands do not read a personal archive. The first run requires internet access; model files remain in the local cache. They are diagnostic commands, not prerequisites for running the app with optional AI features disabled.

## Import coverage and known limits

Parser support is evidence-based. A parser is described as supported only for structures that have been reviewed and tested. Other files remain visible through Archive Files or bounded fallback records; generic fallback does **not** guarantee complete extraction, correct field mapping, or reconstructed relationships.

Current reviewed import coverage includes:

- **Friends:** five known HTML exports and the reviewed `friends_v2` JSON collection.
- **Messages:** observed conversation HTML and supported Accounts Center message JSON chunks, with local attachment references and conversation-scoped browsing.
- **Posts, Comments, Likes & Reactions:** reviewed sampled HTML cards and observed JSON variants.
- **Photos & Videos:** album indexes, explicitly referenced album-detail pages, photo cards, captions, comments, observed metadata pairs, and discovered media files.
- **Groups and Events:** reviewed JSON formats plus sampled HTML layouts where available.
- **Marketplace and Saved Items:** selected reviewed JSON collections and sampled HTML cards; unsupported variants remain fallback-preserved.
- **Other personal/activity sections:** selected sampled parsers for Following/Followers, Pages, Calls and Messages, Profile Information, Search History, and Other Activity. Sensitivity rules apply to private sections.

For detailed per-format evidence and processing behavior, see [Import Pipeline](docs/IMPORT-PIPELINE.md), [Data Model](docs/DATA-MODEL.md), and the [Roadmap](docs/ROADMAP.md).

## 1.0 release readiness

The implementation and hosted automated checks are progressing, but **1.0 is not ready to publish yet**. The remaining release gates are real-world acceptance tasks:

1. Import a complete directory backup and a complete ZIP backup; compare inventory and record counts and confirm original files remain unchanged.
2. Validate Exact, Fuzzy, Semantic, and Visual AI Search with known Arabic and English queries on a real archive, including image-caption relevance, missed small/background objects, false positives, and large-library responsiveness.
3. Validate AI answer quality and confirm that citations open the right records and actually support the generated claims.
4. Run all enabled local model pipelines on the owner's Windows laptop and record RAM/VRAM use, disk cache size, latency, and behavior when features are disabled.
5. Manually test install, upgrade, launch, recovery, and uninstall on Windows 11; review Arabic RTL and common display scaling.
6. Complete the release-owner privacy/security review and approve the stable tag.

Marketplace variants, Payments/Payment History enrichment, and other low-use section enhancements are intentionally lower priority than the core archive workflows. Existing safe import/fallback behavior should remain, but complex enrichment in those areas is not a 1.0 blocker.

The installer is currently **unsigned** because no trusted Authenticode certificate is configured. Smart App Control may block an unrecognised unsigned installer. See [Windows code signing](docs/CODE-SIGNING.md).

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — Electron process boundaries and current source layout
- [Import Pipeline](docs/IMPORT-PIPELINE.md) — discovery, parsers, fallbacks, retry, and media handling
- [Data Model](docs/DATA-MODEL.md) — stored records, provenance, and invariants
- [Roadmap](docs/ROADMAP.md) — implementation milestones and remaining 1.0 gates
- [Project Decisions](docs/PROJECT-DECISIONS.md) — approved scope and product rules
- [Local AI](docs/LOCAL-AI.md) — Semantic Search, Visual AI Search, AI Assistant, models, and privacy
- [Privacy and Security](docs/PRIVACY-AND-SECURITY.md) — local data handling and Electron/ZIP security
- [UI/UX Specification](docs/UI-UX-SPEC.md) — owner-supplied Aurora Glass requirements, feature map, implementation record and skipped items
- [UI/UX Redesign](docs/UI-UX-REDESIGN.md) — current shell/screens, verification artifacts, fixes and outstanding acceptance gates
- [Release Candidate Validation](docs/RELEASE-CANDIDATE-VALIDATION.md) — real-device and real-archive checklist
- [Windows Code Signing](docs/CODE-SIGNING.md) — unsigned builds, Smart App Control, and certificate setup
- [Security Policy](SECURITY.md) — reporting security issues


> **Depth-first visual pass (7 December 2026):** Commit [`248f731`](https://github.com/Alkbany/facebook-archive-explorer/commit/248f7310c46817c700a14a650ac28f024e53cc66) replaces the flat pale styling with a layered graphite/deep-navy desktop system. [CI run 47755724100](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47755724100) passed TypeScript, 489 tests across 78 files (3 skipped), Electron build and five 1664×967 captures. [Windows run 47755724123](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47755724123) passed packaging and install/launch/uninstall smoke tests. Owner visual acceptance, Arabic/RTL and display-scaling checks remain open; screenshots use synthetic sample data. See [UI/UX redesign](docs/UI-UX-REDESIGN.md).

## Current user-experience work

Aurora Glass is now the renderer on `main`: it provides a shared desktop shell and separate feature screens, archive-wide Exact/Fuzzy search, date bounds, opt-in local semantic and visual search, conversation attachment previews, fallback group/Other records, and filtered snapshot comparison. **Ctrl+K** opens a local command palette with grouped Exact Search results, matching archive file paths and supported quick actions. Full controller-hook decomposition, application-wide copy centralization beyond the command palette, remaining component states and detailed accessibility behaviors remain follow-up work. Select, Switch, Tabs/TabPanel, Toast, Tooltip, Skeleton and the keyboard-accessible Menu are implemented and demonstrated in the development-only component kit; modal/dialog, drawer primitives and production-screen integration remain open. PR [#53](https://github.com/Alkbany/facebook-archive-explorer/pull/53) was squash-merged as [`2048f85`](https://github.com/Alkbany/facebook-archive-explorer/commit/2048f852a0c891f30974e71c5b7c5d74828e1653); post-merge Windows CI and installer workflows are still running. See [UI/UX Specification](docs/UI-UX-SPEC.md) and [UI/UX Redesign](docs/UI-UX-REDESIGN.md).


## Functional UX verification — 7 December 2026

The first functional pass is committed in [`414830e`](https://github.com/Alkbany/facebook-archive-explorer/commit/414830e8cd6eeabdd318541e48c4489a1defa6e1). The Overview now lays out archive inspection → local import → search, and reports processing coverage / files requiring review. Messages now separates archive-wide and conversation-local search, groups messages by calendar day, reports result ranges, and exposes first / previous / next / last navigation. Opening another conversation clears the prior thread-local query and stale rows; **Ctrl+K** focuses global archive search.

- [CI run 47769988383](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988383) passed TypeScript, **490 tests across 78 files (3 skipped)**, Electron production build, and five 1664×967 preview captures. Screenshot artifact: [16037314026](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988383/artifacts/16037314026).
- [Windows installer run 47769988425](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988425) passed TypeScript, tests, PowerShell validation, NSIS packaging, packaged-output verification, and hosted install / launch / uninstall smoke tests. Personal-use test installer artifact: [16036859189](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988425/artifacts/16036859189). It is unsigned and is not a stable release.
- The five images are synthetic Electron-hosted preview fixtures styled with the current workspace CSS. They are useful for reviewing hierarchy and layout, but are not live React interaction tests or evidence from a personal archive.
- Real-archive review, Arabic / RTL, display scaling, and owner-device acceptance remain open. This pass does not complete the 1.0 release gates.
