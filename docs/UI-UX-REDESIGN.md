# UI/UX Redesign

Status: focused-workspace navigation and responsive foundation implemented; final visual acceptance remains a clean-device validation task.

## Product goals

- Keep each destination visually separate so records and controls do not run together.
- Make the active destination obvious and give each page a clear heading and short explanation.
- Keep keyboard navigation usable with a visible skip link and focus indicator.
- Keep global errors and the media viewer visible while a single workspace is focused.
- Avoid forced horizontal overflow at common Windows window sizes.
- Preserve the local-first model: no remote fonts, analytics, telemetry, or external assets.

## Implemented

- [x] Named sidebar navigation landmark and current-page state for the active destination.
- [x] Keyboard-only skip link to workspace content.
- [x] Destination-specific page title and description.
- [x] Focused workspace rendering: only the selected workspace is shown, while global errors and media overlays remain available.
- [x] Files destination loads the selected backup inventory and presents a first-run/loading/retry state.
- [x] Responsive sidebar layout below 900px and compact spacing below 600px; Electron's minimum width is 900px so the breakpoint is reachable.
- [x] Visible keyboard focus and reduced-motion support.
- [x] Separate Activity targets for Posts, Comments, and Reactions; their import statuses appear only in Activity. Photos & Videos includes the unified media library.
- [x] First-time Friends, Files, Conversations, and Photos navigation lands on stable targets even before data is imported.
- [x] Selecting a folder or ZIP shows an explicit inventory-building state; the selected-backup success state appears only after inspection completes.
- [x] The completed inventory and Import All action appear in Overview without forced scrolling, while the welcome/status panel remains available.
- [x] Renderer exceptions are caught by a visible recovery screen rather than leaving an unexplained blank renderer.
- [x] Navigation regression tests cover destination state, stable initial targets, import-status placement, and minimum window width.

- [x] Focused navigation excludes the inventory panel from the blanket hide rule so the Overview summary and Import All control remain visible after discovery.
- [x] A regression test protects the CSS specificity fix and the visible archive progress copy.

## Final candidate validation

These are real-device review gates, not code tasks that can be marked passed from hosted CI alone:

- [ ] Review Overview, Search, Conversations, Photos & Videos, Friends, Activity, Files, Groups, Events, Marketplace, and Saved Items with empty and populated data.
- [ ] Confirm import progress, partial success, unsupported files, errors, and retry states remain visible in the correct workspace.
- [ ] Verify keyboard order, 100%/125%/150% Windows scaling, small-window navigation, and Arabic RTL content.
- [ ] Confirm no workspace hides a required import or recovery action.

Do not ask the owner to install intermediate builds. Validate one coherent production-candidate installer, collect the consolidated findings, then fix them before stable 1.0.0.


## Visual direction — dark archive workspace (3 December 2026)

The approved visual reference is a dark, desktop-first archive workspace with a compact navigation rail, clear content hierarchy, indigo/violet active states, deep navy surfaces, and readable muted metadata. The reference image is illustrative only: all counts, identities, messages, and media shown in it are placeholders and must never be presented as imported archive data.

### First implementation pass

- [x] Add a local dark theme stylesheet loaded after the existing workspace styles; no remote fonts, images, analytics, or telemetry.
- [x] Establish shared dark surfaces, borders, text tokens, focus treatment, and reduced-motion behavior.
- [x] Restyle sidebar navigation, Overview panels, inventory summaries, conversation directory, message workspace surfaces, media cards, Friends rows, inputs, and buttons without changing import/search behavior.
- [x] Add a renderer regression test for theme loading order, local-only assets, key workspace surfaces, keyboard focus, and reduced-motion support.
- [ ] Review the generated Windows screenshot artifact and fix any contrast/layout regressions.
- [ ] Rework the shell into the final app-like layout: persistent top search/AI entry point, denser navigation, dedicated conversation + media details composition, and a unified full media gallery.
- [ ] Validate all workspaces with empty and populated data, Arabic RTL and mixed-direction messages, keyboard navigation, and Windows 100%/125%/150% scaling.

The first pass is a visual foundation, not final UI acceptance. Existing workspace actions and data flow remain authoritative; do not add sample conversations, fabricated counts, or non-functional controls to imitate the concept.


### Local AI execution visibility

- [x] Show whether each local AI pipeline loaded with DirectML selected or CPU fallback.
- [x] Explain when DirectML initialization failed or is not available.
- [x] Avoid labelling the DirectML provider as confirmed NVIDIA RTX execution until the adapter is independently identified.
- [ ] Add measured RAM/GPU-resource telemetry after a reliable Windows hardware measurement path is validated.

### Dark theme contrast follow-up

- [x] Override higher-specificity active-navigation rules so the selected workspace remains dark and readable.
- [x] Apply coherent dark surfaces and readable text to Messenger message cards, conversation panels, Other Data section tiles and records, Activity cards, Archive Files rows, and AI Assistant evidence cards.
- [x] Extend the renderer stylesheet regression test to protect these surfaces against older light-theme rules.
- [ ] Re-review the next generated screenshots and complete real-data acceptance for Arabic/English messages, media and empty/loading/error states.

### Conversation readability and window-width follow-up

- [x] Override the legacy high-specificity message-body color so sample and real messages remain readable on dark surfaces.
- [x] Reduce the document minimum width to the Electron window minimum and constrain the shell to the viewport to remove the capture overflow.
- [x] Add renderer regression assertions for both fixes.
- [ ] Re-check the next Windows screenshot at minimum and common window widths before marking the layout accepted.


### Latest captured visual review (3 December 2026)

- [x] Fix message body and sender-name contrast in the conversation preview.
- [x] Remove the horizontal scrollbar caused by a 1000px document minimum against a 900px minimum Electron window.
- [x] Review CI captures for Overview, Conversations, and Other Data after the fixes. The preview content remains explicitly labelled as sample data.
- [ ] Continue visual review for every remaining workspace, populated real archive data, Arabic/English mixed-direction content, and Windows scaling settings.

### Persistent topbar search and assistant entry point

- [x] Add an archive-wide search field to the application header; Enter and Search run the existing exact-search service across all sections and open the existing Search workspace.
- [x] Add an AI Assistant shortcut that opens the existing grounded assistant workspace.
- [x] Disable both entry points until a backup is selected; do not introduce sample results or a second search implementation.
- [x] Add a renderer regression assertion that both shortcuts connect to the existing handlers.
- [ ] Review the new header at minimum and common Windows widths and confirm it remains keyboard-accessible with RTL content.
