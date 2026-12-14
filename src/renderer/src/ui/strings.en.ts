export type NavigationKey='overview'|'conversations'|'photos'|'friends'|'activity'|'search'|'files'|'groups'|'events'|'marketplace'|'saved-items'|'other'|'imports'|'compare'|'backups'|'settings';
export const navigationGroups=[
 {label:'Browse',items:[['overview','Home'],['conversations','Messages'],['photos','Media'],['friends','People'],['activity','Activity']]},
 {label:'Find',items:[['search','Search']]},
 {label:'Archive',items:[['files','Files'],['groups','Groups'],['events','Events'],['marketplace','Marketplace'],['saved-items','Saved items'],['other','Other records']]},
 {label:'Manage',items:[['imports','Imports'],['compare','Compare'],['backups','Backups'],['settings','Settings']]}
] as const;
export const screenTitles:Record<NavigationKey,string>={
 overview:'Home',conversations:'Messages',photos:'Media',friends:'People',activity:'Activity',search:'Search',
 files:'Files',groups:'Groups',events:'Events',marketplace:'Marketplace','saved-items':'Saved items',other:'Other records',
 imports:'Imports',compare:'Compare backups',backups:'Backups',settings:'Settings'
};

export const paletteStrings={
 groups:{
  actions:'Actions',
  goTo:'Go to',
  messages:'Messages',
  people:'People',
  media:'Media',
  files:'Files'
 },
 dialog:{
  label:'Command palette',
  placeholder:'Search your archive or run a command…',
  inputLabel:'Search your archive or run a command',
  resultsLabel:'Commands and archive results'
 },
 navigation:{
  searchAllResults:'Search all results',
  openWorkspace:'Open workspace'
 },
 actions:{
  chooseBackup:{
   label:'Choose backup folder',
   description:'Open a local Facebook export folder',
   keywords:'open add choose folder backup'
  },
  importAll:{
   label:'Import everything',
   description:'Import all supported sections into the local library',
   keywords:'run start import archive'
  },
  pauseImport:{
   label:'Pause import',
   description:'Pause or resume the current import safely',
   keywords:'pause resume continue import'
  },
  resumeImport:{
   label:'Resume import'
  },
  exportDatabase:{
   label:'Export local database backup',
   description:'Save a recovery copy of the local database',
   keywords:'database backup export save recovery'
  },
  compare:{
   label:'Compare backups',
   description:'Open the snapshot comparison workspace',
   keywords:'compare snapshots differences'
  },
  settings:{
   label:'Open settings',
   description:'Appearance, search, privacy and local database',
   keywords:'preferences appearance privacy configuration'
  },
  shortcuts:{
   label:'Show keyboard shortcuts',
   description:'View the available keyboard commands',
   keywords:'help hotkeys keyboard keys'
  }
 },
 feedback:{
  searching:'Searching this backup on your device…',
  error:'Archive search failed. Try again.',
  empty:'No matching commands, destinations, or archive records.'
 },
 footer:{
  select:'↑↓ · Select',
  open:'Enter · Open',
  close:'Esc · Close'
 }
} as const;


/** Stable renderer interface copy. Archive-provided titles, messages, names and paths must never be added here. */
export const screenStrings = {
 home: {
  backupStatus: { completed: 'Completed', imported: 'Imported', queued: 'Queued', failed: 'Failed', partial: 'Partially imported', discovered: 'Discovered' },
  filesCount: (count: number) => `${count.toLocaleString()} files`,
  privateByDesign: 'Private by design', exploreTitle: 'Explore your Facebook archive',
  firstRunDescription: 'Choose the folder or ZIP file you downloaded from Facebook. Everything stays on this PC, and your original files are never changed.',
  chooseBackup: 'Choose backup folder or ZIP file', archiveReadInPlace: 'Your archive is read in place. Nothing is uploaded.',
  recentBackups: 'Recent backups', seeAll: 'See all', backupRecordCount: (count: number) => `${count.toLocaleString()} records`,
  localArchive: 'LOCAL ARCHIVE', archiveHeading: (name: string) => `${name}'s archive`,
  archiveDescription: 'Your Facebook history is open on this PC. Browse records, search conversations and review the source files without changing the original export.',
  viewImport: 'View import', continueImport: 'Continue import', searchArchive: 'Search archive',
  importProgress: 'IMPORT PROGRESS', libraryStatus: 'Library status', inProgress: 'In progress', local: 'Local',
  processed: 'processed', filesProcessed: 'files processed', needReview: (count: number) => `${count.toLocaleString()} need review`,
  viewImportDetails: 'View import details', statMessages: 'Messages', statMedia: 'Media', statPeople: 'People', statPosts: 'Posts',
  recentMedia: 'Recent media', archiveMediaAlt: 'Archive media', noMediaLoaded: 'No media loaded',
  importMediaHint: 'Import photos and videos to see them here.', goToImports: 'Go to imports',
  localAI: 'LOCAL AI', askArchive: 'Ask your archive', aiDescription: 'Get answers from your own archive. The model runs on this PC.',
  askPlaceholder: 'Ask anything about your archive', ask: 'Ask', turnOn: 'Turn on',
  yourBackups: 'Your backups', manageBackups: 'Manage backups', open: 'Open'
 },
 messages: {
  conversationSummary: (count: number, kind: string) => `${count.toLocaleString()} messages · ${kind}`,
  conversationListLabel: 'Conversation results',
  openBackup: 'Open a backup to read messages', title: 'Messages',
  conversationCount: (count: number) => `${count.toLocaleString()} conversations`,
  searchConversations: 'Search conversations', findPersonOrGroup: 'Find a person or group',
  noConversations: 'No conversations found', noConversationsHint: 'Search by a participant or import Messages.',
  conversationFallback: 'Conversation', messageCount: (count: number) => `${count.toLocaleString()} messages`,
  readOnly: 'Read only', hideDetails: 'Hide details', showDetails: 'Show details',
  findInConversation: 'Find in this conversation', searchThisConversation: 'Search this conversation',
  find: 'Find', clear: 'Clear', archivedConversation: 'Archived conversation',
  noMessagesOnPage: 'No messages on this page', older: 'Older', newer: 'Newer',
  messageRange: (start: number, end: number, total: number) => `Messages ${start.toLocaleString()}–${end.toLocaleString()} of ${total.toLocaleString()}`,
  selectConversation: 'Select a conversation', selectConversationHint: 'Choose a conversation from the list to read its full message history.',
  details: 'Details', archived: 'Archived', participantCount: (count: number) => `People · ${count.toLocaleString()}`,
  sharedMedia: 'Shared media', loadConversationMedia: 'Load conversation media',
  source: 'Source', copySourcePath: 'Copy source path', conversationDetails: 'Conversation details',
  messageAttachment: 'Message attachment'
 },
 settings: {
  transparencyToggle: 'Transparency', animatedToggle: 'Animated background', collapseToggle: 'Always collapse sidebar',
  navLabel: 'Settings', appearance: 'Appearance', searchAndAI: 'Search and AI',
  localDatabase: 'Local database', privacy: 'Privacy', about: 'About',
  adjustExperience: 'Adjust the reading and workspace experience.',
  theme: 'Theme', themeDescription: 'Follow Windows or choose a fixed theme.',
  themeOptions: { system: 'System', light: 'Day', dark: 'Night' },
  transparency: 'Transparency', transparencyDescription: 'Use solid surfaces instead of blur.',
  animatedBackground: 'Animated background', animatedDescription: 'Pause the aurora drift.',
  textSize: 'Text size', textSizeDescription: 'Increase text throughout the app.',
  direction: 'Direction', directionDescription: 'Follow the system language or choose a fixed reading direction.',
  collapseSidebar: 'Always collapse sidebar', collapseDescription: 'Keep navigation in the icon rail.',
  modelsLocal: 'Models are stored and executed locally after you enable them.',
  similarSearch: 'Similar-meaning search', pictureSearch: 'Picture search', aiAssistant: 'AI assistant',
  localProcessing: 'Local processing and retrieval.', updating: 'Updating', on: 'On', off: 'Off', retry: 'Retry',
  recoveryDescription: 'Save a recovery copy or restore one of your database backups.',
  exportDatabase: 'Export database', restoreDatabase: 'Restore database',
  privacyDescription: 'How the app handles your archive.',
  privacyOriginalFiles: 'Your original files are never changed.',
  privacyOffline: 'Nothing is sent over the internet.',
  privacySearch: 'Search can show sensitive text from your archive. Protect your Windows account.',
  privacyAI: 'AI features download models only after you enable them.',
  aboutProduct: 'About Facebook Archive Explorer', version: 'Version', icons: 'Icons',
  iconLicense: 'Lucide · ISC', latinFont: 'Latin font', latinFontLicense: 'Plus Jakarta Sans · OFL',
  arabicFont: 'Arabic font', arabicFontLicense: 'Noto Sans Arabic · OFL'
 },
 files: {
  statusOptions: { all: 'All statuses', discovered: 'Discovered', queued: 'Queued', processing: 'Processing', completed: 'Completed', empty: 'Empty', unsupported: 'Unsupported', failed: 'Failed', skipped: 'Skipped' },
  statusValues: { discovered: 'Discovered', queued: 'Queued', processing: 'Processing', completed: 'Completed', empty: 'Empty', unsupported: 'Unsupported', failed: 'Failed', skipped: 'Skipped' },
  openBackup: 'Open a backup to browse files', searchFiles: 'Search files',
  searchPlaceholder: 'Search paths and names', fileStatus: 'File status', refresh: 'Refresh',
  name: 'Name', format: 'Format', size: 'Size', status: 'Status', records: 'Records',
  details: 'File details', section: 'Section', originalReadOnly: 'Your original file is read-only.',
  copyPath: 'Copy path', resultsLabel: 'Archive file results', resultCount: (count: number) => count.toLocaleString() + ' archive files', noFilesMatch: 'No source files match',
  changeSearchOrStatus: 'Change the search or status filter.'
 },
 media: {
  openBackup: 'Open a backup to browse media', library: 'Library', albums: 'Albums',
  viewLabel: 'Media view', sourceLabel: 'Source path', typeLabel: 'Media type',
  allSources: 'All sources', chats: 'Chats', albumsAndPosts: 'Albums and posts',
  photosPath: 'Photos path', videosPath: 'Videos path', searchMedia: 'Search media',
  searchPlaceholder: 'Search your library', search: 'Search',
  typeFilters: { all: 'All', image: 'Image', video: 'Video', audio: 'Audio', sticker: 'Sticker' },
  sourceNote: "Library shows all indexed images, videos and audio, including chat attachments. Folder shortcuts search path text and can overlap (for example, a chat attachment under photos/); All sources includes every path. Albums lists only Facebook's named albums.",
  archiveMediaAlt: 'Archive media', noMedia: 'No media yet',
  importHint: 'Import Photos and videos to see them here.', importPhotosVideos: 'Import photos and videos',
  closeAlbum: 'Close album', mediaPreview: 'Media preview', closePreview: 'Close preview',
  resultsLabel: 'Media results', albumsResultsLabel: 'Photo album results', albumPhotosLabel: 'Photos in selected album', resultCount: (count: number) => count.toLocaleString() + ' media items', albumResultCount: (count: number) => count.toLocaleString() + ' photo albums', photoResultCount: (count: number) => count.toLocaleString() + ' photos',
    albumItems: (count: number) => `${count.toLocaleString()} items`
 },
 activity: {
  openBackup: 'Open a backup to browse activity', typeLabel: 'Activity type',
  tabs: { posts: 'Posts', comments: 'Comments', reactions: 'Reactions', other: 'Other activity' },
  fallbackPost: 'Post', fallbackComment: 'Comment', fallbackReaction: 'Reaction',
  filterActivity: 'Filter activity', filterPlaceholder: 'Find text in this section',
  applyFilter: 'Apply filter', noActivity: 'No activity found',
  resultsLabel: (section: string) => section + ' results', resultCount: (count: number) => count.toLocaleString() + ' activity records',
    noActivityHint: 'Import the related section or change the filter.'
 },
 people: {
  openBackup: 'Open a backup to browse people', statusLabel: 'Friend status',
  filters: { all: 'Everyone', friend: 'Friend', received: 'Received', sent: 'Sent', rejected: 'Rejected', removed: 'Removed' },
  searchPeople: 'Search people', searchPlaceholder: 'Find a person', search: 'Search',
  person: 'Person', status: 'Status', date: 'Date', source: 'Source',
  noPeople: 'No people found', noPeopleHint: 'Change the filter or import Friends.',
  goToImports: 'Go to imports', resultsLabel: 'Friend records', resultCount: (count: number) => count.toLocaleString() + ' friend records'
 },
 compare: {
  kicker: 'SNAPSHOT HISTORY', title: 'See what changed between backups.',
  description: 'Compare two snapshots from the same Facebook account. All comparison runs locally.',
  olderBackup: 'Older backup', newerBackup: 'Newer backup', chooseBackup: 'Choose backup', compare: 'Compare',
  accountCount: (count: number) => `${count.toLocaleString()} ${count === 1 ? 'account' : 'accounts'} represented in local backups.`,
  added: 'Added', removed: 'Removed', changed: 'Changed', changes: 'Changes',
  exportCSV: 'Export CSV', exportJSON: 'Export JSON', changeType: 'Change type',
  changeTypes: { all: 'All', added: 'Added', removed: 'Removed', changed: 'Changed' },
  sectionFilter: 'Filter by section', allSections: 'All sections', searchChanges: 'Search changes',
  searchPlaceholder: 'Search titles and source paths', applyFilters: 'Apply filters',
  noChanges: 'No changes match these filters', noChangesHint: 'Try another section, change type or search phrase.',
  chooseTwoBackups: 'Compare two backups', chooseTwoHint: 'Choose two snapshots from the same account to see what changed.'
 },
 search: {
  sectionNames: { messages: 'Messages', posts: 'Posts', comments: 'Comments', likes_and_reactions: 'Likes and reactions', photos_and_videos: 'Photos and videos', friends: 'Friends', groups: 'Groups', events: 'Events', marketplace: 'Marketplace', saved_items: 'Saved items' },
  openBackup: 'Open a backup to search', kicker: 'SEARCH YOUR HISTORY', title: 'Find something from your archive.',
  searchArchive: 'Search your archive', searchPlaceholder: 'Search messages, people, photos, places…',
  searchMode: 'Search mode', exact: 'Exact match', fuzzy: 'Fuzzy match',
  searchSection: 'Search section', allSections: 'All sections', search: 'Search',
  fromDate: 'From date', toDate: 'To date',
  invalidDateRange: 'The start date must be before the end date.', clearDates: 'Clear dates',
  searchType: 'Search type', everything: 'Everything', similarMeaning: 'Similar meaning',
  pictures: 'Pictures', ask: 'Ask', similarTitle: 'Similar-meaning search',
  similarDescription: 'Find records that express the same idea, even when they use different words.',
  semanticProgress: 'Semantic index progress', pictureProgress: 'Picture index progress',
  retrySetup: 'Retry setup', preparingSearchIndex: 'Preparing the local search index. Nothing is sent over the internet.',
  preparingPictureIndex: 'Preparing the local picture index. Nothing is sent over the internet.',
  localModelOptIn: 'This feature uses a local model and index. It starts only after you enable it.',
  enableSimilar: 'Turn on similar-meaning search', pictureTitle: 'Picture search',
  pictureDescription: 'Find photos by visual similarity instead of file names alone.',
  enablePictures: 'Turn on picture search', open: 'Open', noMatches: 'No matches found',
  noMatchesHint: 'Try fewer words, another search mode, or a wider date range.',
  noSimilarPictures: 'No similar pictures found',
  noSimilarPicturesHint: 'Try a different image query or open the Media library.',
  askArchive: 'Ask your archive', answersLocal: 'Answers use only your backup on this PC.',
  turnOnAssistant: 'Turn on assistant', askQuestion: 'Ask a question about your archive',
  askPlaceholder: 'Ask anything about your archive'
 },
 sections: {
  titles: { groups: 'Groups', events: 'Events', marketplace: 'Marketplace', 'saved-items': 'Saved items', other: 'Other records' },
  openBackup: 'Open a backup to browse archive sections',
  otherDescription: 'Browse records preserved from archive sections the app does not fully interpret.',
  groupsDescription: 'Groups preserved in this Facebook export.', groupRecords: 'group records found',
  refreshGroups: 'Refresh groups', groups: 'Groups', closeDetails: 'Close details',
  originalData: 'Original data', noGroups: 'No groups found', noOtherRecords: 'No other records found',
  noRecordsHint: 'This backup may not include this section, or its records have not been imported yet.',
  goToImports: 'Go to imports', importedHint: 'Records imported from this archive section appear here.',
  loaded: 'loaded', noRecordsForSection: (title: string) => `No ${title.toLowerCase()} found`,
  noRecordsGenericHint: 'This backup may not include any, or these records have not been imported yet.',
  fallbackResultsLabel: 'Preserved archive records', fallbackResultCount: (count: number) => count.toLocaleString() + ' preserved archive records',
  resultsLabel: (title: string) => title + ' records', resultCount: (title: string, count: number) => count.toLocaleString() + ' ' + title.toLowerCase() + ' records'
 },
 imports: {
  fileProgress: (completed: number, total: number) => `${completed.toLocaleString()} of ${total.toLocaleString()} files`,
  statusValues: { error: 'Error', warning: 'Warning', info: 'Info' },
  openBackup: 'Open a backup before importing', chooseBackup: 'Choose backup',
  kicker: 'IMPORT MANAGER', title: 'Build your local library',
  description: 'Import reviewed sections into SQLite. Original source files remain unchanged.',
  importAll: 'Import everything', pause: 'Pause', resume: 'Resume',
  currentRun: 'CURRENT RUN', paused: 'Import paused', inProgress: 'Import in progress',
  status: 'Import status', pausedBadge: 'Paused', running: 'Running', ready: 'Ready',
  progress: 'Import progress', recordsImported: 'records imported',
  importBySection: 'Import by section', runSingle: 'Run individual supported importers',
  import: 'Import', importRunning: 'Import is running',
  usesImporter: 'Uses the existing section importer', needsAttention: 'Needs attention',
  attentionHint: 'Unsupported files, failed imports and integrity diagnostics', refresh: 'Refresh',
  integrityDiagnostics: 'Integrity diagnostics', exportDiagnostic: 'Export diagnostic sample',
  progressSectionName: (sectionKey: string) => ({
   friends: 'Friends', messages: 'Messages', posts: 'Posts', comments: 'Comments',
   likes_and_reactions: 'Likes and reactions', photos_and_videos: 'Photos and videos',
   groups: 'Groups', events: 'Events', marketplace: 'Marketplace',
   saved_items_and_collections: 'Saved items and collections', about_you: 'About you',
   profile_information: 'Profile information', ads: 'Ads', apps_and_websites: 'Apps and websites',
   search_history: 'Search history', payment_history: 'Payment history',
   html_fallback: 'Preserved HTML records', text_fallback: 'Preserved text records', json: 'JSON data'
  } as Record<string,string>)[sectionKey] ?? 'Archive data',
  progressStarted: (section: string) => 'Started importing ' + section + '.',
  progressMilestone: (section: string, percent: number, completed: number, total: number, records: number) => section + ' import is ' + percent.toLocaleString() + '% complete: ' + completed.toLocaleString() + ' of ' + total.toLocaleString() + ' files checked and ' + records.toLocaleString() + ' records imported.',
  progressCompleted: (section: string, records: number, unsupported: number, failed: number) => section + ' import completed: ' + records.toLocaleString() + ' records imported, ' + unsupported.toLocaleString() + ' unsupported files and ' + failed.toLocaleString() + ' failed files.',
  integrityCount: (count: number) => count.toLocaleString() + ' import diagnostics',
  sections: { friends: 'Friends', messages: 'Messages', posts: 'Posts', comments: 'Comments', reactions: 'Likes and reactions', photos: 'Photos and videos', events: 'Events', marketplace: 'Marketplace', savedItems: 'Saved items' }
 },
 backups: {
  snapshotSummary: (files: number, records: number) => `${files.toLocaleString()} files · ${records.toLocaleString()} records`,
  kicker: 'LOCAL SNAPSHOTS', title: 'Your backups',
  description: 'Each snapshot stays separate. Importing never silently merges backups.',
  addBackup: 'Add a backup', savedSnapshots: (count: number) => `${count.toLocaleString()} saved snapshots`,
  open: 'Open', noBackups: 'No saved backups yet',
  noBackupsHint: 'Choose the folder or ZIP file that you exported from Facebook.',
  chooseBackup: 'Choose backup'
 }
} as const;
