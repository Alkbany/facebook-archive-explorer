# UI/UX Redesign

Status: the legacy multi-section page has been replaced by a new desktop-first workspace shell. CI verification and real-archive visual acceptance are still required before treating this as production-ready.

## Product direction

Facebook Archive Explorer should feel like a cohesive desktop application, not a settings form with a long column of import panels. The primary destinations are:

- **Home** — open/switch a backup, see a concise inventory, and run the reviewed Import All action with progress.
- **Messages** — browse conversations like a messenger: searchable conversation list, readable chronological timeline, and a details panel for participants and attachments.
- **Media Library** — one archive-wide gallery for images, stickers, video and audio, including files linked to conversations. Use actual local thumbnails where previews are supported.
- **People** — a directory with relationship filters and source details.
- **Activity** — distinct Posts, Comments, Reactions and Other Activity feeds.
- **Search & AI** — exact/fuzzy/semantic/visual search and the evidence-grounded local assistant.
- **Archive Files** — source inventory, import coverage and import diagnostics.
- Additional sections such as Groups, Events, Marketplace, Saved Items and Other Data remain accessible when present in the archive.

## New desktop shell

- [x] Replace the old long navigation list with a compact primary navigation rail and a persistent topbar.
- [x] Give the active workspace its own page heading and keep search/backup actions in the topbar.
- [x] Replace the decorative onboarding hero with a practical backup-opening and active-backup summary.
- [x] Replace the two-pane message view with a three-pane layout: conversation list, message timeline, and a details panel for participants and attachments.
- [x] Use real locally served image previews in the unified media library; keep audio/video represented by media-type tiles that open the existing local viewer.
- [x] Merge message attachments into the full-archive media library using the existing archive media inventory API; the separate attachment navigation destination is no longer a primary destination.
- [x] Keep existing import services, SQLite queries, IPC, search, citations, media streaming, ZIP handling and original-archive read-only guarantees.
- [x] Replace the previous accumulated style overrides with a new component stylesheet and workspace-shell stylesheet.
- [x] Update renderer regression tests to cover the new navigation, 3-pane Messages view, real media previews and workspace routing.

## User experience rules

- A workspace shows one coherent job-to-be-done; import diagnostics should not dominate the Home screen.
- Do not show duplicate ways to reach the same media collection.
- Do not fabricate profile photos, message content, counts or archive metadata. Initial avatars are derived only from actual participant names; image thumbnails come from actual archive assets.
- Keep original file paths and raw payload inspection available where appropriate, but never make the user browse raw files as the primary experience.
- Preserve pagination for conversations, media, search and activity feeds.
- Keep empty, loading, partial-import, unsupported-file, failed-import and retry states visible in the workspace where they belong.
- Respect keyboard navigation, reduced motion, RTL text direction and the 900px minimum desktop window.

## Validation still required

- [ ] Type-check, all unit tests, Electron build and captured UI screenshots on the new shell.
- [ ] Review all workspaces using empty and populated archives, including an archive with Arabic/English mixed-direction conversations and media.
- [ ] Confirm message list pagination and exact-record deep links still work after switching workspaces.
- [ ] Confirm media previews and audio/video streaming work for directory and ZIP backups.
- [ ] Review Windows 100%, 125% and 150% display scaling and smaller supported windows.
- [ ] Validate on the owner's actual archive without changing or extracting the source backup.
- [ ] Keep the next installer as a personal-use test artifact until these acceptance gates pass. Do not publish stable 1.0.0 on the strength of hosted screenshots alone.