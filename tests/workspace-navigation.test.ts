import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('archive controller and native boundary remain intact during renderer erasure', () => {
  const root = process.cwd();
  const app = readFileSync(join(root, 'src/renderer/src/App.tsx'), 'utf8');
  const api = readFileSync(join(root, 'src/shared/desktop-api.ts'), 'utf8');
  const main = readFileSync(join(root, 'src/main/index.ts'), 'utf8');
  const preload = readFileSync(join(root, 'src/preload/index.ts'), 'utf8');
  const zipArchive = readFileSync(join(root, 'src/main/import/discovery/zip-archive.ts'), 'utf8');
  const archiveReader = readFileSync(join(root, 'src/main/import/discovery/read-archive-file.ts'), 'utf8');

  it('preserves folder/ZIP selection, inspection and saved snapshot switching', () => {
    expect(app).toContain('window.desktopApi.selectBackupDirectory(accountName)');
    expect(app).toContain('window.desktopApi.inspectSelectedBackup()');
    expect(app).toContain('window.desktopApi.openSavedSnapshot(snapshotId)');
    expect(app).toContain('setSelectedFolder(selection.folderName)');
    expect(app).toContain('function chooseFolder()');
    expect(app).toContain('function openSavedBackup(');
    expect(zipArchive).toContain('file contents are not decompressed during inventory.');
    expect(archiveReader).toContain('openZipEntryReadStream');
    expect(archiveReader).toContain("extname(archiveRoot).toLocaleLowerCase() === '.zip'");
    expect(app).toContain('model.chooseFolder()');
    expect(app).toContain('model.openSavedBackup');
  });

  it('keeps every supported importer and pause/resume controller method', () => {
    for (const name of [
      'importAllSupportedData', 'importFriends', 'importMessages', 'importPosts',
      'importComments', 'importReactions', 'importPhotosAndVideos', 'importEvents',
      'importMarketplace', 'importSavedItems', 'toggleImportPause'
    ]) expect(app).toContain('function ' + name + '(');
    expect(api).toContain('importAllSupportedData');
    expect(api).toContain('importMessagesForSelectedBackup');
    expect(api).toContain('pauseImport');
    expect(api).toContain('resumeImport');
  });

  it('preserves conversation directory, paging, scoped search and streamed attachments', () => {
    expect(api).toContain('listMessagesForSelectedBackup');
    expect(api).toContain('getMessagesForSelectedConversation');
    expect(api).toContain('listMessageMediaForSelectedBackup');
    expect(api).toContain('listMediaForSelectedBackup');
    expect(app).toContain('window.desktopApi.listMessagesForSelectedBackup(page, query)');
    expect(app).toContain('window.desktopApi.getMessagesForSelectedConversation(sourceFileId, page, searchQuery, anchorRecordId)');
    expect(app).toContain('window.desktopApi.listMessageMediaForSelectedBackup(page, filter, boundedQuery)');
    expect(app).toContain('function openConversation(conversation: MessageConversationSummary)');
    expect(app).toContain("setConversationSearch('')");
    expect(app).toContain("void loadConversation(conversation.sourceFileId, 1, '')");
    expect(app).toContain('function runConversationSearch()');
    expect(app).toContain('function openMedia(');
  });

  it('preserves media albums, local media preview and file inventory APIs', () => {
    expect(api).toContain('listPhotoAlbumsForSelectedBackup');
    expect(api).toContain('getPhotoAlbumDetailForSelectedBackup');
    expect(api).toContain('getMessageMediaPreview');
    expect(api).toContain('listArchiveFilesForSelectedBackup');
    expect(app).toContain('function loadPhotoAlbums(');
    expect(app).toContain('function loadPhotoAlbumDetail(');
    expect(app).toContain('function loadArchiveFiles(');
    expect(app).toContain('function openMedia(');
    expect(app).toContain('getArchiveMediaUrl');
  });

  it('keeps global search modes, source navigation and local AI settings wired', () => {
    expect(api).toContain('searchRecordsForSelectedBackup');
    expect(api).toContain('askArchiveAssistant');
    expect(api).toContain('getSemanticSearchStatus');
    expect(api).toContain('getVisualSearchStatus');
    expect(app).toContain('window.desktopApi.searchRecordsForSelectedBackup');
    expect(app).toContain('window.desktopApi.askArchiveAssistant(');
    expect(app).toContain('window.desktopApi.getSemanticSearchStatus()');
    expect(app).toContain('window.desktopApi.getVisualSearchStatus()');
    expect(app).toContain('window.desktopApi.openExternalUrl(url)');
    expect(app).toContain('function updateSemanticSearchSetting(');
    expect(app).toContain('function updateVisualSearchSetting(');
    expect(app).toContain('function updateAiAssistantSetting(');
  });

  it('preserves backup comparison, result export, local database recovery and diagnostics', () => {
    expect(api).toContain('compareArchiveSnapshots');
    expect(api).toContain('exportArchiveComparisonChanges');
    expect(api).toContain('exportSearchResultsForSelectedBackup');
    expect(api).toContain('exportLocalDatabaseBackup');
    expect(api).toContain('restoreLocalDatabaseBackup');
    expect(api).toContain('exportDiagnosticSample');
    expect(app).toContain('function compareBackups(');
    expect(app).toContain('function exportComparisonChanges(');
    expect(app).toContain('function exportArchiveSearch(');
    expect(app).toContain('function exportLocalDatabaseBackup(');
    expect(app).toContain('function restoreLocalDatabaseBackup(');
    expect(app).toContain('function exportDiagnosticSample(');
  });

  it('keeps Events, Marketplace, Saved items, Groups and Other records loaders', () => {
    for (const name of [
      'loadFallbackArchiveRecords', 'loadEvents', 'loadMarketplace', 'loadSavedItems',
      'loadFriendsDirectory', 'loadPostActivity', 'loadCommentActivity',
      'loadReactionActivity', 'loadOtherActivity'
    ]) expect(app).toContain('function ' + name + '(');
    expect(api).toContain('listFallbackArchiveRecordsForSelectedBackup');
    expect(api).toContain('listEventsForSelectedBackup');
    expect(api).toContain('listMarketplaceForSelectedBackup');
    expect(api).toContain('listSavedItemsForSelectedBackup');
    expect(api).toContain('listFriendsDirectoryForSelectedBackup');
    expect(api).toContain('listPostsForSelectedBackup');
    expect(api).toContain('listCommentsForSelectedBackup');
    expect(api).toContain('listReactionsForSelectedBackup');
    expect(api).toContain('listOtherActivityForSelectedBackup');
  });

  it('keeps Electron sandboxing, preload allowlist and the safe navigation policy', () => {
    expect(main).toContain('contextIsolation: true');
    expect(main).toContain('nodeIntegration: false');
    expect(main).toContain('sandbox: true');
    expect(main).toContain('registerIpcHandlers(database, databasePath');
    expect(main).toContain('isAllowedRendererNavigation');
    expect(preload).toContain('contextBridge.exposeInMainWorld');
    expect(preload).toContain('onImportProgress');
    expect(api).toContain('onImportProgress');
  });

  it('retains the controller behind a temporary semantic renderer root while presentation files are removed', () => {
    expect(app).not.toContain('ArchiveWorkspace');
    expect(app).toContain('data-renderer-phase="1"');
    expect(app).toContain('model.chooseFolder()');
    expect(existsSync(join(root, 'src/renderer/src/workspace/ArchiveWorkspace.tsx'))).toBe(false);
    expect(existsSync(join(root, 'src/renderer/src/workspace.css'))).toBe(false);
  });
});
