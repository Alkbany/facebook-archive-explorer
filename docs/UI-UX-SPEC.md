# Aurora Glass UI/UX specification

Status: Phase 0 baseline and feature inventory. The full interface replacement is tracked on `redesign/aurora-glass`; the importer, parsers, database, preload contract and local model execution are out of scope.

## Phase 0 baseline

- Product version: 0.2.4.
- Base commit: `cfb2ec8958bcf0db475b47dfaf5f9d405143751b`.
- The latest code-bearing ancestor, `414830e8cd6eeabdd318541e48c4489a1defa6e1`, passed the Windows CI and installer workflows on 7 December 2026.
- CI run `47769988383`: TypeScript passed; 78 test files passed; 490 tests passed and 3 were skipped; Electron build and five existing desktop preview captures completed.
- Windows installer run `47769988425`: TypeScript and tests passed; PowerShell validation, NSIS packaging, packaged-output verification, and install/launch/uninstall smoke test passed. The installer is unsigned because no Authenticode certificate is configured.
- The current branch head after that code-bearing commit only adds documentation (`cfb2ec8`); the above is the last fully verified code baseline, not a fresh run against every documentation-only commit.
- Local `npm install`, `npm run typecheck`, `npm test`, and `npm run build` have not been run in this remote editing session. Hosted Windows CI is the authoritative verification gate after each pushed phase.

## Feature map

The renderer controller is currently concentrated in `src/renderer/src/App.tsx` (2,053 lines, React state plus IPC orchestration). The current presentation uses `ArchiveWorkspace.tsx` and `workspace.css`. The following map was made from the controller's state, functions, preload contract, and existing workspaces.

| Product capability | New destination | Existing controller path(s) |
|---|---|---|
| Choose folder / ZIP; inspect source | Home / Backups | `chooseFolder`, `selectBackupDirectory`, `inspectSelectedBackup` |
| Saved accounts and snapshots | Backups | `savedBackups`, `openSavedBackup`, `listArchiveSnapshots` |
| Import all; import one section; pause/resume | Imports | `importAllSupportedData`, `importFriends`, `importMessages`, `importPosts`, `importComments`, `importReactions`, `importPhotosAndVideos`, `importEvents`, `importMarketplace`, `importSavedItems`, `toggleImportPause` |
| Import progress, coverage, issues | Home / Imports | `importProgress`, `importCoverage`, `importIssueReport`, `refreshImportCoverage`, `refreshImportIssues` |
| Diagnostics and diagnostic sample | Imports / Settings | `exportDiagnosticSample`, `diagnosticSampleStatus` |
| Database integrity, export and restore | Settings | `exportLocalDatabaseBackup`, `restoreLocalDatabaseBackup`, database backup state |
| Snapshot comparison and CSV/JSON export | Compare | `compareBackups`, `loadComparisonChanges`, `exportComparisonChanges` |
| Exact and fuzzy global search | Search | `runArchiveSearch`, `searchQuery`, `searchMode`, `searchSection`, date-range state, `exportArchiveSearch` |
| Semantic and visual search | Search / Settings | `updateSemanticSearchSetting`, `retrySemanticIndexing`, `updateVisualSearchSetting`, `retryVisualSearchIndexing` |
| Local AI assistant | Search / Home / Settings | `askArchiveAssistant`, `updateAiAssistantSetting`, `retryAiAssistantModel`, `openAssistantSource` |
| Conversation directory, timeline, scoped search, attachment pages | Messages | `loadConversationDirectory`, `applyConversationFilter`, `openConversation`, `loadConversation`, `runConversationSearch`, `clearConversationSearch`, `loadMessageAttachments`, `openArchiveMessage` |
| Unified media library, albums, previews and playback | Media | `loadMediaGallery`, `refreshMediaGallery`, `loadPhotoAlbums`, `openPhotoAlbum`, `loadPhotoAlbumDetail`, `openMedia` |
| Friends and relationship states | People | `loadFriendsDirectory`, `friendTypeFilter`, `friendQuery` |
| Posts, comments, reactions and other activity | Activity | `loadPostActivity`, `loadCommentActivity`, `loadReactionActivity`, `loadOtherActivity` and corresponding filter functions |
| Archive file inventory, source path and status | Files | `loadArchiveFiles`, `selectedArchiveFile`, `archiveFileStatus`, `archiveFileSection` |
| Groups, events, marketplace, saved items and fallback records | Sections | `groupsFallbackSection`, `loadEvents`, `loadMarketplace`, `loadSavedItems`, `loadFallbackArchiveRecords` |
| Global navigation and source-to-screen routing | Shell / Search / Messages | `activeNavigation`, `navigateToSection`, `openArchiveSearchResult`, `returnToSearchResults` |

### Reachability commitments

Every capability in the table remains reachable from the new navigation. A screen may show an empty state or an explicitly disabled action when the active backup does not contain the required data. The redesign must not create new IPC methods or infer unsupported Facebook record shapes. The original archive remains read-only; media remains streamed from the original folder or ZIP; no export content is sent to a network service.

## Design specification — recorded source and implementation values

The authoritative visual direction is the owner-provided “Aurora Glass” design spec accompanying this file. Its values are to be treated as requirements, not suggestions. The implementation is organized around these groups:

- Concept: frosted floating panels over an aurora field; one violet-to-magenta action accent, sparse cyan/amber/green semantics; legibility before effects.
- Night base `#0A0620`; Day base `#F4F1FF`. Four decorative orbs, the exact gradients, positions, sizes and opacities are defined in the source brief.
- Glass surfaces: glass-1, glass-2, glass-3 and glass-pill recipes; solid fallbacks for transparency reduction, reduced transparency media preference and forced-colors mode.
- Type: bundled Plus Jakarta Sans Variable and Noto Sans Arabic Variable; 16px root with 100/110/125% size scaling; minimum 12px; Arabic line-height and RTL rules.
- Layout: 272px floating sidebar (84px compact rail), 68px top bar, 20px panel gaps/margins, 1024×640 minimum window; messages list/thread/inspector sizing from the source brief.
- Performance: maximum six backdrop-filter surfaces at once; no blur on list rows, message bubbles, tiles, table rows, badges or chips; scrollers inside contained glass panes.
- Accessibility: keyboard-first controls, focus visibility, roving tab stops, live progress/error announcements, forced-colors solid fallback, logical CSS properties and proper bidirectional text handling.
- Navigation keys remain backward-compatible: overview, conversations, photos, friends, activity, search, files, groups, events, marketplace, saved-items and other; imports, compare, backups and settings are added.

### Values selected where the source brief is silent

- First-run theme preference is `system`, resolved to Night or Day from the OS preference before first paint. Glass is on by default; text size is 100%; direction is Auto; animated background is on unless reduced motion is requested; the sidebar is expanded unless the compact breakpoint or user preference collapses it.
- The account greeting uses the selected account label when available; no account name is fabricated in normal mode.
- The UI kit route is `#/kit` and is development-only. Preview/screenshot data must be synthetic and labeled as sample data.
- Search palette recent queries exist only in current process memory and are not persisted.
- At widths below the spec's compact breakpoint, the app retains the 1024px native minimum width and uses the compact navigation rail; Messages and Media use drawers rather than squeezing a fourth visible pane.
- Screen titles use the singular phrase “Other records” in the navigation label while retaining the legacy `other` route key.
- Any controller capability that cannot be represented faithfully will be listed under “Spec items skipped”; no synthetic success path or placeholder IPC will be added.

## Controller safety boundary

Do not change parsers, import pipeline, SQLite schema/migrations, IPC handlers, preload, safe external URL validation or local model execution as part of this redesign. Keep all archive-origin URLs inert until the user explicitly activates a validated external-link action.
