# Aurora Glass — UI/UX Specification

Status: **Aurora Glass Phases 0–8 (PR #48), command palette (PR #49), palette-copy centralization (PR #50), and UI kit controls (PR #51) are merged into `main` (9 December 2026).** This completes the specified renderer-replacement phase sequence, not the stable 1.0 release; partial items and manual acceptance gates remain listed below.

## Renderer usability refinements — 10 December 2026

The current review branch adds the following renderer behavior without changing the data or preload contracts:

- Home's import review count is the sum of warning and error diagnostics. Informational diagnostics are not counted as work requiring review.
- Home's Recent media strip prefers images, videos and audio over stickers when non-sticker media is available; it can still display stickers when they are the only available media.
- The unified Media Library retains an All sources option and adds path-text shortcuts for messages/, photos_and_videos/, photos/ and videos/. These are path matches, not mutually exclusive source categories: for example, a message attachment stored beneath a photos/ path can appear in both a chat-path and photos-path view. The Albums view remains limited to Facebook's named albums.
- Conversation list and thread headings show up to three participant names plus a remaining count. The full participant list is available in the Details pane, and the complete list is exposed as a tooltip.
- Message image attachments use the archive-media stream when no separate preview URL is provided.
- Renderer assets are emitted as files rather than small data URLs to remain compatible with the local-only font CSP.
- Home assistant submissions now consume the live controlled prompt, and the Files status control passes the newly chosen status directly into its load request.
- The initial backup chooser is one button because the native picker already handles both a directory and a ZIP file.
- Direction `Auto` follows the system language; fixed `LTR`/`RTL` choices remain available. Arabic/RTL line height is increased from the unusually tight 1.1 value.
- Restore the Files table's grid layout after a later flex selector overrode it. Add the missing People row, Settings navigation and Compare select styling.
- Add `aria-pressed` to active view/filter groups and accessible labels/disabled states to Settings switches.
- Fix the Home hero title contrast: the light theme now uses a dark gradient rather than white-on-light text. At widths below the workspace breakpoint the heading uses the H1 scale and full card width, avoiding a detached `'s` line.
- Setting labels and descriptions are stacked with spacing instead of flowing together as one inline text run. Compare's added/removed/changed totals use separated inline groups, and the backup-account caption uses correct singular/plural grammar.
- Compact topbar titles use the smaller heading scale and stay on one line so labels such as “Compare backups” do not force an extra line into the fixed-height header.
- Import-review chips keep both the badge and label on one line at compact widths; the chip does not compress into a two-row warning.
- The Windows screenshot suite now targets 76 captures: every screen in both themes at 1664×967 and 1024×700, plus Overview, Messages, Media, Files, Compare and Settings at 1280×800.

The final UI-fix head was verified by [Windows CI run 49273175430](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/49273175430) and [Windows installer run 49273175432](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/49273175432). TypeScript, unit tests, Electron build, 76 screenshot captures, NSIS packaging, packaged-output verification and install/launch/uninstall smoke tests passed. Screenshot capture uses synthetic preview models; representative compact Home, Settings and Compare captures were visually reviewed in both themes. Real directory/ZIP backup behavior, mixed Arabic/English and RTL content, owner-device scaling and complete media path acceptance remain manual gates.
## Latest merged verification

- PR [#48](https://github.com/Alkbany/facebook-archive-explorer/pull/48) merged into `main`; merge commit: `d7b470634b4c50ed010a323208829dabc8333c8f`.
- Merged source head: `05e19502f6fbd33bec5f0c3b67ab7688ea33426f`.
- [Windows CI run 48034002845](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002845): TypeScript and design/source checks passed; **489 tests passed / 3 skipped across 78 files**; Electron build and 36 screenshot captures passed.
- [Windows installer run 48034002714](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002714): NSIS packaging, package verification and install / launch / uninstall smoke tests passed.
- [Screenshot artifact 16156046098](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48034002845/artifacts/16156046098): 16 screens in Night and Day at 1664×967 plus Messages and Media at 1024×700 in both themes; synthetic data only.
- The installer is unsigned because no Authenticode certificate is configured. Real-archive, owner-device and accessibility acceptance remain open.

## Latest UI kit controls verification — 9 December 2026

- PR [#51](https://github.com/Alkbany/facebook-archive-explorer/pull/51) merged into `main`; merge commit `fc3993e2b86256ff2475173075b695c4c5f8fe98`.
- [Windows CI run 48232003972](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003972): design audit, TypeScript, **502 passed / 3 skipped across 80 files**, Electron build and all 36 screenshot captures passed.
- [Screenshot artifact 16250641013](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003972/artifacts/16250641013) contains synthetic previews.
- [Windows installer run 48232003933](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48232003933): PowerShell validation, NSIS packaging, package verification and install/launch/uninstall smoke passed. Signing verification/release uploads were skipped for this PR run.
- Select, Switch, Tabs/TabPanel and Toast controls are in the development kit; remaining UI-kit states and migration into production screens remain open.

## Latest command-palette copy centralization verification — 9 December 2026

- PR [#50](https://github.com/Alkbany/facebook-archive-explorer/pull/50) merged into `main`; merge commit: `b25395153aadd82084286b214788dc4d0eba564b`.
- [Windows CI run 48230874811](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48230874811): TypeScript, **495 passed / 3 skipped across 79 files**, Electron build and all 36 synthetic screenshot captures passed.
- [Windows installer run 48230874788](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48230874788): PowerShell, NSIS packaging, package verification and install/launch/uninstall smoke passed. Signing validation and release artifact uploads were skipped for this PR run.
- Group labels, action copy, descriptions, keywords, dialog copy, feedback and keyboard hints are centralized in `paletteStrings` in `ui/strings.en.ts`.
- Remaining screen and component copy is not yet centralized; this PR is a bounded first extraction, not complete localization.

## Latest command-palette follow-up verification — 9 December 2026

- PR [#49](https://github.com/Alkbany/facebook-archive-explorer/pull/49) merged into `main`; merge commit: `416881ae4cd6878a139a0e131a3ab1d7853e796d`.
- [Windows CI run 48229640915](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640915): Aurora design audit, TypeScript, **494 passed / 3 skipped across 79 files**, Electron build and all 36 synthetic screenshots passed.
- [Screenshot artifact 16249002269](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640915/artifacts/16249002269) holds synthetic Night/Day and compact previews.
- [Windows installer run 48229640951](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/48229640951): PowerShell validation, NSIS packaging, packaged output verification and install/launch/uninstall smoke passed. Signature verification and installer artifact publication were skipped on this PR run.
- Real-archive search relevance, owner-device, RTL and accessibility acceptance are still open.

## Phase 0 source inventory

### Source inventory

- `src/renderer/src/App.tsx`: 2053 lines; 172 React state declarations and 68 named functions (including `App`).
- `src/renderer/src/workspace/ArchiveWorkspace.tsx`: 899 lines; currently owns the entire visible shell and screen rendering. Its model prop is `any`.
- `src/renderer/src/workspace.css`: 120,131 characters; legacy renderer stylesheet to be removed in Phase 1.
- `src/shared/desktop-api.ts`, `src/preload/index.ts`, `src/main/index.ts`, SQLite repositories and import/parser modules are existing functionality boundaries. Phase 1–6 should not change their contracts or behavior.
- Current route keys observed in the workspace: `overview`, `conversations`, `photos`, `files`, `friends`, `activity`, `search`, `groups`, `other`, `events`, `marketplace`, `saved-items`. Imports, Compare, Backups, and Settings do not currently exist as separate navigation routes.
- Renderer screenshot tests are source-oriented and the existing CI captures five actual Electron renderer compositions. Phase 7 will replace/update those assertions to test the new route and responsive/theme matrix.

## Phase 0 feature, state and controller inventory

The inventory below is the full Phase 0 map made against the original controller before the presentation replacement. State names and file line numbers are historical references to that baseline; they are retained so no controller capability disappears from the redesign record.

## Feature map — every existing controller workflow

| Workflow / screen destination | Current controller functions and visible entry point |
|---|---|
| First run / archive selection | `chooseFolder`; Home's Open archive button; the same existing selection flow supports the currently inspected folder or ZIP source. |
| Existing backups / snapshots | `openSavedBackup`; Home's Recent backups list; `savedBackups`, `inspection`, `accountName`, `selectedFolder`. No separate Backups workspace yet. |
| Import all / pause / resume | `importAllSupportedData`, `toggleImportPause`; Home's build-library panel and import progress display. |
| Import individual sections | `importFriends`, `importMessages`, `importPosts`, `importComments`, `importReactions`, `importPhotosAndVideos`, `importEvents`, `importMarketplace`, `importSavedItems`; Home's import grid dispatches these dynamically from its action table. |
| Coverage, issues, diagnostics and integrity | `refreshImportCoverage`, `refreshImportIssues`, `exportDiagnosticSample`; Home's Import health utility area; `importCoverage`, `importIssueReport`, `diagnosticSampleStatus`. No dedicated Imports workspace yet. |
| Database export / restore | `exportLocalDatabaseBackup`, `restoreLocalDatabaseBackup`; Home's Local database utility area and `databaseBackupStatus`. No dedicated Settings route yet. |
| Snapshot comparison and CSV/JSON export | `compareBackups`, `loadComparisonChanges`, `exportComparisonChanges`; collapsible Compare backups section on Home; baseline/target selectors, change filters and export format. No separate Compare workspace yet. |
| Global search | `updateArchiveSearchQuery`, `submitTopbarSearch`, `runArchiveSearch`, `openArchiveSearchResult`, `returnToSearchResults`, `exportArchiveSearch`; top-bar search plus Search & AI workspace. Preserve current search settings and privacy choices. |
| Local AI / semantic / visual | `openTopbarAssistant`, `askArchiveAssistant`, `updateSemanticSearchSetting`, `retrySemanticIndexing`, `updateVisualSearchSetting`, `retryVisualSearchIndexing`, `updateAiAssistantSetting`, `retryAiAssistantModel`, `openAssistantSource`; Search & AI workspace. |
| Messages and conversation-scoped search | `loadConversationDirectory`, `applyConversationFilter`, `openConversation`, `loadConversation`, `runConversationSearch`, `clearConversationSearch`, `loadMessageAttachments`, `openArchiveMessage`; Messages workspace and global-search source navigation. |
| Media gallery, albums and playback | `loadMediaGallery`, `loadPhotoAlbums`, `loadPhotoAlbumDetail`, `openPhotoAlbum`, `closePhotoAlbum`, `openMedia`; Media workspace and message attachments. `refreshMediaGallery` exists in the controller but is not called by a visible control in the current workspace. |
| People | `loadFriendsDirectory`; People workspace with relationship filters and search. |
| Activity | `loadPostActivity`, `applyPostFilter`, `loadCommentActivity`, `applyCommentFilter`, `loadReactionActivity`, `applyReactionFilter`, `loadOtherActivity`, `applyOtherActivityFilter`; Activity tabs. |
| Archive Files | `loadArchiveFiles`; Files workspace, source inventory, status filter, selected-file inspector, and return to search results. |
| Groups and preserved records | `loadFallbackArchiveRecords`; Groups and Other Data workspaces, section selector, search, pagination and preserved payload preview. |
| Events / Marketplace / Saved items | `loadEvents`, `loadMarketplace`, `loadSavedItems`, `openExternalLink`; their respective data screens. Imports for these sections are dispatched from Home's section import grid. |
| Shell and navigation | `navigateToSection`; sidebar route changes, keyboard shortcut behavior and initial data loading. |

### State map — all 172 `useState` declarations

The line numbers refer to the current Phase 0 `src/renderer/src/App.tsx`. A state with more than one visible owner is listed with the first screen as its primary owner; shared shell references are noted separately in the feature map. States marked internal are currently consumed by controller transitions, request paging, derived views or importer bookkeeping rather than a direct visible control. Import busy flags are selected dynamically by the Home importer action table.

### Shared shell / navigation

- version (App.tsx:15)
- activeNavigation (App.tsx:100)
- conversationPageSize (App.tsx:144)
- error (App.tsx:199)

### Home, import controls, backup list, comparison, database & diagnostics

- accountName (App.tsx:16)
- selectedFolder (App.tsx:17)
- inspection (App.tsx:18)
- savedBackups (App.tsx:19)
- importIssueReport (App.tsx:20)
- isRefreshingImportIssues (App.tsx:21)
- importCoverage (App.tsx:22)
- isRefreshingImportCoverage (App.tsx:23)
- isCreatingDiagnosticSample (App.tsx:24)
- diagnosticSampleStatus (App.tsx:25)
- importProgress (App.tsx:33)
- isImportPaused (App.tsx:34)
- comparisonBaselineId (App.tsx:72)
- comparisonTargetId (App.tsx:73)
- comparisonReport (App.tsx:74)
- comparisonChanges (App.tsx:75)
- comparisonChangeFilter (App.tsx:76)
- comparisonChangeSection (App.tsx:77)
- comparisonChangeQuery (App.tsx:78)
- isLoadingComparisonChanges (App.tsx:81)
- comparisonExportFormat (App.tsx:82)
- comparisonExportStatus (App.tsx:83)
- isComparingBackups (App.tsx:84)
- friendsImport (App.tsx:85)
- friendDirectory (App.tsx:86)
- isImportingEvents (App.tsx:93)
- isImportingMarketplace (App.tsx:96)
- isImportingSavedItems (App.tsx:99)
- postsImport (App.tsx:101)
- commentsImport (App.tsx:110)
- isImportingComments (App.tsx:119)
- isImportingPosts (App.tsx:120)
- messagesImport (App.tsx:121)
- reactionsImport (App.tsx:122)
- photosImport (App.tsx:123)
- isImportingReactions (App.tsx:138)
- isImportingPhotos (App.tsx:139)
- isImportingMessages (App.tsx:140)
- mediaTotal (App.tsx:155)
- conversationsTotal (App.tsx:176)
- isImportingFriends (App.tsx:192)
- isImportingAll (App.tsx:193)
- importAllSummary (App.tsx:194)
- isChoosingFolder (App.tsx:195)
- isExportingDatabase (App.tsx:196)
- isRestoringDatabase (App.tsx:197)
- databaseBackupStatus (App.tsx:198)

### Files

- archiveFileDirectory (App.tsx:26)
- selectedArchiveFile (App.tsx:27)
- archiveFileStatus (App.tsx:28)
- archiveFileSection (App.tsx:29)
- archiveFileQuery (App.tsx:30)
- isLoadingArchiveFiles (App.tsx:32)
- openedFromSearch (App.tsx:183)

### Internal controller state (no direct workspace binding)

- archiveFilePage (App.tsx:31)
- fallbackSections (App.tsx:35)
- searchPage (App.tsx:44)
- searchedDateFrom (App.tsx:49)
- searchedDateTo (App.tsx:50)
- assistantSection (App.tsx:58)
- assistantCompareMode (App.tsx:59)
- searchedMode (App.tsx:66)
- searchedThreshold (App.tsx:67)
- searchExportStatus (App.tsx:69)
- searchedSection (App.tsx:71)
- comparisonAppliedQuery (App.tsx:79)
- comparisonChangePage (App.tsx:80)
- friendPage (App.tsx:89)
- postAppliedFilter (App.tsx:105)
- commentAppliedFilter (App.tsx:114)
- reactionAppliedFilter (App.tsx:127)
- otherActivityAppliedFilter (App.tsx:135)
- photoAlbumCoverFailures (App.tsx:167)
- selectedConversationSummary (App.tsx:174)
- pendingMessageAnchorId (App.tsx:184)

### Groups and Other records

- fallbackSectionKey (App.tsx:36)
- fallbackQuery (App.tsx:37)
- fallbackAppliedQuery (App.tsx:38)
- fallbackRecords (App.tsx:39)
- isLoadingFallbackRecords (App.tsx:40)

### Search & AI

- searchQuery (App.tsx:41)
- searchSection (App.tsx:42)
- searchResults (App.tsx:43)
- searchMode (App.tsx:45)
- searchThreshold (App.tsx:46)
- searchDateFrom (App.tsx:47)
- searchDateTo (App.tsx:48)
- semanticSearchStatus (App.tsx:51)
- isUpdatingSemanticSearch (App.tsx:52)
- visualSearchStatus (App.tsx:53)
- isUpdatingVisualSearch (App.tsx:54)
- aiAssistantStatus (App.tsx:55)
- isUpdatingAiAssistant (App.tsx:56)
- assistantQuestion (App.tsx:57)
- isAskingAssistant (App.tsx:64)
- isSearching (App.tsx:68)
- searchedQuery (App.tsx:70)

### People

- friendTypeFilter (App.tsx:87)
- friendQuery (App.tsx:88)
- isLoadingFriends (App.tsx:90)

### Events, Marketplace and Saved items

- eventRecords (App.tsx:91)
- isLoadingEvents (App.tsx:92)
- marketplaceListings (App.tsx:94)
- isLoadingMarketplace (App.tsx:95)
- savedItems (App.tsx:97)
- isLoadingSavedItems (App.tsx:98)

### Activity

- postRecords (App.tsx:102)
- postPage (App.tsx:103)
- postTotal (App.tsx:104)
- isLoadingPosts (App.tsx:106)
- postFilter (App.tsx:107)
- postDateFrom (App.tsx:108)
- postDateTo (App.tsx:109)
- commentRecords (App.tsx:111)
- commentPage (App.tsx:112)
- commentTotal (App.tsx:113)
- isLoadingComments (App.tsx:115)
- commentFilter (App.tsx:116)
- commentDateFrom (App.tsx:117)
- commentDateTo (App.tsx:118)
- reactionRecords (App.tsx:124)
- reactionPage (App.tsx:125)
- reactionTotal (App.tsx:126)
- isLoadingReactions (App.tsx:128)
- reactionFilter (App.tsx:129)
- reactionDateFrom (App.tsx:130)
- reactionDateTo (App.tsx:131)
- otherActivityRecords (App.tsx:132)
- otherActivityPage (App.tsx:133)
- otherActivityTotal (App.tsx:134)
- otherActivityFilter (App.tsx:136)
- isLoadingOtherActivity (App.tsx:137)

### Messages

- conversations (App.tsx:141)
- conversationMessages (App.tsx:142)
- conversationPage (App.tsx:143)
- conversationTotal (App.tsx:145)
- messageAttachments (App.tsx:146)
- messageAttachmentPage (App.tsx:147)
- messageAttachmentTotal (App.tsx:148)
- messageAttachmentFilter (App.tsx:149)
- messageAttachmentQueryInput (App.tsx:150)
- messageAttachmentQuery (App.tsx:151)
- isLoadingMessageAttachments (App.tsx:152)
- selectedConversationId (App.tsx:173)
- conversationsPage (App.tsx:175)
- conversationFilter (App.tsx:177)
- conversationAppliedFilter (App.tsx:178)
- isLoadingConversations (App.tsx:179)
- conversationSearchInput (App.tsx:181)
- conversationSearch (App.tsx:182)
- isLoadingConversation (App.tsx:185)

### Media

- mediaGallery (App.tsx:154)
- mediaPage (App.tsx:156)
- mediaPageSize (App.tsx:157)
- mediaQuery (App.tsx:158)
- mediaQueryInput (App.tsx:159)
- isLoadingMedia (App.tsx:160)
- photoAlbums (App.tsx:161)
- photoAlbumPage (App.tsx:162)
- photoAlbumTotal (App.tsx:163)
- isLoadingPhotoAlbums (App.tsx:164)
- albumFilter (App.tsx:165)
- photoAlbumCovers (App.tsx:166)
- selectedPhotoAlbum (App.tsx:168)
- photoAlbumDetail (App.tsx:169)
- isLoadingPhotoAlbum (App.tsx:170)
- mediaFilter (App.tsx:171)
- mediaViewMode (App.tsx:172)

### Current UI gaps to carry into the redesign

1. The visible renderer is a single `ArchiveWorkspace` presentation root and one legacy stylesheet. The screen compositions are selected inside that component.
2. Home currently contains unrelated management tools: imports, backups, database recovery, import diagnostics and backup comparison. The new shell should give these workflows dedicated routes as required by the prompt.
3. There is no Settings workspace, no theme/transparency/text-size/direction/sidebar preference UI, and no pre-paint theme persistence.
4. The top-bar `Ctrl+K` behavior focuses the global search input; it is not the required command palette.
5. `refreshMediaGallery` has no visible caller. It should not be silently dropped; determine whether the new Media screen should expose a refresh action.
6. Several states are controller/internal-only today (including search snapshot fields, import result bookkeeping and request-anchor fields). Preserve any behavior they support; do not expose them as fake controls.
7. Existing renderer presentation uses `any` for the workspace model and record callbacks. Phase 3 must replace this with a complete typed `ArchiveModel` while leaving the desktop API and data contracts intact.
8. The current route set has no separate Imports, Compare, Backups or Settings route. The requested routes will be added without renaming the existing keys.
9. Groups and Other records are fallback-preserved archive data; keep their provenance and avoid presenting fallback records as verified parsed sections.
10. No changes to importers, parsers, SQLite schema/migrations, IPC handlers, preload contract, or local-model code are part of the UI rewrite.

## Controller function inventory — every named function

### App lifecycle and shared navigation

- `App` (App.tsx:13)
- `navigateToSection` (App.tsx:1223)
- `submitTopbarSearch` (App.tsx:721)
- `updateArchiveSearchQuery` (App.tsx:714)
- `openTopbarAssistant` (App.tsx:730)

### Home — archive choice, snapshots, import and local diagnostics

- `chooseFolder` (App.tsx:300)
- `openSavedBackup` (App.tsx:444)
- `importAllSupportedData` (App.tsx:1261)
- `toggleImportPause` (App.tsx:1250)
- `importFriends` (App.tsx:1232)
- `importMessages` (App.tsx:1590)
- `importPosts` (App.tsx:1062)
- `importComments` (App.tsx:1080)
- `importReactions` (App.tsx:1552)
- `importPhotosAndVideos` (App.tsx:1570)
- `importEvents` (App.tsx:1133)
- `importMarketplace` (App.tsx:1156)
- `importSavedItems` (App.tsx:1176)
- `refreshImportCoverage` (App.tsx:697)
- `refreshImportIssues` (App.tsx:686)
- `exportDiagnosticSample` (App.tsx:1207)

### Home — snapshot comparison and local database recovery

- `compareBackups` (App.tsx:1040)
- `loadComparisonChanges` (App.tsx:991)
- `exportComparisonChanges` (App.tsx:1020)
- `exportLocalDatabaseBackup` (App.tsx:958)
- `restoreLocalDatabaseBackup` (App.tsx:974)

### Messages

- `loadConversationDirectory` (App.tsx:1448)
- `applyConversationFilter` (App.tsx:1467)
- `openConversation` (App.tsx:1473)
- `loadConversation` (App.tsx:1485)
- `runConversationSearch` (App.tsx:1519)
- `clearConversationSearch` (App.tsx:1529)
- `loadMessageAttachments` (App.tsx:1420)
- `openMedia` (App.tsx:1538)

### Media

- `loadMediaGallery` (App.tsx:658)
- `refreshMediaGallery` (App.tsx:682) — defined and exposed in the model, but no current visible workspace control calls it
- `loadPhotoAlbums` (App.tsx:598)
- `loadPhotoAlbumDetail` (App.tsx:614)
- `openPhotoAlbum` (App.tsx:626)
- `closePhotoAlbum` (App.tsx:632)
- `openMedia` (App.tsx:1538)

### People

- `loadFriendsDirectory` (App.tsx:1098)

### Activity

- `loadPostActivity` (App.tsx:1341)
- `applyPostFilter` (App.tsx:1358)
- `loadCommentActivity` (App.tsx:1360)
- `applyCommentFilter` (App.tsx:1377)
- `loadReactionActivity` (App.tsx:1379)
- `applyReactionFilter` (App.tsx:1396)
- `loadOtherActivity` (App.tsx:1398)
- `applyOtherActivityFilter` (App.tsx:1417)

### Search and local AI

- `runArchiveSearch` (App.tsx:735)
- `updateSemanticSearchSetting` (App.tsx:771)
- `retrySemanticIndexing` (App.tsx:789)
- `updateVisualSearchSetting` (App.tsx:802)
- `retryVisualSearchIndexing` (App.tsx:821)
- `updateAiAssistantSetting` (App.tsx:833)
- `retryAiAssistantModel` (App.tsx:849)
- `askArchiveAssistant` (App.tsx:862)
- `openArchiveSearchResult` (App.tsx:915)
- `returnToSearchResults` (App.tsx:925)
- `openAssistantSource` (App.tsx:930)
- `exportArchiveSearch` (App.tsx:941)

### Files

- `loadArchiveFiles` (App.tsx:1189)
- `returnToSearchResults` (App.tsx:925)

### Groups, Other records, Events, Marketplace and Saved items

- `loadFallbackArchiveRecords` (App.tsx:638)
- `loadEvents` (App.tsx:1122)
- `openExternalLink` (App.tsx:1114)
- `loadMarketplace` (App.tsx:1149)
- `loadSavedItems` (App.tsx:1169)

### Controller helper / not directly rendered as a standalone action

- `openArchiveMessage` (App.tsx:899) — controller helper used by search-result navigation, not a separate visible action

## Phases 0–8 implementation record

## Current renderer architecture

- `src/renderer/src/App.tsx` is the route and preview entry point; it is no longer the former large all-in-one presentation component.
- `src/renderer/src/state/useArchive.ts` remains the central typed archive/controller model and IPC orchestration source.
- `src/renderer/src/state/use*.ts` contains feature-facing hooks/adapters used by screens.
- `src/renderer/src/ui/shell/ArchiveShell.tsx` provides the application shell, route navigation, top bar, theme controls, command palette and overlay entry points.
- Feature screens live under `src/renderer/src/screens/`; shared primitives live under `src/renderer/src/ui/components/`.
- Theme, glass and presentation styles live under `src/renderer/src/ui/styles/{tokens.css,themes.css,glass.css,base.css}`.
- The development component route is `#/kit`; synthetic visual previews use `#/preview/{theme}/{screen}`.
- Renderer source is audited for untyped `any`, raw CSS values outside token files, physical-direction CSS, sub-12px font declarations, unapproved blur and external HTTP(S) URLs.

## Decisions where the source brief was silent

- First-run theme is `system`, resolved before first paint to Night or Day according to the OS theme. The saved values are `system`, `light`, or `dark` in `localStorage` key `fae.theme`.
- Glass is enabled by default; text scale starts at 100%; direction starts at Auto; animated background respects reduced-motion preferences.
- Preview/screenshot data is synthetic and must never be mistaken for an imported personal archive.
- The `other` route key remains for navigation compatibility while its user-facing label is “Other records”.
- The account greeting uses a selected account label only when one exists; no personal name or archive content is fabricated in normal mode.
- Search model files remain opt-in and local; the redesign does not change the importer, database schema, IPC/preload contract or local model runtime.

## Implemented phases

- **Phase 0 — Baseline:** existing product behavior inventoried and feature map recorded.
- **Phase 1 — Erase:** the previous renderer presentation was removed; the existing archive and IPC behavior was retained.
- **Phase 2 — Tokens:** Night / Day theme tokens, glass recipes and solid fallbacks, first-paint theme application, minimum Electron window size and the development UI kit are in place.
- **Phase 3 — Controller:** the renderer uses a typed `ArchiveModel`; typed feature-facing state hooks are present.
- **Phase 4 — Components:** shared primitives and the UI kit provide the common control and surface vocabulary.
- **Phase 5 — Shell:** the Aurora shell, navigation, theme controls, command palette and keyboard entry points are implemented.
- **Phase 6 — Screens:** the screen set is implemented; Search includes date bounds and local semantic / visual opt-in states, Sections exposes fallback records, Compare exposes type/section/query filters and CSV/JSON export, and Messages renders attachment previews.
- **Phase 7 — Verification:** design audit, source-contract tests, theme/screen screenshot suite and Windows installer checks passed on the recorded code commit.
- **Phase 8 — Documentation and PR:** this specification, README and redesign record were updated, PR #48 was merged into `main`, and the merged source head passed Windows CI plus installer verification.

## Spec items skipped or only partially implemented

These items are intentionally disclosed rather than represented as complete:

1. **Controller hook decomposition:** `useArchive.ts` still owns much of the archive state and IPC orchestration. Feature-specific `use*.ts` modules provide typed adapters/projections; all state/effects have not been moved into independent domain hooks.
2. **Single source for copy:** `ui/strings.en.ts` centralizes navigation/route labels, but many screen and component strings remain inline rather than every user-facing string being centralized.
3. **Full component-state gallery:** the shared primitive set and `#/kit` route exist, but the kit does not exhaustively demonstrate every requested state for every select/menu, checkbox/radio/switch, tab, toast, modal, drawer, tooltip and skeleton component.
4. **Command palette scope (completed and merged in PR #49 on 9 December 2026):** the palette returns local Exact Search matches grouped into Messages, People, Media and Files, archive file path/name matches, and supported quick actions. Semantic/Visual search and AI Assistant remain in their dedicated Search workspace rather than being silently invoked by Ctrl+K. CI passed 494 tests with 3 skipped across 79 files; real-archive usability remains an owner acceptance item.
5. **Account rename:** there is no existing controller capability for account renaming, so the requested account-name editing modal was not invented.
6. **Fine-grained accessibility behaviors:** the visual/source audits and core ARIA/focus affordances are present, but a complete roving-tab-stop implementation and a manual screen-reader / 200% zoom / forced-colors audit have not been demonstrated for every list, tree, tab and menu.
7. **Manual visual/performance acceptance:** real archive content, Arabic RTL and mixed-direction review, 100% / 125% / 150% Windows scaling, 20k-row scroll profiling and owner-device visual acceptance remain outstanding. CI previews use synthetic model data and are not real-archive or end-to-end interaction evidence.
8. **Screen-specific detail fidelity:** the implemented screens preserve the controller's available operations, but not every micro-interaction and visual sub-state in sections I–K has a dedicated implementation or automated assertion.

## Command palette follow-up — 9 December 2026

The palette follow-up is merged into `main` by [PR #49](https://github.com/Alkbany/facebook-archive-explorer/pull/49), merge commit `416881ae4cd6878a139a0e131a3ab1d7853e796d`. It extends the original Phase 5 route switcher without changing the desktop API contract:

- Debounced local Exact Search queries the existing indexed-record API and groups results into Messages, People, Media and Files.
- A parallel archive-inventory query searches file names and paths. Partial failures preserve results from the successful source.
- Message hits open their conversation at the matching message; other record hits navigate to the matching source file in Files.
- Supported quick actions include Choose backup folder, Import everything, Pause/Resume import, Export local database backup, Compare backups, Open settings and Show keyboard shortcuts. Database restore is not exposed as a quick action.
- Arrow Up/Down move the active result and Enter opens it. The dialog exposes listbox/option semantics and polite search status; the global listener uses `WindowEventMap['keydown']` and the input uses the React event type, and stale query results are cleared immediately.
- Exact Search uses the existing local search index and respects its inclusion policy. No new IPC, parser, importer, database schema or model behavior was added. Semantic, Visual and Assistant queries remain in their existing Search workspace.

Automated source-contract tests cover local API wiring, grouping, actions and keyboard/accessibility entry points; result-limit assertions match the `recordResult` and `fileResult` values returned by `Promise.allSettled`. The feature is merged in PR #49 and passed Windows CI plus installer smoke checks. Real-archive search relevance and owner-device usability still need manual acceptance.

## Command-palette strings follow-up — 9 December 2026

The command palette consumes a shared `paletteStrings` object from `src/renderer/src/ui/strings.en.ts` for group headings, action labels/descriptions/keywords, dialog/input/listbox labels, placeholder text, feedback and keyboard footer hints. This did not change navigation IDs, result categories, desktop API calls, or import/export/controller behavior. Regression coverage verifies both the centralized definitions and the shell's use of them, including the absence of hardcoded command-group display labels; the group-name type is derived from the dictionary.

This is not application-wide localization completion: screen-level copy and remaining shell text still need to move into the shared strings module.

## UI kit selection and feedback controls — 9 December 2026

The reusable kit now includes:

- **Select:** associated visible label, native keyboard selection, optional hint/error, disabled state and disabled options.
- **Switch:** controlled checked state, accessible label/hint association, disabled state and token-based focus indication.
- **Tabs / TabPanel:** associated tablist and panel IDs, one tab stop, selected state, disabled-tab skipping, Arrow Left/Right and Home/End navigation.
- **Toast:** success/info/warning/error tones with `role=status` and polite live announcements, or `role=alert` and assertive announcements for errors.

The development-only `#/kit` route shows the controls and state variations. Source-contract tests verify ARIA and disabled/error states without importing TSX into the test TypeScript project. This is not a claim that all real screens use these primitives; menus, modals, drawers, tooltips, skeletons and broader screen migration remain to do.

## Tooltip and Skeleton follow-up — 9 December 2026

- Tooltip accepts a render-prop child, allowing the actual focusable trigger to receive `aria-describedby`. Its description element uses `role=tooltip` and is shown on hover and keyboard focus.
- Skeleton variants include text, line, avatar and card. They are `aria-hidden` decorative placeholders, with shimmer disabled when the operating system requests reduced motion.
- The development-only kit route shows these components. They merged in PR [#52](https://github.com/Alkbany/facebook-archive-explorer/pull/52), merge commit `284639cc45fa2a2746e74bda3437250fdbaafa38`. Windows CI passed the design audit, TypeScript, 504 tests (3 skipped across 80 files), Electron build and screenshot captures; Windows installer validation, NSIS, package verification and install/launch/uninstall smoke passed. Menus, modal/dialog, drawers and migration into production screens remain open.

## Keyboard-accessible Menu follow-up — 9 December 2026

- Menu trigger exposes `aria-haspopup=menu`, expanded state and a generated controlled-menu ID.
- Menu surfaces and actions use `role=menu` / `role=menuitem`; disabled items remain disabled and are skipped during arrow-key movement.
- Arrow Up/Down cycle through enabled items; Home/End focus the first/last enabled item; Escape closes and restores trigger focus; Tab closes as focus leaves the menu, and document-level pointerdown closes the menu when the pointer target is outside its root.
- Danger items use semantic danger color/state. The development kit provides an interactive example.
- Modal/dialog, drawer and production-screen integration remain open. The first Windows CI attempt exposed a test-only stale identifier assertion (`firstEnabled`), now corrected to match `enabledIndexes[0]`. Outside-pointer dismissal is also covered by regression tests; CI and installer verification are being rerun.

## Controller safety boundary

The redesign does not change parsers, the import pipeline, SQLite schema/migrations, IPC handlers, preload API or local model execution. Original exports remain read-only. Archive-origin URLs remain inert until the user explicitly activates a validated external-link action.

## Original owner-supplied A–M design specification (verbatim)

The following A–M specification is reproduced from the project brief, including its numeric values and requirements.

A. CONCEPT AND PRINCIPLES
Frosted-glass panels float over a deep, softly glowing color field. Depth comes from layers: background glow orbs, then glass panels, then brighter inner glass, then glowing accents. Everything is rounded, soft and luminous, but text stays crisp and high-contrast.
1. Glass is for structure, solid color for meaning: panels are glass; actions, selection and status use opaque or gradient fills.
2. Legibility beats effect: every text pair passes WCAG on the worst-case background; a solid fallback exists for every glass surface.
3. One vivid accent system (violet to magenta), plus cyan, amber and green used sparingly as category colors.
Tie-breaker: if an effect hurts text contrast or scrolling performance, drop the effect.

B. BACKGROUND FIELD (the "aurora")
Fixed layer behind the whole app (position: fixed; inset: 0; z-index: 0; pointer-events: none), over --bg-base. Four orbs, each a div with border-radius 50%, opacity .85, background radial-gradient(circle, COLOR 0%, rgba(0,0,0,0) 68%):
Night: base #0A0620.
 violet #7C5CFF, 640px, left -160px, top -200px
 cyan #22D3EE, 560px, right -120px, top -140px
 magenta #FF4D8D, 720px, right 60px, bottom -260px
 amber #FFB547, 460px, left 340px, bottom -240px
Day: base #F4F1FF; orbs at opacity .9, same positions and sizes: violet #B9A8FF, cyan #8BE9F5, pink #FFB3D1, amber #FFD58A.
Motion: each orb drifts with a 40s ease-in-out infinite alternate keyframe (translate up to 40px on x and y, different offsets per orb). Paused when prefers-reduced-motion, when the window is hidden/minimized, and when Settings > Appearance > Animated background is off.
All content sits above in a relative z-index 1 layer.

C. COLOR TOKENS
C1. Accent palette (raw): --violet-500 #7C5CFF (glow/decor only), --violet-600 #6D4DFF, --violet-700 #4B2FD6, --magenta-600 #C9248E, --pink-500 #FF4D8D (decor/glow only, never behind text), --cyan-400 #22D3EE, --amber-400 #FFB547, --green-400 #5CF0B5.
C2. Gradients: --grad-primary: linear-gradient(90deg, #6D4DFF, #C9248E) (white text on both ends passes: 5.05 and 5.09). --grad-nav-active: linear-gradient(90deg, rgba(109,77,255,.8), rgba(201,36,142,.55)). --grad-hero-text: linear-gradient(90deg, #FFFFFF, #C9B8FF 45%, #FF9BC4) used only for 54px display text (background-clip: text). --grad-ring: conic-gradient(#7C5CFF, #FF4D8D 43%, #FFB547 86%, rgba(255,255,255,.14) 86%) for the 86% example; compute the stops from the real percentage. Icon tile gradients (white glyph, all stops pass 3:1): violet #6D4DFF to #4B2FD6; cyan #0E7490 to #2563EB; magenta #C9248E to #7C3AED; amber #D97706 to #B45309; green #0F766E to #0B6B4A.
C3. NIGHT theme tokens:
--bg-base #0A0620
--glass-2-fill: linear-gradient(135deg, rgba(255,255,255,.14), rgba(255,255,255,.04)), rgba(20,12,52,.74)
--glass-1-fill: rgba(255,255,255,.07)
--glass-3-fill: linear-gradient(135deg, rgba(255,255,255,.14), rgba(255,255,255,.04)), rgba(20,12,52,.86)
--glass-pill-fill: rgba(255,255,255,.10) with border rgba(255,255,255,.20)
--glass-border: rgba(255,255,255,.16) | --glass-border-inner: rgba(255,255,255,.12)
--glass-highlight: inset 0 1px 0 rgba(255,255,255,.30)
--glass-shadow-2: 0 24px 60px rgba(4,2,20,.50) | --glass-shadow-3: 0 32px 80px rgba(4,2,20,.60) | --glass-shadow-1: 0 8px 24px rgba(4,2,20,.30)
--hover-fill rgba(255,255,255,.08) | --selected-fill rgba(255,255,255,.14) with border rgba(255,255,255,.26)
--text-1 #F4F1FF | --text-2 rgba(236,232,255,.86) | --text-disabled rgba(236,232,255,.45) | --text-link #C9B8FF | --text-on-action #FFFFFF
--divider rgba(255,255,255,.12)
Semantic: success fg #5CF0B5, warning #FFD27A, danger #FF9AA2, info #7DD3FC; each bg rgba(fg,.14), border rgba(fg,.34); solid for buttons: danger #D92D20 (white text 4.83). Search highlight: rgba(255,210,122,.40).
Bubbles: sent = --grad-primary + shadow 0 10px 28px rgba(124,92,255,.45) + inset 0 1px 0 rgba(255,255,255,.4); received = rgba(255,255,255,.13) with 1px rgba(255,255,255,.20).
C4. DAY theme tokens:
--bg-base #F4F1FF
--glass-2-fill: rgba(255,255,255,.62) | --glass-1-fill rgba(255,255,255,.45) | --glass-3-fill rgba(255,255,255,.82) | --glass-pill-fill rgba(255,255,255,.70) with border rgba(26,18,64,.14)
--glass-border rgba(255,255,255,.85) | --glass-highlight inset 0 1px 0 #FFFFFF | --glass-shadow-2 0 20px 50px rgba(74,52,160,.18) | --glass-shadow-3 0 28px 70px rgba(74,52,160,.24) | --glass-shadow-1 0 6px 20px rgba(74,52,160,.12)
--hover-fill rgba(75,47,214,.06) | --selected-fill rgba(109,77,255,.14) with border rgba(75,47,214,.30)
--text-1 #1A1240 | --text-2 #4A4478 | --text-disabled #9A94BF | --text-link #4B2FD6 | --text-on-action #FFFFFF | --divider rgba(26,18,64,.10)
Semantic fg: success #0B6B4A, warning #8A5A00, danger #B42318, info #1D4ED8; bg rgba(fg,.10), border rgba(fg,.24); danger solid #D92D20. Gradients, nav-active (text #FFFFFF), bubbles identical to Night except received = rgba(255,255,255,.80) with text --text-1.
C5. Verified WCAG contrast on worst-case backgrounds (do not go lower): Night over magenta orb with glass tint .74: text-1 9.4, text-2 6.9, success 7.3, warning 7.4, danger 5.2, info 6.3; over amber orb: text-1 7.9, text-2 5.9; over cyan orb: 8.0 / 6.0. Day over pink orb: text-1 14.6, text-2 7.4, link 6.6; semantic fg 4.97 to 5.62. White on #6D4DFF 5.05, on #C9248E 5.09. Body text >= 4.5:1, large text and control boundaries >= 3:1. Color is never the only signal.
C6. SOLID FALLBACK (applies when [data-glass="off"], when @media (prefers-reduced-transparency: reduce) matches, and in forced-colors): all blur and translucent fills are replaced:
Night: --solid-panel #1A1340, --solid-raised #241B52, --solid-overlay #2E2366, border #3A2F78, orbs hidden, base #0A0620.
Day: --solid-panel #FFFFFF, --solid-raised #F8F6FF, --solid-overlay #FFFFFF, border #DAD4F5, orbs hidden, base #F4F1FF.
Text, gradients, accents unchanged. Setting: Settings > Appearance > Transparency: On (default) | Reduce.

D. GLASS RECIPES (reference CSS; use these exact declarations)
.glass-2 { position: relative; background: var(--glass-2-fill); backdrop-filter: blur(28px) saturate(170%); -webkit-backdrop-filter: blur(28px) saturate(170%); border: 1px solid var(--glass-border); box-shadow: var(--glass-highlight), var(--glass-shadow-2); border-radius: 28px; }
.glass-3 { same with --glass-3-fill, blur(40px) saturate(170%), --glass-shadow-3, border-radius 28px (modals 32px) }
.glass-1 { background: var(--glass-1-fill); border: 1px solid var(--glass-border-inner); box-shadow: var(--glass-highlight); border-radius: 20px; } (NO backdrop-filter; inner cards/rows)
.glass-pill { background: var(--glass-pill-fill); border: 1px solid (pill border); border-radius: 9999px; }
[data-glass="off"] .glass-2/.glass-3 { background: var(--solid-panel/overlay); backdrop-filter: none; border-color: var(--solid-border); box-shadow: 0 1px 2px rgba(0,0,0,.2); }
Primary button: background var(--grad-primary); color #FFFFFF; box-shadow 0 10px 28px rgba(201,36,142,.42), inset 0 1px 0 rgba(255,255,255,.4).
Icon tile (.ic): 52x52, radius 18, gradient from C2, white 22px glyph, box-shadow 0 10px 24px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.45).
Avatar: circle with initials, weight 700 14px (40px size 14px), white text, background linear-gradient(135deg, A, B) from these pairs (all pass 4.5:1 with white): #6D4DFF/#C9248E, #0F766E/#0B6B4A, #B45309/#B91C1C, #1D4ED8/#6D28D9, #0E7490/#1D4ED8, #A21CAF/#6D28D9; chosen by hash of the name; box-shadow inset 0 1px 0 rgba(255,255,255,.45), 0 6px 16px rgba(0,0,0,.3).

E. TYPOGRAPHY
--font-sans: "Plus Jakarta Sans Variable", "Noto Sans Arabic Variable", "Segoe UI", system-ui, sans-serif (bundled). --font-mono: "Cascadia Mono", Consolas, monospace. Root 16px; text-size setting 100/110/125% scales the root. tabular-nums on counts, dates, sizes. No ALL CAPS. Sentence case.
Scale (size/line-height, weight, letter-spacing):
display 54/58, 800, -0.035em (Home hero only, gradient text)
h1 32/40, 800, -0.03em
h2 22/28, 800, -0.02em (screen titles, panel titles)
h3 16/24, 700
body-lg 15/24, 400 (message and record text)
body 14/22, 500
body-strong 14/22, 700
label 13/20, 600
caption 12/16, 500
mono 12/18, 500
Minimum 12px anywhere. Arabic (:lang(ar) or dir=rtl): line-height +0.1, letter-spacing 0. Message bubble max width min(62%, 560px).

F. SHAPE, SPACING, LAYOUT, MOTION, ICONS
Radius: pill 9999 (buttons, inputs, chips, badges); 12 (small thumbs); 16 (nav items, inner rows); 18 (media tiles, icon tiles); 20 (conversation items, glass-1); 24 (cards); 28 (sidebar, panes, top bar 26); 32 (modals); bubbles 22 with a 6px corner on the sender side.
Spacing (4px base): 4, 8, 12, 16, 20, 24, 32, 40, 48. Floating panels sit 20px apart and 20px from the window edge. Card padding 20 to 24; panel padding 20 to 24.
Window: min 1024x640. Breakpoints: compact 1024-1279, regular 1280-1663, wide 1664-1919, xwide 1920+. Sidebar 272px (compact: 84px icon rail with tooltips; Ctrl+B toggles). Top bar 68px tall, radius 26. Messages panes: list 340 (min 280, max 480, resizable), thread flex (min 480), inspector 300 (below 1280 window width it is a 360px right drawer). Files: tree 280, list flex, inspector 300. Sections: list 380, detail flex. Content max-width 1560 on xwide.
Sizes: nav item 44 tall (rail items 52x52), buttons 44 tall pill (small 36), inputs and search pills 44 tall, icon buttons 44 circle (small 36 in dense toolbars), list rows 56, conversation items 72, people rows 64, table rows 52, minimum click target 36 with 8px gap.
Icons: lucide-react, stroke 1.8, sizes 16/20/22/24; empty-state illustrations 48 stroke 1.5. Directional icons mirror in RTL.
Focus: 2px solid var(--text-1) ring with 2px offset plus a 6px outer glow rgba(124,92,255,.55) (Night) / 2px #4B2FD6 ring with the same glow (Day). Never removed.
Motion: --dur-instant 80ms, --dur-fast 120ms, --dur-base 200ms, --dur-slow 320ms; --ease-standard cubic-bezier(.2,0,0,1), --ease-out cubic-bezier(.16,1,.3,1). Hover: glass-1 and rows brighten (hover-fill) 120ms, buttons translateY(-1px) 120ms; press scale .98 80ms; menus, tooltips, toasts, modals enter 200ms ease-out (opacity + 6px translate; modals scale .98 to 1); drawers 320ms; page change 160ms fade; progress width 200ms; skeleton shimmer 1.4s (opacity only). prefers-reduced-motion: all durations 0.01ms, no translate/scale/drift, shimmer becomes static.

G. PERFORMANCE RULES FOR GLASS (Electron/Chromium on Windows)
G1. Do not animate anything that sits behind a backdrop-filter except the orbs (transform only, GPU composited).
G2. At most 6 backdrop-filter surfaces visible at once.
G3. No backdrop-filter on list rows, message bubbles, media tiles, table rows, badges or chips. Use .glass-1 or solid translucent fills there.
G4. Scrollable content inside a glass pane gets `contain: paint` on the pane and the scroller is a child element, not the glass element itself.
G5. Allowed backdrop-filter elements: sidebar/rail, top bar, main panes (list, thread, inspector, content cards at top level), menus, modals, command palette, drawers, toasts, lightbox chrome.
G6. If the 1664x967 CI screenshot run or a dev profile shows scroll jank on a 20k-row list, switch that pane to its solid fallback and document it.

H. THE FIVE LAYERS (what "depth" means)
1. Base color + orbs; 2. glass-2 panels (blurred, tinted, bright top edge); 3. glass-1 inner cards and pills; 4. opaque gradient accents (buttons, active nav, sent bubbles, icon tiles) with colored glows; 5. glass-3 overlays (menus, modals, palette, toasts, lightbox chrome) with the strongest blur and shadow. Higher layers always have a stronger shadow than lower ones.

I. COMPONENT SPECS (states: default, hover, active, focus-visible, disabled, loading, error)
Button: height 44, pill, padding 0 22, body-strong 14. Primary = gradient (hover: brightness 1.08 + translateY(-1px); pressed: scale .98). Glass = glass-pill fill, text --text-1 (hover: --hover-fill added). Ghost = transparent, text --text-2, hover --hover-fill. Danger = #D92D20 solid, white text. Disabled = rgba(255,255,255,.08) fill, --text-disabled, no shadow, aria-disabled + tooltip explaining why. Loading = 16px spinner replaces the icon, width stays fixed, aria-busy. At most one primary per view region. Small variant 36 tall, padding 0 16.
Input/search pill: 44 tall, pill, glass-pill fill, icon 20 at 16px inset, text body, placeholder --text-2. Focus: focus ring. Error: border danger fg, message below (caption, danger fg, icon circle-alert 16). Textarea radius 20, min-height 88.
Select/menu: trigger like input; menu = glass-3, padding 6, radius 20, item 44 tall radius 14, hover --hover-fill, selected --selected-fill, separators --divider, arrow keys + type-ahead, Esc returns focus.
Checkbox/radio 20x20 (border rgba(255,255,255,.5) Night / #7078A8 Day, checked = gradient fill, white check). Switch 44x26 pill: off glass-pill, on --grad-primary, thumb 20 white.
Tabs and segmented control: container glass-pill height 44 padding 4; segment pill height 36; active segment = --grad-primary with white text (or --selected-fill for secondary tab bars). Counts are caption badges. Arrow keys, Home/End.
Sidebar item: 44 tall, padding 0 14, radius 16, icon 22, gap 12, label body-strong 14/600, count caption --text-2 right-aligned. Hover --hover-fill. Active = --grad-nav-active, white text, box-shadow 0 8px 24px rgba(124,92,255,.45), inset 0 1px 0 rgba(255,255,255,.35). Group labels caption 600 --text-2, padding 14 14 6.
Account chip (sidebar): glass-pill-like card radius 20, padding 10 12, avatar 40, name body-strong, caption "Backup 12 Mar 2024", status dot 10px with glow (green #5CF0B5 with 0 0 12px glow = fully imported; amber = needs attention; neutral = not imported).
Card: glass-1 (inside a pane) or glass-2 (top level), radius 24, padding 20 to 24, title h3.
Stat card: glass-2 radius 24, padding 20, icon tile 52 + number 28/800 letter-spacing -0.02em + label 13/500 --text-2.
Progress ring: 132px, ring track rgba(255,255,255,.14), fill --grad-ring, inner circle 106px solid (#150E3A Night / #FFFFFF Day) with 28/800 percent, outer glow 0 0 40px rgba(255,77,141,.35). Linear progress: 10px tall, pill, track rgba(255,255,255,.14), fill --grad-primary, role=progressbar with text label.
Badge/chip: height 28, pill, padding 0 12, caption 600, glass-pill; semantic variants use fg text + bg + border from C3/C4 with a 12px leading icon.
Conversation item: 72 tall, radius 20, padding 0 12, avatar 44, name body-strong, preview 13px --text-2 (1 line ellipsis), time caption. Selected = --selected-fill + 1px border + highlight.
Message bubble: see C3/C4; padding 12 18; text body-lg; received aligned start, sent aligned end; 4px between same-sender, 12px between groups; time caption under the last bubble of a group; per-message dir="auto"; matches wrapped in <mark> with highlight color, radius 4. Photo bubble: padding 6, image radius 18. Day divider: centered glass-pill caption (e.g., "Tuesday, 12 March 2024").
Media tile: aspect 1:1, radius 18, thumbnail cover, inset highlight; hover = 2px focus-colored outline + lift 2px; video duration badge bottom-end (caption, rgba(10,6,32,.6) fill, 1px rgba(255,255,255,.25) border, radius 10); audio tile = glass-1 with music icon 32.
Lightbox: scrim rgba(5,3,20,.88) (Night) / rgba(26,18,64,.6) (Day); top bar glass-3 pill row; prev/next 44 circle glass buttons; media centered max 90%; Esc closes, arrows navigate, I toggles info drawer.
Inspector/drawer: glass-2, radius 28, padding 24, section labels caption 600 --text-2, values body.
Pagination pill: centered row: 44 circle icon buttons (chevrons) + glass-pill "Messages 1 to 50 of 1,284" (height 36, padding 0 18).
Modal: glass-3, radius 32, width 480 (wide 720), padding 28, title h2, footer buttons end-aligned (glass then primary), focus trap, Esc closes. Drawer: glass-3, width 360, from inline-end. Tooltip: glass-3 pill-ish radius 14, padding 8 12, caption, delay 400ms. Toast: glass-3, 360 wide, radius 22, bottom-end margin 24, icon 20 colored, max 3 stacked, errors persist. Banner: glass-1 with semantic bg/border/fg, radius 20, padding 14 18, icon 20. Skeleton: radius of the replaced element, fill --glass-1-fill with shimmer. Empty/error state: centered column max 400, icon tile 52 or icon 48, h3, body --text-2, optional primary + glass buttons.
Kbd chip: caption, border 1px rgba(255,255,255,.3), radius 8, padding 2 8.

J. SHELL AND NAVIGATION
Window layout (regular): [floating sidebar 272] [20px gap] [column: top bar 68, then screen content]. All panels float with 20px margins over the aurora.
Sidebar (glass-2, radius 28, padding 20 14): header (40px gradient mark tile with archive icon + "Archive Explorer" 16/800); account chip; nav groups: Browse (Home, Messages, Media, People, Activity), Find (Search), Archive (Files, then only when data exists: Groups, Events, Marketplace, Saved items, Other records); spacer; Manage (Imports, Compare, Backups, Settings); footer (lock icon 16 + caption "Stays on this PC", divider above). Keys: Home=overview, Messages=conversations, Media=photos, People=friends, Activity=activity, Search=search, Files=files, Groups=groups, Events=events, Marketplace=marketplace, Saved items=saved-items, Other records=other, Imports=imports, Compare=compare, Backups=backups, Settings=settings. Before a backup is open only Home, Backups, Settings are enabled; the rest are disabled with tooltip "Open a backup first". Compact: 84px rail (glass-2) with 52x52 icon items, active one glows, mark tile on top, settings at the bottom.
Top bar (glass-2, 68 tall, radius 26, padding 0 20): left = caption --text-2 context ("Good evening, Ahmed" on Home, otherwise the count line) above h2 title; right = search pill 380 wide (min 240; search icon, placeholder "Search your archive", Ctrl K kbd) opening the command palette; import chip (only when importing, paused or files need attention: glass pill with ring 16 + "Importing 42%" / "Paused" / "3 files need review", click goes to Imports); theme button (sun/moon, cycles System/Light/Dark); account avatar 44.
Command palette (Ctrl+K): glass-3 modal 640 wide, top offset 15vh, input 52 tall pill, scope chips (All, Messages, People, Media, Files; Tab switches), results max-height 420 grouped: Go to, Messages, People, Media, Files (top 5 each via the existing search IPC, debounced 200ms), Actions (Import everything, Open a backup, Toggle theme, Open settings). Row 52: icon tile 36, title body-strong, snippet caption --text-2, section caption at the end. Enter opens, Ctrl+Enter opens full Search, Esc closes. Empty query shows Go to and Actions. No results: "No matches for "{query}". Try fewer words or open Search." Recent queries in memory only.
Shortcuts: Ctrl+K palette, Ctrl+B sidebar, Ctrl+I inspector, Ctrl+F find in current list or conversation, Ctrl+Shift+L cycle theme, Ctrl+1..5 Home/Messages/Media/People/Activity, Ctrl+, settings, Esc closes top overlay, ? opens a Keyboard shortcuts modal.

K. SCREENS
K1 Home. State A (no backup, first run): centered glass-2 card 560 wide, padding 40, with a 190px translucent glass sphere (radial-gradient(circle at 30% 25%, rgba(255,255,255,.55), rgba(255,255,255,.06) 45%, rgba(124,92,255,.35)), 1px rgba(255,255,255,.35) border) partly behind it; h1 "Explore your Facebook archive"; body "Choose the folder or ZIP file you downloaded from Facebook. Everything stays on this PC, and your original files are never changed."; buttons primary "Choose folder", glass "Choose ZIP file"; caption "Your archive is read in place. Nothing is uploaded."; "Recent backups" list below if any. State B (backup open, not imported): hero + banner "Your backup is open but not imported yet. Import it to browse and search." + primary "Import everything". State C (imported dashboard), grid with 20px gaps:
 Row 1 (grid 1fr + 340px): Hero glass-2 card (padding 32, min-height 236, overflow hidden): glass pill "Backup from 12 Mar 2024", display title "{Account}'s archive" with --grad-hero-text, body-lg --text-2 "48,210 records imported and searchable, all on this PC." (use real counts), buttons primary "Continue import" (or "Import everything") + glass "Search archive"; decor: a 190px glass sphere at right 56px/top 26px and an 84px amber sphere (radial-gradient(circle at 30% 25%, rgba(255,255,255,.6), rgba(255,181,71,.35) 60%)) at right 30px/bottom 24px. Import status glass-2 card (padding 24): h3, progress ring 132px, caption "8,412 of 9,780 files processed", two badges (success "8,390 done", warning "22 to review").
 Row 2: four stat cards (Messages violet tile, Media cyan tile, People magenta tile, Posts amber tile), each a button to its screen.
 Row 3 (grid 2fr + 1fr): "Recent media" glass-2 card (h3, "See all" link in --text-link, five 1:1 tiles radius 18, gap 12) and "Ask your archive" glass-2 card (icon tile violet-cyan with sparkle, h3, body --text-2 "Get answers from your own messages and photos. The model runs on this PC.", primary "Turn on"; when on: input pill "Ask anything about your archive" + Open button).
 Row 4 (below, if height allows): "Your backups" glass-2 card, table Account | Backup date | Records | Status | action.
K2 Messages (four floating panels, 20px gaps; compact rail 84 | list 340 | thread flex | inspector 300):
 List pane glass-2 padding 20: h2 "Messages", caption "212 conversations", search pill "Search conversations", conversation items (72), pagination pill at the bottom.
 Thread pane glass-2: header (padding 18 24, divider below): avatar 44, name h3, caption "1,284 messages, 2016 to 2024", end: 44 circle glass buttons Find (Ctrl+F opens a 280 pill with Previous/Next and "3 of 14") and Toggle details. Body padding 24, gap 10: day divider pills, bubbles, attachments (images 280x176 radius 18, click opens lightbox; video with play badge; audio with native control 260 wide; other files as chips). Footer: pagination pill row (Older, "Messages 1 to 50 of 1,284", Newer). Empty: "Select a conversation".
 Inspector glass-2 padding 24: "Details" h3; People (avatar 36 rows); Shared media (3-column grid, tiles radius 16, "See all" link); Source (glass-pill with mono path 12/18 + 36px copy button; toast "Path copied").
 Loading: skeleton rows/bubbles. Error: "Couldn't load this conversation" + "Try again".
K3 Media: toolbar glass-2 pill row (Library/Albums tabs, segmented All/Photos/Videos/Audio/Stickers, search pill 280, size slider with 3 stops 120/160/200); grid repeat(auto-fill, minmax(var(--tile), 1fr)) gap 12, tiles per spec, 100 per page, pagination pill; Albums grid minmax(220px,1fr) gap 16, album card glass-1 (cover 4:3 radius 20, name, caption "{n} items"); empty "No media yet" / "Import Photos and videos to see them here." + primary "Import photos and videos". Lightbox per I.
K4 Search: big search pill 56 tall (body-lg) + scope chips; tabs "Everything", "Similar meaning", "Pictures", "Ask". Everything: grouped results in glass-1 rows (72 tall: icon tile 36, title with highlights, 2-line snippet --text-2, caption "{Section} - {date}", ghost "Open"). Opt-in cards for AI tabs (glass-2, max 520, sparkle tile, h3 "Turn on {Similar-meaning search | Picture search | Ask your archive}", body "This downloads a model of about {size from docs/LOCAL-AI.md or code} to this PC the first time. Nothing is sent anywhere.", primary "Turn on", ghost "What this does" modal). Pictures: tile grid with 2-line captions. Ask: chat layout; user bubble sent style; assistant answer in a glass-1 card with numbered citation chips opening sources; caption "Answers use only your archive on this PC."; composer pill at the bottom (Enter sends, Shift+Enter newline), "Stop" glass button while generating.
K5 People: segmented control (Everyone, Friends, Received, Sent, Rejected, Removed with counts) + search pill; rows 64 in glass-1 (avatar 40, name body-strong, status badge, added date); inspector 300 on select (avatar 64, name h3, badge, "Messages with {name}" button when available); pagination pill.
K6 Activity: tabs (Posts, Comments, Reactions, Other activity with counts) + search pill; each entry a glass-1 card (caption date + type badge, body-lg clamped to 4 lines with "Show more", optional 120px thumbnail strip, source caption); pagination pill.
K7 Files: toolbar (breadcrumbs, filter select, kind select, search pill 240, inspector toggle); tree 280 | list | inspector 300; rows 44 with name, type, size (end-aligned tabular), status badge (Imported success, Needs review warning, Not supported neutral, Failed danger); inspector shows preview, metadata, plain-language import status, expandable "Original data" (mono, max-height 320, copy button).
K8 Sections (Groups, Events, Marketplace, Saved items, Other records): list 380 (search pill, rows 64) | detail glass-2 card (h2, metadata rows, body, thumbs, "Original data" expandable). Other records has vertical key tabs with counts. Empty: "No {groups|events|listings|saved items} found" / "This backup doesn't include any, or they haven't been imported yet." + button "Go to Imports".
K9 Imports: header with h2 and the action (primary "Import everything" -> glass "Pause" while running -> primary "Resume" when paused). Overall glass-2 card with ring or linear progress and current file (mono, truncated). Sections table (Friends, Messages, Posts, Comments, Likes and reactions, Photos and videos, Events, Marketplace, Saved items) with status badge, files, records, ghost "Import" (disabled during a run with tooltip "Wait for the current import"). "Needs attention" card with tabs Needs review / Not supported. Not supported: "Saved, but the app can't read this format yet. Find it in Files." Failed: "Couldn't read this file. Try again, or check diagnostics." with ghost "Retry". Collapsible "Diagnostics" (integrity lines with icons, "Copy report").
K10 Compare: two selects "Older backup" / "Newer backup" (same account), primary "Compare"; results: three stat cards (Added, Removed, Changed), tabs, table, glass buttons "Export CSV" / "Export JSON" (toast "Saved to {path}"). Empty: "Compare two backups" / "Pick two backups from the same account to see what changed."
K11 Backups: per-account glass-2 cards with a snapshot table (Backup date, Source folder or ZIP, Records, Status, "Open"), primary "Add a backup" menu (Choose folder, Choose ZIP file), account-name modal "Whose archive is this?" exactly where today's flow asks for it.
K12 Settings: left list 220 (Appearance, Search and AI, Local database, Privacy, About) + content max-width 720 in glass-2 cards. Appearance: Theme (segmented System/Light/Dark), Transparency (On/Reduce), Animated background (switch), Text size (100/110/125%), Direction (Auto/Left to right/Right to left), Sidebar (switch "Always collapse"). Search and AI: row per feature (switch, status badge Off/Downloading/Ready/Needs attention, caption). Local database: "Export database"; "Restore database" (danger glass; modal "Replace your local database?" body "A recovery copy is saved first. The app will restart." buttons Cancel/Restore). Privacy: static card ("Your original files are never changed.", "Nothing is sent over the internet.", "Search can show sensitive text from your archive. Protect your Windows account."). About: version (from package.json), licenses for lucide, Plus Jakarta Sans, Noto Sans Arabic.

L. MICROCOPY
Sentence case; verb-first buttons of 1 to 3 words; no "please", "successfully", "!" or "Error:" in system copy; errors say what happened, then what to do; contractions; locale-formatted counts; dates "12 Mar 2024" in lists, "Tuesday, 12 March 2024" in dividers; 24h times unless the OS locale uses 12h. All strings live in ui/strings.en.ts.

M. ACCESSIBILITY AND RTL
Landmarks nav/main/aside, one h1 per screen (the top bar title), skip link, roving tabindex in lists/trees/tabs/menus, aria-live polite announcements of import progress at 10% steps, assertive for errors, aria-rowcount/rowindex on big lists, works at 200% zoom and 125% text size at 1024px without clipping, forced-colors support (borders CanvasText, focus Highlight, solid fallback). Use CSS logical properties only; Direction setting applies dir on <html>; Auto keeps chrome LTR and dir="auto" on every user-content block; mirror chevrons, pane order, progress direction and bubbles; do not mirror media icons, numbers or mono paths (wrap in <bdi dir="ltr">); Intl formatting per active locale.


## Renderer copy catalog

The 12 primary archive workspaces consume interface copy from `src/renderer/src/ui/strings.en.ts`, organized by workspace namespace. Shared count and grammar formatters are centralized there as well. This catalog is only for stable application-interface text: message bodies, participant names, imported archive titles/descriptions, source paths and other user-provided archive content remain in their data model fields and must never be copied into static strings.


## Accessible Dialog and Drawer overlays

The shared `Dialog` primitive renders a labelled `role="dialog"` with `aria-modal="true"`. When opened it moves focus to an explicit autofocus target or the first available control, traps Tab/Shift+Tab within the surface, closes on Escape or backdrop interaction, locks background body scrolling, and restores focus to the opener when closed. The dialog itself receives programmatic focus when no interactive child exists.

`Drawer` composes the same dialog behavior with an inline-end glass surface, a labelled heading and a dedicated close action. Both overlays are viewport-bounded and scroll internally. The command palette, keyboard-shortcuts overlay and Media lightbox now use Dialog; at compact widths the Messages Details pane uses Drawer, while the existing desktop inspector remains in its inline panel position. The development-only `#/kit` route demonstrates both states. These migrations preserve existing route, data, IPC and archive-access behavior.


## Import progress and large result sets

Import progress uses one polite, atomic status announcement for each section start, each crossed 25% milestone (25/50/75/100), and the final section summary. It deliberately does not announce every file-level event. The visible progress bar remains labelled; the progress panel and integrity diagnostics region expose `aria-busy` while work is active.

Large Files, Media, Conversations, Activity, People and preserved archive-record collections are exposed as named regions. Their loading state is exposed through `aria-busy`, and an off-screen polite status reports the result count. Pagination is a navigation landmark; its visible range uses a polite live status when the current page changes. Dynamic archive content remains in its existing data fields and is not copied into the screen-copy catalog.

Automated regression assertions verify the announcement contracts and accessible region wiring. Manual keyboard-only and screen-reader testing with real directory/ZIP archives, large result counts, Arabic/RTL content and the target Windows display environment remains an acceptance requirement.
