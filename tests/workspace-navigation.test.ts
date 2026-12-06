import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('preserved archive logic behind the new renderer', () => {
  const root = process.cwd();
  const app = readFileSync(join(root, 'src/renderer/src/App.tsx'), 'utf8');
  const desktop = readFileSync(join(root, 'src/renderer/src/desktop/ArchiveDesktop.tsx'), 'utf8');
  const api = readFileSync(join(root, 'src/shared/desktop-api.ts'), 'utf8');
  const main = readFileSync(join(root, 'src/main/index.ts'), 'utf8');
  const entry = readFileSync(join(root, 'src/renderer/src/main.tsx'), 'utf8');

  it('keeps archive selection, inspection and snapshot switching in the controller', () => {
    expect(app).toContain('window.desktopApi.selectBackupDirectory(accountName)');
    expect(app).toContain('window.desktopApi.inspectSelectedBackup()');
    expect(app).toContain('window.desktopApi.openSavedSnapshot(snapshotId)');
    expect(app).toContain('setSelectedFolder(selection.folderName)');
    expect(app).toContain('ZIP archives are read in place; original files are not modified.');
    expect(desktop).toContain('m.chooseFolder()');
    expect(desktop).toContain('m.openSavedBackup(backup.id)');
  });

  it('preserves the full importer set and exposes individual section imports', () => {
    for (const functionName of [
      'importAllSupportedData',
      'importFriends',
      'importMessages',
      'importPosts',
      'importComments',
      'importReactions',
      'importPhotosAndVideos',
      'importEvents',
      'importMarketplace',
      'importSavedItems'
    ]) expect(app).toContain('function ' + functionName + '(');
    expect(api).toContain('importAllSupportedData');
    expect(api).toContain('importMessagesForSelectedBackup');
    expect(desktop).toContain("['Friends', 'importFriends', 'isImportingFriends']");
    expect(desktop).toContain("['Messages', 'importMessages', 'isImportingMessages']");
    expect(desktop).toContain("['Photos & Videos', 'importPhotosAndVideos', 'isImportingPhotos']");
    expect(desktop).toContain('m.importAllSupportedData()');
  });

  it('preserves conversation browsing, attachment paging, and media streaming', () => {
    expect(api).toContain('listMessagesForSelectedBackup');
    expect(api).toContain('getMessagesForSelectedConversation');
    expect(api).toContain('listMessageMediaForSelectedBackup');
    expect(api).toContain('listMediaForSelectedBackup');
    expect(app).toContain('window.desktopApi.listMessagesForSelectedBackup(page, query)');
    expect(app).toContain('window.desktopApi.getMessagesForSelectedConversation(sourceFileId, page, searchQuery, anchorRecordId)');
    expect(app).toContain('window.desktopApi.listMessageMediaForSelectedBackup(page, filter, boundedQuery)');
    expect(desktop).toContain("m.loadConversationDirectory(1, '')");
    expect(desktop).toContain("m.loadConversation(selectedConversation.sourceFileId, 1, '')");
    expect(desktop).toContain("m.loadMessageAttachments(1,filter,'')");
    expect(desktop).toContain('getArchiveMediaUrl(media.id)');
  });

  it('preserves exact, fuzzy, semantic, visual search and source navigation', () => {
    expect(api).toContain('searchRecordsForSelectedBackup');
    expect(api).toContain('askArchiveAssistant');
    expect(api).toContain('openExternalUrl');
    expect(app).toContain('window.desktopApi.searchRecordsForSelectedBackup');
    expect(app).toContain('window.desktopApi.askArchiveAssistant(');
    expect(app).toContain('window.desktopApi.getSemanticSearchStatus()');
    expect(app).toContain('window.desktopApi.getVisualSearchStatus()');
    expect(app).toContain('window.desktopApi.openExternalUrl(url)');
    expect(desktop).toContain('m.runArchiveSearch()');
    expect(desktop).toContain('m.askArchiveAssistant()');
    expect(desktop).toContain('m.openArchiveSearchResult(result)');
    expect(desktop).toContain('m.returnToSearchResults');
    expect(desktop).toContain('m.exportArchiveSearch()');
  });

  it('preserves backup comparison and local database safety tools', () => {
    expect(api).toContain('compareArchiveSnapshots');
    expect(api).toContain('exportArchiveComparisonChanges');
    expect(api).toContain('exportLocalDatabaseBackup');
    expect(api).toContain('restoreLocalDatabaseBackup');
    expect(app).toContain('window.desktopApi.compareArchiveSnapshots(');
    expect(app).toContain('window.desktopApi.exportArchiveComparisonChanges(');
    expect(app).toContain('window.desktopApi.exportLocalDatabaseBackup()');
    expect(app).toContain('window.desktopApi.restoreLocalDatabaseBackup()');
    expect(desktop).toContain('m.compareBackups()');
    expect(desktop).toContain('m.exportComparisonChanges()');
    expect(desktop).toContain('m.exportLocalDatabaseBackup()');
    expect(desktop).toContain('m.restoreLocalDatabaseBackup()');
  });

  it('keeps Electron isolation, preload checks, navigation policy and renderer recovery', () => {
    expect(main).toContain('contextIsolation: true');
    expect(main).toContain('nodeIntegration: false');
    expect(main).toContain('sandbox: true');
    expect(main).toContain('registerIpcHandlers(database, databasePath');
    expect(main).toContain('isAllowedRendererNavigation');
    expect(main).toContain("typeof window.desktopApi.onImportProgress === 'function'");
    expect(entry).toContain('class RendererErrorBoundary extends React.Component');
    expect(entry).toContain('The archive view could not be displayed');
  });

  it('removes the previous renderer-specific CSS and shell component files', () => {
    for (const path of [
      'src/renderer/src/styles.css',
      'src/renderer/src/theme.css',
      'src/renderer/src/components/AppFrame.tsx',
      'src/renderer/src/components/WorkspaceHeading.tsx',
      'src/renderer/src/components/WorkspaceSurface.tsx',
      'src/renderer/src/components/WorkspaceTopbar.tsx'
    ]) expect(existsSync(join(root, path))).toBe(false);
    expect(app).not.toContain('AppFrame');
    expect(app).not.toContain('WorkspaceSurface');
    expect(app).toContain("import { ArchiveDesktop } from './desktop/ArchiveDesktop';");
  });
});
