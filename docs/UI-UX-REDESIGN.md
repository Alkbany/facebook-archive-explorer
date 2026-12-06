# UI/UX Redesign

Status: **Reference-led workspace rebuild implemented; visual acceptance still in progress.**

The previous styling pass was not a genuine redesign: it preserved the same page skeleton and then added more CSS after it. That approach has been removed. The renderer now has a clean foundation stylesheet and one workspace design stylesheet. Legacy card-stack layouts and duplicate Home content are no longer part of the navigation flow.

## Four design references and where they are used

1. **Messenger desktop** — [Deuay Pham's Desktop Facebook Messenger redesign](https://dribbble.com/shots/18076985-Desktop-Facebook-Messenger-Redesign-Lightmode). Used for the compact left rail, conversation directory, central reading timeline, and right-side context inspector.
2. **Photomator** — [Photomator library grid reference](https://www.dpreview.com/reviews/photomator-3-1-review-a-machine-learning-augmented-photo-editor-for-mac-iphone-and-ipad). Used for the dark, image-first media canvas, dense thumbnails, and type filters.
3. **OneCommander** — [OneCommander navigation and preview panes](https://onecommander.com/help/1._One_Commander_Version_3/Finding_your_way_around_One_Commander.html). Used for the archive section tree, file list, and selected-file metadata inspector.
4. **Equa dashboard** — [Equa productivity dashboard concept](https://dribbble.com/shots/26710131-Web-App-Design-Task-Tracker-AI-Dashboard). Used for Home's clear welcome area, separated information zones, and compact status summaries.

The references are layout and hierarchy guidance, not copied assets. Archive Studio remains a local, read-only archive viewer.

## Screen architecture

- **Home / Equa** — one clear open-backup area, inventory summary, import status, and saved-backup management. Database comparison and diagnostics stay inside Home instead of appearing below other workspaces.
- **Messages / Messenger** — full-height three-pane layout. The inbox heading and conversation search are inside the left pane; the selected conversation owns the center pane; participants and shared media occupy the inspector. The archived timeline remains read-only.
- **Media Library / Photomator** — dark image-first canvas with media filters, real local image previews, video/audio tiles, search, grid/list modes, and pagination.
- **Archive Files / OneCommander** — section navigator, searchable file list, and selected-file metadata inspector. The inspector shows archive inventory metadata only; original files are never modified.
- **Other Data** — section switching and preserved source records remain distinct from verified importers.
- **People, Activity, Search & AI, Events, Marketplace, Saved Items, and Groups** — retain their own data paths and filtering behavior.

## Clean stylesheet ownership

- `styles.css` owns only design tokens, reset rules, typography, and native controls.
- `theme.css` owns the shell and all workspace-specific layout rules.
- Old layout styles and old responsive overrides were replaced rather than appended.
- The obsolete generic "Explore by what matters" card stack was removed.
- Home-only backup controls and reports are scoped to the Home workspace.
- Message, media, file, and other-data surfaces are route-owned and cannot sit underneath Home.

## Implementation status

- [x] Replace both previous stylesheet files with a clean two-layer stylesheet architecture.
- [x] Replace the broad labeled navigation with a narrow icon rail and accessible tooltips.
- [x] Rebuild Home around a single start area and inventory summary.
- [x] Rebuild Messages as a Messenger-style inbox / timeline / inspector.
- [x] Rebuild Media Library as a dark Photomator-style image grid.
- [x] Rebuild Archive Files as a OneCommander-style section tree / file list / inspector.
- [x] Remove the duplicate generic feature-card section from the bottom of every page.
- [x] Scope backup management, comparison, and diagnostics to Home.
- [x] Preserve existing typed desktop API calls, import services, SQLite queries, and media streaming.
- [x] Add a separate Electron screenshot fixture for Archive Files.
- [ ] Review the new screenshots at actual laptop resolution and tune any density issues.
- [ ] Open a real owner-provided archive and verify message, media, and file selection behavior.
- [ ] Get user acceptance on the target Windows device.

## Functional and privacy constraints

- Original Facebook folders and ZIP archives remain read-only.
- Archive content remains local. No upload or telemetry is added.
- Multiple backups remain separate snapshots.
- Search, semantic indexing, local AI, import operations, SQLite queries, and preload/IPC contracts must remain functional.
- Unsupported archive sections remain clearly identified; no Facebook schemas or relationships are invented.

## Acceptance gates

The redesign is not complete until type-check, tests, Electron build, five fresh workspace screenshots, and the Windows installer pass; then a real archive and the user's target device must be reviewed. A successful build alone is not user acceptance.
