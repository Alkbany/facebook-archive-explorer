# UI/UX Redesign

Status: **redesign implementation in progress**. The desktop shell and reusable workspace boundaries have been split into renderer components, and the visual system has been rebuilt. The previous change that was described as a complete redesign was not a complete UX rebuild. This document now tracks the actual state without marking unfinished work as done.

## Product experience

The application should behave like a cohesive Windows desktop product, not a long page of import controls. Primary workspaces:

- **Home** — open or switch a backup, see a useful inventory, and run Import All with visible progress.
- **Messages** — Messenger-style conversation directory, readable timeline, participants, conversation media, and contextual details.
- **Media Library** — one archive-wide gallery for images, stickers, video, and audio, including message attachments.
- **People** — browse people and relationships from the archive.
- **Activity** — separate views for posts, comments, reactions, and other activity.
- **Search & AI** — exact, fuzzy, semantic, and visual search plus local assistant history.
- **Archive Files** — source inventory, import coverage, errors, and diagnostics.
- **Additional archive data** — Groups, Events, Marketplace, Saved Items, and Other Data only when present.

## Renderer architecture

- [x] Extract the persistent desktop frame into `components/AppFrame.tsx`.
- [x] Extract the top command/search bar into `components/WorkspaceTopbar.tsx`.
- [x] Add semantic workspace surface boundaries in `components/WorkspaceSurface.tsx`.
- [x] Add a reusable workspace page heading in `components/WorkspaceHeading.tsx`.
- [x] Keep workspace data actions connected to existing typed `window.desktopApi` services.
- [ ] Move each workspace's state and data orchestration out of the large `App.tsx` controller into dedicated screen containers.
- [ ] Remove the remaining CSS routing bridge for legacy import/search subpanels; the primary workspace roots now use route-owned active state.
- [ ] Add screen-level tests for keyboard navigation, no-data/loading/error states, and workspace state retention.

## Visual design and interaction

- [x] Rebuild the shell, typography, navigation rail, command bar, panels, cards, controls, and responsive rules.
- [x] Establish a three-column Messages layout for conversation list, timeline, and context.
- [x] Keep the context panel reachable at medium window widths and stack it on narrow layouts.
- [x] Establish a unified card grid and list presentation for the full media inventory.
- [x] Standardize page headings and metadata for Messages, Media, Events, Marketplace, Saved Items, and Other Data.
- [ ] Capture and review fresh full-size UI screenshots after CI build.
- [ ] Review the entire app at desktop and medium window sizes with a real imported archive.
- [ ] Tune detailed visual hierarchy and navigation based on real-archive acceptance.

## Functional and safety constraints

- Preserve original archive files as read-only.
- Keep all archive content local; no upload or telemetry.
- Preserve multiple backups as distinct snapshots.
- Preserve SQLite queries, IPC contracts, import operations, search, local AI, and media streaming.
- Do not invent Facebook archive fields or relationships. Unsupported data stays in clearly identified fallback views.
- Keep sensitive content behavior aligned with the current project privacy/search decisions.

## Acceptance gates

The redesign is not complete until all of the following are true:

1. TypeScript checks, unit tests, and Electron build pass.
2. Fresh screenshots show the actual renderer rather than a mock-only design.
3. Messages, Media Library, Home, Search & AI, People, Activity, Archive Files, and data-specific pages are reviewed.
4. A real owner-provided archive is opened successfully without modifying source files.
5. The Windows installer launches and the user confirms the experience on the target device.

No installer or release should be described as ready based only on a CSS change or a successful type-check.
