import type { MessageConversationListPage, MessageConversationPage, MessageConversationSummary, MessageMediaGalleryPage, MessageMediaGalleryFilter } from './archive/messages';
import type { ArchiveMediaGalleryFilter, ArchiveMediaGalleryPage } from './archive/media';
import type { ArchiveSearchMode, ArchiveSearchResult, ArchiveSearchSettings, SearchExportResult, SemanticSearchStatus } from './archive/search';
import type { VisualSearchStatus } from './archive/visual-search';
import type { AiAssistantStatus, ArchiveAssistantAnswer, AiAssistantHistoryMessage, ArchiveAssistantComparisonSelection } from './archive/assistant';
import type {
  ArchiveComparisonReport,
  ArchiveComparisonChangeKind,
  ArchiveComparisonChangesPage,
  ArchiveComparisonExportFormat,
  ArchiveComparisonExportResult
} from './archive/comparison';
import type {
  ArchiveInspectionReport,
  ArchiveInspectionView,
  ArchiveSnapshotSummary,
  FriendsImportSectionResult,
  FriendDirectoryFilter,
  FriendDirectoryView,
  ArchiveFileDirectoryView,
  ArchiveFileStatus,
  PostsImportSectionResult,
  CommentsImportSectionResult,
  CommentActivitySummary,
  OtherActivityRecordSummary,
  PostRecordSummary,
  MessagesImportSectionResult,
  ReactionsImportSectionResult,
  ReactionRecordSummary,
  PhotoAlbumRecordSummary,
  PhotoAlbumDetailView,
  PhotoAlbumsImportSectionResult,
  ImportAllSupportedDataResult,
  ImportIssueReport,
  ImportCoverageReport,
  ImportProgressEvent,
  JsonImportSectionResult,
  EventRecordSummary,
  MarketplaceListingSummary,
  SavedItemSummary,
  FallbackArchiveSectionSummary,
  FallbackArchiveRecordsPage,
  ActivityRecordsPage
} from './archive/inspection';

export interface AppInfo {
  appName: string;
  appVersion: string;
  platform: string;
}

export type DirectorySelectionResult =
  | { status: 'cancelled' }
  | { status: 'selected'; folderName: string; accountName: string };

export type DatabaseBackupExportResult =
  | { status: 'cancelled' }
  | { status: 'saved'; fileName: string; pagesCopied: number; sizeBytes: number };

export type DatabaseBackupRestoreResult = { status: 'cancelled' | 'restarting' };

export type DiagnosticSampleExportResult =
  | { status: 'cancelled' }
  | { status: 'saved'; fileName: string; filesAnalyzed: number; sections: number };

export const IPC_CHANNELS = {
  getAppInfo: 'app:get-info',
  openExternalUrl: 'app:open-external-url',
  exportLocalDatabaseBackup: 'database:export-backup',
  restoreLocalDatabaseBackup: 'database:restore-backup',
  exportDiagnosticSample: 'archive:export-diagnostic-sample',
  selectBackupDirectory: 'archive:select-directory',
  inspectSelectedBackup: 'archive:inspect-selected',
  listArchiveSnapshots: 'archive:list-snapshots',
  listFriendsDirectoryForSelectedBackup: 'archive:list-friends-directory',
  listArchiveFilesForSelectedBackup: 'archive:list-files',
  listImportIssuesForSelectedBackup: 'archive:list-import-issues',
  getImportCoverageForSelectedBackup: 'archive:get-import-coverage',
  listFallbackRecordSectionsForSelectedBackup: 'archive:list-fallback-record-sections',
  listFallbackArchiveRecordsForSelectedBackup: 'archive:list-fallback-records',
  importProgress: 'archive:import-progress',
  pauseImport: 'archive:pause-import',
  resumeImport: 'archive:resume-import',
  openSavedSnapshot: 'archive:open-saved-snapshot',
  importFriendsForSelectedBackup: 'archive:import-friends',
  importAllSupportedDataForSelectedBackup: 'archive:import-all-supported-data',
  importPhotosAndVideosForSelectedBackup: 'archive:import-photos-and-videos',
  importPostsForSelectedBackup: 'archive:import-posts',
  importCommentsForSelectedBackup: 'archive:import-comments',
  listCommentsForSelectedBackup: 'archive:list-comments',
  listOtherActivityForSelectedBackup: 'archive:list-other-activity',
  listPostsForSelectedBackup: 'archive:list-posts',
  listEventsForSelectedBackup: 'archive:list-events',
  importEventsForSelectedBackup: 'archive:import-events',
  listMarketplaceForSelectedBackup: 'archive:list-marketplace',
  importMarketplaceForSelectedBackup: 'archive:import-marketplace',
  listSavedItemsForSelectedBackup: 'archive:list-saved-items',
  importSavedItemsForSelectedBackup: 'archive:import-saved-items',
  importMessagesForSelectedBackup: 'archive:import-messages',
  importReactionsForSelectedBackup: 'archive:import-reactions',
  listReactionsForSelectedBackup: 'archive:list-reactions',
  listPhotoAlbumsForSelectedBackup: 'archive:list-photo-albums',
  getPhotoAlbumDetailForSelectedBackup: 'archive:get-photo-album-detail',
  listMessagesForSelectedBackup: 'archive:list-messages',
  listMessageMediaForSelectedBackup: 'archive:list-message-media',
  getMessagesForSelectedConversation: 'archive:get-conversation-messages',
  getMessageConversationSummary: 'archive:get-conversation-summary',
  getMessageMediaPreview: 'archive:get-message-media-preview',
  listMediaForSelectedBackup: 'archive:list-media',
  getArchiveSearchSettings: 'archive:get-search-settings',
  setIncludeMessagesInGlobalSearch: 'archive:set-message-search-setting',
  setSensitiveSectionInGlobalSearch: 'archive:set-sensitive-section-search-setting',
  getSemanticSearchStatus: 'archive:get-semantic-search-status',
  setSemanticSearchEnabled: 'archive:set-semantic-search-enabled',
  retrySemanticIndexing: 'archive:retry-semantic-indexing',
  getVisualSearchStatus: 'archive:get-visual-search-status',
  setVisualSearchEnabled: 'archive:set-visual-search-enabled',
  retryVisualSearchIndexing: 'archive:retry-visual-search-indexing',
  getAiAssistantStatus: 'archive:get-ai-assistant-status',
  setAiAssistantEnabled: 'archive:set-ai-assistant-enabled',
  askArchiveAssistant: 'archive:ask-ai-assistant',
  searchRecordsForSelectedBackup: 'archive:search-records',
  exportSearchResultsForSelectedBackup: 'archive:export-search-results',
  compareArchiveSnapshots: 'archive:compare-snapshots',
  listArchiveComparisonChanges: 'archive:list-comparison-changes',
  exportArchiveComparisonChanges: 'archive:export-comparison-changes'
} as const;

export interface DesktopApi {
  getAppInfo(): Promise<AppInfo>;
  openExternalUrl(url: string): Promise<void>;
  exportLocalDatabaseBackup(): Promise<DatabaseBackupExportResult>;
  restoreLocalDatabaseBackup(): Promise<DatabaseBackupRestoreResult>;
  exportDiagnosticSample(): Promise<DiagnosticSampleExportResult>;
  selectBackupDirectory(accountName: string): Promise<DirectorySelectionResult>;
  inspectSelectedBackup(): Promise<ArchiveInspectionReport>;
  listArchiveSnapshots(): Promise<ArchiveSnapshotSummary[]>;
  listImportIssuesForSelectedBackup(): Promise<ImportIssueReport>;
  getImportCoverageForSelectedBackup(): Promise<ImportCoverageReport>;
  listFallbackRecordSectionsForSelectedBackup(): Promise<FallbackArchiveSectionSummary[]>;
  listFallbackArchiveRecordsForSelectedBackup(sectionKey: string, page: number, query?: string): Promise<FallbackArchiveRecordsPage>;
  onImportProgress(listener: (progress: ImportProgressEvent) => void): () => void;
  pauseImport(): Promise<boolean>;
  resumeImport(): Promise<boolean>;
  openSavedSnapshot(snapshotId: string): Promise<ArchiveInspectionView>;
  importFriendsForSelectedBackup(): Promise<FriendsImportSectionResult>;
  listFriendsDirectoryForSelectedBackup(filter: FriendDirectoryFilter, query: string, page: number): Promise<FriendDirectoryView>;
  listArchiveFilesForSelectedBackup(status: ArchiveFileStatus, sectionKey: string, query: string, page: number): Promise<ArchiveFileDirectoryView>;
  importAllSupportedDataForSelectedBackup(): Promise<ImportAllSupportedDataResult>;
  importPhotosAndVideosForSelectedBackup(): Promise<PhotoAlbumsImportSectionResult>;
  importPostsForSelectedBackup(): Promise<PostsImportSectionResult>;
  listPostsForSelectedBackup(page?: number, query?: string, dateFrom?: string | null, dateTo?: string | null): Promise<ActivityRecordsPage<PostRecordSummary>>;
  listEventsForSelectedBackup(): Promise<EventRecordSummary[]>;
  importEventsForSelectedBackup(): Promise<JsonImportSectionResult>;
  listMarketplaceForSelectedBackup(): Promise<MarketplaceListingSummary[]>;
  importMarketplaceForSelectedBackup(): Promise<JsonImportSectionResult>;
  listSavedItemsForSelectedBackup(): Promise<SavedItemSummary[]>;
  importSavedItemsForSelectedBackup(): Promise<JsonImportSectionResult>;
  importCommentsForSelectedBackup(): Promise<CommentsImportSectionResult>;
  listCommentsForSelectedBackup(page?: number, query?: string, dateFrom?: string | null, dateTo?: string | null): Promise<ActivityRecordsPage<CommentActivitySummary>>;
  importMessagesForSelectedBackup(): Promise<MessagesImportSectionResult>;
  importReactionsForSelectedBackup(): Promise<ReactionsImportSectionResult>;
  listReactionsForSelectedBackup(page?: number, query?: string, dateFrom?: string | null, dateTo?: string | null): Promise<ActivityRecordsPage<ReactionRecordSummary>>;
  listOtherActivityForSelectedBackup(page?: number, query?: string): Promise<ActivityRecordsPage<OtherActivityRecordSummary>>;
  listPhotoAlbumsForSelectedBackup(page?: number, query?: string): Promise<ActivityRecordsPage<PhotoAlbumRecordSummary>>;
  getPhotoAlbumDetailForSelectedBackup(albumRecordId: number, page?: number): Promise<PhotoAlbumDetailView>;
  listMessagesForSelectedBackup(page?: number, searchQuery?: string): Promise<MessageConversationListPage>;
  listMessageMediaForSelectedBackup(page?: number, filter?: MessageMediaGalleryFilter, query?: string): Promise<MessageMediaGalleryPage>;
  getMessagesForSelectedConversation(sourceFileId: number, page?: number, searchQuery?: string, anchorRecordId?: number): Promise<MessageConversationPage>;
  getMessageConversationSummary(sourceFileId: number): Promise<MessageConversationSummary | null>;
  getMessageMediaPreview(mediaAssetId: number): Promise<string>;
  listMediaForSelectedBackup(filter: ArchiveMediaGalleryFilter, page: number, query: string, pageSize?: number): Promise<ArchiveMediaGalleryPage>;
  getArchiveSearchSettings(): Promise<ArchiveSearchSettings>;
  setIncludeMessagesInGlobalSearch(enabled: boolean): Promise<ArchiveSearchSettings>;
  setSensitiveSectionInGlobalSearch(sectionKey: string, enabled: boolean): Promise<ArchiveSearchSettings>;
  getSemanticSearchStatus(): Promise<SemanticSearchStatus>;
  setSemanticSearchEnabled(enabled: boolean): Promise<SemanticSearchStatus>;
  retrySemanticIndexing(): Promise<SemanticSearchStatus>;
  getVisualSearchStatus(): Promise<VisualSearchStatus>;
  setVisualSearchEnabled(enabled: boolean): Promise<VisualSearchStatus>;
  retryVisualSearchIndexing(): Promise<VisualSearchStatus>;
  getAiAssistantStatus(): Promise<AiAssistantStatus>;
  setAiAssistantEnabled(enabled: boolean): Promise<AiAssistantStatus>;
  askArchiveAssistant(question: string, sectionKey: string | null, history: AiAssistantHistoryMessage[], comparison?: ArchiveAssistantComparisonSelection | null): Promise<ArchiveAssistantAnswer>;
  searchRecordsForSelectedBackup(query: string, sectionKey: string | null, mode?: ArchiveSearchMode, similarityThreshold?: number, dateFrom?: string | null, dateTo?: string | null, offset?: number): Promise<ArchiveSearchResult[]>;
  exportSearchResultsForSelectedBackup(query: string, sectionKey: string | null, mode?: ArchiveSearchMode, similarityThreshold?: number, dateFrom?: string | null, dateTo?: string | null, offset?: number): Promise<SearchExportResult>;
  compareArchiveSnapshots(baselineSnapshotId: string, comparedSnapshotId: string): Promise<ArchiveComparisonReport>;
  listArchiveComparisonChanges(
    baselineSnapshotId: string,
    comparedSnapshotId: string,
    filter: ArchiveComparisonChangeKind,
    sectionKey: string,
    query: string,
    page: number
  ): Promise<ArchiveComparisonChangesPage>;
  exportArchiveComparisonChanges(
    baselineSnapshotId: string,
    comparedSnapshotId: string,
    filter: ArchiveComparisonChangeKind,
    sectionKey: string,
    query: string,
    format: ArchiveComparisonExportFormat
  ): Promise<ArchiveComparisonExportResult>;
}
