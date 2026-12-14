import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

describe('Aurora Glass archive feature reachability',()=>{
 const root=process.cwd();
 const controller=readFileSync(join(root,'src/renderer/src/state/useArchive.ts'),'utf8');
 const app=readFileSync(join(root,'src/renderer/src/App.tsx'),'utf8');
 const primitives=readFileSync(join(root,'src/renderer/src/ui/components/Primitives.tsx'),'utf8');
 const stringCatalog=readFileSync(join(root,'src/renderer/src/ui/strings.en.ts'),'utf8');
 const shell=readFileSync(join(root,'src/renderer/src/ui/shell/ArchiveShell.tsx'),'utf8');
 const screenPaths=[
  'Home/HomeScreen.tsx','Messages/MessagesScreen.tsx','Media/MediaScreen.tsx',
  'People/PeopleScreen.tsx','Activity/ActivityScreen.tsx','Search/SearchScreen.tsx',
  'Files/FilesScreen.tsx','Sections/SectionsScreen.tsx','Imports/ImportsScreen.tsx',
  'Compare/CompareScreen.tsx','Backups/BackupsScreen.tsx','Settings/SettingsScreen.tsx',
  'ScreenRouter.tsx'
 ];
 const screens=screenPaths.map(path=>readFileSync(join(root,'src/renderer/src/screens',path),'utf8')).join('\n');
 const api=readFileSync(join(root,'src/shared/desktop-api.ts'),'utf8');
 const main=readFileSync(join(root,'src/main/index.ts'),'utf8');
 const zip=readFileSync(join(root,'src/main/import/discovery/zip-archive.ts'),'utf8');
 const reader=readFileSync(join(root,'src/main/import/discovery/read-archive-file.ts'),'utf8');

 it('keeps media gallery and album state inside its feature-domain hook',()=>{
  const mediaHook=readFileSync(join(root,'src/renderer/src/state/useArchiveMedia.ts'),'utf8');
  expect(controller).toContain('useArchiveMedia(setError)');
  expect(controller).not.toContain('const [mediaGallery, setMediaGallery]');
  expect(controller).not.toContain('async function loadMediaGallery(');
  expect(mediaHook).toContain('window.desktopApi.listMediaForSelectedBackup');
  expect(mediaHook).toContain('window.desktopApi.listPhotoAlbumsForSelectedBackup');
  expect(mediaHook).toContain('window.desktopApi.getPhotoAlbumDetailForSelectedBackup');
  expect(mediaHook).toContain('getArchiveMediaUrl(album.coverAssetId as number)');
  expect(mediaHook).toContain('Preview unavailable. The file type is not supported.');
 });

 it('owns Posts, Comments, Reactions and Other Activity state in one feature hook',()=>{
  const activityHook=readFileSync(join(root,'src/renderer/src/state/useArchiveActivity.ts'),'utf8');
  expect(controller).toContain('useArchiveActivity(setError)');
  expect(controller).not.toContain('const [postRecords, setPostRecords]');
  expect(controller).not.toContain('async function loadPostActivity(');
  expect(controller).not.toContain('const postsRequestGate');
  for(const method of ['listPostsForSelectedBackup','listCommentsForSelectedBackup','listReactionsForSelectedBackup','listOtherActivityForSelectedBackup'])expect(activityHook).toContain(method);
  expect(activityHook).toContain('postsRequestGate.current.invalidate()');
  expect(activityHook).toContain('otherActivityRequestGate.current.invalidate()');
  expect(activityHook).toContain('function resetActivity()');
 });

 it('resets activity request gates, filters and date ranges when switching backups',()=>{
  const activityHook=readFileSync(join(root,'src/renderer/src/state/useArchiveActivity.ts'),'utf8');
  expect(activityHook).toContain("setPostDateFrom('')");
  expect(activityHook).toContain("setCommentDateTo('')");
  expect(activityHook).toContain("setReactionDateFrom('')");
  expect(activityHook).toContain("setOtherActivityAppliedFilter('')");
  expect(controller).toContain('resetActivity();');
 });

 it('keeps backup folder and ZIP selection, inspection and snapshot switching wired',()=>{
  expect(controller).toContain('window.desktopApi.selectBackupDirectory(accountName)');
  expect(controller).toContain('window.desktopApi.inspectSelectedBackup()');
  expect(controller).toContain('window.desktopApi.openSavedSnapshot(snapshotId)');
  expect(controller).toContain('setSelectedFolder(selection.folderName)');
  expect(zip).toContain('file contents are not decompressed during inventory.');
  expect(reader).toContain('openZipEntryReadStream');
  expect(reader).toContain("extname(archiveRoot).toLocaleLowerCase() === '.zip'");
  expect(screens).toContain('backupState.chooseFolder()');
  expect(screens).toContain('backupState.openSavedBackup(item.id)');
 });

 it('keeps supported importers and exposes individual import actions',()=>{
  for(const name of ['importAllSupportedData','importFriends','importMessages','importPosts','importComments','importReactions','importPhotosAndVideos','importEvents','importMarketplace','importSavedItems'])expect(controller).toContain('function '+name+'(');
  expect(api).toContain('importAllSupportedData');
  expect(api).toContain('importMessagesForSelectedBackup');
  expect(screens).toContain('importState.importAllSupportedData()');
  expect(screens).toContain('copy.sections.friends');
  expect(screens).toContain('copy.sections.savedItems');
  for(const label of ['Friends','Messages','Posts','Comments','Likes and reactions','Photos and videos','Events','Marketplace','Saved items'])expect(stringCatalog).toContain(label);
  expect(screens).toContain('model.toggleImportPause()');
 });

 it('uses the live Home assistant prompt and the newly selected file status',()=>{
  const home=readFileSync(join(root,'src/renderer/src/screens/Home/HomeScreen.tsx'),'utf8');
  const filesScreen=readFileSync(join(root,'src/renderer/src/screens/Files/FilesScreen.tsx'),'utf8');
  expect(home).toContain('value={model.assistantQuestion}');
  expect(home).toContain('onClick={()=>void model.askArchiveAssistant()}');
  expect(home).not.toContain('model.setAssistantQuestion(ask)');
  expect(filesScreen).toContain('model.setArchiveFileStatus(status);load(1,status);');
 });

 it('shows accurate import issue counts and recent media selection on Home',()=>{
  expect(screens).toContain('counts.warning??0');
  expect(screens).toContain('counts.error??0');
  expect(screens).toContain('recentMedia.map(item=>');
  expect(screens).toContain("item.mediaKind!=='sticker'");
 });

 it('exposes all-source, chat, Facebook and legacy media path shortcuts',()=>{
  expect(screens).toContain('copy.allSources');
  expect(screens).toContain('copy.chats');
  expect(screens).toContain('copy.albumsAndPosts');
  expect(screens).toContain('copy.photosPath');
  expect(screens).toContain('copy.videosPath');
  expect(screens).toContain('media-source-filters');
  expect(stringCatalog).toContain('sourceNote:');
 });

 it('preserves conversation browsing, scoped search, paging and streamed media',()=>{
  expect(api).toContain('listMessagesForSelectedBackup');
  expect(api).toContain('getMessagesForSelectedConversation');
  expect(api).toContain('listMessageMediaForSelectedBackup');
  expect(api).toContain('listMediaForSelectedBackup');
  expect(controller).toContain('window.desktopApi.listMessagesForSelectedBackup(page, query)');
  expect(controller).toContain('window.desktopApi.getMessagesForSelectedConversation(sourceFileId, page, searchQuery, anchorRecordId)');
  expect(controller).toContain('window.desktopApi.listMessageMediaForSelectedBackup(page, filter, boundedQuery)');
  expect(controller).toContain('function openConversation(conversation: MessageConversationSummary)');
  expect(controller).toContain("setConversationSearch('')");
  expect(controller).toContain("void loadConversation(conversation.sourceFileId, 1, '')");
  expect(screens).toContain('model.openConversation(c)');
  expect(screens).toContain('model.runConversationSearch()');
  expect(screens).toContain('getArchiveMediaUrl(item.id)');
  expect(screens).toContain('media.previewUrl||getArchiveMediaUrl(media.id)');
  expect(screens).toContain('model.openMedia(item)');
 });

 it('keeps global exact, fuzzy, semantic and visual search plus assistant citations',()=>{
  expect(api).toContain('searchRecordsForSelectedBackup');
  expect(api).toContain('askArchiveAssistant');
  expect(api).toContain('openExternalUrl');
  expect(controller).toContain('window.desktopApi.searchRecordsForSelectedBackup');
  expect(controller).toContain('window.desktopApi.askArchiveAssistant(');
  expect(controller).toContain('window.desktopApi.getSemanticSearchStatus()');
  expect(controller).toContain('window.desktopApi.getVisualSearchStatus()');
  expect(controller).toContain('window.desktopApi.openExternalUrl(url)');
  expect(screens).toContain('model.runArchiveSearch(1, { mode })');
  expect(screens).toContain('model.searchDateFrom');
  expect(screens).toContain('model.searchDateTo');
  expect(screens).toContain('model.updateSemanticSearchSetting(true)');
  expect(screens).toContain('model.updateVisualSearchSetting(true)');
  expect(screens).toContain('model.askArchiveAssistant()');
  expect(screens).toContain('model.openArchiveSearchResult(result)');
  expect(screens).toContain('model.openAssistantSource(citation)');
 });

 it('keeps snapshot comparison, source file inventory and local database safety actions reachable',()=>{
  expect(api).toContain('compareArchiveSnapshots');
  expect(api).toContain('exportArchiveComparisonChanges');
  expect(api).toContain('exportLocalDatabaseBackup');
  expect(api).toContain('restoreLocalDatabaseBackup');
  expect(screens).toContain('model.compareBackups()');
  expect(screens).toContain('model.exportComparisonChanges()');
  expect(screens).toContain('settingsState.exportLocalDatabaseBackup()');
  expect(screens).toContain('settingsState.restoreLocalDatabaseBackup()');
  expect(screens).toContain('filesState.loadArchiveFiles');
  expect(controller).toContain('window.desktopApi.exportLocalDatabaseBackup()');
  expect(controller).toContain('window.desktopApi.restoreLocalDatabaseBackup()');
 });

 it('announces import progress milestones and labels large result regions while busy',()=>{
  const imports=readFileSync(join(root,'src/renderer/src/screens/Imports/ImportsScreen.tsx'),'utf8');
  expect(imports).toContain('role="status" aria-live="polite" aria-atomic="true"');
  expect(imports).toContain('copy.progressStarted(section)');
  expect(imports).toContain('copy.progressMilestone(section,milestone');
  expect(imports).toContain('Math.floor(percent/25)*25');
  expect(imports).toContain("if(key===lastProgressAnnouncement.current)return;");
  expect(imports).toContain('lastProgressAnnouncement.current=key;');
  expect(imports).toContain('copy.progressCompleted(section');
  expect(imports).toContain('aria-busy={busy}');
  expect(screens).toContain('aria-busy={model.isLoadingArchiveFiles}');
  expect(screens).toContain('aria-busy={model.isLoadingMedia}');
  expect(screens).toContain('aria-busy={model.isLoadingPhotoAlbums}');
  const mediaHook=readFileSync(join(root,'src/renderer/src/state/useMedia.ts'),'utf8');
  expect(mediaHook).toContain('photoAlbumTotal:model.photoAlbumTotal');
  expect(screens).toContain('aria-busy={model.isLoadingConversations}');
  expect(screens).toContain('aria-busy={model.isLoadingConversation}');
  expect(screens).toContain('aria-busy={busy}');
  expect(screens).toContain('aria-busy={model.isLoadingFriends}');
  expect(screens).toContain('aria-busy={model.isLoadingFallbackRecords}');
  expect(screens).toContain('aria-busy={recordsLoading}');
  expect(primitives).toContain('<nav className="pagination" aria-label="Pagination">');
  expect(primitives).toContain('aria-live="polite" aria-atomic="true">{start.toLocaleString()}');
 });

 it('keeps Electron sandboxing, context bridge and validated external navigation',()=>{
  expect(main).toContain('contextIsolation: true');
  expect(main).toContain('nodeIntegration: false');
  expect(main).toContain('sandbox: true');
  expect(main).toContain('registerIpcHandlers(database, databasePath');
  expect(main).toContain('isAllowedRendererNavigation');
  expect(main).toContain("typeof window.desktopApi.onImportProgress === 'function'");
 });

 it('uses the replacement component tree instead of the removed renderer',()=>{
  expect(app).toContain("import { useArchive } from './state/useArchive';");
  expect(app).toContain("import { ArchiveShell } from './ui/shell/ArchiveShell';");
  expect(app).not.toContain('ArchiveWorkspace');
  expect(shell).toContain('className="aurora-app-shell"');
  expect(shell).toContain('archive:navigate');
  expect(existsSync(join(root,'src/renderer/src/workspace/ArchiveWorkspace.tsx'))).toBe(false);
  expect(existsSync(join(root,'src/renderer/src/workspace.css'))).toBe(false);
 });
});
