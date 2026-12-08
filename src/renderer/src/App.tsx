import { useEffect, useRef, useState } from 'react';
import type { ArchiveInspectionView, ArchiveSnapshotSummary, ArchiveFileDirectoryView, ArchiveFileStatus, FriendsImportSectionResult, PostsImportSectionResult, CommentsImportSectionResult, CommentActivitySummary, EventRecordSummary, MarketplaceListingSummary, SavedItemSummary, PostRecordSummary, MessagesImportSectionResult, ReactionsImportSectionResult, ReactionRecordSummary, OtherActivityRecordSummary, ImportAllSupportedDataResult, ImportIssueReport, ImportCoverageReport, ImportProgressEvent, PhotoAlbumRecordSummary, PhotoAlbumDetailView, PhotoAlbumsImportSectionResult, FriendDirectoryFilter, FriendDirectoryView, FallbackArchiveSectionSummary, FallbackArchiveRecordsPage } from '../../shared/archive/inspection';
import { MESSAGE_CONVERSATION_PAGE_SIZE, type MessageConversationSummary, type MessageRecordSummary, type MessageMediaGalleryFilter, type MessageMediaGalleryItem } from '../../shared/archive/messages';
import { createRequestGate } from '../../shared/request-gate';
import { getArchiveMediaUrl } from '../../shared/archive/media-url';
import type { ArchiveMediaGalleryFilter, ArchiveMediaGalleryItem } from '../../shared/archive/media';
import { ARCHIVE_SEARCH_PAGE_SIZE, type ArchiveSearchMode, type ArchiveSearchResult, type SemanticSearchStatus } from '../../shared/archive/search';
import type { VisualSearchStatus } from '../../shared/archive/visual-search';
import type { AiAssistantStatus, ArchiveAssistantAnswer, AiAssistantHistoryMessage } from '../../shared/archive/assistant';
import type { ArchiveComparisonReport, ArchiveComparisonChangeKind, ArchiveComparisonChangesPage, ArchiveComparisonExportFormat } from '../../shared/archive/comparison';

function App() {

  const [version, setVersion] = useState('0.1.0');
  const [accountName, setAccountName] = useState('My Facebook account');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [inspection, setInspection] = useState<ArchiveInspectionView | null>(null);
  const [savedBackups, setSavedBackups] = useState<ArchiveSnapshotSummary[]>([]);
  const [importIssueReport, setImportIssueReport] = useState<ImportIssueReport | null>(null);
  const [isRefreshingImportIssues, setIsRefreshingImportIssues] = useState(false);
  const [importCoverage, setImportCoverage] = useState<ImportCoverageReport | null>(null);
  const [isRefreshingImportCoverage, setIsRefreshingImportCoverage] = useState(false);
  const [isCreatingDiagnosticSample, setIsCreatingDiagnosticSample] = useState(false);
  const [diagnosticSampleStatus, setDiagnosticSampleStatus] = useState('');
  const [archiveFileDirectory, setArchiveFileDirectory] = useState<ArchiveFileDirectoryView | null>(null);
  const [selectedArchiveFile, setSelectedArchiveFile] = useState<ArchiveFileDirectoryView['records'][number] | null>(null);
  const [archiveFileStatus, setArchiveFileStatus] = useState<ArchiveFileStatus>('all');
  const [archiveFileSection, setArchiveFileSection] = useState('all');
  const [archiveFileQuery, setArchiveFileQuery] = useState('');
  const [archiveFilePage, setArchiveFilePage] = useState(1);
  const [isLoadingArchiveFiles, setIsLoadingArchiveFiles] = useState(false);
  const [importProgress, setImportProgress] = useState<ImportProgressEvent | null>(null);
  const [isImportPaused, setIsImportPaused] = useState(false);
  const [fallbackSections, setFallbackSections] = useState<FallbackArchiveSectionSummary[]>([]);
  const [fallbackSectionKey, setFallbackSectionKey] = useState('');
  const [fallbackQuery, setFallbackQuery] = useState('');
  const [fallbackAppliedQuery, setFallbackAppliedQuery] = useState('');
  const [fallbackRecords, setFallbackRecords] = useState<FallbackArchiveRecordsPage | null>(null);
  const [isLoadingFallbackRecords, setIsLoadingFallbackRecords] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSection, setSearchSection] = useState('all');
  const [searchResults, setSearchResults] = useState<ArchiveSearchResult[]>([]);
  const [searchPage, setSearchPage] = useState(1);
  const [searchMode, setSearchMode] = useState<ArchiveSearchMode>('exact');
  const [searchThreshold, setSearchThreshold] = useState(0.8);
  const [searchDateFrom, setSearchDateFrom] = useState('');
  const [searchDateTo, setSearchDateTo] = useState('');
  const [searchedDateFrom, setSearchedDateFrom] = useState('');
  const [searchedDateTo, setSearchedDateTo] = useState('');
  const [semanticSearchStatus, setSemanticSearchStatus] = useState<SemanticSearchStatus | null>(null);
  const [isUpdatingSemanticSearch, setIsUpdatingSemanticSearch] = useState(false);
  const [visualSearchStatus, setVisualSearchStatus] = useState<VisualSearchStatus | null>(null);
  const [isUpdatingVisualSearch, setIsUpdatingVisualSearch] = useState(false);
  const [aiAssistantStatus, setAiAssistantStatus] = useState<AiAssistantStatus | null>(null);
  const [isUpdatingAiAssistant, setIsUpdatingAiAssistant] = useState(false);
  const [assistantQuestion, setAssistantQuestion] = useState('');
  const [assistantSection, setAssistantSection] = useState('all');
  const [assistantCompareMode, setAssistantCompareMode] = useState(false);
  const [assistantConversation, setAssistantConversation] = useState<Array<{
    question: string;
    response: ArchiveAssistantAnswer;
  }>>([]);
  const [isAskingAssistant, setIsAskingAssistant] = useState(false);

  const [searchedMode, setSearchedMode] = useState<ArchiveSearchMode>('exact');
  const [searchedThreshold, setSearchedThreshold] = useState(0.8);
  const [isSearching, setIsSearching] = useState(false);
  const [searchExportStatus, setSearchExportStatus] = useState('');
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [searchedSection, setSearchedSection] = useState('all');
  const [comparisonBaselineId, setComparisonBaselineId] = useState('');
  const [comparisonTargetId, setComparisonTargetId] = useState('');
  const [comparisonReport, setComparisonReport] = useState<ArchiveComparisonReport | null>(null);
  const [comparisonChanges, setComparisonChanges] = useState<ArchiveComparisonChangesPage | null>(null);
  const [comparisonChangeFilter, setComparisonChangeFilter] = useState<ArchiveComparisonChangeKind>('all');
  const [comparisonChangeSection, setComparisonChangeSection] = useState('all');
  const [comparisonChangeQuery, setComparisonChangeQuery] = useState('');
  const [comparisonAppliedQuery, setComparisonAppliedQuery] = useState('');
  const [comparisonChangePage, setComparisonChangePage] = useState(1);
  const [isLoadingComparisonChanges, setIsLoadingComparisonChanges] = useState(false);
  const [comparisonExportFormat, setComparisonExportFormat] = useState<ArchiveComparisonExportFormat>('csv');
  const [comparisonExportStatus, setComparisonExportStatus] = useState('');
  const [isComparingBackups, setIsComparingBackups] = useState(false);
  const [friendsImport, setFriendsImport] = useState<FriendsImportSectionResult | null>(null);
  const [friendDirectory, setFriendDirectory] = useState<FriendDirectoryView | null>(null);
  const [friendTypeFilter, setFriendTypeFilter] = useState<FriendDirectoryFilter>('all');
  const [friendQuery, setFriendQuery] = useState('');
  const [friendPage, setFriendPage] = useState(1);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [eventRecords, setEventRecords] = useState<EventRecordSummary[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [isImportingEvents, setIsImportingEvents] = useState(false);
  const [marketplaceListings, setMarketplaceListings] = useState<MarketplaceListingSummary[]>([]);
  const [isLoadingMarketplace, setIsLoadingMarketplace] = useState(false);
  const [isImportingMarketplace, setIsImportingMarketplace] = useState(false);
  const [savedItems, setSavedItems] = useState<SavedItemSummary[]>([]);
  const [isLoadingSavedItems, setIsLoadingSavedItems] = useState(false);
  const [isImportingSavedItems, setIsImportingSavedItems] = useState(false);
  const [activeNavigation, setActiveNavigation] = useState('overview');
  const [postsImport, setPostsImport] = useState<PostsImportSectionResult | null>(null);
  const [postRecords, setPostRecords] = useState<PostRecordSummary[]>([]);
  const [postPage, setPostPage] = useState(1);
  const [postTotal, setPostTotal] = useState(0);
  const [postAppliedFilter, setPostAppliedFilter] = useState('');
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [postFilter, setPostFilter] = useState('');
  const [postDateFrom, setPostDateFrom] = useState('');
  const [postDateTo, setPostDateTo] = useState('');
  const [commentsImport, setCommentsImport] = useState<CommentsImportSectionResult | null>(null);
  const [commentRecords, setCommentRecords] = useState<CommentActivitySummary[]>([]);
  const [commentPage, setCommentPage] = useState(1);
  const [commentTotal, setCommentTotal] = useState(0);
  const [commentAppliedFilter, setCommentAppliedFilter] = useState('');
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentFilter, setCommentFilter] = useState('');
  const [commentDateFrom, setCommentDateFrom] = useState('');
  const [commentDateTo, setCommentDateTo] = useState('');
  const [isImportingComments, setIsImportingComments] = useState(false);
  const [isImportingPosts, setIsImportingPosts] = useState(false);
  const [messagesImport, setMessagesImport] = useState<MessagesImportSectionResult | null>(null);
  const [reactionsImport, setReactionsImport] = useState<ReactionsImportSectionResult | null>(null);
  const [photosImport, setPhotosImport] = useState<PhotoAlbumsImportSectionResult | null>(null);
  const [reactionRecords, setReactionRecords] = useState<ReactionRecordSummary[]>([]);
  const [reactionPage, setReactionPage] = useState(1);
  const [reactionTotal, setReactionTotal] = useState(0);
  const [reactionAppliedFilter, setReactionAppliedFilter] = useState('');
  const [isLoadingReactions, setIsLoadingReactions] = useState(false);
  const [reactionFilter, setReactionFilter] = useState('');
  const [reactionDateFrom, setReactionDateFrom] = useState('');
  const [reactionDateTo, setReactionDateTo] = useState('');
  const [otherActivityRecords, setOtherActivityRecords] = useState<OtherActivityRecordSummary[]>([]);
  const [otherActivityPage, setOtherActivityPage] = useState(1);
  const [otherActivityTotal, setOtherActivityTotal] = useState(0);
  const [otherActivityAppliedFilter, setOtherActivityAppliedFilter] = useState('');
  const [otherActivityFilter, setOtherActivityFilter] = useState('');
  const [isLoadingOtherActivity, setIsLoadingOtherActivity] = useState(false);
  const [isImportingReactions, setIsImportingReactions] = useState(false);
  const [isImportingPhotos, setIsImportingPhotos] = useState(false);
  const [isImportingMessages, setIsImportingMessages] = useState(false);
  const [conversations, setConversations] = useState<MessageConversationSummary[]>([]);
  const [conversationMessages, setConversationMessages] = useState<MessageRecordSummary[]>([]);
  const [conversationPage, setConversationPage] = useState(1);
  const [conversationPageSize, setConversationPageSize] = useState(MESSAGE_CONVERSATION_PAGE_SIZE);
  const [conversationTotal, setConversationTotal] = useState(0);
  const [messageAttachments, setMessageAttachments] = useState<MessageMediaGalleryItem[]>([]);
  const [messageAttachmentPage, setMessageAttachmentPage] = useState(1);
  const [messageAttachmentTotal, setMessageAttachmentTotal] = useState(0);
  const [messageAttachmentFilter, setMessageAttachmentFilter] = useState<MessageMediaGalleryFilter>('all');
  const [messageAttachmentQueryInput, setMessageAttachmentQueryInput] = useState('');
  const [messageAttachmentQuery, setMessageAttachmentQuery] = useState('');
  const [isLoadingMessageAttachments, setIsLoadingMessageAttachments] = useState(false);
  const messageAttachmentRequestGate = useRef(createRequestGate());
  const [mediaGallery, setMediaGallery] = useState<ArchiveMediaGalleryItem[]>([]);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(100);
  const [mediaQuery, setMediaQuery] = useState('');
  const [mediaQueryInput, setMediaQueryInput] = useState('');
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [photoAlbums, setPhotoAlbums] = useState<PhotoAlbumRecordSummary[]>([]);
  const [photoAlbumPage, setPhotoAlbumPage] = useState(1);
  const [photoAlbumTotal, setPhotoAlbumTotal] = useState(0);
  const [isLoadingPhotoAlbums, setIsLoadingPhotoAlbums] = useState(false);
  const [albumFilter, setAlbumFilter] = useState('');
  const [photoAlbumCovers, setPhotoAlbumCovers] = useState<Record<number, string>>({});
  const [photoAlbumCoverFailures, setPhotoAlbumCoverFailures] = useState<Record<number, boolean>>({});
  const [selectedPhotoAlbum, setSelectedPhotoAlbum] = useState<PhotoAlbumRecordSummary | null>(null);
  const [photoAlbumDetail, setPhotoAlbumDetail] = useState<PhotoAlbumDetailView | null>(null);
  const [isLoadingPhotoAlbum, setIsLoadingPhotoAlbum] = useState(false);
  const [mediaFilter, setMediaFilter] = useState<ArchiveMediaGalleryFilter>('all');
  const [mediaViewMode, setMediaViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [selectedConversationSummary, setSelectedConversationSummary] = useState<MessageConversationSummary | null>(null);
  const [conversationsPage, setConversationsPage] = useState(1);
  const [conversationsTotal, setConversationsTotal] = useState(0);
  const [conversationFilter, setConversationFilter] = useState('');
  const [conversationAppliedFilter, setConversationAppliedFilter] = useState('');
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const conversationListRequestGate = useRef(createRequestGate());
  const [conversationSearchInput, setConversationSearchInput] = useState('');
  const [conversationSearch, setConversationSearch] = useState('');
  const [openedFromSearch, setOpenedFromSearch] = useState(false);
  const [pendingMessageAnchorId, setPendingMessageAnchorId] = useState<number | null>(null);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  const conversationRequestGate = useRef(createRequestGate());
  const postsRequestGate = useRef(createRequestGate());
  const commentsRequestGate = useRef(createRequestGate());
  const reactionsRequestGate = useRef(createRequestGate());
  const otherActivityRequestGate = useRef(createRequestGate());
  const [activeMedia, setActiveMedia] = useState<{ id: number; mediaKind: string; relativePath: string; dataUrl: string | null; streamUrl: string | null; loading: boolean; error: string | null } | null>(null);
  const [isImportingFriends, setIsImportingFriends] = useState(false);
  const [isImportingAll, setIsImportingAll] = useState(false);
  const [importAllSummary, setImportAllSummary] = useState<ImportAllSupportedDataResult['totals'] | null>(null);
  const [isChoosingFolder, setIsChoosingFolder] = useState(false);
  const [isExportingDatabase, setIsExportingDatabase] = useState(false);
  const [isRestoringDatabase, setIsRestoringDatabase] = useState(false);
  const [databaseBackupStatus, setDatabaseBackupStatus] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isAnyImporting = isImportingAll || isImportingFriends || isImportingMessages || isImportingPosts || isImportingComments || isImportingReactions || isImportingPhotos || isImportingEvents || isImportingMarketplace || isImportingSavedItems;

  useEffect(() => {
    if (!isAnyImporting) setIsImportPaused(false);
  }, [isAnyImporting]);

  useEffect(() => {
    const visibleAlbums = photoAlbums.slice(0, 8);
    const pendingAlbums = visibleAlbums.filter((album) =>
      album.coverAssetId !== null &&
      !photoAlbumCovers[album.id] &&
      !photoAlbumCoverFailures[album.id]
    );
    if (pendingAlbums.length === 0) return;

    // Album covers use the same local streaming protocol as the media viewer.
    // This avoids copying large original images into base64 renderer strings.
    setPhotoAlbumCovers((current) => ({
      ...current,
      ...Object.fromEntries(pendingAlbums.map((album) => [
        album.id,
        getArchiveMediaUrl(album.coverAssetId as number)
      ]))
    }));
  }, [photoAlbums, photoAlbumCovers, photoAlbumCoverFailures]);

  useEffect(() => window.desktopApi.onImportProgress(setImportProgress), []);

  useEffect(() => {
    if (pendingMessageAnchorId === null) return;
    if (activeNavigation !== 'conversations') {
      navigateToSection('conversations', 'conversation-explorer');
      return;
    }
    const anchorId = `message-record-${pendingMessageAnchorId}`;
    if (!document.getElementById(anchorId)) return;
    setPendingMessageAnchorId(null);
    window.requestAnimationFrame(() => {
      document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [activeNavigation, conversationMessages, pendingMessageAnchorId]);


  useEffect(() => {
    if (!semanticSearchStatus?.enabled) return;
    const refresh = () => {
      void window.desktopApi.getSemanticSearchStatus()
        .then(setSemanticSearchStatus)
        .catch(() => undefined);
    };
    const interval = window.setInterval(refresh, 1_500);
    return () => window.clearInterval(interval);
  }, [semanticSearchStatus?.enabled]);

  useEffect(() => {
    if (!visualSearchStatus?.enabled) return;
    const refresh = () => {
      void window.desktopApi.getVisualSearchStatus()
        .then(setVisualSearchStatus)
        .catch(() => undefined);
    };
    const interval = window.setInterval(refresh, 1_500);
    return () => window.clearInterval(interval);
  }, [visualSearchStatus?.enabled]);

  useEffect(() => {
    if (!aiAssistantStatus?.enabled) return;
    const refresh = () => {
      void window.desktopApi.getAiAssistantStatus()
        .then(setAiAssistantStatus)
        .catch(() => undefined);
    };
    const interval = window.setInterval(refresh, 1_500);
    return () => window.clearInterval(interval);
  }, [aiAssistantStatus?.enabled]);

  useEffect(() => {
    void window.desktopApi.getAppInfo()
      .then((info) => setVersion(info.appVersion))
      .catch(() => setError('Could not read application information.'));

    void window.desktopApi.listArchiveSnapshots()
      .then(setSavedBackups)
      .catch(() => setError('Could not load saved backups from the local database.'));

    void window.desktopApi.getArchiveSearchSettings()
      .then(() => {})
      .catch(() => setError('Could not load local search privacy settings.'));
    void window.desktopApi.getSemanticSearchStatus()
      .then(setSemanticSearchStatus)
      .catch(() => setError('Could not load Semantic Search status.'));
    void window.desktopApi.getVisualSearchStatus()
      .then(setVisualSearchStatus)
      .catch(() => setError('Could not load Visual Search status.'));
    void window.desktopApi.getAiAssistantStatus()
      .then(setAiAssistantStatus)
      .catch(() => setError('Could not load AI Assistant status.'));
  }, []);

  async function chooseFolder() {
    conversationRequestGate.current.invalidate();
    postsRequestGate.current.invalidate();
    commentsRequestGate.current.invalidate();
    reactionsRequestGate.current.invalidate();
    setIsLoadingConversation(false);
    setIsLoadingPosts(false);
    setIsLoadingComments(false);
    setIsLoadingReactions(false);
    setIsChoosingFolder(true);
    setActiveNavigation('overview');
    setError(null);
    setSelectedFolder(null);
    setInspection(null);
    setImportIssueReport(null);
    setImportCoverage(null);
    setArchiveFileDirectory(null);
    setFallbackSections([]);
    setFallbackSectionKey('');
    setFallbackQuery('');
    setFallbackAppliedQuery('');
    setFallbackRecords(null);
    setArchiveFileStatus('all');
    setArchiveFileSection('all');
    setArchiveFileQuery('');
    setArchiveFilePage(1);
    setImportProgress(null);
    setSearchResults([]);
    setSearchQuery('');
    setSearchExportStatus('');
    setSearchedQuery(null);
    setSearchedSection('all');
    setComparisonReport(null);
    setMediaGallery([]);
    setMediaTotal(0);
    setMediaFilter('all');
    setMediaQuery('');
    setMediaQueryInput('');
    setMediaPage(1);
    setPhotoAlbums([]);
    setPhotoAlbumCovers({});
    setPhotoAlbumCoverFailures({});
    setAlbumFilter('');
    setSelectedPhotoAlbum(null);
    setPhotoAlbumDetail(null);
    setIsLoadingPhotoAlbum(false);
    setImportAllSummary(null);
    setPhotosImport(null);
    setFriendsImport(null);
    setFriendDirectory(null);
    setEventRecords([]);
    setMarketplaceListings([]);
    setSavedItems([]);
    setFriendTypeFilter('all');
    setFriendQuery('');
    setFriendPage(1);
    setPostsImport(null);
    setPostRecords([]);
    setPostFilter('');
    setMessagesImport(null);
    setReactionsImport(null);
    setReactionRecords([]);
    setReactionFilter('');
    otherActivityRequestGate.current.invalidate();
    setOtherActivityRecords([]);
    setOtherActivityPage(1);
    setOtherActivityTotal(0);
    setOtherActivityAppliedFilter('');
    setOtherActivityFilter('');
    setIsLoadingOtherActivity(false);
    conversationListRequestGate.current.invalidate();
    messageAttachmentRequestGate.current.invalidate();
    setIsLoadingConversations(false);
    setConversations([]);
    setConversationsPage(1);
    setConversationsTotal(0);
    setMessageAttachments([]);
    setMessageAttachmentPage(1);
    setMessageAttachmentTotal(0);
    setMessageAttachmentFilter('all');
    setMessageAttachmentQueryInput('');
    setMessageAttachmentQuery('');
    setIsLoadingMessageAttachments(false);
    setConversationFilter('');
    setConversationAppliedFilter('');
    setSelectedConversationSummary(null);
    setConversationMessages([]);
    setMediaGallery([]);
    setMediaTotal(0);
    setMediaFilter('all');
    setMediaQuery('');
    setMediaQueryInput('');
    setMediaPage(1);
    conversationListRequestGate.current.invalidate();
    messageAttachmentRequestGate.current.invalidate();
    setIsLoadingConversations(false);
    setSelectedConversationId(null);
    setSelectedConversationSummary(null);
    setConversationsPage(1);
    setConversationsTotal(0);
    setMessageAttachments([]);
    setMessageAttachmentPage(1);
    setMessageAttachmentTotal(0);
    setMessageAttachmentFilter('all');
    setMessageAttachmentQueryInput('');
    setMessageAttachmentQuery('');
    setIsLoadingMessageAttachments(false);
    setConversationFilter('');
    setConversationAppliedFilter('');
    setConversationSearchInput('');
    setConversationSearch('');

    try {
      const selection = await window.desktopApi.selectBackupDirectory(accountName);
      if (selection.status === 'cancelled') return;

      setAccountName(selection.accountName);
      const report = await window.desktopApi.inspectSelectedBackup();
      setInspection(report);
      setSelectedFolder(selection.folderName);
      const [media, issues, coverage, backups, files] = await Promise.all([
        window.desktopApi.listMediaForSelectedBackup('all', 1, ''),
        window.desktopApi.listImportIssuesForSelectedBackup(),
        window.desktopApi.getImportCoverageForSelectedBackup(),
        window.desktopApi.listArchiveSnapshots(),
        window.desktopApi.listArchiveFilesForSelectedBackup('all', 'all', '', 1)
      ]);
      setMediaGallery(media.items);
      setMediaTotal(media.total);
      setMediaPage(media.page);
      setMediaPageSize(media.pageSize);
      setImportIssueReport(issues);
      setImportCoverage(coverage);
      setArchiveFileDirectory(files);
      setArchiveFilePage(files.page);
      setSavedBackups(backups);
    } catch {
      setError('The selected folder could not be inspected. Check that it is accessible and try again.');
    } finally {
      setIsChoosingFolder(false);
    }
  }


  async function openSavedBackup(snapshotId: string) {
    conversationRequestGate.current.invalidate();
    setIsLoadingConversation(false);
    setIsChoosingFolder(true);
    setActiveNavigation('overview');
    setError(null);
    setInspection(null);
    setImportIssueReport(null);
    setImportCoverage(null);
    setArchiveFileDirectory(null);
    setFallbackQuery('');
    setFallbackAppliedQuery('');
    setArchiveFileStatus('all');
    setArchiveFileSection('all');
    setArchiveFileQuery('');
    setArchiveFilePage(1);
    setSearchResults([]);
    setSearchQuery('');
    setSearchExportStatus('');
    setSearchedQuery(null);
    setSearchedSection('all');
    setComparisonReport(null);
    setMediaGallery([]);
    setMediaTotal(0);
    setMediaFilter('all');
    setMediaQuery('');
    setMediaQueryInput('');
    setMediaPage(1);
    setPhotoAlbums([]);
    setPhotoAlbumCovers({});
    setPhotoAlbumCoverFailures({});
    setAlbumFilter('');
    setSelectedPhotoAlbum(null);
    setPhotoAlbumDetail(null);
    setIsLoadingPhotoAlbum(false);
    setImportAllSummary(null);
    setPhotosImport(null);
    setFriendsImport(null);
    setFriendDirectory(null);
    setFriendTypeFilter('all');
    setFriendQuery('');
    setFriendPage(1);
    postsRequestGate.current.invalidate();
    commentsRequestGate.current.invalidate();
    reactionsRequestGate.current.invalidate();
    setPostsImport(null);
    setPostRecords([]);
    setPostPage(1);
    setPostTotal(0);
    setPostFilter('');
    setPostAppliedFilter('');
    setPostDateFrom('');
    setPostDateTo('');
    setCommentsImport(null);
    setCommentRecords([]);
    setCommentPage(1);
    setCommentTotal(0);
    setCommentFilter('');
    setCommentAppliedFilter('');
    setCommentDateFrom('');
    setCommentDateTo('');
    setMessagesImport(null);
    setReactionsImport(null);
    setReactionRecords([]);
    setReactionPage(1);
    setReactionTotal(0);
    setReactionFilter('');
    setReactionAppliedFilter('');
    setReactionDateFrom('');
    setReactionDateTo('');
    setConversations([]);
    setConversationMessages([]);
    setPendingMessageAnchorId(null);
    setSelectedConversationId(null);
    setConversationFilter('');
    setConversationSearchInput('');
    setConversationSearch('');
    setActiveMedia(null);
    setMediaFilter('all');
    setMediaQuery('');
    setMediaQueryInput('');
    setMediaPage(1);

    try {
      const report = await window.desktopApi.openSavedSnapshot(snapshotId);
      const saved = savedBackups.find((backup) => backup.id === snapshotId);
      setSelectedFolder(report.archiveName);
      if (saved) setAccountName(saved.accountName);
      setInspection(report);
      const [posts, comments, reactions, otherActivity, foundConversations, media, issues, coverage, albums, friends, files, fallback, events, marketplace, savedItems] = await Promise.all([
        window.desktopApi.listPostsForSelectedBackup(1, '', null, null),
        window.desktopApi.listCommentsForSelectedBackup(1, '', null, null),
        window.desktopApi.listReactionsForSelectedBackup(1, '', null, null),
        window.desktopApi.listOtherActivityForSelectedBackup(1, ''),
        window.desktopApi.listMessagesForSelectedBackup(1, ''),
        window.desktopApi.listMediaForSelectedBackup('all', 1, ''),
        window.desktopApi.listImportIssuesForSelectedBackup(),
        window.desktopApi.getImportCoverageForSelectedBackup(),
        window.desktopApi.listPhotoAlbumsForSelectedBackup(1, ''),
        window.desktopApi.listFriendsDirectoryForSelectedBackup('all', '', 1),
        window.desktopApi.listArchiveFilesForSelectedBackup('all', 'all', '', 1),
        window.desktopApi.listFallbackRecordSectionsForSelectedBackup(),
        window.desktopApi.listEventsForSelectedBackup(),
        window.desktopApi.listMarketplaceForSelectedBackup(),
        window.desktopApi.listSavedItemsForSelectedBackup()
      ]);
      setPostRecords(posts.items);
      setPostPage(posts.page);
      setPostTotal(posts.total);
      setCommentRecords(comments.items);
      setCommentPage(comments.page);
      setCommentTotal(comments.total);
      setReactionRecords(reactions.items);
      setReactionPage(reactions.page);
      setReactionTotal(reactions.total);
      setOtherActivityRecords(otherActivity.items);
      setOtherActivityPage(otherActivity.page);
      setOtherActivityTotal(otherActivity.total);
      setOtherActivityFilter('');
      setOtherActivityAppliedFilter('');
      setConversations(foundConversations.items);
      setConversationsPage(foundConversations.page);
      setConversationsTotal(foundConversations.total);
      setConversationFilter('');
      setConversationAppliedFilter('');
      setSelectedConversationSummary(foundConversations.items[0] ?? null);
      setSelectedConversationId(foundConversations.items[0]?.sourceFileId ?? null);
      setMediaGallery(media.items);
      setMediaTotal(media.total);
      setMediaPage(media.page);
      setPhotoAlbums(albums.items);
      setPhotoAlbumPage(albums.page);
      setPhotoAlbumTotal(albums.total);
      setAlbumFilter('');
      setFriendDirectory(friends);
      setFriendPage(friends.page);
      setImportIssueReport(issues);
      setImportCoverage(coverage);
      setArchiveFileDirectory(files);
      setArchiveFilePage(files.page);
      setFallbackSections(fallback);
      setEventRecords(events);
      setMarketplaceListings(marketplace);
      setSavedItems(savedItems);
      if (fallback.length > 0) await loadFallbackArchiveRecords(fallback[0].sectionKey, 1);
      if (foundConversations.items.length > 0) await loadConversation(foundConversations.items[0].sourceFileId, 1, '');
    } catch {
      setInspection(null);
      setError('Could not reopen this saved backup. Its original folder may have been moved, renamed, or disconnected. Select the original folder or ZIP again to create a fresh inventory.');
    } finally {
      setIsChoosingFolder(false);
    }
  }

  async function loadPhotoAlbums(page: number, query = albumFilter) {
    setIsLoadingPhotoAlbums(true);
    try {
      const result = await window.desktopApi.listPhotoAlbumsForSelectedBackup(page, query.trim().slice(0, 180));
      setPhotoAlbums(result.items);
      setPhotoAlbumPage(result.page);
      setPhotoAlbumTotal(result.total);
      setPhotoAlbumCovers({});
      setPhotoAlbumCoverFailures({});
    } catch {
      setError('The local photo album index could not be loaded.');
    } finally {
      setIsLoadingPhotoAlbums(false);
    }
  }

  async function loadPhotoAlbumDetail(album: PhotoAlbumRecordSummary, page: number) {
    setIsLoadingPhotoAlbum(true);
    try {
      const detail = await window.desktopApi.getPhotoAlbumDetailForSelectedBackup(album.id, page);
      setPhotoAlbumDetail(detail);
    } catch {
      setError('This photo album could not be opened from the selected backup.');
    } finally {
      setIsLoadingPhotoAlbum(false);
    }
  }

  function openPhotoAlbum(album: PhotoAlbumRecordSummary) {
    setSelectedPhotoAlbum(album);
    setPhotoAlbumDetail(null);
    void loadPhotoAlbumDetail(album, 1);
  }

  function closePhotoAlbum() {
    setSelectedPhotoAlbum(null);
    setPhotoAlbumDetail(null);
    setIsLoadingPhotoAlbum(false);
  }

  async function loadFallbackArchiveRecords(
    sectionKey: string,
    page: number,
    query = fallbackAppliedQuery
  ) {
    const appliedQuery = query.trim().slice(0, 120);
    setIsLoadingFallbackRecords(true);
    setFallbackSectionKey(sectionKey);
    setFallbackAppliedQuery(appliedQuery);
    try {
      const result = await window.desktopApi.listFallbackArchiveRecordsForSelectedBackup(sectionKey, page, appliedQuery);
      setFallbackRecords(result);
    } catch {
      setFallbackRecords(null);
      setError('The preserved archive records could not be loaded.');
    } finally {
      setIsLoadingFallbackRecords(false);
    }
  }

  async function loadMediaGallery(
    filter: ArchiveMediaGalleryFilter = mediaFilter,
    page: number = mediaPage,
    query: string = mediaQuery,
    pageSize: number = mediaPageSize
  ) {
    setIsLoadingMedia(true);
    try {
      const boundedQuery = query.trim().slice(0, 180);
      const result = await window.desktopApi.listMediaForSelectedBackup(filter, page, boundedQuery, pageSize);
      setMediaGallery(result.items);
      setMediaTotal(result.total);
      setMediaPage(result.page);
      setMediaPageSize(result.pageSize);
      setMediaFilter(filter);
      setMediaQuery(boundedQuery);
      setMediaQueryInput(boundedQuery);
    } catch {
      setError('The local media index could not be refreshed.');
    } finally {
      setIsLoadingMedia(false);
    }
  }

  async function refreshMediaGallery() {
    await loadMediaGallery(mediaFilter, mediaPage, mediaQuery);
  }

  async function refreshImportIssues() {
    setIsRefreshingImportIssues(true);
    try {
      setImportIssueReport(await window.desktopApi.listImportIssuesForSelectedBackup());
    } catch {
      setError('The import diagnostics report could not be refreshed.');
    } finally {
      setIsRefreshingImportIssues(false);
    }
  }

  async function refreshImportCoverage() {
    setIsRefreshingImportCoverage(true);
    try {
      const [coverage, files] = await Promise.all([
        window.desktopApi.getImportCoverageForSelectedBackup(),
        window.desktopApi.listArchiveFilesForSelectedBackup(archiveFileStatus, archiveFileSection, archiveFileQuery, archiveFilePage)
      ]);
      setImportCoverage(coverage);
      setArchiveFileDirectory(files);
      setArchiveFilePage(files.page);
    } catch {
      setError('The archive import coverage could not be refreshed.');
    } finally {
      setIsRefreshingImportCoverage(false);
    }
  }

  function updateArchiveSearchQuery(value: string): void {
    setSearchQuery(value);
    setSearchResults([]);
    setSearchedQuery(null);
    setSearchExportStatus('');
  }

  function submitTopbarSearch(): void {
    const query = searchQuery.trim();
    if (!inspection || !query || isSearching || isAnyImporting) return;
    setSearchMode('exact');
    setSearchSection('all');
    navigateToSection('search', 'unified-search-panel');
    void runArchiveSearch(1, { query, mode: 'exact', section: 'all' });
  }

  function openTopbarAssistant(): void {
    if (!inspection || isAnyImporting) return;
    navigateToSection('search', 'archive-assistant-panel');
  }

  async function runArchiveSearch(
    page = 1,
    overrides?: { query?: string; mode?: ArchiveSearchMode; section?: string }
  ) {
    const requestedPage = Math.max(1, Math.floor(page));
    const resultOffset = (requestedPage - 1) * ARCHIVE_SEARCH_PAGE_SIZE;
    const query = overrides?.query ?? searchQuery;
    const effectiveMode = overrides?.mode ?? searchMode;
    const effectiveSection = overrides?.section ?? searchSection;
    const section = effectiveSection === 'all' ? null : effectiveSection;
    setIsSearching(true);
    setSearchExportStatus('');
    setSearchedQuery(null);
    setError(null);
    try {
      const visualMode = effectiveMode === 'visual';
      const results = await window.desktopApi.searchRecordsForSelectedBackup(
        query, section, effectiveMode, searchThreshold,
        visualMode ? null : (searchDateFrom || null), visualMode ? null : (searchDateTo || null), resultOffset
      );
      setSearchPage(requestedPage);
      setSearchResults(results);
      setSearchedQuery(query);
      setSearchedSection(effectiveSection);
      setSearchedMode(effectiveMode);
      setSearchedThreshold(searchThreshold);
      setSearchedDateFrom(visualMode ? '' : searchDateFrom);
      setSearchedDateTo(visualMode ? '' : searchDateTo);
    } catch {
      setSearchResults([]);
      setError('Search could not be completed. Try a shorter search phrase.');
    } finally {
      setIsSearching(false);
    }
  }

  async function updateSemanticSearchSetting(enabled: boolean) {
    setIsUpdatingSemanticSearch(true);
    setError(null);
    try {
      const status = await window.desktopApi.setSemanticSearchEnabled(enabled);
      setSemanticSearchStatus(status);
      setSearchResults([]);
      setSearchedQuery(null);
      setSearchExportStatus('');
    } catch {
      setError('Semantic Search could not be enabled or disabled.');
      const status = await window.desktopApi.getSemanticSearchStatus().catch(() => null);
      if (status) setSemanticSearchStatus(status);
    } finally {
      setIsUpdatingSemanticSearch(false);
    }
  }

  async function retrySemanticIndexing() {
    setIsUpdatingSemanticSearch(true);
    setError(null);
    try {
      const status = await window.desktopApi.retrySemanticIndexing();
      setSemanticSearchStatus(status);
    } catch {
      setError('Semantic indexing could not be restarted.');
    } finally {
      setIsUpdatingSemanticSearch(false);
    }
  }

  async function updateVisualSearchSetting(enabled: boolean) {
    setIsUpdatingVisualSearch(true);
    setError(null);
    try {
      const status = await window.desktopApi.setVisualSearchEnabled(enabled);
      setVisualSearchStatus(status);
      if (!enabled && searchMode === 'visual') setSearchMode('exact');
      setSearchResults([]);
      setSearchedQuery(null);
      setSearchExportStatus('');
    } catch {
      setError('Visual Search could not be enabled or disabled.');
      const status = await window.desktopApi.getVisualSearchStatus().catch(() => null);
      if (status) setVisualSearchStatus(status);
    } finally {
      setIsUpdatingVisualSearch(false);
    }
  }

  async function retryVisualSearchIndexing() {
    setIsUpdatingVisualSearch(true);
    setError(null);
    try {
      setVisualSearchStatus(await window.desktopApi.retryVisualSearchIndexing());
    } catch {
      setError('Visual indexing could not be restarted.');
    } finally {
      setIsUpdatingVisualSearch(false);
    }
  }

  async function updateAiAssistantSetting(enabled: boolean) {
    setIsUpdatingAiAssistant(true);
    setError(null);
    try {
      const status = await window.desktopApi.setAiAssistantEnabled(enabled);
      setAiAssistantStatus(status);
      if (!enabled) setAssistantConversation([]);
    } catch {
      setError('The local AI Assistant setting could not be updated.');
      const status = await window.desktopApi.getAiAssistantStatus().catch(() => null);
      if (status) setAiAssistantStatus(status);
    } finally {
      setIsUpdatingAiAssistant(false);
    }
  }

  async function retryAiAssistantModel() {
    setIsUpdatingAiAssistant(true);
    setError(null);
    try {
      const status = await window.desktopApi.setAiAssistantEnabled(true);
      setAiAssistantStatus(status);
    } catch {
      setError('The local AI Assistant model could not be prepared.');
    } finally {
      setIsUpdatingAiAssistant(false);
    }
  }

  async function askArchiveAssistant() {
    const question = assistantQuestion.trim();
    if (question.length < 2 || !aiAssistantStatus?.enabled) return;
    if (assistantCompareMode && (
      !comparisonBaselineId || !comparisonTargetId || comparisonBaselineId === comparisonTargetId
    )) {
      setError('Choose two different backups from the same account to compare.');
      return;
    }
    setIsAskingAssistant(true);
    setError(null);
    try {
      const history: AiAssistantHistoryMessage[] = assistantConversation
        .slice(-6)
        .flatMap((turn) => [
          { role: 'user' as const, content: turn.question },
          { role: 'assistant' as const, content: turn.response.answer }
        ]);
      const response = await window.desktopApi.askArchiveAssistant(
        question,
        assistantSection === 'all' ? null : assistantSection,
        history,
        assistantCompareMode
          ? { baselineSnapshotId: comparisonBaselineId, comparedSnapshotId: comparisonTargetId }
          : null
      );
      setAssistantConversation((current) => [...current, { question, response }].slice(-8));
      setAssistantQuestion('');
    } catch {
      setError('The local assistant could not complete this question. Check its model status and try again.');
      const status = await window.desktopApi.getAiAssistantStatus().catch(() => null);
      if (status) setAiAssistantStatus(status);
    } finally {
      setIsAskingAssistant(false);
    }
  }

  async function openArchiveMessage(sourceFileId: number, recordId: number, snapshotId?: string) {
    if (snapshotId && snapshotId !== inspection?.snapshotId) await openSavedBackup(snapshotId);
    const conversation = await window.desktopApi.getMessageConversationSummary(sourceFileId);
    if (!conversation) {
      setError('The original conversation for this message could not be found in the selected backup.');
      return;
    }
    setSelectedConversationSummary(conversation);
    setConversationSearchInput('');
    setConversationSearch('');
    setOpenedFromSearch(true);
    setPendingMessageAnchorId(recordId);
    setActiveNavigation('conversations');
    await loadConversation(sourceFileId, 1, '', recordId);
  }

  async function openArchiveSearchResult(result: ArchiveSearchResult) {
    if (result.sectionKey === 'messages' && result.sourceFileId !== undefined) {
      await openArchiveMessage(result.sourceFileId, result.id);
      return;
    }
    setOpenedFromSearch(true);
    await loadArchiveFiles('all', 'all', result.sourcePath, 1);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => navigateToSection('files', 'archive-files-workspace')));
  }

  function returnToSearchResults() {
    setOpenedFromSearch(false);
    navigateToSection('search', 'unified-search-panel');
  }

  async function openAssistantSource(source: ArchiveAssistantAnswer['citations'][number]) {
    if (source.sectionKey === 'messages' && source.sourceFileId !== undefined) {
      await openArchiveMessage(source.sourceFileId, source.recordId, source.snapshotId);
      return;
    }
    if (source.snapshotId && source.snapshotId !== inspection?.snapshotId) await openSavedBackup(source.snapshotId);
    setOpenedFromSearch(true);
    await loadArchiveFiles('all', 'all', source.sourcePath, 1);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => navigateToSection('files', 'archive-files-workspace')));
  }

  async function exportArchiveSearch() {
    if (searchedQuery === null) return;
    setSearchExportStatus('');
    setError(null);
    try {
      const result = await window.desktopApi.exportSearchResultsForSelectedBackup(
        searchedQuery, searchedSection === 'all' ? null : searchedSection, searchedMode, searchedThreshold,
        searchedDateFrom || null, searchedDateTo || null, (searchPage - 1) * ARCHIVE_SEARCH_PAGE_SIZE
      );
      setSearchExportStatus(result.status === 'saved'
        ? `Saved ${result.recordsExported} records to ${result.fileName}.`
        : 'Export cancelled.');
    } catch {
      setError('Search results could not be exported.');
    }
  }

  async function exportLocalDatabaseBackup() {
    setIsExportingDatabase(true);
    setDatabaseBackupStatus('');
    setError(null);
    try {
      const result = await window.desktopApi.exportLocalDatabaseBackup();
      setDatabaseBackupStatus(result.status === 'saved'
        ? `Exported ${result.fileName} · ${(result.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
        : 'Database backup export cancelled.');
    } catch {
      setError('The application database backup could not be exported. Finish any active import and try again.');
    } finally {
      setIsExportingDatabase(false);
    }
  }

  async function restoreLocalDatabaseBackup() {
    setIsRestoringDatabase(true);
    setDatabaseBackupStatus('Choose a database backup to validate.');
    setError(null);
    try {
      const result = await window.desktopApi.restoreLocalDatabaseBackup();
      setDatabaseBackupStatus(result.status === 'restarting'
        ? 'Restoring the selected database and restarting…'
        : 'Database restore cancelled.');
    } catch {
      setDatabaseBackupStatus('');
      setError('The selected file could not be restored. The current local archive database has been left unchanged.');
    } finally {
      setIsRestoringDatabase(false);
    }
  }

  async function loadComparisonChanges(
    baselineId: string,
    comparedId: string,
    filter: ArchiveComparisonChangeKind,
    sectionKey: string,
    query: string,
    page: number
  ) {
    setIsLoadingComparisonChanges(true);
    setComparisonChangeFilter(filter);
    setComparisonChangeSection(sectionKey);
    setComparisonChangeQuery(query);
    setComparisonChangePage(page);
    setComparisonExportStatus('');
    try {
      const result = await window.desktopApi.listArchiveComparisonChanges(
        baselineId, comparedId, filter, sectionKey, query, page
      );
      setComparisonChanges(result);
      setComparisonAppliedQuery(query);
      setComparisonChangePage(result.page);
    } catch {
      setComparisonChanges(null);
      setError('The detailed comparison could not be loaded. Run the comparison again and retry.');
    } finally {
      setIsLoadingComparisonChanges(false);
    }
  }

  async function exportComparisonChanges() {
    setComparisonExportStatus('');
    setError(null);
    try {
      const result = await window.desktopApi.exportArchiveComparisonChanges(
        comparisonBaselineId,
        comparisonTargetId,
        comparisonChangeFilter,
        comparisonChangeSection,
        comparisonAppliedQuery,
        comparisonExportFormat
      );
      setComparisonExportStatus(result.status === 'saved'
        ? result.recordsExported.toLocaleString() + ' changes exported to ' + result.fileName
        : 'Comparison export cancelled.');
    } catch {
      setError('The comparison could not be exported. Narrow the filters and try again.');
    }
  }

  async function compareBackups() {
    setIsComparingBackups(true);
    setComparisonReport(null);
    setComparisonChanges(null);
    setComparisonChangeFilter('all');
    setComparisonChangeSection('all');
    setComparisonChangeQuery('');
    setComparisonAppliedQuery('');
    setComparisonChangePage(1);
    setComparisonExportStatus('');
    setError(null);
    try {
      const report = await window.desktopApi.compareArchiveSnapshots(comparisonBaselineId, comparisonTargetId);
      setComparisonReport(report);
      await loadComparisonChanges(comparisonBaselineId, comparisonTargetId, 'all', 'all', '', 1);
    } catch {
      setError('These backups could not be compared. Choose two different backups belonging to the same account.');
    } finally {
      setIsComparingBackups(false);
    }
  }

  async function importPosts() {
    setIsImportingPosts(true);
    setError(null);
    try {
      const result = await window.desktopApi.importPostsForSelectedBackup();
      setPostsImport(result);
      await loadPostActivity(1, postAppliedFilter);
      await refreshMediaGallery();
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
    } catch {
      setError('Posts data could not be imported. Check the local import report.');
    } finally {
      setIsImportingPosts(false);
    }
  }

  async function importComments() {
    setIsImportingComments(true);
    setError(null);
    try {
      const result = await window.desktopApi.importCommentsForSelectedBackup();
      setCommentsImport(result);
      await loadCommentActivity(1, commentAppliedFilter);
      await refreshMediaGallery();
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
    } catch {
      setError('Comments data could not be imported. Check the local import report.');
    } finally {
      setIsImportingComments(false);
    }
  }

  async function loadFriendsDirectory(filter: FriendDirectoryFilter, query: string, page: number) {
    setIsLoadingFriends(true);
    setFriendTypeFilter(filter);
    setFriendQuery(query);
    setFriendPage(page);
    try {
      const result = await window.desktopApi.listFriendsDirectoryForSelectedBackup(filter, query, page);
      setFriendDirectory(result);
      setFriendPage(result.page);
    } catch {
      setError('The Friends directory could not be loaded. Import Friends first and try again.');
    } finally {
      setIsLoadingFriends(false);
    }
  }

  async function openExternalLink(url: string) {
    try {
      await window.desktopApi.openExternalUrl(url);
    } catch {
      setError('This external link could not be opened. Only valid HTTP and HTTPS links are allowed.');
    }
  }

  async function loadEvents() {
    setIsLoadingEvents(true);
    try {
      setEventRecords(await window.desktopApi.listEventsForSelectedBackup());
    } catch {
      setError('The Events workspace could not be loaded. Import Events first and try again.');
    } finally {
      setIsLoadingEvents(false);
    }
  }

  async function importEvents() {
    setIsImportingEvents(true);
    setError(null);
    try {
      await window.desktopApi.importEventsForSelectedBackup();
      await loadEvents();
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
    } catch {
      setError('Events data could not be imported. Check the local import report.');
    } finally {
      setIsImportingEvents(false);
    }
  }

  async function loadMarketplace() {
    setIsLoadingMarketplace(true);
    try { setMarketplaceListings(await window.desktopApi.listMarketplaceForSelectedBackup()); }
    catch { setError('The Marketplace workspace could not be loaded.'); }
    finally { setIsLoadingMarketplace(false); }
  }

  async function importMarketplace() {
    setIsImportingMarketplace(true);
    setError(null);
    try {
      await window.desktopApi.importMarketplaceForSelectedBackup();
      await loadMarketplace();
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
    } catch { setError('Marketplace listings could not be imported. Check the local import report.'); }
    finally { setIsImportingMarketplace(false); }
  }

  async function loadSavedItems() {
    setIsLoadingSavedItems(true);
    try { setSavedItems(await window.desktopApi.listSavedItemsForSelectedBackup()); }
    catch { setError('Saved Items could not be loaded.'); }
    finally { setIsLoadingSavedItems(false); }
  }

  async function importSavedItems() {
    setIsImportingSavedItems(true);
    setError(null);
    try {
      await window.desktopApi.importSavedItemsForSelectedBackup();
      await loadSavedItems();
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
    } catch { setError('Saved Items could not be imported. Check the local import report.'); }
    finally { setIsImportingSavedItems(false); }
  }

  async function loadArchiveFiles(status: ArchiveFileStatus, sectionKey: string, query: string, page: number) {
    setIsLoadingArchiveFiles(true);
    setArchiveFileStatus(status);
    setArchiveFileSection(sectionKey);
    setArchiveFileQuery(query);
    setArchiveFilePage(page);
    try {
      const result = await window.desktopApi.listArchiveFilesForSelectedBackup(status, sectionKey, query, page);
      setArchiveFileDirectory(result);
      setSelectedArchiveFile(result.records[0] ?? null);
      setArchiveFilePage(result.page);
    } catch {
      setError('The archive file inventory could not be loaded. Inspect the backup again and retry.');
    } finally {
      setIsLoadingArchiveFiles(false);
    }
  }

  async function exportDiagnosticSample() {
    setIsCreatingDiagnosticSample(true);
    setDiagnosticSampleStatus('');
    setError(null);
    try {
      const result = await window.desktopApi.exportDiagnosticSample();
      if (result.status === 'saved') {
        setDiagnosticSampleStatus(`Saved ${result.fileName}: ${result.filesAnalyzed.toLocaleString()} anonymized structure samples across ${result.sections.toLocaleString()} sections.`);
      }
    } catch {
      setError('The anonymized diagnostic sample could not be created. Check that the selected backup is still available.');
    } finally {
      setIsCreatingDiagnosticSample(false);
    }
  }

  function navigateToSection(section: string, _targetId: string) {
    setActiveNavigation(section);
  }

  useEffect(() => {
    const workspace = document.getElementById('workspace-content');
    if (workspace) workspace.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeNavigation]);

  async function importFriends() {
    setIsImportingFriends(true);
    setError(null);

    try {
      const result = await window.desktopApi.importFriendsForSelectedBackup();
      setFriendsImport(result);
      await loadFriendsDirectory('all', '', 1);
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
    } catch {
      setError('Friends data could not be imported. Check the local import report.');
    } finally {
      setIsImportingFriends(false);
    }
  }

  async function toggleImportPause() {
    try {
      const changed = isImportPaused
        ? await window.desktopApi.resumeImport()
        : await window.desktopApi.pauseImport();
      if (changed) setIsImportPaused(!isImportPaused);
    } catch {
      setError('The import pause request could not be applied. The current file remains safe.');
    }
  }

  async function importAllSupportedData() {
    setIsImportingAll(true);
    setImportAllSummary(null);
    setSelectedPhotoAlbum(null);
    setPhotoAlbumDetail(null);
    setError(null);
    try {
      const result = await window.desktopApi.importAllSupportedDataForSelectedBackup();
      setFriendsImport(result.sections.friends);
      setMessagesImport(result.sections.messages);
      setPostsImport(result.sections.posts);
      setCommentsImport(result.sections.comments);
      setReactionsImport(result.sections.reactions);
      setPhotosImport(result.sections.photosAndVideos);

      const [posts, comments, reactions, foundConversations, albums, friends, fallback, events, marketplace, savedItems] = await Promise.all([
        window.desktopApi.listPostsForSelectedBackup(1, '', null, null),
        window.desktopApi.listCommentsForSelectedBackup(1, '', null, null),
        window.desktopApi.listReactionsForSelectedBackup(1, '', null, null),
        window.desktopApi.listMessagesForSelectedBackup(1, ''),
        window.desktopApi.listPhotoAlbumsForSelectedBackup(1, ''),
        window.desktopApi.listFriendsDirectoryForSelectedBackup('all', '', 1),
        window.desktopApi.listFallbackRecordSectionsForSelectedBackup(),
        window.desktopApi.listEventsForSelectedBackup(),
        window.desktopApi.listMarketplaceForSelectedBackup(),
        window.desktopApi.listSavedItemsForSelectedBackup()
      ]);
      setPostRecords(posts.items);
      setPostPage(posts.page);
      setPostTotal(posts.total);
      setCommentRecords(comments.items);
      setCommentPage(comments.page);
      setCommentTotal(comments.total);
      setReactionRecords(reactions.items);
      setReactionPage(reactions.page);
      setReactionTotal(reactions.total);
      setConversations(foundConversations.items);
      setConversationsPage(foundConversations.page);
      setConversationsTotal(foundConversations.total);
      setConversationFilter('');
      setConversationAppliedFilter('');
      setSelectedConversationSummary(foundConversations.items[0] ?? null);
      setPhotoAlbums(albums.items);
      setPhotoAlbumPage(albums.page);
      setPhotoAlbumTotal(albums.total);
      setAlbumFilter('');
      setFriendDirectory(friends);
      setFriendTypeFilter('all');
      setFriendQuery('');
      setFriendPage(friends.page);
      setFallbackSections(fallback);
      setEventRecords(events);
      setMarketplaceListings(marketplace);
      setSavedItems(savedItems);
      if (fallback.length > 0) await loadFallbackArchiveRecords(fallback[0].sectionKey, 1);
      else { setFallbackSectionKey(''); setFallbackRecords(null); }
      if (foundConversations.items.length > 0) {
        setSelectedConversationId(foundConversations.items[0].sourceFileId);
        await loadConversation(foundConversations.items[0].sourceFileId, 1, '');
      } else {
        conversationRequestGate.current.invalidate();
        setIsLoadingConversation(false);
        setSelectedConversationId(null);
        setSelectedConversationSummary(null);
        setConversationsTotal(0);
        setConversationMessages([]);
      }

      await refreshMediaGallery();
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
      setImportAllSummary(result.totals);
    } catch {
      setError('The supported archive import could not be completed. Review the local import report and retry.');
    } finally {
      setIsImportingAll(false);
    }
  }

  async function loadPostActivity(page = 1, query = postAppliedFilter, dateFrom = postDateFrom, dateTo = postDateTo) {
    const requestId = postsRequestGate.current.begin();
    setIsLoadingPosts(true);
    try {
      const result = await window.desktopApi.listPostsForSelectedBackup(page, query, dateFrom || null, dateTo || null);
      if (!postsRequestGate.current.isCurrent(requestId)) return;
      setPostRecords(result.items);
      setPostPage(result.page);
      setPostTotal(result.total);
      setPostAppliedFilter(query);
    } catch {
      if (postsRequestGate.current.isCurrent(requestId)) setError('Posts could not be loaded from the selected backup.');
    } finally {
      if (postsRequestGate.current.isCurrent(requestId)) setIsLoadingPosts(false);
    }
  }

  function applyPostFilter() { void loadPostActivity(1, postFilter.trim()); }

  async function loadCommentActivity(page = 1, query = commentAppliedFilter, dateFrom = commentDateFrom, dateTo = commentDateTo) {
    const requestId = commentsRequestGate.current.begin();
    setIsLoadingComments(true);
    try {
      const result = await window.desktopApi.listCommentsForSelectedBackup(page, query, dateFrom || null, dateTo || null);
      if (!commentsRequestGate.current.isCurrent(requestId)) return;
      setCommentRecords(result.items);
      setCommentPage(result.page);
      setCommentTotal(result.total);
      setCommentAppliedFilter(query);
    } catch {
      if (commentsRequestGate.current.isCurrent(requestId)) setError('Comments could not be loaded from the selected backup.');
    } finally {
      if (commentsRequestGate.current.isCurrent(requestId)) setIsLoadingComments(false);
    }
  }

  function applyCommentFilter() { void loadCommentActivity(1, commentFilter.trim()); }

  async function loadReactionActivity(page = 1, query = reactionAppliedFilter, dateFrom = reactionDateFrom, dateTo = reactionDateTo) {
    const requestId = reactionsRequestGate.current.begin();
    setIsLoadingReactions(true);
    try {
      const result = await window.desktopApi.listReactionsForSelectedBackup(page, query, dateFrom || null, dateTo || null);
      if (!reactionsRequestGate.current.isCurrent(requestId)) return;
      setReactionRecords(result.items);
      setReactionPage(result.page);
      setReactionTotal(result.total);
      setReactionAppliedFilter(query);
    } catch {
      if (reactionsRequestGate.current.isCurrent(requestId)) setError('Likes & Reactions could not be loaded from the selected backup.');
    } finally {
      if (reactionsRequestGate.current.isCurrent(requestId)) setIsLoadingReactions(false);
    }
  }

  function applyReactionFilter() { void loadReactionActivity(1, reactionFilter.trim()); }

  async function loadOtherActivity(page = 1, query = otherActivityAppliedFilter) {
    const requestId = otherActivityRequestGate.current.begin();
    setIsLoadingOtherActivity(true);
    try {
      const result = await window.desktopApi.listOtherActivityForSelectedBackup(page, query);
      if (!otherActivityRequestGate.current.isCurrent(requestId)) return;
      setOtherActivityRecords(result.items);
      setOtherActivityPage(result.page);
      setOtherActivityTotal(result.total);
      setOtherActivityAppliedFilter(query);
    } catch {
      if (otherActivityRequestGate.current.isCurrent(requestId)) {
        setError('Other Activity records could not be loaded from the selected backup.');
      }
    } finally {
      if (otherActivityRequestGate.current.isCurrent(requestId)) setIsLoadingOtherActivity(false);
    }
  }

  function applyOtherActivityFilter() { void loadOtherActivity(1, otherActivityFilter.trim()); }


  async function loadMessageAttachments(
    page = 1,
    filter: MessageMediaGalleryFilter = messageAttachmentFilter,
    query = messageAttachmentQuery
  ) {
    const requestId = messageAttachmentRequestGate.current.begin();
    setIsLoadingMessageAttachments(true);
    try {
      const boundedQuery = query.trim().slice(0, 180);
      const result = await window.desktopApi.listMessageMediaForSelectedBackup(page, filter, boundedQuery);
      if (!messageAttachmentRequestGate.current.isCurrent(requestId)) return;
      setMessageAttachments(result.items);
      setMessageAttachmentPage(result.page);
      setMessageAttachmentTotal(result.total);
      setMessageAttachmentFilter(filter);
      setMessageAttachmentQuery(boundedQuery);
      setMessageAttachmentQueryInput(boundedQuery);
    } catch {
      if (messageAttachmentRequestGate.current.isCurrent(requestId)) {
        setError('Message attachments could not be loaded from the selected backup.');
      }
    } finally {
      if (messageAttachmentRequestGate.current.isCurrent(requestId)) {
        setIsLoadingMessageAttachments(false);
      }
    }
  }

  async function loadConversationDirectory(page = 1, query = conversationAppliedFilter) {
    const requestId = conversationListRequestGate.current.begin();
    setIsLoadingConversations(true);
    try {
      const result = await window.desktopApi.listMessagesForSelectedBackup(page, query);
      if (!conversationListRequestGate.current.isCurrent(requestId)) return;
      setConversations(result.items);
      setConversationsPage(result.page);
      setConversationsTotal(result.total);
      setConversationAppliedFilter(query);
    } catch {
      if (conversationListRequestGate.current.isCurrent(requestId)) {
        setError('The conversation list could not be loaded from the selected backup.');
      }
    } finally {
      if (conversationListRequestGate.current.isCurrent(requestId)) setIsLoadingConversations(false);
    }
  }

  function applyConversationFilter() {
    const query = conversationFilter.trim();
    setConversationFilter(query);
    void loadConversationDirectory(1, query);
  }

  function openConversation(conversation: MessageConversationSummary) {
    setSelectedConversationSummary(conversation);
    setConversationSearchInput('');
    setConversationSearch('');
    setConversationMessages([]);
    setConversationTotal(0);
    setConversationPage(1);
    setPendingMessageAnchorId(null);
    setOpenedFromSearch(false);
    void loadConversation(conversation.sourceFileId, 1, '');
  }

  async function loadConversation(sourceFileId: number, page = 1, searchQuery = conversationSearch, anchorRecordId?: number) {
    const requestId = conversationRequestGate.current.begin();
    if (selectedConversationId !== sourceFileId) {
      setConversationMessages([]);
      setConversationTotal(0);
      setConversationPage(1);
    }
    setSelectedConversationId(sourceFileId);
    setIsLoadingConversation(true);
    try {
      const result = await window.desktopApi.getMessagesForSelectedConversation(sourceFileId, page, searchQuery, anchorRecordId);
      const withPreviews = result.records.map((message) => ({
        ...message,
        media: message.media.map((media) => (
          media.mediaKind === 'image' || media.mediaKind === 'sticker'
            ? { ...media, previewUrl: getArchiveMediaUrl(media.id) }
            : media
        ))
      }));
      if (!conversationRequestGate.current.isCurrent(requestId)) return;
      setConversationMessages(withPreviews);
      setConversationPage(result.page);
      setConversationPageSize(result.pageSize);
      setConversationTotal(result.total);
    } catch {
      if (!conversationRequestGate.current.isCurrent(requestId)) return;
      setError('This conversation could not be opened from the selected backup.');
      setConversationMessages([]);
      if (anchorRecordId !== undefined) setPendingMessageAnchorId(null);
    } finally {
      if (conversationRequestGate.current.isCurrent(requestId)) setIsLoadingConversation(false);
    }
  }

  function runConversationSearch() {
    if (selectedConversationId === null) return;
    const query = conversationSearchInput.trim();
    setConversationSearch(query);
    setConversationMessages([]);
    setConversationTotal(0);
    setConversationPage(1);
    void loadConversation(selectedConversationId, 1, query);
  }

  function clearConversationSearch() {
    setConversationSearchInput('');
    setConversationSearch('');
    setConversationMessages([]);
    setConversationTotal(0);
    setConversationPage(1);
    if (selectedConversationId !== null) void loadConversation(selectedConversationId, 1, '');
  }

  function openMedia(media: { id: number; mediaKind: string; relativePath: string }) {
    const streamableKinds = new Set(['image', 'sticker', 'video', 'audio']);
    const streamUrl = streamableKinds.has(media.mediaKind)
      ? getArchiveMediaUrl(media.id)
      : null;
    setActiveMedia({
      ...media,
      dataUrl: null,
      streamUrl,
      loading: false,
      error: streamUrl === null ? 'Preview unavailable. The file type is not supported.' : null
    });
  }

  async function importReactions() {
    setIsImportingReactions(true);
    setError(null);
    try {
      const result = await window.desktopApi.importReactionsForSelectedBackup();
      setReactionsImport(result);
      await loadReactionActivity(1, reactionAppliedFilter);
      await refreshMediaGallery();
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
    } catch {
      setError('Likes & Reactions data could not be imported. Check the local import report.');
    } finally {
      setIsImportingReactions(false);
    }
  }

  async function importPhotosAndVideos() {
    setIsImportingPhotos(true);
    setError(null);
    setSelectedPhotoAlbum(null);
    setPhotoAlbumDetail(null);
    try {
      const result = await window.desktopApi.importPhotosAndVideosForSelectedBackup();
      setPhotosImport(result);
      await loadPhotoAlbums(1, albumFilter);
      await refreshMediaGallery();
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
    } catch {
      setError('Photos & Videos data could not be imported. Check the local import report.');
    } finally {
      setIsImportingPhotos(false);
    }
  }

  async function importMessages() {
    setIsImportingMessages(true);
    setError(null);
    try {
      const result = await window.desktopApi.importMessagesForSelectedBackup();
      setMessagesImport(result);
      const foundConversations = await window.desktopApi.listMessagesForSelectedBackup(1, '');
      setConversations(foundConversations.items);
      setConversationsPage(foundConversations.page);
      setConversationsTotal(foundConversations.total);
      setConversationFilter('');
      setConversationAppliedFilter('');
      setSelectedConversationSummary(foundConversations.items[0] ?? null);
      setSelectedConversationId(foundConversations.items[0]?.sourceFileId ?? null);
      setActiveNavigation('conversations');
      await refreshMediaGallery();
      await refreshImportIssues();
      await refreshImportCoverage();
      setSavedBackups(await window.desktopApi.listArchiveSnapshots());
      if (foundConversations.items.length > 0) await loadConversation(foundConversations.items[0].sourceFileId, 1, '');
    } catch {
      setError('Messages data could not be imported. Check the local import report.');
    } finally {
      setIsImportingMessages(false);
    }
  }

  const selectedConversation = conversations.find((item) => item.sourceFileId === selectedConversationId)
    ?? (selectedConversationSummary?.sourceFileId === selectedConversationId ? selectedConversationSummary : null);
  const visibleMedia = mediaGallery;

  const groupsFallbackSection = fallbackSections.find((section) => section.sectionKey === 'groups') ?? null;
  const nonGroupFallbackSections = fallbackSections.filter((section) => section.sectionKey !== 'groups');


  const model = {
    accountName,
    activeMedia,
    activeNavigation,
    aiAssistantStatus,
    albumFilter,
    applyConversationFilter,
    archiveFileDirectory,
    archiveFileQuery,
    archiveFileSection,
    archiveFileStatus,
    askArchiveAssistant,
    assistantConversation,
    assistantQuestion,
    chooseFolder,
    clearConversationSearch,
    closePhotoAlbum,
    commentDateFrom,
    commentDateTo,
    commentFilter,
    commentPage,
    commentRecords,
    commentTotal,
    conversationAppliedFilter,
    conversationFilter,
    conversationMessages,
    conversationPage,
    conversationPageSize,
    conversationSearch,
    conversationSearchInput,
    conversationTotal,
    conversations,
    conversationsPage,
    conversationsTotal,
    databaseBackupStatus,
    diagnosticSampleStatus,
    error,
    eventRecords,
    exportDiagnosticSample,
    exportLocalDatabaseBackup,
    fallbackAppliedQuery,
    fallbackQuery,
    fallbackRecords,
    fallbackSectionKey,
    friendDirectory,
    friendQuery,
    friendTypeFilter,
    groupsFallbackSection,
    importAllSummary,
    importAllSupportedData,
    importCoverage,
    importIssueReport,
    importProgress,
    inspection,
    isAnyImporting,
    isAskingAssistant,
    isChoosingFolder,
    isCreatingDiagnosticSample,
    isExportingDatabase,
    isImportPaused,
    isImportingAll,
    isLoadingArchiveFiles,
    isLoadingComments,
    isLoadingConversation,
    isLoadingConversations,
    isLoadingEvents,
    isLoadingFallbackRecords,
    isLoadingFriends,
    isLoadingMarketplace,
    isLoadingMedia,
    isLoadingOtherActivity,
    isLoadingPhotoAlbum,
    isLoadingPosts,
    isLoadingReactions,
    isLoadingSavedItems,
    isRefreshingImportCoverage,
    isRefreshingImportIssues,
    isRestoringDatabase,
    isSearching,
    isUpdatingAiAssistant,
    isUpdatingSemanticSearch,
    isUpdatingVisualSearch,
    loadArchiveFiles,
    loadCommentActivity,
    loadConversation,
    loadConversationDirectory,
    loadEvents,
    loadFallbackArchiveRecords,
    loadFriendsDirectory,
    loadMarketplace,
    loadMediaGallery,
    loadOtherActivity,
    loadPhotoAlbumDetail,
    loadPhotoAlbums,
    loadPostActivity,
    loadReactionActivity,
    loadSavedItems,
    marketplaceListings,
    mediaFilter,
    mediaGallery,
    mediaPage,
    mediaPageSize,
    mediaQuery,
    mediaQueryInput,
    mediaTotal,
    mediaViewMode,
    navigateToSection,
    nonGroupFallbackSections,
    openArchiveSearchResult,
    openAssistantSource,
    openConversation,
    openMedia,
    openPhotoAlbum,
    openSavedBackup,
    openTopbarAssistant,
    otherActivityFilter,
    otherActivityPage,
    otherActivityRecords,
    otherActivityTotal,
    photoAlbumCovers,
    photoAlbumDetail,
    photoAlbumTotal,
    photoAlbums,
    postDateFrom,
    postDateTo,
    postFilter,
    postPage,
    postRecords,
    postTotal,
    reactionDateFrom,
    reactionDateTo,
    reactionFilter,
    reactionPage,
    reactionRecords,
    reactionTotal,
    refreshImportCoverage,
    refreshImportIssues,
    restoreLocalDatabaseBackup,
    runArchiveSearch,
    runConversationSearch,
    savedBackups,
    savedItems,
    searchDateFrom,
    searchDateTo,
    searchMode,
    searchQuery,
    searchResults,
    searchSection,
    searchThreshold,
    searchedQuery,
    selectedArchiveFile,
    selectedConversation,
    selectedConversationId,
    selectedFolder,
    selectedPhotoAlbum,
    semanticSearchStatus,
    setAccountName,
    setActiveMedia,
    setArchiveFileQuery,
    setAssistantQuestion,
    setCommentDateFrom,
    setCommentDateTo,
    setCommentFilter,
    setConversationFilter,
    setConversationSearchInput,
    setError,
    setFallbackQuery,
    setFriendQuery,
    setMediaQueryInput,
    setMediaViewMode,
    setOtherActivityFilter,
    setPostDateFrom,
    setPostDateTo,
    setPostFilter,
    setReactionDateFrom,
    setReactionDateTo,
    setReactionFilter,
    setSearchDateFrom,
    setSearchDateTo,
    setSearchMode,
    setSearchResults,
    setSearchSection,
    setSearchThreshold,
    setSearchedQuery,
    setSelectedArchiveFile,
    setSelectedConversationSummary,
    submitTopbarSearch,
    toggleImportPause,
    updateAiAssistantSetting,
    updateArchiveSearchQuery,
    updateSemanticSearchSetting,
    updateVisualSearchSetting,
    version,
    visibleMedia,
    visualSearchStatus,
    applyCommentFilter,
    applyOtherActivityFilter,
    applyPostFilter,
    applyReactionFilter,
    archiveFilePage,
    assistantCompareMode,
    assistantSection,
    commentAppliedFilter,
    commentsImport,
    compareBackups,
    comparisonAppliedQuery,
    comparisonBaselineId,
    comparisonChangeFilter,
    comparisonChangePage,
    comparisonChangeQuery,
    comparisonChangeSection,
    comparisonChanges,
    comparisonExportFormat,
    comparisonExportStatus,
    comparisonReport,
    comparisonTargetId,
    exportArchiveSearch,
    exportComparisonChanges,
    fallbackSections,
    friendPage,
    friendsImport,
    importComments,
    importEvents,
    importFriends,
    importMarketplace,
    importMessages,
    importPhotosAndVideos,
    importPosts,
    importReactions,
    importSavedItems,
    isComparingBackups,
    isImportingComments,
    isImportingEvents,
    isImportingFriends,
    isImportingMarketplace,
    isImportingMessages,
    isImportingPhotos,
    isImportingPosts,
    isImportingReactions,
    isImportingSavedItems,
    isLoadingComparisonChanges,
    isLoadingMessageAttachments,
    isLoadingPhotoAlbums,
    loadComparisonChanges,
    loadMessageAttachments,
    messageAttachmentFilter,
    messageAttachmentPage,
    messageAttachmentQuery,
    messageAttachmentQueryInput,
    messageAttachmentTotal,
    messageAttachments,
    messagesImport,
    openArchiveMessage,
    openExternalLink,
    openedFromSearch,
    otherActivityAppliedFilter,
    pendingMessageAnchorId,
    photoAlbumCoverFailures,
    photoAlbumPage,
    photosImport,
    postAppliedFilter,
    postsImport,
    reactionAppliedFilter,
    reactionsImport,
    refreshMediaGallery,
    retryAiAssistantModel,
    retrySemanticIndexing,
    retryVisualSearchIndexing,
    returnToSearchResults,
    searchExportStatus,
    searchPage,
    searchedDateFrom,
    searchedDateTo,
    searchedMode,
    searchedSection,
    searchedThreshold,
    selectedConversationSummary,
    setActiveNavigation,
    setAiAssistantStatus,
    setAlbumFilter,
    setArchiveFileDirectory,
    setArchiveFilePage,
    setArchiveFileSection,
    setArchiveFileStatus,
    setAssistantCompareMode,
    setAssistantConversation,
    setAssistantSection,
    setCommentAppliedFilter,
    setCommentPage,
    setCommentRecords,
    setCommentTotal,
    setCommentsImport,
    setComparisonAppliedQuery,
    setComparisonBaselineId,
    setComparisonChangeFilter,
    setComparisonChangePage,
    setComparisonChangeQuery,
    setComparisonChangeSection,
    setComparisonChanges,
    setComparisonExportFormat,
    setComparisonExportStatus,
    setComparisonReport,
    setComparisonTargetId,
    setConversationAppliedFilter,
    setConversationMessages,
    setConversationPage,
    setConversationPageSize,
    setConversationSearch,
    setConversationTotal,
    setConversations,
    setConversationsPage,
    setConversationsTotal,
    setDatabaseBackupStatus,
    setDiagnosticSampleStatus,
    setEventRecords,
    setFallbackAppliedQuery,
    setFallbackRecords,
    setFallbackSectionKey,
    setFallbackSections,
    setFriendDirectory,
    setFriendPage,
    setFriendTypeFilter,
    setFriendsImport,
    setImportAllSummary,
    setImportCoverage,
    setImportIssueReport,
    setImportProgress,
    setInspection,
    setIsAskingAssistant,
    setIsChoosingFolder,
    setIsComparingBackups,
    setIsCreatingDiagnosticSample,
    setIsExportingDatabase,
    setIsImportPaused,
    setIsImportingAll,
    setIsImportingComments,
    setIsImportingEvents,
    setIsImportingFriends,
    setIsImportingMarketplace,
    setIsImportingMessages,
    setIsImportingPhotos,
    setIsImportingPosts,
    setIsImportingReactions,
    setIsImportingSavedItems,
    setIsLoadingArchiveFiles,
    setIsLoadingComments,
    setIsLoadingComparisonChanges,
    setIsLoadingConversation,
    setIsLoadingConversations,
    setIsLoadingEvents,
    setIsLoadingFallbackRecords,
    setIsLoadingFriends,
    setIsLoadingMarketplace,
    setIsLoadingMedia,
    setIsLoadingMessageAttachments,
    setIsLoadingOtherActivity,
    setIsLoadingPhotoAlbum,
    setIsLoadingPhotoAlbums,
    setIsLoadingPosts,
    setIsLoadingReactions,
    setIsLoadingSavedItems,
    setIsRefreshingImportCoverage,
    setIsRefreshingImportIssues,
    setIsRestoringDatabase,
    setIsSearching,
    setIsUpdatingAiAssistant,
    setIsUpdatingSemanticSearch,
    setIsUpdatingVisualSearch,
    setMarketplaceListings,
    setMediaFilter,
    setMediaGallery,
    setMediaPage,
    setMediaPageSize,
    setMediaQuery,
    setMediaTotal,
    setMessageAttachmentFilter,
    setMessageAttachmentPage,
    setMessageAttachmentQuery,
    setMessageAttachmentQueryInput,
    setMessageAttachmentTotal,
    setMessageAttachments,
    setMessagesImport,
    setOpenedFromSearch,
    setOtherActivityAppliedFilter,
    setOtherActivityPage,
    setOtherActivityRecords,
    setOtherActivityTotal,
    setPendingMessageAnchorId,
    setPhotoAlbumCoverFailures,
    setPhotoAlbumCovers,
    setPhotoAlbumDetail,
    setPhotoAlbumPage,
    setPhotoAlbumTotal,
    setPhotoAlbums,
    setPhotosImport,
    setPostAppliedFilter,
    setPostPage,
    setPostRecords,
    setPostTotal,
    setPostsImport,
    setReactionAppliedFilter,
    setReactionPage,
    setReactionRecords,
    setReactionTotal,
    setReactionsImport,
    setSavedBackups,
    setSavedItems,
    setSearchExportStatus,
    setSearchPage,
    setSearchQuery,
    setSearchedDateFrom,
    setSearchedDateTo,
    setSearchedMode,
    setSearchedSection,
    setSearchedThreshold,
    setSelectedConversationId,
    setSelectedFolder,
    setSelectedPhotoAlbum,
    setSemanticSearchStatus,
    setVersion,
    setVisualSearchStatus,

  };

  return (
    <main data-renderer-phase="1" aria-labelledby="phase-title">
      <h1 id="phase-title">Facebook Archive Explorer</h1>
      <p>The Aurora Glass interface is being rebuilt in verified phases.</p>
      {model.inspection
        ? <p>Archive open: {model.accountName}. Your original files remain read-only.</p>
        : <p>No archive is open. Your archive controller and local data remain available.</p>}
      <button
        type="button"
        onClick={() => void model.chooseFolder()}
        disabled={model.isChoosingFolder || model.isAnyImporting}
      >
        {model.isChoosingFolder ? 'Opening archive…' : 'Open archive'}
      </button>
    </main>
  );
}

export default App;
