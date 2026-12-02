# Facebook Archive Explorer

A local-first **Windows desktop application** for exploring personal Facebook data exports. It reads extracted export folders and ZIP backups in place, imports reviewed data into a local SQLite database, and provides browsing, search, media playback, backup comparison, and optional local AI.

> **Project status — 2 December 2026**
>
> The application package is **0.2.0** and is still an early-access development build. It is **not** the stable 1.0 release.
>
> - **Latest main CI:** [run 46873185188](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46873185188) passed on main commit [`7761b38`](https://github.com/Alkbany/facebook-archive-explorer/commit/7761b386a293a5c068a85c6d0c298026b5e2c7d1): TypeScript checks, **458 tests across 75 files**, and the Electron build.
> - **Latest Windows installer validation:** [run 46872991134](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46872991134) passed NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke tests. Download the [test artifact](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46872991134/artifacts/15598922683) (expires **16 December 2026**).
> - **Installer SHA-256:** `07ebe1c1e4a3d6f42e99beb585e8402388610133bf1c6f7044b686bf3b91adcc`. Uploaded artifact digest: `ae83e089d85693a0abf57de579821510e8347362c78ab16614971d7ac67d0439`.
> - **Local model smoke test:** [run 46869770348](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46869770348) loaded both production model IDs on hosted Windows, verified Arabic/English embeddings and non-empty Arabic generation, and disposed both pipelines.
>
> Hosted checks do not replace testing with a complete personal Facebook export or on the owner's Windows device. The latest published release is [v0.1.0-beta.2](https://github.com/Alkbany/facebook-archive-explorer/releases/tag/v0.1.0-beta.2).

## What it does

- Keeps multiple Facebook accounts and multiple independent backup snapshots per account.
- Reads a selected directory backup or ZIP backup without extracting or modifying the original export.
- Imports reviewed Friends, Messages, Posts, Comments, Likes & Reactions, Photos & Videos, Groups, Events, Marketplace, Saved Items, and other sampled sections.
- Preserves unsupported files in a bounded, local fallback browser instead of pretending their contents were fully understood.
- Provides dedicated workspaces for conversations, friends, activity, albums/media, files, groups, events, saved items, and other imported data.
- Streams local images, audio, and video from directory and ZIP backups; the unified media library paginates results (100 items per page by default).
- Compares two snapshots belonging to the same account and exports comparison results as CSV or JSON.
- Exports and restores the app's local SQLite database with integrity checks and a recovery copy.

## Search and local AI

The search system has four complementary capabilities:

| Capability | Purpose |
|---|---|
| Exact Search | Phrase and token search over eligible local records |
| Fuzzy Search | Typo-tolerant matching, including Arabic normalization |
| Semantic Search | Finds conceptually related records using local multilingual embeddings |
| AI Assistant | Answers questions using retrieved archive records and navigable source citations |

**Semantic Search and the AI Assistant are both required 1.0 product capabilities.** They are separate features, independently enabled by the user, and disabled by default. Their model files are downloaded only after the corresponding feature is explicitly enabled. They run locally; archive content is not sent to a hosted AI service.

Message content is excluded from global search and AI evidence by default. The owner can explicitly enable the separate message-text search preference in the application.

See [Local AI](docs/LOCAL-AI.md) for model IDs, resource behavior, privacy boundaries, and known limitations.

## Privacy and safety

- Original Facebook export files are read-only inputs. The app does not move, rename, or delete them.
- Import, database storage, indexing, search, and media browsing happen locally.
- There is no project server, analytics, telemetry, remote crash reporting, CDN asset dependency, or automatic fetching of URLs found inside an export.
- External links are opened only after an explicit user action and URL validation.
- Sensitive records are excluded from global indexes by default; message indexing requires explicit opt-in.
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
```

This downloads and runs the actual Semantic Search and AI Assistant models without opening an archive. The initial model download requires internet access and several GB of free disk space. It is a diagnostic command, not a prerequisite for running the app with both AI features disabled.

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
2. Validate Exact, Fuzzy, and Semantic Search with known Arabic and English queries on a real archive, including relevance, false positives, filters, and large-section responsiveness.
3. Validate AI answer quality and confirm that citations open the right records and actually support the generated claims.
4. Run both local models on the owner's Windows laptop and record RAM/VRAM use, disk cache size, latency, and behavior when features are disabled.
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
- [Local AI](docs/LOCAL-AI.md) — Semantic Search, AI Assistant, models, and privacy
- [Privacy and Security](docs/PRIVACY-AND-SECURITY.md) — local data handling and Electron/ZIP security
- [UI/UX Redesign](docs/UI-UX-REDESIGN.md) — implemented navigation foundation and final UI checks
- [Release Candidate Validation](docs/RELEASE-CANDIDATE-VALIDATION.md) — real-device and real-archive checklist
- [Windows Code Signing](docs/CODE-SIGNING.md) — unsigned builds, Smart App Control, and certificate setup
- [Security Policy](SECURITY.md) — reporting security issues
