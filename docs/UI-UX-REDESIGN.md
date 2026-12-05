# UI/UX Redesign

Status: **Archive Studio visual rebuild in progress**. The earlier implementation changed the palette and spacing while retaining the old broad sidebar, top command bar, and card-heavy page composition. That did not meet the requested redesign. This revision changes the visual system and screen composition, using external product references as design inputs.

## Design references

- Messenger desktop concept: conversation list, reading thread, and optional contact inspector. Reference: [Dribbble — Desktop Messenger Redesign](https://dribbble.com/shots/18076985-Desktop-Facebook-Messenger-Redesign-Lightmode) and [Daily UI messaging layout](https://dribbble.com/shots/27222252-Modern-Desktop-Messaging-App-UI-Daily-UI-013).
- Photo library: Photomator's dark image-first canvas, dense thumbnail grid, library organization, and filtering. Reference: [MacStories — Photomator 3.4](https://www.macstories.net/news/photomator-3-4-adds-photo-flagging-rating-and-filtering/).
- File navigation: OneCommander's compact explorer and preview approach. Reference: [OneCommander interface overview](https://windowsforum.com/threads/onecommander-best-free-windows-file-manager-for-power-users.397480/).
- Product hierarchy: Equa's contrast in density and separation of information zones. Reference: [Dribbble — Equa productivity UI](https://dribbble.com/shots/27125776-Time-Tracking-Analytics-Dashboard-Web-Design).

These are inspiration references, not assets to copy. Archive Studio must remain its own product and preserve read-only archive behavior.

## New visual direction

- Dark graphite canvas and quiet surfaces, with one citrus/lime accent and no violet/white dashboard palette.
- A compact icon rail replaces the 220–244 px text sidebar.
- A compact command bar replaces the tall title/search/action header.
- Flat, information-dense surfaces replace repeated rounded cards.
- Each workspace has its own composition rather than inheriting the same card layout.

## Workspace compositions

- **Home** — open/switch a backup, one high-contrast start area, import progress, compact inventory counters, and recent backups as rows.
- **Messages** — Messenger-inspired conversation list, full-height read-only message timeline, and an optional contextual inspector. No fake message composer.
- **Media Library** — image-first grid with real local previews, media-type filters, search, and paging. Includes message attachments.
- **People** — directory rows with relationship/status context rather than generic tiles.
- **Activity** — chronological records and section filters.
- **Search & AI** — separate search controls/results and local assistant/evidence area.
- **Archive Files** — read-only inventory with search/status/section filters and source metadata.
- **Additional archive data** — Groups, Events, Marketplace, Saved Items, and Other Data only when present.

## Renderer architecture and implementation status

- [x] Extract stable desktop frame, workspace boundaries, and reusable headings.
- [x] Replace broad labeled sidebar with compact icon-first rail.
- [x] Replace the violet/white UI palette with Archive Studio graphite/lime tokens.
- [x] Recompose Home, Messages, Media Library, Files, People, Activity, Search & AI, and preserved-data screens as distinct spaces.
- [x] Keep search, import actions, and preload calls wired to their existing local services.
- [ ] Move remaining per-screen state/data orchestration out of the large `App.tsx` controller.
- [x] Capture full-size Electron screenshots for Home, Messages, Media Library, and Other Data using the Archive Studio theme.
- [ ] Review all workspaces at target-device size and with a real imported archive.
- [ ] Review a real owner-provided archive without modifying original files.

## Functional and privacy constraints

- Preserve original archive files as read-only.
- Keep archive content local; no upload or telemetry.
- Preserve multiple backups as distinct snapshots.
- Preserve SQLite queries, IPC contracts, import operations, search, local AI, and media streaming.
- Do not invent Facebook archive fields or relationships. Unsupported data remains clearly identified.
- Keep sensitive content behavior aligned with project privacy/search decisions.

## Acceptance gates

The redesign is not complete until:

1. TypeScript checks, unit tests, and Electron build pass.
2. Fresh Electron screenshots show the new composition at desktop and medium widths.
3. Messages, Media Library, Home, Search & AI, People, Activity, Archive Files, and data-specific pages are visually reviewed.
4. A real owner-provided archive opens and renders without modifying source files.
5. The Windows installer launches and the owner accepts the experience on the target device.

A successful build does not mean the user has approved the redesign.
