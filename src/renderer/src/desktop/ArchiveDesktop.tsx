import { useState } from 'react';
import { ARCHIVE_SECTIONS } from '../../../shared/archive/section-registry';
import { getArchiveMediaUrl } from '../../../shared/archive/media-url';
import type { ArchiveMediaGalleryItem } from '../../../shared/archive/media';
import type { ArchiveFileStatus, FriendDirectoryFilter } from '../../../shared/archive/inspection';

type Model = Record<string, any>;

const fileStatusLabel: Record<string, string> = {
  discovered: 'Not processed',
  queued: 'Queued',
  processing: 'Processing',
  completed: 'Completed',
  empty: 'Empty',
  unsupported: 'Unsupported',
  failed: 'Failed',
  skipped: 'Skipped'
};

const sectionTitle = (key: string) =>
  ARCHIVE_SECTIONS.find((section) => section.key === key)?.title ?? key.replaceAll('_', ' ');

const formatFileSize = (bytes: number | null | undefined): string => {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return bytes + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return value.toFixed(value >= 100 ? 0 : 1) + ' ' + units[index];
};

const formatDate = (raw: string | null | undefined): string => {
  if (!raw) return 'Date not recorded';
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? raw : parsed.toLocaleString();
};

const initials = (value: string): string =>
  value.trim().split(/\s+/u).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';

const conversationName = (conversation: any): string => {
  const participants = (conversation?.participants ?? []).filter(Boolean);
  if (participants.length) return participants.slice(0, 3).join(', ');
  const parts = String(conversation?.relativePath ?? '').split(/[\\/]/u).filter(Boolean);
  const fallback = parts.at(-2) ?? parts.at(-1) ?? 'Conversation';
  return fallback.replaceAll('_', ' ').replaceAll('-', ' ');
};

function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };
  switch (name) {
    case 'home': return <svg {...common}><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-7h6v7"/></svg>;
    case 'messages': return <svg {...common}><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.8 8.8 0 0 1-4-.9L4 20l1.5-3.5A7.2 7.2 0 0 1 4 12c0-4.2 3.6-7.5 8-7.5s8 3.1 8 7Z"/><path d="M8 11h8M8 14h5"/></svg>;
    case 'media': return <svg {...common}><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.4"/><path d="m4 17 5-5 3.5 3 3-4 4.5 5"/></svg>;
    case 'people': return <svg {...common}><circle cx="9" cy="8" r="3"/><path d="M3.5 20c.4-3.2 2.1-5 5.5-5s5.1 1.8 5.5 5M16 5.5a3 3 0 0 1 0 5.8M17 15c2.2.3 3.4 1.7 3.6 4"/></svg>;
    case 'activity': return <svg {...common}><path d="M3 12h4l2-6 4 12 2-6h6"/></svg>;
    case 'search': return <svg {...common}><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>;
    case 'files': return <svg {...common}><path d="M3 7.5h7l2 2H21v10H3z"/><path d="M3 7.5V5h7l2 2.5"/></svg>;
    case 'groups': return <svg {...common}><circle cx="8" cy="8" r="2.5"/><circle cx="17" cy="9" r="2"/><path d="M2.8 19c.2-3 2-4.7 5.2-4.7s5 1.7 5.2 4.7M14 15c2.8-.7 5.8.6 6.7 3.4"/></svg>;
    case 'calendar': return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 17h3"/></svg>;
    case 'saved': return <svg {...common}><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg>;
    case 'more': return <svg {...common}><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>;
    case 'folder': return <svg {...common}><path d="M3 7.5h7l2 2H21v10H3z"/><path d="M3 7.5V5h7l2 2.5"/></svg>;
    case 'download': return <svg {...common}><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg>;
    case 'spark': return <svg {...common}><path d="m12 2 1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6L12 2Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z"/></svg>;
    case 'filter': return <svg {...common}><path d="M4 6h16M7 12h10M10 18h4"/></svg>;
    case 'grid': return <svg {...common}><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></svg>;
    case 'list': return <svg {...common}><path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r=".8" fill="currentColor"/><circle cx="4" cy="12" r=".8" fill="currentColor"/><circle cx="4" cy="18" r=".8" fill="currentColor"/></svg>;
    case 'close': return <svg {...common}><path d="m6 6 12 12M18 6 6 18"/></svg>;
    case 'arrow': return <svg {...common}><path d="M4 12h15m-6-6 6 6-6 6"/></svg>;
    default: return <svg {...common}><circle cx="12" cy="12" r="8"/></svg>;
  }
}

function EmptyState({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return <div className="empty-state"><div className="empty-state-mark"><Icon name="folder" size={24} /></div><strong>{title}</strong><p>{detail}</p>{action}</div>;
}

function StatBlock({ label, value, detail, tone = 'blue' }: { label: string; value: string | number; detail?: string; tone?: string }) {
  return <div className={'stat-block stat-' + tone}><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</div>;
}

function Pagination({ page, total, pageSize, loading, onChange }: { page: number; total: number; pageSize: number; loading: boolean; onChange: (next: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return <div className="pagination"><span>{total === 0 ? 'No records' : first.toLocaleString() + '–' + last.toLocaleString() + ' of ' + total.toLocaleString()}</span><div><button className="quiet-button" disabled={loading || page <= 1} onClick={() => onChange(page - 1)}>Previous</button><span>{page} / {pages}</span><button className="quiet-button" disabled={loading || page >= pages} onClick={() => onChange(page + 1)}>Next</button></div></div>;
}

export function ArchiveDesktop({ model: m }: { model: Model }) {
  const [activityTab, setActivityTab] = useState<'posts' | 'comments' | 'reactions' | 'other'>('posts');
  const [fileInspectorOpen, setFileInspectorOpen] = useState(true);
  const [mediaPane, setMediaPane] = useState<'library' | 'albums'>('library');

  const active = m.activeNavigation === 'attachments' ? 'photos' : m.activeNavigation;
  const pageNames: Record<string, string> = {
    overview: 'Overview', conversations: 'Messages', photos: 'Media Library', files: 'Archive Files',
    friends: 'People', activity: 'Activity', search: 'Search & AI', events: 'Events',
    marketplace: 'Marketplace', 'saved-items': 'Saved Items', groups: 'Groups', other: 'Other Data'
  };
  const pageName = pageNames[active] ?? 'Archive Studio';
  const currentSnapshot = m.inspection
    ? m.savedBackups.find((backup: any) => backup.id === m.inspection.snapshotId) ?? null
    : null;
  const recordsImported = currentSnapshot?.recordsImported ?? m.importAllSummary?.recordsImported ?? 0;
  const totalFiles = m.inspection?.totalFiles ?? 0;
  const sectionEntries = Object.entries(m.inspection?.sectionFileCounts ?? {}).sort((a: any, b: any) => b[1] - a[1]).slice(0, 8);
  const selectedConversation = m.selectedConversation;
  const conversationMedia = (m.conversationMessages ?? []).flatMap((message: any) => message.media ?? []);
  const albumPageCount = Math.max(1, Math.ceil((m.photoAlbumTotal ?? 0) / 20));
  const fileCount = m.archiveFileDirectory?.total ?? m.inspection?.totalFiles ?? 0;

  const navigate = (section: string) => {
    if (section === 'conversations') void m.loadConversationDirectory(1, '');
    if (section === 'photos') {
      void m.loadMediaGallery('all', 1, '');
      void m.loadPhotoAlbums(1, m.albumFilter);
    }
    if (section === 'files') void m.loadArchiveFiles('all', 'all', '', 1);
    if (section === 'friends') void m.loadFriendsDirectory('all', '', 1);
    if (section === 'activity') void m.loadPostActivity(1, '');
    if (section === 'events') void m.loadEvents();
    if (section === 'marketplace') void m.loadMarketplace();
    if (section === 'saved-items') void m.loadSavedItems();
    if (section === 'groups' && m.groupsFallbackSection) void m.loadFallbackArchiveRecords('groups', 1, '');
    if (section === 'other' && m.nonGroupFallbackSections?.[0]) void m.loadFallbackArchiveRecords(m.nonGroupFallbackSections[0].sectionKey, 1, '');
    m.navigateToSection(section, section);
  };

  const sectionButtons: Array<{ key: string; label: string; icon: string; group: string; count?: number }> = [
    { key: 'overview', label: 'Home', icon: 'home', group: 'LIBRARY' },
    { key: 'conversations', label: 'Messages', icon: 'messages', group: 'LIBRARY', count: m.conversationsTotal },
    { key: 'photos', label: 'Media', icon: 'media', group: 'LIBRARY' },
    { key: 'friends', label: 'People', icon: 'people', group: 'LIBRARY' },
    { key: 'activity', label: 'Activity', icon: 'activity', group: 'LIBRARY' },
    { key: 'search', label: 'Search & AI', icon: 'search', group: 'TOOLS' },
    { key: 'files', label: 'Files', icon: 'files', group: 'TOOLS' },
    ...(m.groupsFallbackSection ? [{ key: 'groups', label: 'Groups', icon: 'groups', group: 'ARCHIVE' }] : []),
    ...(((m.inspection?.sectionFileCounts?.events ?? 0) > 0 || (m.eventRecords?.length ?? 0) > 0) ? [{ key: 'events', label: 'Events', icon: 'calendar', group: 'ARCHIVE' }] : []),
    ...(((m.inspection?.sectionFileCounts?.marketplace ?? 0) > 0 || (m.marketplaceListings?.length ?? 0) > 0) ? [{ key: 'marketplace', label: 'Marketplace', icon: 'files', group: 'ARCHIVE' }] : []),
    ...(((m.inspection?.sectionFileCounts?.saved_items_and_collections ?? 0) > 0 || (m.savedItems?.length ?? 0) > 0) ? [{ key: 'saved-items', label: 'Saved', icon: 'saved', group: 'ARCHIVE' }] : []),
    ...(m.nonGroupFallbackSections?.length ? [{ key: 'other', label: 'Other Data', icon: 'more', group: 'ARCHIVE' }] : [])
  ];

  const renderHome = () => (
    <section className="home-view" id="welcome-panel" data-workspace="overview">
      <div className="home-welcome-row">
        <div>
          <p className="kicker">YOUR PRIVATE ARCHIVE</p>
          <h1>{m.inspection ? 'Welcome back to your archive' : 'Your Facebook history, beautifully organized.'}</h1>
          <p className="intro-copy">{m.inspection ? 'Pick up where you left off. Your original export remains untouched.' : 'Open a Facebook export to explore conversations, photos and activity locally. Nothing is uploaded.'}</p>
        </div>
        <div className="home-actions">
          {m.inspection && <button className="subtle-button" onClick={() => m.navigateToSection('conversations', 'messages')}><Icon name="messages" size={16} /> Messages</button>}
          <button className="primary-button" disabled={m.isChoosingFolder || m.isAnyImporting} onClick={() => void m.chooseFolder()}>
            <Icon name="folder" size={16} /> {m.selectedFolder ? 'Switch archive' : 'Open archive'}
          </button>
        </div>
      </div>

      {!m.inspection ? (
        <div className="welcome-dropzone">
          <div className="welcome-illustration"><div className="folder-illustration"><span></span></div></div>
          <div className="welcome-copy">
            <span className="eyebrow">START HERE</span>
            <h2>Bring your archive into view.</h2>
            <p>Choose the Facebook export folder or ZIP file you downloaded. The application reads it locally and keeps the original files in place.</p>
            <label className="account-name-field"><span>Library name</span><input value={m.accountName} maxLength={100} onChange={(event) => m.setAccountName(event.target.value)} placeholder="My Facebook account" /></label>
            <button className="primary-button large-button" disabled={m.isChoosingFolder || m.isAnyImporting || !m.accountName.trim()} onClick={() => void m.chooseFolder()}>
              {m.isChoosingFolder ? 'Reading archive…' : 'Choose folder or ZIP'} <Icon name="arrow" size={16} />
            </button>
            <small>Local only · ZIP read in place · Originals are never modified</small>
          </div>
          <div className="welcome-side-notes">
            <div><Icon name="shield" size={17}/><span><strong>Private by design</strong><small>Your archive stays on this PC.</small></span></div>
            <div><Icon name="messages" size={17}/><span><strong>Conversation-first</strong><small>Read messages like a real inbox.</small></span></div>
            <div><Icon name="media" size={17}/><span><strong>One media library</strong><small>Images, videos and audio together.</small></span></div>
          </div>
        </div>
      ) : (
        <>
          <div className="home-dashboard-grid">
            <section className="home-archive-panel">
              <div className="panel-topline"><span className="eyebrow">ACTIVE LIBRARY</span><span className="status-indicator"><i/> Local and ready</span></div>
              <div className="archive-identity"><div className="archive-avatar">{initials(m.accountName)}</div><div><h2>{m.accountName}</h2><p>{m.selectedFolder}</p></div></div>
              <div className="archive-stat-grid">
                <StatBlock label="Files discovered" value={totalFiles.toLocaleString()} detail={(m.inspection?.filesByFormat?.html ?? 0) + ' HTML files'} />
                <StatBlock label="Directories" value={m.inspection?.totalDirectories?.toLocaleString?.() ?? '—'} tone="violet" detail="In original export" />
                <StatBlock label="Records imported" value={recordsImported.toLocaleString()} tone="green" detail="Local database" />
                <StatBlock label="Media files" value={(m.inspection?.filesByFormat?.media ?? 0).toLocaleString()} tone="amber" detail="Images, video and audio" />
              </div>
              <div className="archive-panel-footer"><span>Inspected {formatDate(m.inspection?.inspectedAt)}</span><button className="quiet-button" onClick={() => void m.chooseFolder()}>Change archive</button></div>
            </section>
            <section className="home-import-panel">
              <div className="section-heading"><div><span className="eyebrow">NEXT STEP</span><h2>Build your library</h2><p>Import supported sections into searchable views.</p></div><Icon name="spark" size={22}/></div>
              {m.importProgress ? (
                <div className="import-running">
                  <div className="import-running-title"><strong>{sectionTitle(m.importProgress.sectionKey)}</strong><span>{m.importProgress.phase === 'completed' ? 'Completed' : 'Importing'}</span></div>
                  <div className="progress-track"><i style={{ width: ((m.importProgress.filesTotal ? m.importProgress.filesCompleted / m.importProgress.filesTotal : 0) * 100) + '%' }}/></div>
                  <small>{m.importProgress.filesCompleted.toLocaleString()} / {m.importProgress.filesTotal.toLocaleString()} files · {m.importProgress.recordsImported.toLocaleString()} records</small>
                </div>
              ) : (
                <div className="import-ready-state"><strong>{recordsImported ? 'Your imported data is ready.' : 'No content imported yet.'}</strong><small>Import all supported data at once, or open a workspace and import a single section.</small></div>
              )}
              <button className="primary-button import-action" disabled={m.isAnyImporting || !m.inspection || m.isChoosingFolder} onClick={() => void m.importAllSupportedData()}>
                {m.isImportingAll ? 'Importing supported data…' : 'Import all supported data'} <Icon name="arrow" size={16}/>
              </button>
              {m.isImportingAll && <button className="quiet-button" onClick={() => void m.toggleImportPause()}>{m.isImportPaused ? 'Resume import' : 'Pause import'}</button>}
              {m.importAllSummary && <p className="inline-success">{m.importAllSummary.recordsImported.toLocaleString()} records added · {m.importAllSummary.filesFailed.toLocaleString()} files need review</p>}
            </section>
          </div>

          <section className="home-import-library">
            <div className="section-heading"><div><span className="eyebrow">IMPORT BY SECTION</span><h2>Choose what to bring in</h2><p>Run one importer at a time, or use Import All above.</p></div></div>
            <div className="home-import-actions">
              {[
                ['Friends', 'importFriends', 'isImportingFriends'],
                ['Messages', 'importMessages', 'isImportingMessages'],
                ['Posts', 'importPosts', 'isImportingPosts'],
                ['Comments', 'importComments', 'isImportingComments'],
                ['Reactions', 'importReactions', 'isImportingReactions'],
                ['Photos & Videos', 'importPhotosAndVideos', 'isImportingPhotos'],
                ['Events', 'importEvents', 'isImportingEvents'],
                ['Marketplace', 'importMarketplace', 'isImportingMarketplace'],
                ['Saved Items', 'importSavedItems', 'isImportingSavedItems']
              ].map(([label, action, busy]) => (
                <button key={action} className="home-import-action" disabled={m.isAnyImporting || m.isChoosingFolder || m[busy]} onClick={() => void m[action]()}>
                  <span className="home-import-action-mark">{m[busy] ? '…' : '+'}</span>
                  <span>{m[busy] ? 'Importing ' + label + '…' : label}</span>
                  <small>{m[busy] ? 'In progress' : 'Import section'}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="home-metrics-row">
            <div><span>Messages</span><strong>{m.conversationsTotal.toLocaleString()}</strong><button onClick={() => navigate('conversations')}>Open inbox <Icon name="arrow" size={13}/></button></div>
            <div><span>Media assets</span><strong>{m.mediaTotal.toLocaleString()}</strong><button onClick={() => navigate('photos')}>Browse library <Icon name="arrow" size={13}/></button></div>
            <div><span>People</span><strong>{m.friendDirectory?.counts?.all?.toLocaleString?.() ?? '—'}</strong><button onClick={() => navigate('friends')}>View people <Icon name="arrow" size={13}/></button></div>
            <div><span>Archive files</span><strong>{fileCount.toLocaleString()}</strong><button onClick={() => navigate('files')}>Browse files <Icon name="arrow" size={13}/></button></div>
          </section>

          <div className="home-lower-grid">
            <section className="home-sections-panel">
              <div className="section-heading"><div><span className="eyebrow">ARCHIVE CONTENT</span><h2>Explore your data</h2></div><span className="muted-count">{Object.keys(m.inspection.sectionFileCounts).length} sections</span></div>
              <div className="section-breakdown">
                {sectionEntries.map(([key, count]: [string, number]) => (
                  <button className="section-breakdown-row" key={key} onClick={() => key === 'messages' ? navigate('conversations') : key === 'photos_and_videos' ? navigate('photos') : navigate('files')}>
                    <span className="section-mini-icon">{key === 'messages' ? <Icon name="messages" size={15}/> : key === 'photos_and_videos' ? <Icon name="media" size={15}/> : <Icon name="files" size={15}/>}</span>
                    <span>{sectionTitle(key)}</span><strong>{count.toLocaleString()}</strong><i><b style={{ width: (count / Math.max(1, sectionEntries[0]?.[1] ?? 1) * 100) + '%' }}/></i>
                  </button>
                ))}
              </div>
            </section>
            <section className="home-backups-panel">
              <div className="section-heading"><div><span className="eyebrow">SAVED LIBRARIES</span><h2>Recent backups</h2></div><span className="muted-count">{m.savedBackups.length}</span></div>
              {m.savedBackups.length ? <div className="backup-list">{m.savedBackups.slice(0, 5).map((backup: any) => (
                <div className={'backup-row' + (backup.id === m.inspection.snapshotId ? ' current' : '')} key={backup.id}>
                  <div className="backup-file-mark"><Icon name="folder" size={17}/></div>
                  <div className="backup-row-copy"><strong>{backup.accountName}</strong><span>{backup.backupName}</span><small>{backup.recordsImported.toLocaleString()} records · {formatDate(backup.createdAt)}</small></div>
                  <button className="quiet-button" onClick={() => void m.openSavedBackup(backup.id)} disabled={m.isChoosingFolder || m.isAnyImporting}>{backup.id === m.inspection.snapshotId ? 'Current' : 'Open'}</button>
                </div>
              ))}</div> : <EmptyState title="No saved backups yet" detail="Open a backup to create its local library entry."/>}
            </section>
          </div>

          <div className="home-bottom-tools">
            <section className="home-database-tools">
              <span className="eyebrow">LOCAL DATABASE</span>
              <strong>Protect your imported library</strong>
              <p>Export a separate copy of the local database. Restoring a backup replaces the current local database and restarts the application.</p>
              <div><button className="subtle-button" onClick={() => void m.exportLocalDatabaseBackup()} disabled={m.isExportingDatabase || m.isRestoringDatabase || m.isAnyImporting}>{m.isExportingDatabase ? 'Exporting…' : 'Export database'}</button><button className="quiet-button" onClick={() => void m.restoreLocalDatabaseBackup()} disabled={m.isExportingDatabase || m.isRestoringDatabase || m.isAnyImporting}>{m.isRestoringDatabase ? 'Restoring…' : 'Restore database'}</button></div>
              {m.databaseBackupStatus && <small>{m.databaseBackupStatus}</small>}
            </section>
            <section className="home-coverage-tools">
              <span className="eyebrow">IMPORT HEALTH</span>
              <strong>{m.importCoverage ? m.importCoverage.totals.completedFiles.toLocaleString() + ' files processed' : 'Import report'}</strong>
              <p>{m.importIssueReport ? m.importIssueReport.counts.error + ' errors · ' + m.importIssueReport.counts.warning + ' warnings' : 'Review unsupported and failed source files.'}</p>
              <div><button className="quiet-button" onClick={() => void m.refreshImportCoverage()} disabled={m.isRefreshingImportCoverage}>Refresh coverage</button><button className="quiet-button" onClick={() => void m.refreshImportIssues()} disabled={m.isRefreshingImportIssues}>Refresh issues</button></div>
              {m.isCreatingDiagnosticSample && <small>Preparing diagnostic sample…</small>}
              {m.diagnosticSampleStatus && <small>{m.diagnosticSampleStatus}</small>}
              <button className="text-button" onClick={() => void m.exportDiagnosticSample()} disabled={m.isCreatingDiagnosticSample}>Export safe diagnostic sample</button>
            </section>
          </div>
          <details className="home-comparison">
            <summary><span><b>Compare backups</b><small>Review what changed between two snapshots of this account.</small></span><Icon name="arrow" size={16}/></summary>
            <div className="comparison-controls">
              <label>Baseline backup<select value={m.comparisonBaselineId} onChange={(event) => m.setComparisonBaselineId(event.target.value)}><option value="">Choose a backup</option>{m.savedBackups.map((backup: any) => <option key={backup.id} value={backup.id}>{backup.accountName} · {backup.backupName}</option>)}</select></label>
              <label>Compared backup<select value={m.comparisonTargetId} onChange={(event) => m.setComparisonTargetId(event.target.value)}><option value="">Choose a backup</option>{m.savedBackups.map((backup: any) => <option key={backup.id} value={backup.id}>{backup.accountName} · {backup.backupName}</option>)}</select></label>
              <button className="primary-button" disabled={m.isComparingBackups || !m.comparisonBaselineId || !m.comparisonTargetId || m.comparisonBaselineId === m.comparisonTargetId} onClick={() => void m.compareBackups()}>{m.isComparingBackups ? 'Comparing…' : 'Compare snapshots'}</button>
            </div>
            {m.comparisonReport && <div className="comparison-results">
              <div className="comparison-metrics"><StatBlock label="Added" value={m.comparisonReport.added.toLocaleString()} tone="green"/><StatBlock label="Removed" value={m.comparisonReport.removed.toLocaleString()} tone="amber"/><StatBlock label="Changed" value={m.comparisonReport.changed.toLocaleString()} tone="violet"/><StatBlock label="Unchanged" value={m.comparisonReport.unchanged.toLocaleString()}/></div>
              <div className="comparison-change-toolbar"><select value={m.comparisonChangeFilter} onChange={(event) => void m.loadComparisonChanges(m.comparisonBaselineId,m.comparisonTargetId,event.target.value,m.comparisonChangeSection,m.comparisonChangeQuery,1)}><option value="all">All changes</option><option value="added">Added</option><option value="removed">Removed</option><option value="changed">Changed</option></select><select value={m.comparisonChangeSection} onChange={(event) => void m.loadComparisonChanges(m.comparisonBaselineId,m.comparisonTargetId,m.comparisonChangeFilter,event.target.value,m.comparisonChangeQuery,1)}><option value="all">All sections</option>{ARCHIVE_SECTIONS.map((section) => <option key={section.key} value={section.key}>{section.title}</option>)}</select><input value={m.comparisonChangeQuery} onChange={(event) => m.setComparisonChangeQuery(event.target.value)} placeholder="Filter changes"/><button className="subtle-button" onClick={() => void m.loadComparisonChanges(m.comparisonBaselineId,m.comparisonTargetId,m.comparisonChangeFilter,m.comparisonChangeSection,m.comparisonChangeQuery,1)}>Apply</button><select value={m.comparisonExportFormat} onChange={(event) => m.setComparisonExportFormat(event.target.value)}><option value="csv">CSV</option><option value="json">JSON</option></select><button className="quiet-button" onClick={() => void m.exportComparisonChanges()}>Export</button></div>
              <div className="comparison-change-list">{(m.comparisonChanges?.changes ?? []).map((change: any, index: number) => <article key={index}><span>{change.changeKind.toUpperCase()} · {sectionTitle(change.sectionKey)}</span><strong>{change.comparedTitle ?? change.previousTitle ?? change.sourcePath}</strong><small>{change.comparedBody ?? change.previousBody ?? change.sourcePath}</small></article>)}</div>
              <Pagination page={m.comparisonChanges?.page ?? 1} total={m.comparisonChanges?.total ?? 0} pageSize={m.comparisonChanges?.pageSize ?? 50} loading={m.isLoadingComparisonChanges} onChange={(page) => void m.loadComparisonChanges(m.comparisonBaselineId,m.comparisonTargetId,m.comparisonChangeFilter,m.comparisonChangeSection,m.comparisonChangeQuery,page)}/>
              {m.comparisonExportStatus && <small className="comparison-export-status">{m.comparisonExportStatus}</small>}
            </div>}
          </details>
        </>
      )}
    </section>
  );

  const renderMessages = () => (
    <section className="messenger-workspace" data-workspace="messages">
      <aside className="messenger-inbox">
        <div className="messenger-brand-row"><div className="messenger-logo"><Icon name="messages" size={20}/></div><div><strong>Messages</strong><small>From your Facebook archive</small></div><span className="inbox-total">{m.conversationsTotal.toLocaleString()}</span></div>
        <div className="messenger-search"><Icon name="search" size={16}/><input value={m.conversationFilter} onChange={(event) => m.setConversationFilter(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') m.applyConversationFilter(); }} placeholder="Search conversations"/><button onClick={() => m.applyConversationFilter()} aria-label="Apply conversation search">↵</button></div>
        <div className="inbox-subnav"><span>ALL CHATS</span><span>{m.conversationsTotal.toLocaleString()} conversations</span></div>
        <div className="conversation-items">
          {m.conversations.map((conversation: any) => {
            const title = conversationName(conversation);
            const activeConversation = m.selectedConversationId === conversation.sourceFileId;
            return <button key={conversation.sourceFileId} className={'conversation-entry' + (activeConversation ? ' is-active' : '')} aria-pressed={activeConversation} onClick={() => { m.setSelectedConversationSummary(conversation); void m.loadConversation(conversation.sourceFileId, 1, ''); }}>
              <span className="conversation-avatar">{initials(title)}</span>
              <span className="conversation-entry-copy"><strong>{title}</strong><small>{conversation.relativePath.split(/[\\/]/u).at(-1)?.replaceAll('_', ' ') ?? 'Conversation'}</small><span>{conversation.messageCount.toLocaleString()} messages</span></span>
              <span className="conversation-entry-type">{conversation.conversationType === 'group' ? 'Group' : 'Chat'}</span>
            </button>;
          })}
          {m.conversations.length === 0 && !m.isLoadingConversations && <EmptyState title="No conversations loaded" detail="Import Messages from Home to build your inbox."/ >}
          {m.isLoadingConversations && <div className="inline-loading">Loading conversations…</div>}
        </div>
        <Pagination page={m.conversationsPage} total={m.conversationsTotal} pageSize={50} loading={m.isLoadingConversations} onChange={(page) => void m.loadConversationDirectory(page, m.conversationAppliedFilter)}/>
      </aside>

      <section className="messenger-thread">
        {selectedConversation ? <>
          <header className="thread-header">
            <div className="thread-peer"><span className="conversation-avatar large">{initials(conversationName(selectedConversation))}</span><div><strong>{conversationName(selectedConversation)}</strong><small>{selectedConversation.participants?.length ?? 0} participants · {selectedConversation.messageCount.toLocaleString()} messages</small></div></div>
            <div className="thread-actions"><span className="read-only-pill">ARCHIVED · READ ONLY</span><button className="icon-button" onClick={() => m.navigateToSection('photos', 'media')} aria-label="Open media library"><Icon name="media"/></button></div>
          </header>
          <div className="thread-search-row"><Icon name="search" size={15}/><input value={m.conversationSearchInput} onChange={(event) => m.setConversationSearchInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') m.runConversationSearch(); }} placeholder="Find in this conversation"/><button className="subtle-button" onClick={() => m.runConversationSearch()}>Find</button>{m.conversationSearch && <button className="quiet-button" onClick={() => m.clearConversationSearch()}>Clear</button>}</div>
          <div className="message-history">
            {m.isLoadingConversation && <div className="inline-loading">Opening conversation…</div>}
            {m.conversationMessages.map((message: any) => (
              <article className="history-message" id={'message-record-' + message.id} key={message.id}>
                <div className="history-avatar">{initials(message.sender ?? 'Unknown sender')}</div>
                <div className="history-content">
                  <div className="history-byline"><strong>{message.sender ?? 'Unknown sender'}</strong><time>{formatDate(message.timestampRaw)}</time></div>
                  {message.body && <p>{message.body}</p>}
                  {message.recordType !== 'message' && <span className="history-event-label">{message.recordType.replaceAll('_', ' ')}</span>}
                  {message.media?.length > 0 && <div className="message-media-strip">{message.media.map((media: any) => media.previewUrl ? <button key={media.id} className="message-image-preview" onClick={() => void m.openMedia(media)}><img src={media.previewUrl} alt={media.mediaKind === 'sticker' ? 'Message sticker' : 'Message attachment'} loading="lazy"/></button> : <button key={media.id} className="message-file-preview" onClick={() => m.openMedia(media)}><Icon name={media.mediaKind === 'video' ? 'media' : 'download'} size={17}/><span>{media.mediaKind}</span></button>)}</div>}
                  {message.reactions?.length > 0 && <div className="message-reaction-row">{message.reactions.map((reaction: string, index: number) => <span key={index}>{reaction}</span>)}</div>}
                </div>
              </article>
            ))}
            {!m.isLoadingConversation && m.conversationMessages.length === 0 && <EmptyState title="No messages on this page" detail="Try a different page or clear the conversation search."/>}
          </div>
          <footer className="thread-footer"><span>This is an archived conversation. Messages are displayed as exported and cannot be edited or sent.</span><div><button className="quiet-button" onClick={() => void m.loadConversation(selectedConversation.sourceFileId, Math.max(1, m.conversationPage - 1))} disabled={m.conversationPage <= 1 || m.isLoadingConversation}>Previous</button><span>Page {m.conversationPage} / {Math.max(1, Math.ceil(m.conversationTotal / m.conversationPageSize))}</span><button className="quiet-button" onClick={() => void m.loadConversation(selectedConversation.sourceFileId, m.conversationPage + 1)} disabled={m.conversationPage * m.conversationPageSize >= m.conversationTotal || m.isLoadingConversation}>Next</button></div></footer>
        </> : <div className="thread-placeholder"><div className="thread-placeholder-icon"><Icon name="messages" size={32}/></div><h2>Your conversations</h2><p>Select a conversation from the inbox to read its timeline and shared media.</p></div>}
      </section>

      <aside className="messenger-inspector">
        <div className="inspector-heading"><span>CONVERSATION DETAILS</span><button className="icon-button" onClick={() => m.navigateToSection('photos', 'media')} aria-label="Open media library"><Icon name="arrow" size={15}/></button></div>
        {selectedConversation ? <>
          <div className="inspector-profile"><span className="conversation-avatar xl">{initials(conversationName(selectedConversation))}</span><strong>{conversationName(selectedConversation)}</strong><small>{selectedConversation.conversationType.replaceAll('_', ' ')}</small></div>
          <div className="inspector-stats"><div><strong>{selectedConversation.messageCount.toLocaleString()}</strong><span>Messages</span></div><div><strong>{selectedConversation.participants?.length ?? 0}</strong><span>People</span></div></div>
          <div className="inspector-section"><div className="inspector-section-title"><strong>Participants</strong><span>{selectedConversation.participants?.length ?? 0}</span></div>{(selectedConversation.participants ?? []).map((person: string, index: number) => <div className="participant-entry" key={index}><span>{initials(person)}</span><strong>{person}</strong></div>)}</div>
          <div className="inspector-section"><div className="inspector-section-title"><strong>Shared in this page</strong><span>{conversationMedia.length}</span></div><div className="shared-media-grid">{conversationMedia.slice(0, 9).map((media: any) => media.previewUrl ? <button key={media.id} onClick={() => void m.openMedia(media)}><img src={media.previewUrl} alt="Shared media" loading="lazy"/></button> : <button className="shared-file-tile" key={media.id} onClick={() => m.openMedia(media)}><Icon name="download" size={16}/></button>)}</div><button className="text-button" onClick={() => m.navigateToSection('photos', 'media')}>Browse full media library <Icon name="arrow" size={13}/></button></div>
          <div className="inspector-section">
            <div className="inspector-section-title"><strong>All message attachments</strong><span>{m.messageAttachmentTotal.toLocaleString()}</span></div>
            <div className="attachment-filter-tabs">{(['all','image','sticker','video','audio'] as const).map((filter) => <button key={filter} className={m.messageAttachmentFilter === filter ? 'active' : ''} onClick={() => void m.loadMessageAttachments(1,filter,'')}>{filter === 'all' ? 'All' : filter.charAt(0).toUpperCase() + filter.slice(1)}</button>)}</div>
            <div className="shared-media-grid">{m.messageAttachments.slice(0,9).map((media: any) => <button key={media.id} onClick={() => void m.openMedia(media)}>{media.mediaKind === 'image' || media.mediaKind === 'sticker' ? <img src={getArchiveMediaUrl(media.id)} alt="Message attachment" loading="lazy"/> : <span>{media.mediaKind.toUpperCase()}</span>}</button>)}</div>
            <button className="text-button" onClick={() => void m.loadMessageAttachments(1,m.messageAttachmentFilter,m.messageAttachmentQueryInput)} disabled={m.isLoadingMessageAttachments}>{m.isLoadingMessageAttachments ? 'Loading attachments…' : 'Load message attachments'}</button>
            <Pagination page={m.messageAttachmentPage} total={m.messageAttachmentTotal} pageSize={100} loading={m.isLoadingMessageAttachments} onChange={(page) => void m.loadMessageAttachments(page,m.messageAttachmentFilter,m.messageAttachmentQuery)}/>
          </div>
          <div className="inspector-source"><span>SOURCE</span><p>{selectedConversation.relativePath}</p></div>
        </> : <p className="inspector-empty">Conversation details will appear here.</p>}
      </aside>
    </section>
  );

  const renderMedia = () => (
    <section className="photomator-workspace" data-workspace="media">
      <aside className="photo-library-sidebar">
        <div className="photo-library-title"><Icon name="media" size={19}/><strong>Library</strong></div>
        <button className={mediaPane === 'library' ? 'photo-nav active' : 'photo-nav'} onClick={() => { setMediaPane('library'); void m.loadMediaGallery('all', 1, ''); }}><Icon name="grid" size={16}/> All media <span>{m.mediaTotal.toLocaleString()}</span></button>
        {(['image', 'video', 'audio', 'sticker'] as const).map((kind) => <button key={kind} className="photo-nav" onClick={() => { setMediaPane('library'); void m.loadMediaGallery(kind, 1, ''); }}><Icon name={kind === 'image' || kind === 'sticker' ? 'media' : 'download'} size={16}/>{kind === 'image' ? 'Photos' : kind === 'video' ? 'Videos' : kind === 'audio' ? 'Audio' : 'Stickers'}</button>)}
        <div className="photo-sidebar-divider"/>
        <div className="photo-sidebar-label"><span>ALBUMS</span><button onClick={() => { setMediaPane('albums'); void m.loadPhotoAlbums(1, m.albumFilter); }}>View all</button></div>
        {m.photoAlbums.slice(0, 8).map((album: any) => <button className={'photo-album-nav' + (m.selectedPhotoAlbum?.id === album.id ? ' active' : '')} key={album.id} onClick={() => m.openPhotoAlbum(album)}>{album.coverAssetId !== null && m.photoAlbumCovers[album.id] ? <img src={m.photoAlbumCovers[album.id]} alt="" loading="lazy"/> : <span className="album-placeholder"><Icon name="media" size={15}/></span>}<span><strong>{album.albumTitle}</strong><small>{album.photoCount ?? album.importedPhotoCount} photos</small></span></button>)}
        <div className="photo-sidebar-bottom"><span>LOCAL LIBRARY</span><strong>{m.mediaTotal.toLocaleString()} items</strong></div>
      </aside>

      <div className="photo-library-main">
        {m.selectedPhotoAlbum ? (
          <div className="album-detail-view">
            <div className="photo-toolbar"><div><button className="back-link" onClick={m.closePhotoAlbum}>‹ Library</button><h1>{m.selectedPhotoAlbum.albumTitle}</h1><p>{m.photoAlbumDetail?.total ?? m.selectedPhotoAlbum.photoCount ?? 0} photos · {m.selectedPhotoAlbum.albumPath}</p></div><button className="quiet-button" onClick={m.closePhotoAlbum}>Close album</button></div>
            {m.isLoadingPhotoAlbum && <div className="inline-loading">Loading album…</div>}
            <div className="photo-grid">{(m.photoAlbumDetail?.photos ?? []).map((photo: any) => <figure className="photo-tile" key={photo.id}>{photo.imageAssetId !== null ? <img src={getArchiveMediaUrl(photo.imageAssetId)} alt={photo.captionRaw ?? m.selectedPhotoAlbum.albumTitle} loading="lazy"/> : <div className="photo-missing"><Icon name="media" size={20}/></div>}<figcaption><strong>{photo.captionRaw ?? m.selectedPhotoAlbum.albumTitle}</strong><small>{formatDate(photo.dateRaw)}</small></figcaption></figure>)}</div>
            {m.photoAlbumDetail && <Pagination page={m.photoAlbumDetail.page} total={m.photoAlbumDetail.total} pageSize={m.photoAlbumDetail.pageSize} loading={m.isLoadingPhotoAlbum} onChange={(page) => void m.loadPhotoAlbumDetail(m.selectedPhotoAlbum, page)}/>}
          </div>
        ) : (
          <>
            <header className="photo-toolbar">
              <div><p className="photo-eyebrow">YOUR ARCHIVE / MEDIA</p><h1>{mediaPane === 'albums' ? 'Photo albums' : 'All media'}</h1><p>{mediaPane === 'albums' ? 'Collections preserved in your export.' : 'Browse every image, video, sticker and audio file in one place.'}</p></div>
              <div className="photo-toolbar-actions"><label className="photo-search"><Icon name="search" size={16}/><input value={m.mediaQueryInput} onChange={(event) => m.setMediaQueryInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void m.loadMediaGallery(m.mediaFilter, 1, m.mediaQueryInput); }} placeholder="Search media"/></label><button className="icon-button" onClick={() => m.setMediaViewMode(m.mediaViewMode === 'grid' ? 'list' : 'grid')} aria-label="Toggle media layout"><Icon name={m.mediaViewMode === 'grid' ? 'list' : 'grid'}/></button></div>
            </header>
            {mediaPane === 'albums' ? (
              <div className="photo-album-grid">
                {m.isLoadingPhotoAlbums && <div className="inline-loading">Loading albums…</div>}
                {(m.photoAlbums ?? []).map((album: any) => (
                  <button type="button" className="photo-album-card" key={album.id} onClick={() => m.openPhotoAlbum(album)}>
                    {album.coverAssetId !== null && m.photoAlbumCovers[album.id]
                      ? <img src={m.photoAlbumCovers[album.id]} alt={album.albumTitle} loading="lazy"/>
                      : <span className="album-cover-placeholder"><Icon name="media" size={24}/></span>}
                    <span><strong>{album.albumTitle}</strong><small>{album.photoCount ?? album.importedPhotoCount} photos · {album.dateRaw ?? 'Date not recorded'}</small></span>
                  </button>
                ))}
                {!m.isLoadingPhotoAlbums && (m.photoAlbums ?? []).length === 0 && <EmptyState title="No photo albums" detail="No recognized albums have been imported from this archive."/>}
                <Pagination page={m.photoAlbumPage} total={m.photoAlbumTotal} pageSize={20} loading={m.isLoadingPhotoAlbums} onChange={(page) => void m.loadPhotoAlbums(page, m.albumFilter)}/>
              </div>
            ) : (
              <>
            <div className="media-filterbar"><div className="media-filter-tabs">{(['all', 'image', 'video', 'audio', 'sticker'] as const).map((filter) => <button key={filter} className={m.mediaFilter === filter ? 'active' : ''} onClick={() => void m.loadMediaGallery(filter, 1, m.mediaQuery)}>{filter === 'all' ? 'All media' : filter === 'image' ? 'Photos' : filter.charAt(0).toUpperCase() + filter.slice(1) + 's'}</button>)}</div><span>{m.mediaTotal.toLocaleString()} items</span></div>
            {m.isLoadingMedia && <div className="inline-loading">Loading local media…</div>}
            {m.mediaGallery.length ? <div className={m.mediaViewMode === 'grid' ? 'photo-grid' : 'photo-list'}>{(m.visibleMedia as ArchiveMediaGalleryItem[]).map((item: any) => (
              <figure className="photo-tile" key={item.id}>
                {item.mediaKind === 'image' || item.mediaKind === 'sticker' ? <button className="photo-image-button" onClick={() => void m.openMedia(item)}><img src={getArchiveMediaUrl(item.id)} alt={item.title ?? item.body ?? 'Archive photo'} loading="lazy"/></button> : <button className={'photo-file-tile photo-file-' + item.mediaKind} onClick={() => void m.openMedia(item)}><Icon name={item.mediaKind === 'video' ? 'media' : 'download'} size={29}/><span>{item.mediaKind.toUpperCase()}</span></button>}
                <figcaption><strong>{item.title ?? item.relativePath.split(/[\\/]/u).at(-1) ?? 'Untitled media'}</strong><small>{item.sectionKey ? sectionTitle(item.sectionKey) : item.mediaKind} · {item.timestampRaw ?? 'Date not recorded'}</small></figcaption>
              </figure>
            ))}</div> : <EmptyState title={m.inspection ? 'No media in this view' : 'Open an archive to begin'} detail={m.inspection ? 'Try another media type or clear the search filter.' : 'The media library is populated from the selected backup.'} />}
            <Pagination page={m.mediaPage} total={m.mediaTotal} pageSize={m.mediaPageSize} loading={m.isLoadingMedia} onChange={(page) => void m.loadMediaGallery(m.mediaFilter, page, m.mediaQuery)}/>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );

  const renderFiles = () => (
    <section className="onecommander-workspace" data-workspace="files">
      <header className="files-toolbar">
        <div className="files-title"><p className="eyebrow">ARCHIVE / FILE SYSTEM</p><h1>Archive files</h1><p>Browse the backup structure without changing original files.</p></div>
        <div className="files-toolbar-actions">{m.openedFromSearch && <button className="quiet-button" onClick={m.returnToSearchResults}>← Back to search</button>}<button className="subtle-button" onClick={() => setFileInspectorOpen((value) => !value)}>{fileInspectorOpen ? 'Hide details' : 'Show details'}</button><button className="primary-button" onClick={() => void m.loadArchiveFiles(m.archiveFileStatus, m.archiveFileSection, m.archiveFileQuery, 1)} disabled={m.isLoadingArchiveFiles}>Refresh</button></div>
      </header>
      <div className="file-pathbar"><Icon name="folder" size={16}/><span>{m.selectedFolder ?? 'Selected archive'}</span><b>›</b><strong>{m.archiveFileSection === 'all' ? 'All files' : sectionTitle(m.archiveFileSection)}</strong><div className="file-path-meta">{fileCount.toLocaleString()} files</div></div>
      <div className={'file-browser ' + (fileInspectorOpen ? 'with-inspector' : 'without-inspector')}>
        <aside className="file-tree">
          <div className="file-tree-heading">BROWSE</div>
          <button className={m.archiveFileSection === 'all' ? 'tree-item active' : 'tree-item'} onClick={() => void m.loadArchiveFiles(m.archiveFileStatus, 'all', m.archiveFileQuery, 1)}><Icon name="folder" size={15}/> All files <span>{m.archiveFileDirectory?.counts.all ?? totalFiles}</span></button>
          <div className="file-tree-heading file-tree-subheading">ARCHIVE SECTIONS</div>
          {ARCHIVE_SECTIONS.map((section) => {
            const count = m.inspection?.sectionFileCounts?.[section.key] ?? 0;
            return <button className={m.archiveFileSection === section.key ? 'tree-item active' : 'tree-item'} key={section.key} onClick={() => void m.loadArchiveFiles(m.archiveFileStatus, section.key, m.archiveFileQuery, 1)}><span className="tree-file-dot"/>{section.title}<span>{count.toLocaleString()}</span></button>;
          })}
        </aside>
        <section className="file-table-pane">
          <div className="file-list-toolbar"><label className="file-search"><Icon name="search" size={15}/><input value={m.archiveFileQuery} onChange={(event) => m.setArchiveFileQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void m.loadArchiveFiles(m.archiveFileStatus, m.archiveFileSection, m.archiveFileQuery, 1); }} placeholder="Search in this archive"/></label><select value={m.archiveFileStatus} onChange={(event) => void m.loadArchiveFiles(event.target.value as ArchiveFileStatus, m.archiveFileSection, m.archiveFileQuery, 1)}><option value="all">Any status</option>{Object.entries(fileStatusLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
          <div className="file-table-head"><span>NAME</span><span>TYPE</span><span>SIZE</span><span>STATUS</span><span>RECORDS</span></div>
          <div className="file-table-scroll">
            {m.isLoadingArchiveFiles && <div className="inline-loading">Reading file inventory…</div>}
            {(m.archiveFileDirectory?.records ?? []).map((file: any) => <button key={file.id} className={'file-table-row' + (m.selectedArchiveFile?.id === file.id ? ' selected' : '')} onClick={() => m.setSelectedArchiveFile(file)}>
              <span className="file-name-cell"><span className={'file-format-icon format-' + file.detectedFormat}>{file.detectedFormat.toUpperCase().slice(0, 4)}</span><span><strong>{file.fileName}</strong><small>{file.relativePath}</small></span></span>
              <span>{file.detectedFormat.toUpperCase()}</span><span>{formatFileSize(file.fileSizeBytes)}</span><span><i className={'file-status status-' + file.status}>{fileStatusLabel[file.status]}</i></span><span>{file.recordCount.toLocaleString()}</span>
            </button>)}
            {!m.isLoadingArchiveFiles && !m.archiveFileDirectory?.records?.length && <EmptyState title="No matching files" detail="Change the folder selection or clear the current filters."/>}
          </div>
          <Pagination page={m.archiveFileDirectory?.page ?? 1} total={m.archiveFileDirectory?.total ?? 0} pageSize={m.archiveFileDirectory?.pageSize ?? 50} loading={m.isLoadingArchiveFiles} onChange={(page) => void m.loadArchiveFiles(m.archiveFileStatus, m.archiveFileSection, m.archiveFileQuery, page)}/>
        </section>
        {fileInspectorOpen && <aside className="file-inspector">
          <div className="inspector-heading"><span>FILE DETAILS</span><span className="read-only-pill">READ ONLY</span></div>
          {m.selectedArchiveFile ? <>
            <div className={'inspector-file-icon format-' + m.selectedArchiveFile.detectedFormat}>{m.selectedArchiveFile.detectedFormat.toUpperCase().slice(0, 4)}</div>
            <h2>{m.selectedArchiveFile.fileName}</h2><p className="inspector-path">{m.selectedArchiveFile.relativePath}</p>
            <dl className="metadata-list"><div><dt>Section</dt><dd>{sectionTitle(m.selectedArchiveFile.sectionKey)}</dd></div><div><dt>Format</dt><dd>{m.selectedArchiveFile.detectedFormat.toUpperCase()}</dd></div><div><dt>Size</dt><dd>{formatFileSize(m.selectedArchiveFile.fileSizeBytes)}</dd></div><div><dt>Status</dt><dd>{fileStatusLabel[m.selectedArchiveFile.status]}</dd></div><div><dt>Records</dt><dd>{m.selectedArchiveFile.recordCount.toLocaleString()}</dd></div><div><dt>Processed</dt><dd>{m.selectedArchiveFile.processedAt ? formatDate(m.selectedArchiveFile.processedAt) : 'Not processed'}</dd></div></dl>
            {m.selectedArchiveFile.safeErrorCode && <p className="file-warning">Issue code: {m.selectedArchiveFile.safeErrorCode}</p>}
            <div className="inspector-note">Original files remain in their source folder. This view displays local inventory metadata.</div>
          </> : <EmptyState title="Choose a file" detail="Select any row to inspect its type, source path and import status."/>}
        </aside>}
      </div>
    </section>
  );

  const renderPeople = () => {
    const counts = m.friendDirectory?.counts ?? { all: 0, friends: 0, received: 0, sent: 0, rejected: 0, removed: 0 };
    const filters: Array<{ value: FriendDirectoryFilter; label: string; count: number }> = [
      { value: 'all', label: 'Everyone', count: counts.all },
      { value: 'friend', label: 'Friends', count: counts.friends },
      { value: 'received', label: 'Received', count: counts.received },
      { value: 'sent', label: 'Sent', count: counts.sent },
      { value: 'rejected', label: 'Rejected', count: counts.rejected },
      { value: 'removed', label: 'Removed', count: counts.removed }
    ];
    return <section className="people-workspace" data-workspace="people"><header className="page-header"><div><p className="eyebrow">PEOPLE IN YOUR ARCHIVE</p><h1>People</h1><p>Friends and relationship requests preserved in this backup.</p></div><span className="page-total">{m.friendDirectory?.total?.toLocaleString?.() ?? 0} records</span></header>
      <div className="people-toolbar"><div className="segmented-tabs">{filters.map((filter) => <button key={filter.value} className={m.friendTypeFilter === filter.value ? 'active' : ''} onClick={() => void m.loadFriendsDirectory(filter.value, m.friendQuery, 1)}>{filter.label}<small>{filter.count.toLocaleString()}</small></button>)}</div><label className="inline-search"><Icon name="search" size={15}/><input value={m.friendQuery} onChange={(event) => m.setFriendQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void m.loadFriendsDirectory(m.friendTypeFilter, m.friendQuery, 1); }} placeholder="Find a person"/><button onClick={() => void m.loadFriendsDirectory(m.friendTypeFilter, m.friendQuery, 1)}>Search</button></label></div>
      <div className="people-directory"><div className="people-directory-header"><span>PERSON</span><span>RELATIONSHIP</span><span>DATE</span><span>SOURCE</span></div>{(m.friendDirectory?.records ?? []).map((person: any) => <div className="people-directory-row" key={person.id}><div className="person-identity"><span className="person-avatar">{initials(person.nameRaw)}</span><strong>{person.nameRaw}</strong></div><span className={'relationship-label relation-' + person.recordType}>{person.recordType.replaceAll('_', ' ')}</span><span>{person.dateRaw ?? '—'}</span><span className="source-cell">{person.sourcePath}</span></div>)}{!m.isLoadingFriends && !m.friendDirectory?.records?.length && <EmptyState title="No people to show" detail="Import Friends or adjust the filter."/>}</div>
      <Pagination page={m.friendDirectory?.page ?? 1} total={m.friendDirectory?.total ?? 0} pageSize={100} loading={m.isLoadingFriends} onChange={(page) => void m.loadFriendsDirectory(m.friendTypeFilter, m.friendQuery, page)}/>
    </section>;
  };

  const renderActivity = () => {
    const tabs = [{ key: 'posts', label: 'Posts', count: m.postTotal }, { key: 'comments', label: 'Comments', count: m.commentTotal }, { key: 'reactions', label: 'Reactions', count: m.reactionTotal }, { key: 'other', label: 'Other activity', count: m.otherActivityTotal }];
    const currentFilter = activityTab === 'posts' ? m.postFilter : activityTab === 'comments' ? m.commentFilter : activityTab === 'reactions' ? m.reactionFilter : m.otherActivityFilter;
    const setFilter = activityTab === 'posts' ? m.setPostFilter : activityTab === 'comments' ? m.setCommentFilter : activityTab === 'reactions' ? m.setReactionFilter : m.setOtherActivityFilter;
    const loadCurrent = () => {
      if (activityTab === 'posts') m.applyPostFilter();
      if (activityTab === 'comments') m.applyCommentFilter();
      if (activityTab === 'reactions') m.applyReactionFilter();
      if (activityTab === 'other') m.applyOtherActivityFilter();
    };
    const data = activityTab === 'posts' ? m.postRecords : activityTab === 'comments' ? m.commentRecords : activityTab === 'reactions' ? m.reactionRecords : m.otherActivityRecords;
    const loading = activityTab === 'posts' ? m.isLoadingPosts : activityTab === 'comments' ? m.isLoadingComments : activityTab === 'reactions' ? m.isLoadingReactions : m.isLoadingOtherActivity;
    const page = activityTab === 'posts' ? m.postPage : activityTab === 'comments' ? m.commentPage : activityTab === 'reactions' ? m.reactionPage : m.otherActivityPage;
    const total = activityTab === 'posts' ? m.postTotal : activityTab === 'comments' ? m.commentTotal : activityTab === 'reactions' ? m.reactionTotal : m.otherActivityTotal;
    const changePage = (next: number) => {
      if (activityTab === 'posts') void m.loadPostActivity(next);
      if (activityTab === 'comments') void m.loadCommentActivity(next);
      if (activityTab === 'reactions') void m.loadReactionActivity(next);
      if (activityTab === 'other') void m.loadOtherActivity(next);
    };
    return <section className="activity-workspace" data-workspace="activity"><header className="page-header"><div><p className="eyebrow">YOUR TIMELINE</p><h1>Activity</h1><p>Posts, comments, reactions and other actions from your archive.</p></div><span className="page-total">{total.toLocaleString()} records</span></header>
      <div className="activity-tabs">{tabs.map((tab) => <button key={tab.key} className={activityTab === tab.key ? 'active' : ''} onClick={() => setActivityTab(tab.key as typeof activityTab)}>{tab.label}<span>{tab.count.toLocaleString()}</span></button>)}</div>
      <div className="activity-filterbar"><label className="inline-search"><Icon name="search" size={15}/><input value={currentFilter} onChange={(event) => setFilter(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') loadCurrent(); }} placeholder={'Filter ' + activityTab}/><button onClick={loadCurrent}>Apply</button></label>
        {activityTab !== 'other' && <div className="date-range"><label>From<input type="date" value={activityTab === 'posts' ? m.postDateFrom : activityTab === 'comments' ? m.commentDateFrom : m.reactionDateFrom} onChange={(event) => activityTab === 'posts' ? m.setPostDateFrom(event.target.value) : activityTab === 'comments' ? m.setCommentDateFrom(event.target.value) : m.setReactionDateFrom(event.target.value)}/></label><label>To<input type="date" value={activityTab === 'posts' ? m.postDateTo : activityTab === 'comments' ? m.commentDateTo : m.reactionDateTo} onChange={(event) => activityTab === 'posts' ? m.setPostDateTo(event.target.value) : activityTab === 'comments' ? m.setCommentDateTo(event.target.value) : m.setReactionDateTo(event.target.value)}/></label></div>}
      </div>
      <div className="activity-feed">{data.map((record: any) => <article className="activity-record" key={record.id}><div className="activity-marker"><Icon name={activityTab === 'posts' ? 'messages' : activityTab === 'reactions' ? 'saved' : 'activity'} size={15}/></div><div className="activity-record-body"><div className="activity-record-top"><strong>{activityTab === 'posts' ? record.activityRaw ?? 'Post' : activityTab === 'comments' ? record.activityRaw ?? 'Comment' : activityTab === 'reactions' ? record.reactionType ?? 'Reaction' : record.title}</strong><time>{record.eventTimeUtc ? formatDate(record.eventTimeUtc) : record.dateRaw ?? 'Date not recorded'}</time></div><p>{activityTab === 'posts' ? record.bodyRaw ?? 'No text content in this record.' : activityTab === 'comments' ? record.bodyRaw ?? 'No text content in this record.' : activityTab === 'reactions' ? record.descriptionRaw ?? 'Reaction record' : record.body ?? ''}</p><small>{record.groupRaw ? 'Group: ' + record.groupRaw + ' · ' : ''}{record.sourcePath}</small></div></article>)}{loading && <div className="inline-loading">Loading activity…</div>}{!loading && data.length === 0 && <EmptyState title="Nothing in this feed yet" detail="Import the matching archive section or clear the filters."/>}</div>
      <Pagination page={page} total={total} pageSize={100} loading={loading} onChange={changePage}/>
    </section>;
  };

  const renderSearch = () => (
    <section className="search-workspace" data-workspace="search">
      <header className="page-header"><div><p className="eyebrow">FIND ANYTHING IN YOUR HISTORY</p><h1>Search & AI</h1><p>Exact matching, typo-tolerant search, semantic search and local visual AI.</p></div></header>
      <div className="search-layout">
        <section className="search-main">
          <div className="search-command"><Icon name="search" size={21}/><input value={m.searchQuery} onChange={(event) => m.updateArchiveSearchQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void m.runArchiveSearch(); }} placeholder="Search a name, sentence, place or memory…"/><button className="primary-button" onClick={() => void m.runArchiveSearch()} disabled={m.isSearching || !m.searchQuery.trim()}>{m.isSearching ? 'Searching…' : 'Search'}</button></div>
          <div className="search-controls-row"><select value={m.searchMode} onChange={(event) => { m.setSearchMode(event.target.value); m.setSearchResults([]); m.setSearchedQuery(null); }}><option value="exact">Exact search</option><option value="fuzzy">Fuzzy search · typos</option><option value="semantic" disabled={!m.semanticSearchStatus?.enabled}>Semantic search</option><option value="visual" disabled={!m.visualSearchStatus?.enabled}>Visual AI search</option></select><select value={m.searchSection} onChange={(event) => m.setSearchSection(event.target.value)}><option value="all">All sections</option><option value="messages">Messages</option>{ARCHIVE_SECTIONS.map((section) => <option key={section.key} value={section.key}>{section.title}</option>)}</select>{m.searchMode === 'fuzzy' && <select value={m.searchThreshold} onChange={(event) => m.setSearchThreshold(Number(event.target.value))}><option value={0.65}>65% flexible</option><option value={0.75}>75%</option><option value={0.8}>80% balanced</option><option value={0.9}>90% strict</option></select>}</div>
          <div className="search-date-row"><label>From<input type="date" value={m.searchDateFrom} onChange={(event) => m.setSearchDateFrom(event.target.value)}/></label><label>To<input type="date" value={m.searchDateTo} onChange={(event) => m.setSearchDateTo(event.target.value)}/></label><span>Dates use normalized UTC timestamps.</span></div>
          <div className="search-results-header"><strong>{m.searchedQuery === null ? 'Ready to search' : 'Results for “' + m.searchedQuery + '”'}</strong><div><span>{m.searchResults.length.toLocaleString()} results</span>{m.searchedQuery !== null && <button className="quiet-button" onClick={() => void m.exportArchiveSearch()}>Export results</button>}</div></div>
          <div className="search-results">{m.searchResults.map((result: any) => <article className="search-result" key={result.id}>
            <div className="search-result-meta"><span>{sectionTitle(result.sectionKey)}</span><small>{result.matchType.toUpperCase()} · {Math.round(result.similarity * 100)}%</small></div>
            {result.mediaAssetId !== undefined && <img src={getArchiveMediaUrl(result.mediaAssetId)} alt={result.title ?? 'Visual search match'} loading="lazy"/>}
            {result.title && <strong>{result.title}</strong>}{result.body && <p>{result.body}</p>}<small>{result.dateRaw ?? 'Date not recorded'} · {result.sourcePath}</small><button className="text-button" onClick={() => void m.openArchiveSearchResult(result)}>Open source record <Icon name="arrow" size={13}/></button>
          </article>)}{!m.searchResults.length && !m.isSearching && <EmptyState title={m.searchedQuery ? 'No matching records' : 'Search your archive'} detail="Try another phrase, switch the search level, or limit the search to a section."/>}</div>
        </section>
        <aside className="ai-side-panel">
          <div className="ai-panel-heading"><span className="ai-mark"><Icon name="spark" size={18}/></span><div><strong>Archive Assistant</strong><small>Local · Evidence based</small></div><span className={'ai-status-dot ' + (m.aiAssistantStatus?.phase === 'ready' ? 'ready' : '')}/></div>
          <div className="ai-model-status"><span>{m.aiAssistantStatus?.phase ?? 'checking'}</span><small>{m.aiAssistantStatus?.enabled ? 'Model available on this device' : 'Enable to ask questions about your archive'}</small>{m.aiAssistantStatus?.phase === 'error' && <button className="quiet-button" onClick={() => void m.retryAiAssistantModel()} disabled={m.isUpdatingAiAssistant}>Retry local model</button>}</div>
          <div className="ai-settings">
            <label><input type="checkbox" checked={m.semanticSearchStatus?.enabled ?? false} onChange={(event) => void m.updateSemanticSearchSetting(event.target.checked)} disabled={m.isUpdatingSemanticSearch || !m.semanticSearchStatus}/> <span><strong>Semantic search</strong><small>{m.semanticSearchStatus?.phase ?? 'Unavailable'}</small></span></label>
            <label><input type="checkbox" checked={m.visualSearchStatus?.enabled ?? false} onChange={(event) => void m.updateVisualSearchSetting(event.target.checked)} disabled={m.isUpdatingVisualSearch || !m.visualSearchStatus}/> <span><strong>Visual search</strong><small>{m.visualSearchStatus?.phase ?? 'Unavailable'}</small></span></label>
            <label><input type="checkbox" checked={m.aiAssistantStatus?.enabled ?? false} onChange={(event) => void m.updateAiAssistantSetting(event.target.checked)} disabled={m.isUpdatingAiAssistant || !m.aiAssistantStatus}/> <span><strong>AI assistant</strong><small>{m.aiAssistantStatus?.phase ?? 'Unavailable'}</small></span></label>
          </div>
          <div className="ai-conversation">
            {m.assistantConversation.map((turn: any, index: number) => <div key={index} className="ai-turn"><div className="ai-question">{turn.question}</div><div className="ai-answer">{turn.response.answer}{turn.response.citations?.length > 0 && <div className="ai-citations"><strong>Sources</strong>{turn.response.citations.map((citation: any, citationIndex: number) => <button key={citationIndex} onClick={() => void m.openAssistantSource(citation)}><span>{citation.sectionKey}</span><small>{citation.sourcePath}</small></button>)}</div>}</div></div>)}
            {m.assistantConversation.length === 0 && <div className="ai-empty"><Icon name="spark" size={22}/><strong>Ask your archive</strong><p>“What did I discuss with Mona about the trip?”</p></div>}
          </div>
          <div className="ai-compose"><textarea value={m.assistantQuestion} onChange={(event) => m.setAssistantQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void m.askArchiveAssistant(); } }} placeholder="Ask a question about your history…"/><button className="primary-button" disabled={m.isAskingAssistant || !m.aiAssistantStatus?.enabled || m.assistantQuestion.trim().length < 2} onClick={() => void m.askArchiveAssistant()}>{m.isAskingAssistant ? 'Thinking…' : 'Ask assistant'} <Icon name="arrow" size={14}/></button></div>
        </aside>
      </div>
    </section>
  );

  const renderFallback = () => {
    const visibleSections = active === 'groups' ? (m.groupsFallbackSection ? [m.groupsFallbackSection] : []) : (m.nonGroupFallbackSections ?? []);
    return <section className="preserved-workspace" data-workspace={active}><header className="page-header"><div><p className="eyebrow">PRESERVED SOURCE DATA</p><h1>{active === 'groups' ? 'Groups' : 'Other Data'}</h1><p>Browse archive sections preserved from the export. These records remain separate from verified importers.</p></div></header>
      <div className="preserved-browser"><aside className="preserved-section-list">{visibleSections.map((section: any) => <button className={m.fallbackSectionKey === section.sectionKey ? 'active' : ''} key={section.sectionKey} onClick={() => void m.loadFallbackArchiveRecords(section.sectionKey, 1, '')}><span>{sectionTitle(section.sectionKey)}</span><small>{section.recordCount.toLocaleString()}</small></button>)}</aside>
        <div className="preserved-records"><div className="preserved-toolbar"><label className="inline-search"><Icon name="search" size={15}/><input value={m.fallbackQuery} onChange={(event) => m.setFallbackQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void m.loadFallbackArchiveRecords(m.fallbackSectionKey, 1, m.fallbackQuery); }} placeholder="Filter preserved records"/><button onClick={() => void m.loadFallbackArchiveRecords(m.fallbackSectionKey, 1, m.fallbackQuery)}>Apply</button></label><span>{m.fallbackRecords?.total?.toLocaleString?.() ?? 0} records</span></div>
          {(m.fallbackRecords?.records ?? []).map((record: any) => <article className="preserved-record" key={record.id}><div className="preserved-record-top"><span>{record.recordType.replace('_item', '').toUpperCase()}</span><time>{record.dateRaw ?? 'Date not recorded'}</time></div><h3>{record.title ?? record.recordType.replaceAll('_', ' ')}</h3>{record.body && <p>{record.body}</p>}<small>{record.sourcePath} · item {record.sourceRecordIndex + 1}</small><details><summary>View preserved payload{record.payloadTruncated ? ' · preview truncated' : ''}</summary><pre>{record.payloadPreview}</pre></details></article>)}
          {!m.isLoadingFallbackRecords && !m.fallbackRecords?.records?.length && <EmptyState title="No preserved records in this section" detail="Choose another section or review the archive file inventory."/>}
          <Pagination page={m.fallbackRecords?.page ?? 1} total={m.fallbackRecords?.total ?? 0} pageSize={m.fallbackRecords?.pageSize ?? 50} loading={m.isLoadingFallbackRecords} onChange={(page) => void m.loadFallbackArchiveRecords(m.fallbackSectionKey, page, m.fallbackAppliedQuery)}/>
        </div>
      </div>
    </section>;
  };

  const renderEvents = () => <section className="record-workspace"><header className="page-header"><div><p className="eyebrow">ARCHIVE / EVENTS</p><h1>Events</h1><p>Events, dates and responses preserved from your export.</p></div><span className="page-total">{m.eventRecords.length} records</span></header>{m.isLoadingEvents ? <div className="inline-loading">Loading events…</div> : <div className="event-list">{m.eventRecords.map((event: any) => <article className="event-row" key={event.id}><div className="event-date-badge"><strong>{event.startDateUtc ? new Date(event.startDateUtc).getDate() : '—'}</strong><span>{event.startDateUtc ? new Date(event.startDateUtc).toLocaleString(undefined, { month: 'short' }) : 'DATE'}</span></div><div className="event-main"><h3>{event.title}</h3>{event.description && <p>{event.description}</p>}<span>{event.locationName ?? event.address ?? 'Location not recorded'}</span></div><div className="event-status"><strong>{event.rsvp}</strong><small>{event.startDateRaw ?? 'Date not recorded'}</small>{event.url && <button className="text-button" onClick={() => void m.openExternalLink(event.url)}>Open event</button>}</div></article>)}{!m.eventRecords.length && <EmptyState title="No event records" detail="Import Events from your archive to see them here."/>}</div>}</section>;

  const renderMarketplace = () => <section className="record-workspace"><header className="page-header"><div><p className="eyebrow">ARCHIVE / MARKETPLACE</p><h1>Marketplace</h1><p>Supported listings and their original source records.</p></div><span className="page-total">{m.marketplaceListings.length} listings</span></header>{m.isLoadingMarketplace ? <div className="inline-loading">Loading marketplace…</div> : <div className="marketplace-table"><div className="marketplace-table-head"><span>LISTING</span><span>PRICE</span><span>CATEGORY</span><span>DATE</span></div>{m.marketplaceListings.map((listing: any) => <article className="marketplace-row" key={listing.id}><div><strong>{listing.title}</strong>{listing.description && <small>{listing.description}</small>}<span>{listing.locationName ?? listing.address ?? 'Location not recorded'}</span></div><strong>{listing.price ?? 'Not recorded'}</strong><span>{listing.category ?? listing.marketplace ?? '—'}</span><time>{listing.listingDateRaw ?? '—'}</time></article>)}{!m.marketplaceListings.length && <EmptyState title="No listing records" detail="Import Marketplace to see supported listings."/>}</div>}</section>;

  const renderSavedItems = () => <section className="record-workspace"><header className="page-header"><div><p className="eyebrow">ARCHIVE / SAVED</p><h1>Saved items</h1><p>Things you saved and their original context.</p></div><span className="page-total">{m.savedItems.length} items</span></header>{m.isLoadingSavedItems ? <div className="inline-loading">Loading saved items…</div> : <div className="saved-record-list">{m.savedItems.map((item: any) => <article className="saved-record" key={item.id}><span className="saved-record-icon"><Icon name="saved" size={18}/></span><div><strong>{item.title}</strong>{item.description && <p>{item.description}</p>}<small>{item.contexts?.map((context: any) => context.name ?? context.source ?? context.url).filter(Boolean).join(' · ') || item.sourcePath}</small></div><time>{item.savedDateRaw ?? 'Date not recorded'}</time></article>)}{!m.savedItems.length && <EmptyState title="No saved items" detail="Import Saved Items to see the records preserved in this backup."/>}</div>}</section>;

  return (
    <div className={'archive-desktop' + (active === 'photos' ? ' mode-photomator' : '')} data-active-navigation={active}>
      <aside className="app-rail">
        <div className="rail-brand" title="Archive Studio">A</div>
        <nav className="rail-navigation" aria-label="Main workspaces">
          {['LIBRARY', 'TOOLS', 'ARCHIVE'].map((group) => <div className="rail-group" key={group}><span className="rail-group-label">{group}</span>{sectionButtons.filter((button) => button.group === group).map((button) => <button key={button.key} className={'rail-link' + (active === button.key ? ' active' : '')} onClick={() => navigate(button.key)} title={button.label} aria-label={button.label}><Icon name={button.icon}/>{button.count > 0 && <small>{button.count > 999 ? '999+' : button.count}</small>}</button>)}</div>)}
        </nav>
        <div className="rail-bottom"><span className="privacy-dot"/><span className="rail-version">v{m.version}</span></div>
      </aside>

      <div className="app-main">
        {active !== 'conversations' && active !== 'photos' && active !== 'files' && <header className="app-commandbar">
          <div className="commandbar-title"><span className="commandbar-path">ARCHIVE STUDIO <b>/</b> {pageName.toUpperCase()}</span><h1>{pageName}</h1>{m.inspection && <small>{m.accountName} · {m.selectedFolder}</small>}</div>
          <label className="command-search"><Icon name="search" size={16}/><input type="search" value={m.searchQuery} onChange={(event) => m.updateArchiveSearchQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') m.submitTopbarSearch(); }} placeholder="Search your archive"/><button disabled={!m.inspection || !m.searchQuery.trim()} onClick={() => m.submitTopbarSearch()}>Search</button></label>
          <div className="commandbar-actions"><button className="subtle-button" onClick={() => void m.chooseFolder()} disabled={m.isChoosingFolder || m.isAnyImporting}><Icon name="folder" size={15}/>{m.selectedFolder ? 'Switch archive' : 'Open archive'}</button><button className="assistant-shortcut" onClick={m.openTopbarAssistant} disabled={!m.inspection}><Icon name="spark" size={15}/> Ask AI</button></div>
        </header>}

        <main id="workspace-content" className={'workspace-stage workspace-' + active} data-active-navigation={active}>
          <div className="workspace-outlet">
            {m.error && <div className="app-alert" role="alert"><span>{m.error}</span><button onClick={() => m.setError(null)}><Icon name="close" size={14}/></button></div>}
            {active === 'overview' && renderHome()}
            {active === 'conversations' && renderMessages()}
            {active === 'photos' && renderMedia()}
            {active === 'files' && renderFiles()}
            {active === 'friends' && renderPeople()}
            {active === 'activity' && renderActivity()}
            {active === 'search' && renderSearch()}
            {(active === 'groups' || active === 'other') && renderFallback()}
            {active === 'events' && renderEvents()}
            {active === 'marketplace' && renderMarketplace()}
            {active === 'saved-items' && renderSavedItems()}
          </div>
        </main>
      </div>

      {m.activeMedia && <div className="media-lightbox" role="dialog" aria-modal="true" aria-label="Archive media preview"><div className="media-lightbox-window"><header><div><strong>{m.activeMedia.relativePath.split(/[\\/]/u).at(-1) ?? 'Archive media'}</strong><span>{m.activeMedia.mediaKind}</span></div><button className="icon-button" onClick={() => m.setActiveMedia(null)} aria-label="Close preview"><Icon name="close"/></button></header><div className="media-lightbox-stage">{m.activeMedia.loading ? <div className="inline-loading">Loading media…</div> : m.activeMedia.error ? <p>{m.activeMedia.error}</p> : m.activeMedia.mediaKind === 'image' || m.activeMedia.mediaKind === 'sticker' ? <img src={m.activeMedia.streamUrl ?? m.activeMedia.dataUrl ?? undefined} alt="Archive media preview"/> : m.activeMedia.mediaKind === 'video' ? <video src={m.activeMedia.streamUrl ?? m.activeMedia.dataUrl ?? undefined} controls/> : m.activeMedia.mediaKind === 'audio' ? <audio src={m.activeMedia.streamUrl ?? m.activeMedia.dataUrl ?? undefined} controls/> : <p>Preview is unavailable for this file type.</p>}</div><footer>Original media remains in the selected backup.</footer></div></div>}
    </div>
  );
}
