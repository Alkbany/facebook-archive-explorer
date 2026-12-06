# UI/UX: Fresh Renderer Replacement

Status: **Old renderer presentation removed; new reference-led renderer implemented. CI and owner-device visual acceptance are the remaining gates.**

This is a replacement of the previous presentation, not another pass of colors, cards, spacing or CSS overrides. The previous renderer shell and its reusable layout components are deleted. The old `styles.css` and `theme.css` are deleted. The new React Renderer has a separate `ArchiveDesktop` implementation and one fresh `desktop.css` stylesheet.

## Visual direction

The design takes substantial layout inspiration from four references the owner selected:

1. **Messenger Desktop** — [Desktop Facebook Messenger Redesign](https://dribbble.com/shots/18076985-Desktop-Facebook-Messenger-Redesign-Lightmode). Messages is an independent inbox: conversation list, central read-only history and a conversation details inspector.
2. **Photomator** — [Photomator photo library review](https://www.dpreview.com/reviews/photomator-3-1-review-a-machine-learning-augmented-photo-editor-for-mac-iphone-and-ipad). Media is a separate dark, image-first library, with album navigation, density, local image thumbnails and media type controls.
3. **OneCommander** — [OneCommander navigation and preview panes](https://onecommander.com/help/1._One_Commander_Version_3/Finding_your_way_around_One_Commander.html). Archive Files is a file manager: section tree, searchable sortable-style list, and a source metadata inspector.
4. **Equa** — [Equa dashboard concept](https://dribbble.com/shots/27125776-Time-Tracking-Analytics-Dashboard-Web-Design). Home has a distinct archive overview, import activity, data summaries, section import actions and backup tools.

The application uses its own components and visual identity. Reference artwork is not copied into the application.

## Renderer architecture

- `App.tsx` remains the controller for React state, IPC orchestration, imports, archive selection, search, local AI, pagination, media loading and request cancellation.
- `desktop/ArchiveDesktop.tsx` owns the new workspace compositions and presentation.
- `desktop.css` is the only renderer UI stylesheet.
- The old `AppFrame`, `WorkspaceTopbar`, `WorkspaceSurface`, and `WorkspaceHeading` components are deleted.
- The old `styles.css` and `theme.css` files are deleted.
- The preload API, main-process IPC, SQLite repositories, archive read-only contract, local media protocol, model lifecycle and import pipeline are not reimplemented in the UI.

## Workspace behavior

- **Home:** Equa-inspired dashboard with open/switch archive, archive inventory, Import All, individual import actions, saved snapshots, import health, database backup/restore and snapshot comparison.
- **Messages:** Messenger-inspired three-pane layout. Messages remain read-only. Conversation search, message history pagination, participants, media and full message attachment browsing remain connected to local queries.
- **Media Library:** Photomator-inspired dark library. It loads the full selected-backup media inventory and photo albums through the existing APIs. Image bytes are still streamed from the local archive-media protocol.
- **Archive Files:** OneCommander-inspired file manager. It keeps paginated local inventory, section/status filtering, selected-file metadata and original source paths. It does not edit source files.
- **People and Activity:** Separate directory and timeline presentations.
- **Search & AI:** Search modes, date/section filters, result source navigation/export, semantic/visual controls and the local evidence-grounded assistant remain connected.
- **Groups, Other Data, Events, Marketplace and Saved Items:** Dedicated record browsing remains available when the archive contains the corresponding records.

## Privacy and provenance

- The selected Facebook directory or ZIP remains read-only.
- Archive content is not uploaded.
- Media previews use the existing scoped local protocol.
- Original relative paths and source provenance remain visible.
- Synthetic screenshot fixtures are explicitly labeled as sample data and must never be presented as the owner's real archive.

## Implementation checklist

- [x] Replace the previous React presentation with a separate ArchiveDesktop component.
- [x] Remove the old shell/workspace components and both old renderer CSS files.
- [x] Add a single new renderer stylesheet.
- [x] Build the Home, Messages, Media Library and Archive Files compositions from their selected references.
- [x] Preserve the controller, typed desktop API and local data services.
- [x] Keep individual import actions, snapshot comparison, database backup/restore, message attachment browsing and search export accessible.
- [x] Update Electron screenshot fixtures to the new renderer.
- [ ] Pass TypeScript, all unit tests, Electron build, and five new screenshot captures.
- [ ] Pass Windows installer packaging and install/launch/uninstall smoke tests.
- [ ] Review all screens against an actual owner-provided archive.
- [ ] Obtain visual acceptance on the target Windows device, including Arabic RTL and mixed-direction messages.
