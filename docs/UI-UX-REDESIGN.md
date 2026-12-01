# UI/UX Redesign

Status: foundation pass implemented; full redesign remains in progress.

## User-reported problem

The installed beta's interface feels cluttered, elements visually run together, and navigation is difficult. This is a release-blocking usability concern for the stable release, even though the current installer is a beta.

## Design goals

1. Make navigation predictable: persistent active state, readable labels, and a clear distinction between the primary workspace and contextual actions.
2. Make content scannable: consistent page headings, section spacing, panel boundaries, readable body text, and meaningful empty/loading/error states.
3. Keep controls close to the content they affect; avoid long mixed toolbars and unrelated controls in the same visual group.
4. Preserve usable layouts at common Windows window sizes and display scaling. Narrow windows must not require a forced 1,000px viewport.
5. Keep accessibility basics: visible keyboard focus, semantic headings, sufficient contrast, and controls with understandable labels.
6. Keep the product local-first; visual changes must not introduce remote assets, telemetry, or network dependencies.

## Implemented foundation

- Removed the forced 1,000px body minimum width.
- Made the desktop sidebar sticky and independently scrollable.
- Increased navigation target size and text readability; made active and hover states clearer.
- Improved page shell sizing, typography, spacing, panel borders, and keyboard focus visibility.
- Added a wrapping compact navigation layout for narrower windows.
- Added responsive overview and inventory layouts.

## Screen-by-screen acceptance checklist

- [ ] Overview: clear first-run flow, backup/account context, import progress, and next action.
- [ ] Search: query is dominant; mode, section, and date filters are grouped; result provenance is easy to scan.
- [ ] Conversations: conversation list and message timeline have distinct hierarchy; attachment actions do not crowd message content.
- [ ] Photos & Videos: grid/list controls are discoverable; album browsing and media preview remain visually separate.
- [ ] Friends and Activity: filters, counts, date ranges, and pagination are grouped and readable.
- [ ] Files and Import Diagnostics: technical details are progressively disclosed; status and errors are easy to distinguish.
- [ ] Groups, Events, Marketplace, and Saved Items: record cards have consistent metadata hierarchy and clear source actions.
- [ ] All workspaces: loading, empty, partial, unsupported, and failure states are clear and actionable.
- [ ] All workspaces: verify keyboard focus/order, long text, Arabic RTL content, and 100%/125%/150% Windows scaling.

## Validation policy

Do not ask the user to install every intermediate build. Validate each coherent batch through type-check, unit tests, Windows packaging, and automated smoke checks. Request one consolidated hands-on review on a production-candidate build, then fix the issues found before stable 1.0.0.


## Workspace navigation refinement

- [x] Replace the all-sections-at-once dashboard presentation with a focused workspace view driven by the active sidebar destination.
- [x] Give the page heading a destination-specific title and description.
- [x] Separate Posts, Comments, and Reactions as distinct Activity destinations within one Activity workspace.
- [x] Keep Search and the optional local assistant together; keep the Files inventory isolated from the other panels.
- [ ] Review whether Overview should use progressive disclosure for import coverage, diagnostics, backup comparison, and database safety tools.
- [ ] Verify each destination with empty, populated, importing, and error states so no relevant action or status is hidden.


- [x] Expose the sidebar destinations as a named navigation landmark and mark the current workspace with `aria-current="page"`.

- [x] Keep the Posts, Comments, and Reactions import actions visible inside the Activity workspace.

- [x] Make the Files destination request the selected backup's inventory and retain a useful first-run prompt when no inventory exists yet.

- [x] Add a keyboard-only skip link so keyboard users can bypass the sidebar and move directly to the workspace.

- [x] Keep application errors visible in every focused workspace through a shared alert region.
- [x] Exempt the local media viewer overlay from workspace filtering so previews remain usable.

### Renderer hierarchy correction

The core navigation targets live inside the shared `.inspection-panel` container. Focused visibility rules must target that nested structure, not assume every workspace is a direct child of `main`. The main container exposes whether a backup inspection exists so first-run navigation can fall back to the backup-selection prompt.

- [x] Show a clear loading/empty state in Files while the selected backup's file inventory is being loaded or needs a retry.
