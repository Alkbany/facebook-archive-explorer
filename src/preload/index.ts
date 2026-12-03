import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS, type DesktopApi } from '../shared/desktop-api';
import type { ImportProgressEvent } from '../shared/archive/inspection';

const desktopApi: DesktopApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC_CHANNELS.getAppInfo),
  openExternalUrl: (url) => ipcRenderer.invoke(IPC_CHANNELS.openExternalUrl, url),
  exportLocalDatabaseBackup: () => ipcRenderer.invoke(IPC_CHANNELS.exportLocalDatabaseBackup),
  restoreLocalDatabaseBackup: () => ipcRenderer.invoke(IPC_CHANNELS.restoreLocalDatabaseBackup),
  exportDiagnosticSample: () => ipcRenderer.invoke(IPC_CHANNELS.exportDiagnosticSample),
  selectBackupDirectory: (accountName) =>
    ipcRenderer.invoke(IPC_CHANNELS.selectBackupDirectory, accountName),
  inspectSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.inspectSelectedBackup),
  listArchiveSnapshots: () => ipcRenderer.invoke(IPC_CHANNELS.listArchiveSnapshots),
  listImportIssuesForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.listImportIssuesForSelectedBackup),
  getImportCoverageForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.getImportCoverageForSelectedBackup),
  listFallbackRecordSectionsForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.listFallbackRecordSectionsForSelectedBackup),
  listFallbackArchiveRecordsForSelectedBackup: (sectionKey, page, query = '') => ipcRenderer.invoke(IPC_CHANNELS.listFallbackArchiveRecordsForSelectedBackup, sectionKey, page, query),
  pauseImport: () => ipcRenderer.invoke(IPC_CHANNELS.pauseImport),
  resumeImport: () => ipcRenderer.invoke(IPC_CHANNELS.resumeImport),
  onImportProgress: (listener) => {
    const wrappedListener = (_event: unknown, value: unknown) => {
      if (typeof value !== 'object' || value === null) return;
      listener(value as ImportProgressEvent);
    };
    ipcRenderer.on(IPC_CHANNELS.importProgress, wrappedListener);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.importProgress, wrappedListener);
  },
  openSavedSnapshot: (snapshotId) => ipcRenderer.invoke(IPC_CHANNELS.openSavedSnapshot, snapshotId),
  importFriendsForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importFriendsForSelectedBackup),
  listFriendsDirectoryForSelectedBackup: (filter, query, page) =>
    ipcRenderer.invoke(IPC_CHANNELS.listFriendsDirectoryForSelectedBackup, filter, query, page),
  listArchiveFilesForSelectedBackup: (status, sectionKey, query, page) =>
    ipcRenderer.invoke(IPC_CHANNELS.listArchiveFilesForSelectedBackup, status, sectionKey, query, page),
  importAllSupportedDataForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importAllSupportedDataForSelectedBackup),
  importPhotosAndVideosForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importPhotosAndVideosForSelectedBackup),
  importPostsForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importPostsForSelectedBackup),
  importCommentsForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importCommentsForSelectedBackup),
  listCommentsForSelectedBackup: (page, query, dateFrom, dateTo) => ipcRenderer.invoke(IPC_CHANNELS.listCommentsForSelectedBackup, page, query, dateFrom, dateTo),
  listPostsForSelectedBackup: (page, query, dateFrom, dateTo) => ipcRenderer.invoke(IPC_CHANNELS.listPostsForSelectedBackup, page, query, dateFrom, dateTo),
  listEventsForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.listEventsForSelectedBackup),
  importEventsForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importEventsForSelectedBackup),
  listMarketplaceForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.listMarketplaceForSelectedBackup),
  importMarketplaceForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importMarketplaceForSelectedBackup),
  listSavedItemsForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.listSavedItemsForSelectedBackup),
  importSavedItemsForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importSavedItemsForSelectedBackup),
  importMessagesForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importMessagesForSelectedBackup),
  importReactionsForSelectedBackup: () => ipcRenderer.invoke(IPC_CHANNELS.importReactionsForSelectedBackup),
  listReactionsForSelectedBackup: (page, query, dateFrom, dateTo) => ipcRenderer.invoke(IPC_CHANNELS.listReactionsForSelectedBackup, page, query, dateFrom, dateTo),
  listOtherActivityForSelectedBackup: (page, query) => ipcRenderer.invoke(IPC_CHANNELS.listOtherActivityForSelectedBackup, page, query),
  listPhotoAlbumsForSelectedBackup: (page, query) => ipcRenderer.invoke(IPC_CHANNELS.listPhotoAlbumsForSelectedBackup, page, query),
  getPhotoAlbumDetailForSelectedBackup: (albumRecordId, page) =>
    ipcRenderer.invoke(IPC_CHANNELS.getPhotoAlbumDetailForSelectedBackup, albumRecordId, page),
  listMessagesForSelectedBackup: (page, searchQuery) => ipcRenderer.invoke(IPC_CHANNELS.listMessagesForSelectedBackup, page, searchQuery),
  listMessageMediaForSelectedBackup: (page, filter, query) => ipcRenderer.invoke(IPC_CHANNELS.listMessageMediaForSelectedBackup, page, filter, query),
  getMessagesForSelectedConversation: (sourceFileId, page, searchQuery, anchorRecordId) =>
    ipcRenderer.invoke(IPC_CHANNELS.getMessagesForSelectedConversation, sourceFileId, page, searchQuery, anchorRecordId),
  getMessageConversationSummary: (sourceFileId) => ipcRenderer.invoke(IPC_CHANNELS.getMessageConversationSummary, sourceFileId),
  getMessageMediaPreview: (mediaAssetId) =>
    ipcRenderer.invoke(IPC_CHANNELS.getMessageMediaPreview, mediaAssetId),
  listMediaForSelectedBackup: (filter, page, query, pageSize) => ipcRenderer.invoke(IPC_CHANNELS.listMediaForSelectedBackup, filter, page, query, pageSize),
  getArchiveSearchSettings: () => ipcRenderer.invoke(IPC_CHANNELS.getArchiveSearchSettings),
  setIncludeMessagesInGlobalSearch: (enabled) =>
    ipcRenderer.invoke(IPC_CHANNELS.setIncludeMessagesInGlobalSearch, enabled),
  setSensitiveSectionInGlobalSearch: (sectionKey, enabled) =>
    ipcRenderer.invoke(IPC_CHANNELS.setSensitiveSectionInGlobalSearch, sectionKey, enabled),
  getSemanticSearchStatus: () => ipcRenderer.invoke(IPC_CHANNELS.getSemanticSearchStatus),
  setSemanticSearchEnabled: (enabled) =>
    ipcRenderer.invoke(IPC_CHANNELS.setSemanticSearchEnabled, enabled),
  retrySemanticIndexing: () => ipcRenderer.invoke(IPC_CHANNELS.retrySemanticIndexing),
  getVisualSearchStatus: () => ipcRenderer.invoke(IPC_CHANNELS.getVisualSearchStatus),
  setVisualSearchEnabled: (enabled) => ipcRenderer.invoke(IPC_CHANNELS.setVisualSearchEnabled, enabled),
  retryVisualSearchIndexing: () => ipcRenderer.invoke(IPC_CHANNELS.retryVisualSearchIndexing),
  getAiAssistantStatus: () => ipcRenderer.invoke(IPC_CHANNELS.getAiAssistantStatus),
  setAiAssistantEnabled: (enabled) => ipcRenderer.invoke(IPC_CHANNELS.setAiAssistantEnabled, enabled),
  askArchiveAssistant: (question, sectionKey, history, comparison) =>
    ipcRenderer.invoke(IPC_CHANNELS.askArchiveAssistant, question, sectionKey, history, comparison),
  searchRecordsForSelectedBackup: (query, sectionKey, mode, similarityThreshold, dateFrom, dateTo, offset) =>
    ipcRenderer.invoke(IPC_CHANNELS.searchRecordsForSelectedBackup, query, sectionKey, mode, similarityThreshold, dateFrom, dateTo, offset),
  exportSearchResultsForSelectedBackup: (query, sectionKey, mode, similarityThreshold, dateFrom, dateTo, offset) =>
    ipcRenderer.invoke(IPC_CHANNELS.exportSearchResultsForSelectedBackup, query, sectionKey, mode, similarityThreshold, dateFrom, dateTo, offset),
  compareArchiveSnapshots: (baselineSnapshotId, comparedSnapshotId) =>
    ipcRenderer.invoke(IPC_CHANNELS.compareArchiveSnapshots, baselineSnapshotId, comparedSnapshotId),
  listArchiveComparisonChanges: (baselineSnapshotId, comparedSnapshotId, filter, sectionKey, query, page) =>
    ipcRenderer.invoke(IPC_CHANNELS.listArchiveComparisonChanges, baselineSnapshotId, comparedSnapshotId, filter, sectionKey, query, page),
  exportArchiveComparisonChanges: (baselineSnapshotId, comparedSnapshotId, filter, sectionKey, query, format) =>
    ipcRenderer.invoke(IPC_CHANNELS.exportArchiveComparisonChanges, baselineSnapshotId, comparedSnapshotId, filter, sectionKey, query, format)
};

contextBridge.exposeInMainWorld('desktopApi', desktopApi);
