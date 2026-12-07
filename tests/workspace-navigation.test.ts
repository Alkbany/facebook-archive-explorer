import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('preserved archive logic behind the new workspace UI', () => {
  const root = process.cwd();
  const app = readFileSync(join(root, 'src/renderer/src/App.tsx'), 'utf8');
  const workspace = readFileSync(join(root, 'src/renderer/src/workspace/ArchiveWorkspace.tsx'), 'utf8');
  const api = readFileSync(join(root, 'src/shared/desktop-api.ts'), 'utf8');
  const main = readFileSync(join(root, 'src/main/index.ts'), 'utf8');
  const entry = readFileSync(join(root, 'src/renderer/src/main.tsx'), 'utf8');
  const zipArchive = readFileSync(join(root, 'src/main/import/discovery/zip-archive.ts'), 'utf8');
  const archiveReader = readFileSync(join(root, 'src/main/import/discovery/read-archive-file.ts'), 'utf8');

  it('keeps archive selection, inspection and snapshot switching in the controller', () => {
    expect(app).toContain('window.desktopApi.selectBackupDirectory(accountName)');
    expect(app).toContain('window.desktopApi.inspectSelectedBackup()');
    expect(app).toContain('window.desktopApi.openSavedSnapshot(snapshotId)');
    expect(app).toContain('setSelectedFolder(selection.folderName)');
    expect(zipArchive).toContain('file contents are not decompressed during inventory.');
    expect(archiveReader).toContain('openZipEntryReadStream');
    expect(archiveReader).toContain("extname(archiveRoot).toLocaleLowerCase() === '.zip'");
    expect(archiveReader).toContain('ZIP entries are streamed from');
    expect(workspace).toContain('m.chooseFolder()');
    expect(workspace).toContain('m.openSavedBackup(backup.id)');
  });

  it('preserves the full importer set and exposes individual section imports', () => {
    for (const functionName of [
      'importAllSupportedData', 'importFriends', 'importMessages', 'importPosts',
      'importComments', 'importReactions', 'importPhotosAndVideos', 'importEvents',
      'importMarketplace', 'importSavedItems'
    ]) expect(app).toContain('function ' + functionName + '(');
    expect(api).toContain('importAllSupportedData');
    expect(api).toContain('importMessagesForSelectedBackup');
    expect(workspace).toContain("['Friends', 'importFriends', 'isImportingFriends']");
    expect(workspace).toContain("['Messages', 'importMessages', 'isImportingMessages']");
    expect(workspace).toContain("['Photos & Videos', 'importPhotosAndVideos', 'isImportingPhotos']");
    expect(workspace).toContain('m.importAllSupportedData()');
  });

  it('preserves conversation browsing, attachment paging, and media streaming', () => {
    expect(api).toContain('listMessagesForSelectedBackup');
    expect(api).toContain('getMessagesForSelectedConversation');
    expect(api).toContain('listMessageMediaForSelectedBackup');
    expect(api).toContain('listMediaForSelectedBackup');
    expect(app).toContain('window.desktopApi.listMessagesForSelectedBackup(page, query)');
    expect(app).toContain('window.desktopApi.getMessagesForSelectedConversation(sourceFileId, page, searchQuery, anchorRecordId)');
    expect(app).toContain('window.desktopApi.listMessageMediaForSelectedBackup(page, filter, boundedQuery)');
    expect(workspace).toContain("m.loadConversationDirectory(1, '')");
    expect(app).toContain('function openConversation(conversation: MessageConversationSummary)');
    expect(app).toContain("setConversationSearch('')");
    expect(app).toContain("void loadConversation(conversation.sourceFileId, 1, '')");
    expect(workspace).toContain('m.openConversation(conversation)');
    expect(workspace).toContain('message-day-divider');
    expect(workspace).toContain('First message page');
    expect(workspace).toContain('Last message page');
    expect(workspace).toContain('m.loadMessageAttachments(1, filter,');
    expect(workspace).toContain('getArchiveMediaUrl(media.id)');
  });

  it('guides archive setup and keeps global and conversation search scopes distinct', () => {
    expect(workspace).toContain('archive-journey');
    expect(workspace).toContain('Build your library');
    expect(workspace).toContain('Search the entire archive');
    expect(workspace).toContain('Search within this conversation');
    expect(workspace).toContain('Ctrl K');
    expect(app).toContain('setConversationMessages([])');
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
    expect(workspace).toContain('m.runArchiveSearch()');
    expect(workspace).toContain('m.askArchiveAssistant()');
    expect(workspace).toContain('m.openArchiveSearchResult(result)');
    expect(workspace).toContain('m.returnToSearchResults');
    expect(workspace).toContain('m.exportArchiveSearch()');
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
    expect(workspace).toContain('m.compareBackups()');
    expect(workspace).toContain('m.exportComparisonChanges()');
    expect(workspace).toContain('m.exportLocalDatabaseBackup()');
    expect(workspace).toContain('m.restoreLocalDatabaseBackup()');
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

  it('removes the legacy UI components and stylesheets', () => {
    for (const path of [
      'src/renderer/src/styles.css',
      'src/renderer/src/theme.css',
      'src/renderer/src/desktop.css',
      'src/renderer/src/desktop/ArchiveDesktop.tsx',
      'src/renderer/src/components/AppFrame.tsx',
      'src/renderer/src/components/WorkspaceHeading.tsx',
      'src/renderer/src/components/WorkspaceSurface.tsx',
      'src/renderer/src/components/WorkspaceTopbar.tsx'
    ]) expect(existsSync(join(root, path))).toBe(false);
    expect(app).not.toContain('ArchiveDesktop');
    expect(app).toContain("import { ArchiveWorkspace } from './workspace/ArchiveWorkspace';");
    expect(entry).toContain("import './workspace.css';");
  });
});
