# UI/UX Redesign — Aurora Glass

Status: **Aurora Glass Phases 0–8, command palette (PR #49), palette-copy centralization (PR #50), and selection/feedback primitives (PR #51) are merged into `main` (9 December 2026).** The redesign milestone is complete as a renderer replacement; the project is not a stable 1.0 release and the follow-up gaps/manual acceptance gates below remain open.

## Current implementation

The previous renderer presentation was removed and replaced with a shared Aurora shell, separate feature screens, reusable primitives and a four-file style system.

- `src/renderer/src/App.tsx` is the route/preview entry point.
- `src/renderer/src/ui/shell/ArchiveShell.tsx` provides the workspace shell, navigation, top bar, theme preferences, command palette and overlay entry points.
- `src/renderer/src/screens/` contains the Home, Messages, Media, People, Activity, Search, Files, Sections, Imports, Compare, Backups and Settings screen families, while legacy section route keys remain navigable.
- `src/renderer/src/state/useArchive.ts` remains the central typed archive/controller model; `use*.ts` modules expose feature-facing state adapters.
- `src/renderer/src/ui/components/` contains reusable UI primitives.
- `src/renderer/src/ui/styles/{tokens.css,themes.css,glass.css,base.css}` defines theme tokens, glass recipes, fallbacks and layout rules.
- Fonts and icons are bundled with `@fontsource-variable/plus-jakarta-sans`, `@fontsource-variable/noto-sans-arabic` and `lucide-react`; the runtime does not fetch them from a CDN.

The design direction uses the owner-specified Aurora field, violet-to-magenta action gradient, restrained semantic accent colors, floating glass surfaces, strong text hierarchy, Night/Day themes and solid transparency fallbacks. The exact numeric requirements are reproduced in [UI-UX-SPEC.md](UI-UX-SPEC.md).

## Screen and workflow coverage

- **Home:** archive-first entry, recent backup / import overview and navigation into the active archive.
- **Messages:** conversation list, chronological thread, scoped search/pagination and attachment preview cards. At compact width the details pane starts closed so it does not cover the thread.
- **Media:** unified media and album browsing surfaces with type filters and contextual viewing.
- **People / Activity:** relationship directory and posts/comments/reactions/other-activity entry points.
- **Search:** Exact/Fuzzy search, date bounds, section selection, local semantic and visual-search opt-in/readiness states, and assistant citations.
- **Files / Sections:** archive file inventory and preserved fallback section records, including Groups and Other records.
- **Imports:** import actions, progress and review/unsupported information exposed by the existing controller.
- **Compare:** same-account backup comparison, change-kind/section/query filters and CSV/JSON export.
- **Backups / Settings:** saved snapshots and existing local database/settings actions.

This is a UI redesign, not a parser or data-model expansion. A screen preserves the capabilities already exposed by the controller; it does not fabricate successful imports or infer unsupported Facebook record formats.

## Issues corrected during implementation

- Replaced obsolete source-string tests that looked for controller actions in the former monolithic router with checks against the new screen/state modules.
- Repaired screenshot smoke assertions to check the actual renderer shell and screen outlet rather than selectors from the removed layout.
- Corrected screenshot dimension parsing and preview routing/remount behavior.
- Connected Search date bounds and made the selected Exact/Fuzzy/Semantic/Visual mode explicit; semantic and visual searches are gated on their local model becoming ready.
- Connected the Groups fallback loader and exposed preserved records/details for Other sections.
- Added Compare section, change-kind and text filters.
- Rendered message attachment previews from available local preview URLs.
- Made the Messages details pane default to closed at compact widths, avoiding an inspector overlay hiding the conversation thread.
- Added an Aurora source audit for raw CSS colors/pixels outside token files, physical-direction CSS, too-small font declarations, disallowed blur, renderer HTTP(S) URLs and untyped `any`.

## Merge and verification (9 December 2026)

- PR [#48 — Aurora Glass: replace the renderer with phased UI redesign](https://github.com/Alkbany/facebook-archive-explorer/pull/48) is **merged** into `main`.
- Merge commit: [`d7b4706`](https://github.com/Alkbany/facebook-archive-explorer/commit/d7b470634b4c50ed010a323208829dabc8333c8f). The merged source head was `05e19502f6fbd33bec5f0c3b67ab7688ea33426f`.
- [Post-sync Windows CI run 48034002845](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002845): TypeScript passed; **489 tests passed, 3 skipped, across 78 files**; Electron production build and all screenshot captures passed.
- [Post-sync Windows installer run 48034002714](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002714): type-check, tests, PowerShell validation, NSIS packaging, packaged-output verification and hosted install/launch/uninstall smoke tests passed.
- [Screenshot artifact 16156046098](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002845/artifacts/16156046098): 36 synthetic previews — 16 screens in Night and Day at 1664×967, plus Messages and Media at 1024×700 in both themes.
- The installer is unsigned because no Authenticode certificate is configured. Synthetic screenshots do not verify real-archive behavior. Real-data, Arabic RTL, display scaling, accessibility and owner-device acceptance remain open.

## Command palette merge and verification — 9 December 2026

- PR [#49 — local search and actions in Ctrl+K](https://github.com/Alkbany/facebook-archive-explorer/pull/49) merged into `main`.
- Merge commit: [`416881a`](https://github.com/Alkbany/facebook-archive-explorer/commit/416881ae4cd6878a139a0e131a3ab1d7853e796d).
- [Windows CI run 48229640915](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640915) passed the Aurora design audit, TypeScript, **494 tests passed / 3 skipped across 79 files**, Electron build, and all 36 synthetic Night/Day/compact screenshot captures. [Artifact 16249002269](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640915/artifacts/16249002269).
- [Windows installer run 48229640951](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640951) passed type-check, unit tests, PowerShell validation, NSIS packaging, packaged-output verification and install/launch/uninstall smoke tests. Signature verification and installer uploads were skipped for this pull-request run; no signing certificate or release publication was configured.
- The palette performs debounced local Exact Search and file-inventory search, groups results, supports file/message navigation and includes keyboard selection plus the documented safe action set. It does not route Semantic/Visual/Assistant models through Ctrl+K.
- Real-archive relevance/flow, Arabic RTL and accessibility remain manual acceptance items.

## Dependencies and licenses

- `lucide-react` — ISC.
- `@fontsource-variable/plus-jakarta-sans` — SIL Open Font License (OFL).
- `@fontsource-variable/noto-sans-arabic` — SIL Open Font License (OFL).

All assets are bundled locally; no CDN font, script or icon dependency was introduced.

## Spec items skipped or only partially implemented

1. Full state/effect extraction into independent domain hooks is incomplete: `useArchive.ts` still holds central archive state and IPC orchestration; feature `use*.ts` modules remain typed adapters.
2. Command-palette groups, action labels/descriptions/keywords, dialog text, search feedback and keyboard hints are centralized in `ui/strings.en.ts`. Other screen labels and most remaining shell text are still inline; application-wide centralization remains incomplete.
3. The UI kit does not yet enumerate every requested state for every Select/menu, checkbox/radio/switch, tabs, tooltip, toast, modal, drawer and skeleton component.
4. The command palette's grouped local Exact Search, file-path results, supported quick actions and keyboard navigation are implemented and merged in PR #49. Real-archive search relevance and owner-device acceptance remain open.
5. Account rename is not represented by an existing controller operation and was not invented.
6. Roving tab stops and all detailed keyboard/type-ahead behaviors are not proven for every tree/list/menu. Full screen-reader, forced-colors and 200% zoom testing remains outstanding.
7. Real-archive acceptance, Arabic RTL and mixed-direction content, native Windows 100%/125%/150% scaling, 20k-row scroll profiling and owner-device visual review remain manual work.
8. CI screenshots use synthetic preview models; they verify mounting/layout contracts, not live interaction fidelity or the correctness of real archive records.

## Manual Windows acceptance checklist

- [ ] Install, upgrade, launch, recover and uninstall on the owner's Windows 10/11 device; note that the installer is unsigned.
- [ ] Open a complete directory export and a ZIP export; compare inventories and confirm originals remain unchanged.
- [ ] Exercise each screen with a real archive, including long conversations, media attachments, albums, groups and unsupported fallback files.
- [ ] Verify Exact/Fuzzy search across eligible records including messages; validate date bounds; opt in to Semantic, Visual and Assistant features and confirm model processing remains local.
- [ ] Run whole-archive and individual imports; pause/resume and review failed/unsupported files and diagnostics.
- [ ] Compare two snapshots from the same account; test all filters and CSV/JSON exports.
- [ ] Exercise local database export and restore/recovery.
- [ ] Switch System/Light/Dark, glass on/off, text scale and direction; verify Ctrl+K and other shortcuts.
- [ ] Inspect Arabic RTL and mixed Arabic/English text, 100%/125%/150% Windows scaling, 200% zoom, keyboard-only navigation, screen reader and forced-colors.
- [ ] Profile large lists and confirm scrolling remains responsive; verify the app does not make unrequested network calls or fetch URLs from the archive.

The remaining acceptance gates are intentionally not represented as CI-complete or as a stable release. See [UI-UX-SPEC.md](UI-UX-SPEC.md) for the full owner-supplied A–M design brief and preserved feature map.

## Post-merge follow-up ownership

The remaining implementation gaps are tracked in [ROADMAP.md](ROADMAP.md) and [UI-UX-SPEC.md](UI-UX-SPEC.md): real domain-hook extraction, application-wide string centralization beyond the command palette, remaining UI-kit states (PR #51 added Select, Switch, Tabs/TabPanel and Toast; menus, modals, drawers, tooltips and skeletons remain open), and detailed keyboard/accessibility behaviors. The command-palette follow-up adds grouped local Exact Search, file-path results, safe actions and arrow-key selection. Keep this record and the roadmap in sync with every follow-up implementation commit. Do not mark manual checks as passed until they are performed on the owner's real Windows device and archive.

## Command palette follow-up — 9 December 2026

The route-only palette has been extended to query the existing local Exact Search API and archive file inventory after a short debounce. Record results are grouped into Messages, People, Media and Files; file-path matches appear in Files. Message results open the corresponding anchored conversation; other record results open their source file in Files. Supported actions cover backup selection, Import All, pause/resume, database backup export, Compare, Settings and keyboard shortcuts. Arrow Up/Down and Enter are supported, the global keyboard listener uses `WindowEventMap['keydown']` and the input handler uses the React event type, stale results are cleared as each query changes, stale requests are cancelled, and a failure in one search source does not discard the other source's results. This work changes only the renderer and its tests; the IPC/preload contract, SQLite schema, parsers, importers and local models are unchanged. Real-archive relevance and usability review remain open.

## Command-palette copy centralization — 9 December 2026

All command-palette group names, action labels/descriptions/keywords, dialog and input labels, placeholder, search feedback and keyboard-footer hints now come from `src/renderer/src/ui/strings.en.ts`. PR [#50](https://github.com/Alkbany/facebook-archive-explorer/pull/50) merged this bounded change as commit `b25395153aadd82084286b214788dc4d0eba564b`; Windows CI and installer checks passed. `ArchiveShell.tsx` consumes the typed string object, and its group-name type is derived from the shared dictionary rather than duplicating display labels. Route IDs, result categories, API calls, and controller behavior are unchanged. Broader screen and shell copy still needs centralization.

## PR #50 verification record — 9 December 2026

PR [#50](https://github.com/Alkbany/facebook-archive-explorer/pull/50) merged into `main` as `b25395153aadd82084286b214788dc4d0eba564b`. [Windows CI run 48230874811](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48230874811) passed TypeScript, **495 tests / 3 skipped across 79 files**, Electron build and all 36 synthetic screenshot captures. [Windows installer run 48230874788](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48230874788) passed PowerShell validation, NSIS, packaged-output verification and install/launch/uninstall smoke. Signing validation and release artifact upload were skipped on this PR run. This verifies only the bounded palette-copy extraction; other screen copy, real archive review and owner-device acceptance remain open.

## UI kit selection and feedback primitives — 9 December 2026

The development-only `#/kit` page now demonstrates a labelled native Select (placeholder, disabled options, hints and validation errors), a controlled accessible Switch, keyboard-operable Tabs/TabPanel with roving tab focus and Home/End/Arrow navigation, plus semantic Toast feedback with polite status and assertive errors. Styles use the existing Aurora tokens. Source-contract tests verify the JSX ARIA/state contracts; the test TypeScript configuration intentionally avoids importing TSX components directly. This is a bounded primitive-kit addition; menu, modal, drawer, tooltip and skeleton states, as well as migration into production screens, remain open.

## UI kit controls merge and verification — 9 December 2026

PR [#51](https://github.com/Alkbany/facebook-archive-explorer/pull/51) merged as `fc3993e2b86256ff2475173075b695c4c5f8fe98`. [Windows CI run 48232003972](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003972) passed the design audit, TypeScript, **502 tests / 3 skipped across 80 files**, Electron build and the 36-screen screenshot suite; [artifact 16250641013](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003972/artifacts/16250641013). [Installer run 48232003933](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003933) passed PowerShell validation, NSIS packaging, package verification and install/launch/uninstall smoke tests. Signing validation and release uploads were skipped for this PR event. The added controls are available and demonstrated on the development-only kit page; production-screen migrations and the remaining menu/modal/drawer/tooltip/skeleton controls are not complete.

## Tooltip and Skeleton primitives — 9 December 2026

The kit now includes a Tooltip render-prop that passes a generated description ID to the actual focusable trigger, while exposing its text through `role=tooltip` on hover/focus. Skeleton placeholders include text, line, avatar and card variants, are hidden from assistive technology, and disable shimmer animation when `prefers-reduced-motion: reduce` is active. The development kit demonstrates these states. PR [#52](https://github.com/Alkbany/facebook-archive-explorer/pull/52) merged them into `main` as `284639cc45fa2a2746e74bda3437250fdbaafa38`. Windows CI run [48233475211](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48233475211) passed the design audit, TypeScript, 504 tests (3 skipped across 80 files), Electron build and screenshot suite. Windows installer run [48233475218](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48233475218) passed NSIS packaging, output verification and install/launch/uninstall smoke. Menu, modal/dialog, drawer and production-screen integration remain open.

## Keyboard-accessible Menu follow-up — 9 December 2026

The reusable Menu primitive has an explicit trigger with `aria-haspopup`, `aria-expanded` and `aria-controls`, plus menu/menuitem semantics and generated IDs. Arrow Up/Down, Home/End, Escape-to-close with focus restoration, Tab close, focus-leave dismissal and document-level outside-pointer dismissal are implemented. Disabled items are skipped by keyboard navigation; danger items use semantic danger styling. The development-only kit showcases an example action list. PR [#53](https://github.com/Alkbany/facebook-archive-explorer/pull/53) was squash-merged into `main` as [`2048f85`](https://github.com/Alkbany/facebook-archive-explorer/commit/2048f852a0c891f30974e71c5b7c5d74828e1653). Post-merge Windows CI run [48290469362](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48290469362) and installer run [48290469103](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48290469103) were in progress at the time of this documentation update; no passing result is claimed. Modal/dialog, drawer and production-screen integration remain open.
