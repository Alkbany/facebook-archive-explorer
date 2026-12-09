# Facebook Archive Explorer

A local-first **Windows desktop application** for exploring personal Facebook data exports. It reads extracted export folders and ZIP backups in place, imports reviewed data into a local SQLite database, and provides browsing, search, media playback, backup comparison, and optional local AI.

> **Aurora Glass redesign — feature branch `redesign/aurora-glass` (8 December 2026):** the previous presentation has been replaced by the Aurora shell, typed feature screens, Night / Day themes and reusable glass surfaces. This work is on the feature branch and is proposed for review; it has not been merged into `main`.
> - [Windows CI run 48013681668](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48013681668) passed TypeScript, the Aurora source/design audit, **489 tests across 78 files (3 skipped)**, the Electron build and all 36 screenshot captures.
> - [Windows installer run 48013681679](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48013681679) passed NSIS packaging, packaged-output verification and hosted install / launch / uninstall smoke tests.
> - [36-screen screenshot artifact](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48013681668/artifacts/16145174812): all 16 main screens in Night and Day at 1664×967, plus compact Messages and Media at 1024×700 in both themes. These previews use synthetic data only.
> - The installer is unsigned because no Authenticode certificate is configured. Real archive, Arabic RTL, Windows scaling and owner-device acceptance remain manual release gates.
> - The redesign preserves the existing read-only archive, import pipeline, SQLite, IPC/preload contract and local AI runtime. `App.tsx` is the route/preview entry point; the shell and screens are under `src/renderer/src/ui/` and `src/renderer/src/screens/`.
> - This branch is not a stable 1.0 release. Review the [UI/UX specification](docs/UI-UX-SPEC.md) and [redesign record](docs/UI-UX-REDESIGN.md) for implementation details and skipped items.

## What it does

- Keeps multiple Facebook accounts and multiple independent backup snapshots per account.
- Reads a selected directory backup or ZIP backup without extracting or modifying the original export.
- Imports reviewed Friends, Messages, Posts, Comments, Likes & Reactions, Photos & Videos, Groups, Events, Marketplace, Saved Items, and other sampled sections.
- Preserves unsupported files in a bounded, local fallback browser instead of pretending their contents were fully understood.
- Provides Aurora Glass workspaces for Home, Messages, Media, People, Activity, Search, Files, Sections, Imports, Compare, Backups and Settings, with backward-compatible route keys for archive sections. Shared shell, screens, reusable components and Night / Day styles live under `src/renderer/src/ui/`, `src/renderer/src/screens/` and `src/renderer/src/ui/styles/`.
- Messages use a conversation directory, chronological timeline, and participant/media details pane. Unsupported archive entries remain grouped by section with expandable source payloads.
- Streams local images, audio, and video from directory and ZIP backups; one unified media library includes full-backup assets and message attachments, paginated locally (100 items per page by default).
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

The Aurora branch provides a shared desktop shell and separate feature screens, plus archive-wide Exact/Fuzzy search, date bounds, opt-in local semantic and visual search, conversation attachment previews, fallback group/Other records, and filtered snapshot comparison. **Ctrl+K** opens the command palette. The full original requirements, current implementation boundaries and skipped items are recorded in [UI/UX Specification](docs/UI-UX-SPEC.md) and [UI/UX Redesign](docs/UI-UX-REDESIGN.md).


## Functional UX verification — 7 December 2026

The first functional pass is committed in [`414830e`](https://github.com/Alkbany/facebook-archive-explorer/commit/414830e8cd6eeabdd318541e48c4489a1defa6e1). The Overview now lays out archive inspection → local import → search, and reports processing coverage / files requiring review. Messages now separates archive-wide and conversation-local search, groups messages by calendar day, reports result ranges, and exposes first / previous / next / last navigation. Opening another conversation clears the prior thread-local query and stale rows; **Ctrl+K** focuses global archive search.

- [CI run 47769988383](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988383) passed TypeScript, **490 tests across 78 files (3 skipped)**, Electron production build, and five 1664×967 preview captures. Screenshot artifact: [16037314026](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988383/artifacts/16037314026).
- [Windows installer run 47769988425](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988425) passed TypeScript, tests, PowerShell validation, NSIS packaging, packaged-output verification, and hosted install / launch / uninstall smoke tests. Personal-use test installer artifact: [16036859189](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47769988425/artifacts/16036859189). It is unsigned and is not a stable release.
- The five images are synthetic Electron-hosted preview fixtures styled with the current workspace CSS. They are useful for reviewing hierarchy and layout, but are not live React interaction tests or evidence from a personal archive.
- Real-archive review, Arabic / RTL, display scaling, and owner-device acceptance remain open. This pass does not complete the 1.0 release gates.
