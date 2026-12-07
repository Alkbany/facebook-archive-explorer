# Renderer Replacement — Fresh UI Architecture

Status: **Hosted CI and Windows installer verification passed on commit `d84e80d` (7 December 2026); real-archive and owner-device acceptance remain open.**

The previous renderer component and its associated stylesheet have been removed rather than adapted. The new interface has a new React root, new screen compositions, new class vocabulary, and a separate stylesheet. It does not mount the former component inside a wrapper or layer new CSS on top of it.

## Visual direction

The design follows four references selected by the owner:

1. **Overview / Home — Equa-inspired dashboard.** A dedicated archive overview for library identity, file inventory, import progress, shortcuts, snapshots, diagnostics and local database tools.
2. **Messages — Messenger Desktop-inspired conversation workspace.** An inbox and conversation search on the left, a chronological read-only message timeline in the center, and participants / attachments / source details on the right.
3. **Media Library — Photomator-inspired visual library.** A dark, image-first workspace with album navigation, unified photo/video/audio/sticker browsing, grid/list presentation and collection details.
4. **Archive Files — OneCommander-inspired file manager.** A section tree, searchable file inventory, status and type information, plus a source metadata inspector.

The interface uses original components and styling. It does not copy reference artwork or use sample media as archive data.

## New renderer architecture

- `src/renderer/src/App.tsx` remains the application controller: React state, IPC calls, imports, archive selection, search, local AI, pagination, media loading, and cancellation.
- `src/renderer/src/workspace/ArchiveWorkspace.tsx` is the new presentation root and owns the screen compositions.
- `src/renderer/src/workspace.css` is the sole renderer stylesheet.
- `src/renderer/src/main.tsx` mounts the controller and imports only the new stylesheet.
- The previous `desktop/ArchiveDesktop.tsx` and `desktop.css` files are deleted, not retained as compatibility shims.

The renderer uses no old desktop component or old layout stylesheet. This is enforced by UI tests which fail if the removed file paths or old component names return.

## Preserved behavior

The presentation change keeps the existing controller and the current application services:

- Folder and ZIP selection, source inspection, snapshot switching, and the original-archive read-only contract.
- Import All and individual section imports, import pause/resume, progress, coverage, and safe diagnostics.
- Snapshot comparison, paginated change browsing and CSV/JSON export.
- Local SQLite backup and restore.
- Conversation listing, in-conversation search, message pagination, participant display and attachment browsing.
- Unified media browsing, album selection and local media streaming.
- Exact, Fuzzy, Semantic and Visual Search, date/section filters, result export and source navigation.
- Opt-in local AI Assistant with source citations.
- People, Activity, Groups, Other Data, Events, Marketplace and Saved Items views.

The renderer does not access filesystem paths directly. It continues to use the purpose-specific preload API.

## Privacy and evidence

- Selected directories and ZIP archives remain local, read-only inputs.
- Original media is streamed from the local media protocol; the renderer does not copy archive assets.
- Synthetic screenshot fixtures are explicitly sample data and must never be represented as the owner's data.
- CI renderer captures validate mounting and layout in a controlled environment. They do not replace complete directory/ZIP backup tests or owner-device acceptance.
- Real archive acceptance remains open until the owner tests the application with their own archive locally.
- Arabic RTL, mixed-direction messages, and Windows scaling still need explicit visual acceptance.

## Verification checklist

- [x] Introduce a new React presentation root and a new visual stylesheet.
- [x] Delete the old presentation component and its associated stylesheet.
- [x] Rebuild Overview, Messages, Media Library and Archive Files as distinct compositions.
- [x] Keep the archive controller and preload/IPC/data services separate from the new UI.
- [x] Preserve import, comparison, database backup/restore, search, local AI, message and media actions in the new interface.
- [x] Replace Electron screenshot fixtures so they target the new renderer.
- [x] Pass TypeScript, 489 tests across 78 files (3 skipped), Electron build, and all five 1664×967 screenshot captures on commit `d84e80d` (CI run `47728061861`).
- [x] Pass Windows NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke test on the same commit (Windows run `47728061898`). The personal-use installer is unsigned because no Authenticode certificate is configured.
- [ ] Review all screens against a real owner-provided archive.
- [ ] Obtain owner visual acceptance on the target Windows device, including Arabic and scaling.
