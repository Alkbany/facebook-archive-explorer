import type { ArchiveModel } from './useArchive';
import type { NavigationKey } from '../ui/strings.en';

const noOperation = async (..._args: unknown[]): Promise<void> => undefined;

export function createPreviewModel(screen: NavigationKey): ArchiveModel {
  const samplePath = 'messages/inbox/sample_conversation/message_1.html';
  const conversations = [
    { sourceFileId: 101, relativePath: samplePath, conversationType: 'Regular', messageCount: 1284, participants: ['Mona Hassan'] },
    { sourceFileId: 102, relativePath: 'messages/inbox/design_team/message_1.html', conversationType: 'Regular', messageCount: 316, participants: ['Design team'] },
    { sourceFileId: 103, relativePath: 'messages/inbox/family_group/message_1.html', conversationType: 'Group', messageCount: 842, participants: ['Family group', 'Ahmed', 'Mona'] },
  ];
  const selectedConversation = conversations[0];
  const conversationMessages = [
    { id: 1, sourceCardIndex: 0, sender: 'Mona Hassan', body: 'I added the photos from the weekend to the shared album.', timestampRaw: '2024-03-12T09:18:00Z', reactions: ['❤️'], recordType: 'message', media: [] },
    { id: 2, sourceCardIndex: 1, sender: 'You', body: 'Great, I will take a look after work.', timestampRaw: '2024-03-12T09:24:00Z', reactions: [], recordType: 'message', media: [] },
    { id: 3, sourceCardIndex: 2, sender: 'Mona Hassan', body: 'The original export is still stored locally, so everything is available offline.', timestampRaw: '2024-03-12T09:27:00Z', reactions: [], recordType: 'message', media: [] },
    { id: 4, sourceCardIndex: 3, sender: 'You', body: 'Perfect. I also found the event details in the archive.', timestampRaw: '2024-03-12T09:31:00Z', reactions: ['👍'], recordType: 'message', media: [] },
  ];
  const media = [
    { id: 201, recordId: 1, relativePath: 'photos/weekend/video_1.mp4', mediaKind: 'video', role: 'attachment', sourceFileId: 1, sourcePath: 'photos/weekend/video_1.mp4', sectionKey: 'photos_and_videos', recordType: 'photo', sourceCardIndex: 1, title: 'Weekend video', body: null, timestampRaw: '2024-03-12T09:18:00Z', width: 1920, height: 1080, durationMs: 42000 },
    { id: 202, recordId: 2, relativePath: 'photos/trip/clip_2.mp4', mediaKind: 'video', role: 'attachment', sourceFileId: 2, sourcePath: 'photos/trip/clip_2.mp4', sectionKey: 'photos_and_videos', recordType: 'photo', sourceCardIndex: 2, title: 'Trip clip', body: null, timestampRaw: '2024-02-25T13:00:00Z', width: 1280, height: 720, durationMs: 18000 },
    { id: 203, recordId: 3, relativePath: 'audio/voice_3.mp3', mediaKind: 'audio', role: 'attachment', sourceFileId: 3, sourcePath: 'audio/voice_3.mp3', sectionKey: 'messages', recordType: 'message', sourceCardIndex: 3, title: 'Voice message', body: null, timestampRaw: '2024-02-18T16:45:00Z', width: null, height: null, durationMs: 12000 },
    { id: 204, recordId: 4, relativePath: 'photos/event/highlight_4.mp4', mediaKind: 'video', role: 'attachment', sourceFileId: 4, sourcePath: 'photos/event/highlight_4.mp4', sectionKey: 'photos_and_videos', recordType: 'photo', sourceCardIndex: 4, title: 'Event highlights', body: null, timestampRaw: '2024-01-08T18:30:00Z', width: 1920, height: 1080, durationMs: 61000 },
  ];
  const sampleBackups = [
    { id: 'sample-older', accountName: 'Sample account', backupName: 'March 2024 archive', status: 'completed', createdAt: '12 Mar 2024', filesDiscovered: 9780, recordsImported: 48210 },
    { id: 'sample-newer', accountName: 'Sample account', backupName: 'October 2024 archive', status: 'completed', createdAt: '18 Oct 2024', filesDiscovered: 11240, recordsImported: 53610 },
  ];
  const friendRecords = [
    { id: 1, nameRaw: 'Mona Hassan', recordType: 'friend', dateRaw: '12 Mar 2024', sourcePath: 'friends/friends.html', sourceCardIndex: 0 },
    { id: 2, nameRaw: 'Omar Samir', recordType: 'friend', dateRaw: '08 Feb 2024', sourcePath: 'friends/friends.html', sourceCardIndex: 1 },
    { id: 3, nameRaw: 'Nour Adel', recordType: 'received', dateRaw: '20 Jan 2024', sourcePath: 'friends/received_requests.html', sourceCardIndex: 2 },
  ];
  const postRecords = [
    { id: 11, sourcePath: 'posts/your_posts_1.html', sourceCardIndex: 0, activityRaw: 'You shared a photo', bodyRaw: 'A quiet afternoon by the sea.', dateRaw: '12 Mar 2024', eventTimeUtc: '2024-03-12T12:00:00Z', mediaCount: 2 },
    { id: 12, sourcePath: 'posts/your_posts_1.html', sourceCardIndex: 1, activityRaw: 'You updated your status', bodyRaw: 'A new chapter, one day at a time.', dateRaw: '08 Mar 2024', eventTimeUtc: '2024-03-08T10:00:00Z', mediaCount: 0 },
  ];
  const comments = [
    { id: 21, sourcePath: 'comments/comments.html', sourceCardIndex: 0, activityRaw: 'You commented on a post', bodyRaw: 'That looks wonderful.', groupRaw: null, dateRaw: '11 Mar 2024', eventTimeUtc: '2024-03-11T08:00:00Z' },
  ];
  const reactions = [
    { id: 31, sourceFileId: 1, sourcePath: 'likes_and_reactions/reactions.html', sourceCardIndex: 0, reactionType: 'LIKE', descriptionRaw: 'You liked Mona Hassan’s photo.', dateRaw: '10 Mar 2024', eventTimeUtc: '2024-03-10T10:00:00Z' },
  ];
  const otherActivity = [
    { id: 41, sourcePath: 'other_activity/other.html', sourceCardIndex: 0, title: 'Profile update', body: 'A profile field was updated.', dateRaw: '09 Mar 2024' },
  ];
  const files = [
    { id: 1, relativePath: 'messages/inbox/sample_conversation/message_1.html', fileName: 'message_1.html', sectionKey: 'messages', detectedFormat: 'html', status: 'completed', fileSizeBytes: 18420, recordCount: 1284, safeErrorCode: null, processedAt: '2024-03-12T10:00:00Z' },
    { id: 2, relativePath: 'friends/friends.html', fileName: 'friends.html', sectionKey: 'friends', detectedFormat: 'html', status: 'completed', fileSizeBytes: 4820, recordCount: 212, safeErrorCode: null, processedAt: '2024-03-12T10:02:00Z' },
    { id: 3, relativePath: 'photos/weekend/video_1.mp4', fileName: 'video_1.mp4', sectionKey: 'photos_and_videos', detectedFormat: 'video', status: 'unsupported', fileSizeBytes: 8240000, recordCount: 0, safeErrorCode: 'MEDIA_METADATA_ONLY', processedAt: null },
  ];
  const base = {
    version: '0.2.4',
    accountName: 'Sample account',
    selectedFolder: 'C:/Sample/Facebook archive',
    inspection: { archiveName: 'Facebook archive · March 2024', inspectedAt: '2024-03-12T10:00:00Z', snapshotId: 'sample-newer', accountId: 'sample-account', totalFiles: 11240, totalDirectories: 58, filesByFormat: { html: 1840, json: 120, media: 9280, other: 0 }, sectionFileCounts: {}, noDataSections: [], skippedSymlinks: 0, unreadableDirectories: 0, truncated: false },
    activeNavigation: screen,
    error: null,
    isAnyImporting: false,
    isImportPaused: false,
    isImportingAll: false,
    isImportingFriends: false,
    isImportingMessages: false,
    isImportingPosts: false,
    isImportingComments: false,
    isImportingReactions: false,
    isImportingPhotos: false,
    isImportingEvents: false,
    isImportingMarketplace: false,
    isImportingSavedItems: false,
    importProgress: { sectionKey: 'messages', phase: 'completed', filesCompleted: 8390, filesTotal: 9780, recordsImported: 48210, unsupportedFiles: 22, failedFiles: 0 },
    importCoverage: {
      integrity: { sourceRecordCountMismatches: 0, recordsFromAnotherSnapshot: 0, mediaAssetsWithoutSourceFile: 0, mediaAssetsFromAnotherSnapshot: 0, mediaLinksAcrossSnapshots: 0, invalidMediaMetadata: 0, runningImportRuns: 0, processingSourceFiles: 0 },
      totals: { totalFiles: 9780, contentFiles: 1450, mediaFiles: 8330, completedFiles: 8390, unsupportedFiles: 22, failedFiles: 0, unprocessedFiles: 1368, emptyFiles: 0, skippedFiles: 0 },
      sections: []
    },
    importIssueReport: { items: [{ id: 1, severity: 'warning', issueCode: 'UNSUPPORTED_FORMAT', safeMessage: 'Some media metadata is available, but the original codec is not supported for inline preview.', sourceFileName: 'video_1.mp4', sourcePath: 'photos/weekend/video_1.mp4', sourceCardIndex: null, contextDetails: [], createdAt: '2024-03-12T10:00:00Z' }], total: 22, hasMore: false, counts: { info: 0, warning: 22, error: 0 } },
    diagnosticSampleStatus: null,
    databaseBackupStatus: null,
    savedBackups: sampleBackups,
    conversations,
    conversationsTotal: 212,
    conversationsPage: 1,
    selectedConversationId: selectedConversation.sourceFileId,
    selectedConversation,
    conversationMessages,
    conversationPage: 1,
    conversationPageSize: 50,
    conversationTotal: 1284,
    conversationFilter: '',
    conversationAppliedFilter: '',
    conversationSearchInput: '',
    conversationSearch: '',
    messageAttachments: media.slice(0, 3),
    visibleMedia: media,
    mediaTotal: 3240,
    mediaPage: 1,
    mediaPageSize: 100,
    mediaFilter: 'all',
    mediaQuery: '',
    mediaQueryInput: '',
    mediaViewMode: 'medium',
    photoAlbums: [
      { id: 1, sourcePath: 'photos_and_videos/albums.html', sourceCardIndex: 0, albumTitle: 'Weekend by the sea', photoCount: 42, albumPath: 'photos/album/weekend', coverPath: null, coverAssetId: null, dateRaw: '12 Mar 2024', detailStatus: 'completed', importedPhotoCount: 42 },
      { id: 2, sourcePath: 'photos_and_videos/albums.html', sourceCardIndex: 1, albumTitle: 'City walks', photoCount: 18, albumPath: 'photos/album/city', coverPath: null, coverAssetId: null, dateRaw: '08 Mar 2024', detailStatus: 'completed', importedPhotoCount: 18 }
    ],
    photoAlbumDetail: null,
    albumFilter: '',
    activeMedia: null,
    friendDirectory: { records: friendRecords, counts: { all: 212, friends: 198, received: 8, sent: 3, rejected: 1, removed: 2 }, total: 212, page: 1, pageSize: 50 },
    friendQuery: '',
    friendTypeFilter: 'all',
    friendPage: 1,
    postRecords,
    postTotal: 1940,
    postPage: 1,
    commentRecords: comments,
    commentTotal: 830,
    commentPage: 1,
    reactionRecords: reactions,
    reactionTotal: 6420,
    reactionPage: 1,
    otherActivityRecords: otherActivity,
    otherActivityTotal: 180,
    otherActivityPage: 1,
    searchQuery: '',
    searchMode: 'exact',
    searchSection: 'all',
    searchResults: [
      { id: 12, sectionKey: 'posts', recordType: 'post', sourcePath: 'posts/your_posts_1.html', sourceCardIndex: 1, title: 'You updated your status', body: 'A new chapter, one day at a time.', dateRaw: '08 Mar 2024', relevance: 0.95, matchType: 'exact', similarity: 1 },
      { id: 1, sectionKey: 'messages', recordType: 'message', sourcePath: samplePath, sourceFileId: 101, sourceCardIndex: 0, title: 'Mona Hassan', body: 'The original export is still stored locally.', dateRaw: '12 Mar 2024', relevance: 0.87, matchType: 'fuzzy', similarity: 0.91 }
    ],
    searchedQuery: 'archive',
    isSearching: false,
    semanticSearchStatus: { enabled: false, modelId: 'sample-semantic-model', modelVersion: '1', phase: 'disabled', total: 0, completed: 0, pending: 0, processing: 0, failed: 0, progressPercent: null, lastErrorCode: null },
    visualSearchStatus: { enabled: false, modelId: 'sample-visual-model', modelVersion: '1', phase: 'disabled', total: 0, completed: 0, pending: 0, processing: 0, failed: 0, progressPercent: null, lastErrorCode: null },
    aiAssistantStatus: { enabled: false, modelId: 'sample-assistant-model', modelVersion: '1', phase: 'disabled', progressPercent: null, lastErrorCode: null },
    assistantConversation: [{
      question: 'Which conversations mention the weekend album?',
      response: {
        answer: 'The sample conversation with Mona Hassan mentions the weekend album. This answer is based only on the synthetic preview records.',
        citations: [{ sourceId: 'sample-message-1', recordId: 1, sectionKey: 'messages', recordType: 'message', sourcePath: samplePath, sourceFileId: 101, sourceCardIndex: 0, dateRaw: '12 Mar 2024', title: 'Mona Hassan', excerpt: 'I added the photos from the weekend to the shared album.' }],
        evidenceCount: 1,
        retrievalScope: { snapshotId: 'sample-newer', sectionKey: 'messages', year: 2024 }
      }
    }],
    assistantQuestion: '',
    isAskingAssistant: false,
    archiveFileDirectory: { records: files, counts: { all: 3, discovered: 0, queued: 0, processing: 0, completed: 2, empty: 0, unsupported: 1, failed: 0, skipped: 0 }, total: 3, page: 1, pageSize: 50 },
    selectedArchiveFile: files[0],
    archiveFileQuery: '',
    archiveFileStatus: 'all',
    archiveFileSection: 'all',
    archiveFilePage: 1,
    groupsFallbackSection: { sectionKey: 'groups', recordCount: 14, sensitivity: 'standard' },
    fallbackSections: [
      { sectionKey: 'saved_items_and_collections', recordCount: 54, sensitivity: 'standard' },
      { sectionKey: 'calls_and_messages', recordCount: 20, sensitivity: 'personal' },
      { sectionKey: 'about_you', recordCount: 42, sensitivity: 'personal' }
    ],
    fallbackRecords: { records: [{ id: 51, sectionKey: 'saved_items_and_collections', recordType: 'json_item', title: 'Saved collection', body: 'Design references', dateRaw: '12 Mar 2024', sourcePath: 'saved_items/saved_items.json', sourceRecordIndex: 0, sensitivity: 'standard', payloadPreview: '{"title":"Saved collection","source":"synthetic"}', payloadTruncated: false }], total: 1, page: 1, pageSize: 50 },
    fallbackSectionKey: 'saved_items_and_collections',
    fallbackQuery: '',
    eventRecords: [{ id: 61, eventKey: 'sample-event', title: 'Community clean-up', description: 'A local community event.', startDateRaw: '16 Mar 2024', startDateUtc: '2024-03-16T08:00:00Z', endDateRaw: '16 Mar 2024', endDateUtc: '2024-03-16T12:00:00Z', responseTimeRaw: null, rsvp: 'Going', locationName: 'Alexandria', address: 'Alexandria, Egypt', latitude: null, longitude: null, url: null, sources: [] }],
    marketplaceListings: [{ id: 71, listingKey: 'sample-listing', facebookId: null, title: 'Vintage desk lamp', price: 'EGP 450', description: 'A sample marketplace listing.', category: 'Home goods', marketplace: 'Marketplace', listingDateRaw: '10 Mar 2024', listingDateUtc: '2024-03-10T09:00:00Z', locationName: 'Alexandria', address: null, latitude: null, longitude: null, sources: [] }],
    savedItems: [{ id: 81, title: 'Design inspiration', description: 'A saved reference item.', savedDateRaw: '12 Mar 2024', savedDateUtc: '2024-03-12T09:00:00Z', contexts: [{ name: 'Sample collection', url: null, source: 'Facebook' }], sourcePath: 'saved_items/saved_items.json', sourceCardIndex: 0 }],
    comparisonBaselineId: 'sample-older',
    comparisonTargetId: 'sample-newer',
    comparisonReport: { baseline: { id: 'sample-older', backupName: 'March 2024 archive', createdAt: '12 Mar 2024', files: 9780, records: 48210 }, compared: { id: 'sample-newer', backupName: 'October 2024 archive', createdAt: '18 Oct 2024', files: 11240, records: 53610 }, added: 8420, removed: 120, changed: 460, unchanged: 39330, sections: [] },
    comparisonChanges: { changes: [{ changeKind: 'added', sectionKey: 'posts', sourcePath: 'posts/your_posts_2.html', sourceCardIndex: 2, previousRecordType: null, previousTitle: null, previousBody: null, previousDateRaw: null, comparedRecordType: 'post', comparedTitle: 'A newly added post', comparedBody: 'A synthetic post added in the newer snapshot.', comparedDateRaw: '18 Oct 2024' }], total: 1, page: 1, pageSize: 50 },
    comparisonChangeFilter: 'all',
    comparisonChangeSection: 'all',
    comparisonChangeQuery: '',
    comparisonExportFormat: 'csv',
    isComparingBackups: false,
    isUpdatingSemanticSearch: false,
    isUpdatingVisualSearch: false,
    isUpdatingAiAssistant: false,
    isExportingDatabase: false,
    isRestoringDatabase: false,
    databaseBackupStatus: null
  };
  const methods: Record<string, (...args: unknown[]) => Promise<void>> = {};
  const methodNames = [
    'chooseFolder','openSavedBackup','navigateToSection','loadConversationDirectory','openConversation','loadConversation',
    'runConversationSearch','clearConversationSearch','loadMessageAttachments','openMedia','loadMediaGallery','loadPhotoAlbums',
    'openPhotoAlbum','closePhotoAlbum','loadFriendsDirectory','loadPostActivity','loadCommentActivity','loadReactionActivity',
    'loadOtherActivity','runArchiveSearch','askArchiveAssistant','openArchiveSearchResult','openAssistantSource','loadArchiveFiles',
    'loadFallbackArchiveRecords','loadEvents','loadMarketplace','loadSavedItems','importAllSupportedData','toggleImportPause',
    'importFriends','importMessages','importPosts','importComments','importReactions','importPhotosAndVideos','importEvents',
    'importMarketplace','importSavedItems','refreshImportIssues','refreshImportCoverage','exportDiagnosticSample',
    'compareBackups','loadComparisonChanges','exportComparisonChanges','exportLocalDatabaseBackup','restoreLocalDatabaseBackup',
    'updateSemanticSearchSetting','retrySemanticIndexing','updateVisualSearchSetting','retryVisualSearchIndexing',
    'updateAiAssistantSetting','retryAiAssistantModel'
  ];
  for (const name of methodNames) methods[name] = noOperation;
  return {
    ...base,
    ...methods,
    setError: noOperation,
    setSearchQuery: noOperation,
    setSearchMode: noOperation,
    setSearchSection: noOperation,
    setAssistantQuestion: noOperation,
    setConversationFilter: noOperation,
    setConversationSearchInput: noOperation,
    setMediaFilter: noOperation,
    setMediaQueryInput: noOperation,
    setFriendTypeFilter: noOperation,
    setArchiveFileQuery: noOperation,
    setArchiveFileStatus: noOperation,
    setSelectedArchiveFile: noOperation,
    setFallbackSectionKey: noOperation,
    setComparisonBaselineId: noOperation,
    setComparisonTargetId: noOperation,
    setComparisonChangeFilter: noOperation,
    setComparisonExportFormat: noOperation,
    setActiveNavigation: noOperation,
    setActiveMedia: noOperation,
    setComparisonChangeSection: noOperation,
    setComparisonChangeQuery: noOperation
  } as unknown as ArchiveModel;
}
