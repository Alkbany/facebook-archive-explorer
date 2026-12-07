import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { ARCHIVE_SECTIONS } from '../../../shared/archive/section-registry';
import { getArchiveMediaUrl } from '../../../shared/archive/media-url';

const fileStatuses: Record<string, string> = {
  discovered: 'Not processed', queued: 'Queued', processing: 'Processing',
  completed: 'Completed', empty: 'Empty', unsupported: 'Unsupported',
  failed: 'Failed', skipped: 'Skipped'
};

const sectionName = (key: string): string =>
  ARCHIVE_SECTIONS.find((section) => section.key === key)?.title ??
  key.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

const dateLabel = (raw?: string | null): string => {
  if (!raw) return 'Date not recorded';
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
};

const messageDay = (raw?: string | null): { key: string; label: string } => {
  if (!raw) return { key: 'unknown', label: 'Date not recorded' };
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return { key: `raw:${raw}`, label: raw };
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return {
    key,
    label: date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  };
};

const initials = (value?: string | null): string =>
  (value ?? '').trim().split(/\s+/u).slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';

const sizeLabel = (bytes?: number | null): string => {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return bytes + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return value.toFixed(value >= 100 ? 0 : 1) + ' ' + units[unit];
};

const conversationName = (conversation: any): string => {
  const people = (conversation?.participants ?? []).filter(Boolean);
  if (people.length) return people.slice(0, 3).join(', ');
  const parts = String(conversation?.relativePath ?? '').split(/[\\/]/u).filter(Boolean);
  return (parts.at(-2) ?? parts.at(-1) ?? 'Conversation')
    .replaceAll('_', ' ').replaceAll('-', ' ');
};

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-7h6v7"/></>,
    messages: <><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.8 8.8 0 0 1-4-.9L4 20l1.5-3.5A7.2 7.2 0 0 1 4 12c0-4.2 3.6-7.5 8-7.5s8 3.1 8 7Z"/><path d="M8 11h8M8 14h5"/></>,
    media: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.4"/><path d="m4 17 5-5 3.5 3 3-4 4.5 5"/></>,
    people: <><circle cx="9" cy="8" r="3"/><path d="M3.5 20c.4-3.2 2.1-5 5.5-5s5.1 1.8 5.5 5M16 5.5a3 3 0 0 1 0 5.8M17 15c2.2.3 3.4 1.7 3.6 4"/></>,
    activity: <path d="M3 12h4l2-6 4 12 2-6h6"/>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    files: <><path d="M3 7.5h7l2 2H21v10H3z"/><path d="M3 7.5V5h7l2 2.5"/></>,
    spark: <><path d="m12 2 1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6L12 2Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z"/></>,
    folder: <><path d="M3 7.5h7l2 2H21v10H3z"/><path d="M3 7.5V5h7l2 2.5"/></>,
    grid: <><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></>,
    saved: <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/>,
    filter: <path d="M4 6h16M7 12h10M10 18h4"/>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7h.01"/></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.info}</svg>;
}

function Avatar({ value, large = false }: { value: string; large?: boolean }) {
  return <span className={'avatar' + (large ? ' avatar-large' : '')}>{initials(value)}</span>;
}

function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-mark"><Icon name="folder" size={24}/></span><strong>{title}</strong><p>{detail}</p>{action}</div>;
}

function Pagination({ page, total, pageSize, loading, onChange }: {
  page: number; total: number; pageSize: number; loading: boolean; onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const first = total ? (page - 1) * pageSize + 1 : 0;
  const last = Math.min(page * pageSize, total);
  return <footer className="page-pagination">
    <span>{total ? first.toLocaleString() + '–' + last.toLocaleString() + ' of ' + total.toLocaleString() : 'No records'}</span>
    <div><button disabled={loading || page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>{page} / {pages}</span>
      <button disabled={loading || page >= pages} onClick={() => onChange(page + 1)}>Next</button></div>
  </footer>;
}

function PageHeading({ eyebrow, title, description, action }: {
  eyebrow: string; title: string; description?: string; action?: ReactNode;
}) {
  return <header className="screen-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="heading-actions">{action}</div>}</header>;
}

export function ArchiveWorkspace({ model: m }: { model: any }) {
  const globalSearchRef = useRef<HTMLInputElement>(null);
  const conversationSearchRef = useRef<HTMLInputElement>(null);
  const [activityTab, setActivityTab] = useState<'posts' | 'comments' | 'reactions' | 'other'>('posts');
  const [mediaPane, setMediaPane] = useState<'library' | 'albums'>('library');
  const [fileInspectorOpen, setFileInspectorOpen] = useState(true);
  const [fallbackTab, setFallbackTab] = useState('');

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        globalSearchRef.current?.focus();
        globalSearchRef.current?.select();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const active = m.activeNavigation === 'attachments' ? 'photos' : (m.activeNavigation || 'overview');
  const selectedConversation = m.selectedConversation;
  const currentSnapshot = m.inspection
    ? m.savedBackups.find((backup: any) => backup.id === m.inspection.snapshotId) ?? null
    : null;
  const recordsImported = currentSnapshot?.recordsImported ?? m.importAllSummary?.recordsImported ?? 0;
  const fileCount = m.archiveFileDirectory?.total ?? m.inspection?.totalFiles ?? 0;
  const coverage = m.importCoverage?.totals ?? null;
  const settledFiles = coverage ? Math.max(0, coverage.totalFiles - coverage.unprocessedFiles) : 0;
  const coveragePercent = coverage?.totalFiles
    ? Math.min(100, Math.round((settledFiles / coverage.totalFiles) * 100))
    : 0;
  const reviewFiles = coverage ? coverage.failedFiles + coverage.unsupportedFiles : 0;
  const importHasStarted = Boolean(coverage && (settledFiles > 0 || recordsImported > 0));
  const importIsComplete = Boolean(coverage && (coverage.totalFiles === 0 ? recordsImported > 0 : coverage.unprocessedFiles === 0));
  const importStateLabel = m.isAnyImporting ? 'In progress' : importIsComplete ? 'Processed' : importHasStarted ? 'Continue' : 'Ready';
  const importStateStep = m.isAnyImporting ? 'WORKING' : importIsComplete ? 'COMPLETE' : importHasStarted ? 'IN PROGRESS' : 'NEXT';
  const conversationPageSize = Math.max(1, Number(m.conversationPageSize) || 50);
  const conversationPageCount = Math.max(1, Math.ceil(m.conversationTotal / conversationPageSize));
  const conversationPageStart = m.conversationTotal ? (m.conversationPage - 1) * conversationPageSize + 1 : 0;
  const conversationPageEnd = Math.min(m.conversationPage * conversationPageSize, m.conversationTotal);
  const conversationMedia = (m.conversationMessages ?? []).flatMap((message: any) => message.media ?? []);

  const navigate = (section: string) => {
    if (section === 'conversations') void m.loadConversationDirectory(1, '');
    if (section === 'photos') {
      setMediaPane('library');
      void m.loadMediaGallery('all', 1, '');
      void m.loadPhotoAlbums(1, m.albumFilter);
    }
    if (section === 'files') void m.loadArchiveFiles('all', 'all', '', 1);
    if (section === 'friends') void m.loadFriendsDirectory('all', '', 1);
    if (section === 'activity') void m.loadPostActivity(1, '');
    if (section === 'events') void m.loadEvents();
    if (section === 'marketplace') void m.loadMarketplace();
    if (section === 'saved-items') void m.loadSavedItems();
    if (section === 'groups' && m.groupsFallbackSection) {
      setFallbackTab('groups');
      void m.loadFallbackArchiveRecords('groups', 1, '');
    }
    if (section === 'other' && m.nonGroupFallbackSections?.[0]) {
      setFallbackTab(m.nonGroupFallbackSections[0].sectionKey);
      void m.loadFallbackArchiveRecords(m.nonGroupFallbackSections[0].sectionKey, 1, '');
    }
    m.navigateToSection(section, section);
  };

  const navigationGroups: Array<{ title: string; items: Array<{ key: string; label: string; icon: string; count?: number }> }> = [
    { title: 'LIBRARY', items: [
      { key: 'overview', label: 'Overview', icon: 'home' },
      { key: 'conversations', label: 'Messages', icon: 'messages', count: m.conversationsTotal },
      { key: 'photos', label: 'Media Library', icon: 'media', count: m.mediaTotal },
      { key: 'friends', label: 'People', icon: 'people' },
      { key: 'activity', label: 'Activity', icon: 'activity' }
    ]},
    { title: 'TOOLS', items: [
      { key: 'search', label: 'Search & AI', icon: 'search' },
      { key: 'files', label: 'Archive Files', icon: 'files', count: fileCount }
    ]},
    { title: 'ARCHIVE DATA', items: [
      ...(m.groupsFallbackSection ? [{ key: 'groups', label: 'Groups', icon: 'people' }] : []),
      ...((m.inspection?.sectionFileCounts?.events ?? 0) > 0 || m.eventRecords?.length
        ? [{ key: 'events', label: 'Events', icon: 'calendar' }] : []),
      ...((m.inspection?.sectionFileCounts?.marketplace ?? 0) > 0 || m.marketplaceListings?.length
        ? [{ key: 'marketplace', label: 'Marketplace', icon: 'files' }] : []),
      ...((m.inspection?.sectionFileCounts?.saved_items_and_collections ?? 0) > 0 || m.savedItems?.length
        ? [{ key: 'saved-items', label: 'Saved Items', icon: 'saved' }] : []),
      ...(m.nonGroupFallbackSections?.length ? [{ key: 'other', label: 'Other Data', icon: 'grid' }] : [])
    ]}
  ];

  const openArchiveButton = <button className="button button-primary" onClick={() => void m.chooseFolder()}
    disabled={m.isChoosingFolder || m.isAnyImporting}>
    <Icon name="folder" size={16}/>{m.isChoosingFolder ? 'Opening…' : m.selectedFolder ? 'Change archive' : 'Open archive'}
  </button>;

  const renderHome = () => {
    if (!m.inspection) return <section className="home-empty" data-screen="overview">
      <div className="home-empty-art"><div className="archive-glyph"><Icon name="folder" size={46}/></div><span className="art-orbit orbit-one"/><span className="art-orbit orbit-two"/></div>
      <span className="eyebrow">YOUR PRIVATE ARCHIVE</span>
      <h1>Your Facebook history,<br/>in one place.</h1>
      <p>Open a downloaded Facebook export to explore messages, photos, people and activity on this device. Your original files stay untouched.</p>
      <label className="field-label">Library name<input value={m.accountName} maxLength={100}
        onChange={(event) => m.setAccountName(event.target.value)} placeholder="My Facebook account"/></label>
      {openArchiveButton}
      <div className="privacy-caption"><span/> Local only <i/> ZIP read in place <i/> Originals remain unchanged</div>
    </section>;

    const sectionCounts = (m.inspection.sectionFileCounts ?? {}) as Record<string, number>;
    const sections = Object.entries(sectionCounts)
      .sort((a, b) => b[1] - a[1]).slice(0, 6);
    const imports = [
      ['Friends', 'importFriends', 'isImportingFriends'],
      ['Messages', 'importMessages', 'isImportingMessages'],
      ['Posts', 'importPosts', 'isImportingPosts'],
      ['Comments', 'importComments', 'isImportingComments'],
      ['Reactions', 'importReactions', 'isImportingReactions'],
      ['Photos & Videos', 'importPhotosAndVideos', 'isImportingPhotos'],
      ['Events', 'importEvents', 'isImportingEvents'],
      ['Marketplace', 'importMarketplace', 'isImportingMarketplace'],
      ['Saved Items', 'importSavedItems', 'isImportingSavedItems']
    ] as const;
    return <div className="home-dashboard" data-screen="overview">
      <PageHeading eyebrow="YOUR ARCHIVE" title={'Welcome back, ' + m.accountName}
        description="Your export is open locally. Choose a workspace or continue building your searchable library."/>
      <section className="archive-journey" aria-label="Archive setup steps">
        <div className="journey-heading"><div><span className="eyebrow">YOUR NEXT STEPS</span><h2>From export to searchable library</h2></div>
          <span>{m.isAnyImporting ? 'Import in progress' : recordsImported > 0 ? 'Ready to explore' : 'Ready to import'}</span></div>
        <div className="journey-steps">
          <div className="journey-step journey-complete"><span className="journey-number">01</span><div><small>STEP 1 · COMPLETE</small><strong>Archive inspected</strong>
            <p>{m.inspection.totalFiles.toLocaleString()} files · {m.inspection.totalDirectories?.toLocaleString?.() ?? '—'} folders</p></div><Icon name="check" size={16}/></div>
          <div className={'journey-step ' + (m.isAnyImporting || (importHasStarted && !importIsComplete) ? 'journey-active' : importIsComplete ? 'journey-complete' : 'journey-current')}>
            <span className="journey-number">02</span><div><small>STEP 2 · {importStateStep}</small><strong>Build your library</strong>
              <p>{m.isAnyImporting && m.importProgress
                ? `${sectionName(m.importProgress.sectionKey)} · ${m.importProgress.filesCompleted.toLocaleString()} / ${m.importProgress.filesTotal.toLocaleString()} files`
                : coverage ? `${settledFiles.toLocaleString()} of ${coverage.totalFiles.toLocaleString()} files processed` : 'Import the supported archive sections'}</p></div>
            <span className="journey-state">{importStateLabel}</span>
          </div>
          <button className={'journey-step journey-action ' + (recordsImported > 0 ? 'journey-complete' : 'journey-pending')}
            onClick={() => navigate('search')} disabled={recordsImported === 0}>
            <span className="journey-number">03</span><div><small>STEP 3 · EXPLORE</small><strong>Search your history</strong>
              <p>{recordsImported > 0 ? 'Search across your imported records' : 'Available after the first import'}</p></div><Icon name="arrow" size={16}/>
          </button>
        </div>
      </section>
      <section className="home-overview-grid">
        <article className="home-library-card">
          <div className="card-label-row"><span className="eyebrow">ACTIVE LIBRARY</span><span className="local-status"><i/> On this device</span></div>
          <div className="library-identity"><span className="library-avatar">{initials(m.accountName)}</span><div><h2>{m.accountName}</h2><p>{m.selectedFolder}</p></div></div>
          <div className="metric-grid">
            <div><span>Files discovered</span><strong>{m.inspection.totalFiles.toLocaleString()}</strong></div>
            <div><span>Directories</span><strong>{m.inspection.totalDirectories?.toLocaleString?.() ?? '—'}</strong></div>
            <div><span>Records imported</span><strong>{recordsImported.toLocaleString()}</strong></div>
            <div><span>Media assets</span><strong>{(m.inspection.filesByFormat?.media ?? 0).toLocaleString()}</strong></div>
          </div>
          <div className="card-footnote">Inspected {dateLabel(m.inspection.inspectedAt)}</div>
        </article>
        <article className="home-import-card">
          <div className="card-label-row"><span className="eyebrow">BUILD YOUR LIBRARY</span><Icon name="spark" size={18}/></div>
          <h2>{m.isAnyImporting ? 'Your library is being built.' : recordsImported ? 'Continue building your library.' : 'Create your searchable library.'}</h2>
          <p>Supported records are processed on this device. The original export stays read-only.</p>
          {m.isAnyImporting && m.importProgress ? <div className="import-progress">
            <div><strong>{sectionName(m.importProgress.sectionKey)}</strong><span>{m.importProgress.filesCompleted} / {m.importProgress.filesTotal} files</span></div>
            <div className="progress-track"><i style={{ width: (m.importProgress.filesTotal
              ? Math.min(100, m.importProgress.filesCompleted / m.importProgress.filesTotal * 100) : 0) + '%' }}/></div>
            <small>{m.importProgress.recordsImported.toLocaleString()} records imported</small>
          </div> : <div className="import-idle">
            <div className="import-coverage-head"><strong>{coverage ? `${settledFiles.toLocaleString()} / ${coverage.totalFiles.toLocaleString()} files processed` : `${recordsImported.toLocaleString()} records indexed`}</strong>
              <span>{coverage ? `${coverage.unprocessedFiles.toLocaleString()} waiting` : 'Local database'}</span></div>
            <div className="progress-track"><i style={{ width: coveragePercent + '%' }}/></div>
            <small>{coverage ? `${reviewFiles.toLocaleString()} unsupported or failed · ${coverage.emptyFiles.toLocaleString()} empty files` : 'Import supported sections to make your data searchable.'}</small>
          </div>}
          <button className="button button-primary button-wide" onClick={() => void m.importAllSupportedData()}
            disabled={m.isAnyImporting || m.isChoosingFolder}>
            {m.isImportingAll ? 'Importing supported data…' : 'Import all supported data'} <Icon name="arrow" size={16}/>
          </button>
          {m.isImportingAll && <button className="button button-quiet" onClick={() => void m.toggleImportPause()}>
            {m.isImportPaused ? 'Resume import' : 'Pause import'}</button>}
          {m.importAllSummary && <div className="import-complete-actions">
            <p className="success-note">{m.importAllSummary.recordsImported.toLocaleString()} records added · {m.importAllSummary.failedFiles.toLocaleString()} failed · {m.importAllSummary.unsupportedFiles.toLocaleString()} unsupported</p>
            <div><button className="button button-secondary button-small" onClick={() => navigate('conversations')} disabled={!m.conversationsTotal}>Open messages</button>
              <button className="button button-secondary button-small" onClick={() => navigate('search')}>Search archive</button>
              {(m.importAllSummary.failedFiles + m.importAllSummary.unsupportedFiles) > 0 && <button className="text-action" onClick={() => navigate('files')}>Review source files</button>}</div>
          </div>}
        </article>
      </section>

      <section className="home-section">
        <div className="section-heading"><div><span className="eyebrow">QUICK ACCESS</span><h2>Explore your archive</h2></div><span className="muted-note">Your data stays private</span></div>
        <div className="quick-access-grid">
          <button onClick={() => navigate('conversations')}><span className="quick-icon icon-blue"><Icon name="messages"/></span><strong>Messages</strong><b>{m.conversationsTotal.toLocaleString()}</b><small>Conversations</small></button>
          <button onClick={() => navigate('photos')}><span className="quick-icon icon-purple"><Icon name="media"/></span><strong>Media Library</strong><b>{m.mediaTotal.toLocaleString()}</b><small>Photos, videos and audio</small></button>
          <button onClick={() => navigate('friends')}><span className="quick-icon icon-green"><Icon name="people"/></span><strong>People</strong><b>{m.friendDirectory?.counts?.all?.toLocaleString?.() ?? '—'}</b><small>Friends and requests</small></button>
          <button onClick={() => navigate('files')}><span className="quick-icon icon-orange"><Icon name="files"/></span><strong>Archive Files</strong><b>{fileCount.toLocaleString()}</b><small>Source inventory</small></button>
        </div>
      </section>

      <section className="home-section">
        <div className="section-heading"><div><span className="eyebrow">IMPORT BY SECTION</span><h2>Choose what to import</h2></div></div>
        <div className="import-section-grid">{imports.map(([label, action, busy]) => <button key={action}
          className="import-section-button" disabled={m.isAnyImporting || m.isChoosingFolder || m[busy]}
          onClick={() => void m[action]()}><span>{m[busy] ? '…' : '+'}</span><strong>{label}</strong><small>{m[busy] ? 'Importing now' : 'Import section'}</small></button>)}</div>
      </section>

      <div className="home-bottom-grid">
        <section className="home-section section-panel"><div className="section-heading"><div><span className="eyebrow">SOURCE CONTENT</span><h2>Archive sections</h2></div><span className="muted-note">{Object.keys(m.inspection.sectionFileCounts ?? {}).length} sections</span></div>
          <div className="section-list">{sections.map(([key, count]: [string, number]) => <button key={key}
            onClick={() => key === 'messages' ? navigate('conversations') : key === 'photos_and_videos' ? navigate('photos') : navigate('files')}>
            <span>{sectionName(key)}</span><strong>{count.toLocaleString()}</strong><span className="section-bar"><i style={{ width: (count / Math.max(1, sections[0]?.[1] ?? 1) * 100) + '%' }}/></span>
          </button>)}</div>
        </section>
        <section className="home-section section-panel"><div className="section-heading"><div><span className="eyebrow">SAVED LIBRARIES</span><h2>Recent backups</h2></div><span className="muted-note">{m.savedBackups.length}</span></div>
          {m.savedBackups.length ? <div className="backup-list">{m.savedBackups.slice(0, 5).map((backup: any) => <div className="backup-row" key={backup.id}>
            <span className="backup-icon"><Icon name="folder"/></span><div><strong>{backup.accountName}</strong><small>{backup.backupName} · {backup.recordsImported.toLocaleString()} records</small></div>
            <button className="button button-small" onClick={() => void m.openSavedBackup(backup.id)}
              disabled={m.isChoosingFolder || m.isAnyImporting}>{backup.id === m.inspection.snapshotId ? 'Current' : 'Open'}</button>
          </div>)}</div> : <EmptyState title="No saved backups yet" detail="Open an export to add it to your local library."/>}
        </section>
      </div>

      <section className="home-section utility-section">
        <div><span className="eyebrow">LOCAL DATABASE</span><h3>Protect your imported library</h3><p>Export a separate copy or restore a previous database backup.</p>
          <div className="utility-actions"><button className="button button-secondary" onClick={() => void m.exportLocalDatabaseBackup()} disabled={m.isExportingDatabase || m.isRestoringDatabase || m.isAnyImporting}>Export database</button>
          <button className="button button-quiet" onClick={() => void m.restoreLocalDatabaseBackup()} disabled={m.isExportingDatabase || m.isRestoringDatabase || m.isAnyImporting}>Restore database</button></div>
          {m.databaseBackupStatus && <small>{m.databaseBackupStatus}</small>}</div>
        <div><span className="eyebrow">IMPORT HEALTH</span><h3>{m.importCoverage ? m.importCoverage.totals.completedFiles.toLocaleString() + ' files processed' : 'Import report'}</h3>
          <p>{m.importIssueReport ? m.importIssueReport.counts.error + ' errors · ' + m.importIssueReport.counts.warning + ' warnings' : 'Check unsupported and failed files.'}</p>
          <div className="utility-actions"><button className="button button-secondary" onClick={() => void m.refreshImportCoverage()} disabled={m.isRefreshingImportCoverage}>Refresh coverage</button>
          <button className="button button-quiet" onClick={() => void m.refreshImportIssues()} disabled={m.isRefreshingImportIssues}>Refresh issues</button></div>
          <button className="text-action" onClick={() => void m.exportDiagnosticSample()} disabled={m.isCreatingDiagnosticSample}>Export safe diagnostic sample</button>
          {m.diagnosticSampleStatus && <small>{m.diagnosticSampleStatus}</small>}</div>
      </section>

      {m.savedBackups.length >= 2 && <details className="home-section comparison-section">
        <summary><span><strong>Compare backups</strong><small>See what changed between two saved versions of this account.</small></span><Icon name="chevron" size={16}/></summary>
        <div className="comparison-controls">
          <label>Earlier backup<select value={m.comparisonBaselineId} onChange={(event) => m.setComparisonBaselineId(event.target.value)}>
            <option value="">Choose backup</option>{m.savedBackups.map((backup: any) => <option key={backup.id} value={backup.id}>{backup.accountName} · {backup.backupName}</option>)}
          </select></label>
          <label>Newer backup<select value={m.comparisonTargetId} onChange={(event) => m.setComparisonTargetId(event.target.value)}>
            <option value="">Choose backup</option>{m.savedBackups.map((backup: any) => <option key={backup.id} value={backup.id}>{backup.accountName} · {backup.backupName}</option>)}
          </select></label>
          <button className="button button-primary" disabled={m.isComparingBackups || !m.comparisonBaselineId || !m.comparisonTargetId || m.comparisonBaselineId === m.comparisonTargetId}
            onClick={() => void m.compareBackups()}>{m.isComparingBackups ? 'Comparing…' : 'Compare snapshots'}</button>
        </div>
        {m.comparisonReport && <div className="comparison-summary">
          <div><span>Added</span><strong>{m.comparisonReport.added.toLocaleString()}</strong></div>
          <div><span>Removed</span><strong>{m.comparisonReport.removed.toLocaleString()}</strong></div>
          <div><span>Changed</span><strong>{m.comparisonReport.changed.toLocaleString()}</strong></div>
          <div><span>Unchanged</span><strong>{m.comparisonReport.unchanged.toLocaleString()}</strong></div>
          <div className="comparison-toolbar">
            <select value={m.comparisonChangeFilter} onChange={(event) => void m.loadComparisonChanges(m.comparisonBaselineId,m.comparisonTargetId,event.target.value,m.comparisonChangeSection,m.comparisonChangeQuery,1)}>
              <option value="all">All changes</option><option value="added">Added</option><option value="removed">Removed</option><option value="changed">Changed</option>
            </select>
            <select value={m.comparisonChangeSection} onChange={(event) => void m.loadComparisonChanges(m.comparisonBaselineId,m.comparisonTargetId,m.comparisonChangeFilter,event.target.value,m.comparisonChangeQuery,1)}>
              <option value="all">All sections</option>{ARCHIVE_SECTIONS.map((section) => <option key={section.key} value={section.key}>{section.title}</option>)}
            </select>
            <input value={m.comparisonChangeQuery} onChange={(event) => m.setComparisonChangeQuery(event.target.value)} placeholder="Filter changes"/>
            <button className="button button-secondary" onClick={() => void m.loadComparisonChanges(m.comparisonBaselineId,m.comparisonTargetId,m.comparisonChangeFilter,m.comparisonChangeSection,m.comparisonChangeQuery,1)}>Apply</button>
            <select value={m.comparisonExportFormat} onChange={(event) => m.setComparisonExportFormat(event.target.value)}><option value="csv">CSV</option><option value="json">JSON</option></select>
            <button className="button button-secondary" onClick={() => void m.exportComparisonChanges()}>Export</button>
          </div>
          <div className="comparison-records">{(m.comparisonChanges?.changes ?? []).map((change: any, index: number) => <article key={index}>
            <span>{change.changeKind.toUpperCase()} · {sectionName(change.sectionKey)}</span><strong>{change.comparedTitle ?? change.previousTitle ?? change.sourcePath}</strong>
            <small>{change.comparedBody ?? change.previousBody ?? change.sourcePath}</small>
          </article>)}</div>
          <Pagination page={m.comparisonChanges?.page ?? 1} total={m.comparisonChanges?.total ?? 0} pageSize={m.comparisonChanges?.pageSize ?? 50}
            loading={m.isLoadingComparisonChanges} onChange={(page) => void m.loadComparisonChanges(m.comparisonBaselineId,m.comparisonTargetId,m.comparisonChangeFilter,m.comparisonChangeSection,m.comparisonChangeQuery,page)}/>
          {m.comparisonExportStatus && <p className="loading-note">{m.comparisonExportStatus}</p>}
        </div>}
      </details>}
    </div>;
  };

  const renderMessages = () => (
    <section className="messages-workspace" data-screen="messages">
      <aside className="messages-inbox">
        <div className="inbox-heading"><div><span className="eyebrow">YOUR ARCHIVE</span><h1>Messages</h1><p>{m.conversationsTotal.toLocaleString()} conversations</p></div><span className="inbox-count">{m.conversationsTotal.toLocaleString()}</span></div>
        <label className="search-field"><Icon name="search"/><input value={m.conversationFilter}
          onChange={(event) => m.setConversationFilter(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') m.applyConversationFilter(); }}
          placeholder="Search conversations"/><button onClick={() => m.applyConversationFilter()}>↵</button></label>
        <div className="inbox-label"><span>ALL MESSAGES</span><span>{m.conversations.length} loaded</span></div>
        <div className="conversation-list">
          {m.conversations.map((conversation: any) => {
            const title = conversationName(conversation);
            const isSelected = m.selectedConversationId === conversation.sourceFileId;
            return <button key={conversation.sourceFileId} className={'conversation-row' + (isSelected ? ' selected' : '')}
              onClick={() => m.openConversation(conversation)}>
              <Avatar value={title}/><span className="conversation-copy"><strong>{title}</strong>
                <small>{conversation.relativePath.split(/[\\/]/u).at(-1)?.replaceAll('_', ' ') ?? 'Conversation'}</small>
                <em>{conversation.messageCount.toLocaleString()} messages</em></span>
              <span className="conversation-kind">{conversation.conversationType === 'group' ? 'Group' : 'Chat'}</span>
            </button>;
          })}
          {!m.conversations.length && !m.isLoadingConversations && <EmptyState title="Your inbox is empty" detail="Import Messages from Overview to build your conversation list."/>}
          {m.isLoadingConversations && <p className="loading-note">Loading conversations…</p>}
        </div>
        <Pagination page={m.conversationsPage} total={m.conversationsTotal} pageSize={50} loading={m.isLoadingConversations}
          onChange={(page) => void m.loadConversationDirectory(page, m.conversationAppliedFilter)}/>
      </aside>

      <section className="message-thread">
        {selectedConversation ? <>
          <header className="thread-heading"><div className="thread-person"><Avatar value={conversationName(selectedConversation)} large/>
            <div><strong>{conversationName(selectedConversation)}</strong><small>{selectedConversation.participants?.length ?? 0} participants · {selectedConversation.messageCount.toLocaleString()} messages</small></div></div>
            <span className="readonly-label">ARCHIVED · READ ONLY</span></header>
          <div className="thread-search"><label className="search-field"><Icon name="search"/><input ref={conversationSearchRef} value={m.conversationSearchInput}
            aria-label="Search within this conversation"
            onChange={(event) => m.setConversationSearchInput(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') m.runConversationSearch(); }}
            placeholder="Find in this conversation"/><button onClick={() => m.runConversationSearch()}>Find</button></label>
            {m.conversationSearch && <button className="button button-quiet button-small" onClick={() => m.clearConversationSearch()}>Clear</button>}</div>
          <div className="thread-search-summary" aria-live="polite">
            {m.conversationSearch
              ? `Found ${m.conversationTotal.toLocaleString()} matches for “${m.conversationSearch}” in this conversation`
              : m.conversationTotal > 0
                ? `Showing ${conversationPageStart.toLocaleString()}–${conversationPageEnd.toLocaleString()} of ${m.conversationTotal.toLocaleString()} messages`
                : 'No messages in this conversation'}
          </div>
          <div className="message-timeline">
            {m.conversationMessages.map((message: any, index: number) => {
              const day = messageDay(message.timestampRaw);
              const previousDay = index > 0 ? messageDay(m.conversationMessages[index - 1]?.timestampRaw) : null;
              return <Fragment key={message.id}>
                {day.key !== previousDay?.key && <div className="message-day-divider"><span>{day.label}</span></div>}
                <article className="message-record" id={'message-record-' + message.id}>
              <Avatar value={message.sender ?? 'Unknown sender'}/><div className="message-bubble"><div className="message-byline"><strong>{message.sender ?? 'Unknown sender'}</strong><time>{dateLabel(message.timestampRaw)}</time></div>
                {message.body && <p dir="auto">{message.body}</p>}
                {message.recordType !== 'message' && <span className="message-event">{message.recordType.replaceAll('_', ' ')}</span>}
                {message.media?.length > 0 && <div className="message-attachments">{message.media.map((media: any) =>
                  <button key={media.id} onClick={() => void m.openMedia(media)}>
                    {media.previewUrl ? <img src={media.previewUrl} alt="Message attachment" loading="lazy"/> : <span><Icon name="download"/>{media.mediaKind}</span>}
                  </button>)}</div>}
                {message.reactions?.length > 0 && <div className="reaction-list">{message.reactions.map((reaction: string, index: number) => <span key={index}>{reaction}</span>)}</div>}
              </div>
            </article>
              </Fragment>;
            })}
            {m.isLoadingConversation && <p className="loading-note">Opening conversation…</p>}
            {!m.isLoadingConversation && !m.conversationMessages.length && <EmptyState title="No messages on this page" detail="Try another page or clear the conversation filter."/>}
          </div>
          <footer className="thread-pagination"><span>{m.conversationSearch ? 'Search results · conversation only' : 'Archived messages are read-only'} </span><div>
            <button aria-label="First message page" onClick={() => void m.loadConversation(selectedConversation.sourceFileId, 1, m.conversationSearch)}
              disabled={m.conversationPage <= 1 || m.isLoadingConversation}>First</button>
            <button onClick={() => void m.loadConversation(selectedConversation.sourceFileId, Math.max(1, m.conversationPage - 1), m.conversationSearch)}
              disabled={m.conversationPage <= 1 || m.isLoadingConversation}>Previous</button>
            <span>Page {m.conversationPage} of {conversationPageCount}</span>
            <button onClick={() => void m.loadConversation(selectedConversation.sourceFileId, Math.min(conversationPageCount, m.conversationPage + 1), m.conversationSearch)}
              disabled={m.conversationPage >= conversationPageCount || m.isLoadingConversation}>Next</button>
            <button aria-label="Last message page" onClick={() => void m.loadConversation(selectedConversation.sourceFileId, conversationPageCount, m.conversationSearch)}
              disabled={m.conversationPage >= conversationPageCount || m.isLoadingConversation}>Last</button>
          </div></footer>
        </> : <div className="thread-empty"><span><Icon name="messages" size={32}/></span><h2>Your conversation history</h2><p>Select a conversation to read the original exported timeline.</p></div>}
      </section>

      <aside className="message-inspector">
        <div className="inspector-heading"><span className="eyebrow">DETAILS</span><strong>Conversation</strong></div>
        {selectedConversation ? <>
          <div className="profile-card"><Avatar value={conversationName(selectedConversation)} large/><h2>{conversationName(selectedConversation)}</h2>
            <span>{selectedConversation.conversationType.replaceAll('_', ' ')}</span></div>
          <div className="inspector-metrics"><div><strong>{selectedConversation.messageCount.toLocaleString()}</strong><span>Messages</span></div><div><strong>{selectedConversation.participants?.length ?? 0}</strong><span>People</span></div></div>
          <div className="inspector-section"><div className="inspector-section-title"><strong>Participants</strong><span>{selectedConversation.participants?.length ?? 0}</span></div>
            {(selectedConversation.participants ?? []).map((person: string, index: number) => <div className="participant-row" key={index}><Avatar value={person}/><strong>{person}</strong></div>)}</div>
          <div className="inspector-section"><div className="inspector-section-title"><strong>Shared in this conversation</strong><span>{conversationMedia.length}</span></div>
            <div className="shared-media">{conversationMedia.slice(0, 6).map((media: any) => <button key={media.id} onClick={() => void m.openMedia(media)}>
              {media.previewUrl ? <img src={media.previewUrl} alt="Shared attachment" loading="lazy"/> : <Icon name="download"/>}</button>)}</div>
            <button className="text-action" onClick={() => navigate('photos')}>Open media library <Icon name="arrow" size={13}/></button></div>
          <div className="inspector-section"><div className="inspector-section-title"><strong>All attachments</strong><span>{m.messageAttachmentTotal.toLocaleString()}</span></div>
            <div className="filter-pills">{(['all', 'image', 'sticker', 'video', 'audio'] as const).map((filter) => <button key={filter}
              className={m.messageAttachmentFilter === filter ? 'active' : ''}
              onClick={() => void m.loadMessageAttachments(1, filter, '')}>{filter === 'all' ? 'All' : filter}</button>)}</div>
            <div className="shared-media">{m.messageAttachments.slice(0, 6).map((media: any) => <button key={media.id} onClick={() => void m.openMedia(media)}>
              {media.mediaKind === 'image' || media.mediaKind === 'sticker'
                ? <img src={getArchiveMediaUrl(media.id)} alt="Message attachment" loading="lazy"/> : media.mediaKind}</button>)}</div>
            <button className="text-action" onClick={() => void m.loadMessageAttachments(1, m.messageAttachmentFilter, m.messageAttachmentQueryInput)}
              disabled={m.isLoadingMessageAttachments}>{m.isLoadingMessageAttachments ? 'Loading…' : 'Load attachments'}</button>
            <Pagination page={m.messageAttachmentPage} total={m.messageAttachmentTotal} pageSize={100}
              loading={m.isLoadingMessageAttachments} onChange={(page) => void m.loadMessageAttachments(page, m.messageAttachmentFilter, m.messageAttachmentQuery)}/>
          </div>
          <div className="source-path"><span>ARCHIVE SOURCE</span><p>{selectedConversation.relativePath}</p></div>
        </> : <p className="inspector-empty">Choose a conversation to see participants and shared media.</p>}
      </aside>
    </section>
  );

  const renderMedia = () => (
    <section className="media-workspace" data-screen="media">
      <aside className="media-sidebar">
        <div className="media-brand"><span><Icon name="media"/></span><div><strong>Media Library</strong><small>From your archive</small></div></div>
        <button className={'media-nav-item' + (mediaPane === 'library' && m.mediaFilter === 'all' ? ' active' : '')}
          onClick={() => { setMediaPane('library'); void m.loadMediaGallery('all', 1, ''); }}><Icon name="grid"/> All media <span>{m.mediaTotal.toLocaleString()}</span></button>
        {(['image', 'video', 'audio', 'sticker'] as const).map((kind) => <button key={kind}
          className={'media-nav-item' + (m.mediaFilter === kind ? ' active' : '')}
          onClick={() => { setMediaPane('library'); void m.loadMediaGallery(kind, 1, ''); }}>
          <Icon name={kind === 'image' || kind === 'sticker' ? 'media' : 'download'}/>
          {kind === 'image' ? 'Photos' : kind === 'video' ? 'Videos' : kind === 'audio' ? 'Audio' : 'Stickers'}
        </button>)}
        <div className="media-sidebar-divider"/>
        <div className="media-album-heading"><span>ALBUMS</span><button onClick={() => { setMediaPane('albums'); void m.loadPhotoAlbums(1, m.albumFilter); }}>View all</button></div>
        {(m.photoAlbums ?? []).slice(0, 8).map((album: any) => <button key={album.id}
          className={'media-album-link' + (m.selectedPhotoAlbum?.id === album.id ? ' active' : '')}
          onClick={() => m.openPhotoAlbum(album)}>
          {album.coverAssetId !== null && m.photoAlbumCovers[album.id]
            ? <img src={m.photoAlbumCovers[album.id]} alt="" loading="lazy"/>
            : <span className="album-cover-empty"><Icon name="media"/></span>}
          <span><strong>{album.albumTitle}</strong><small>{album.photoCount ?? album.importedPhotoCount} photos</small></span>
        </button>)}
        <div className="media-library-foot"><span>LOCAL LIBRARY</span><strong>{m.mediaTotal.toLocaleString()} items</strong></div>
      </aside>
      <div className="media-main">
        {m.selectedPhotoAlbum ? <>
          <header className="media-toolbar"><div><button className="media-back" onClick={m.closePhotoAlbum}>‹ All media</button>
            <h1>{m.selectedPhotoAlbum.albumTitle}</h1><p>{m.photoAlbumDetail?.total ?? m.selectedPhotoAlbum.photoCount ?? 0} photos · {m.selectedPhotoAlbum.albumPath}</p></div>
            <button className="media-toolbar-button" onClick={m.closePhotoAlbum}>Close album</button></header>
          {m.isLoadingPhotoAlbum && <p className="loading-note">Loading album…</p>}
          <div className="media-grid">{(m.photoAlbumDetail?.photos ?? []).map((photo: any) => <figure key={photo.id} className="media-tile">
            {photo.imageAssetId !== null ? <button className="media-image" onClick={() => void m.openMedia({ id: photo.imageAssetId, relativePath: photo.imagePath, mediaKind: 'image' })}>
              <img src={getArchiveMediaUrl(photo.imageAssetId)} alt={photo.captionRaw ?? m.selectedPhotoAlbum.albumTitle} loading="lazy"/></button>
              : <div className="media-missing"><Icon name="media"/></div>}
            <figcaption><strong>{photo.captionRaw ?? m.selectedPhotoAlbum.albumTitle}</strong><small>{dateLabel(photo.dateRaw)}</small></figcaption></figure>)}</div>
          {m.photoAlbumDetail && <Pagination page={m.photoAlbumDetail.page} total={m.photoAlbumDetail.total} pageSize={m.photoAlbumDetail.pageSize}
            loading={m.isLoadingPhotoAlbum} onChange={(page) => void m.loadPhotoAlbumDetail(m.selectedPhotoAlbum, page)}/>}
        </> : <>
          <header className="media-toolbar"><div><span className="eyebrow">LIBRARY / VISUAL COLLECTION</span>
            <h1>{mediaPane === 'albums' ? 'Albums' : 'All media'}</h1>
            <p>{mediaPane === 'albums' ? 'Collections found in the original export.' : 'Every image, video, audio file and sticker in one visual library.'}</p></div>
            <div className="media-toolbar-actions"><label className="media-search"><Icon name="search"/><input value={m.mediaQueryInput}
              onChange={(event) => m.setMediaQueryInput(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void m.loadMediaGallery(m.mediaFilter, 1, m.mediaQueryInput); }}
              placeholder="Search your library"/></label><button className="media-toolbar-button" onClick={() => m.setMediaViewMode(m.mediaViewMode === 'grid' ? 'list' : 'grid')}>{m.mediaViewMode === 'grid' ? 'List view' : 'Grid view'}</button></div>
          </header>
          {mediaPane === 'albums' ? <div className="album-grid">{(m.photoAlbums ?? []).map((album: any) => <button key={album.id} className="album-card" onClick={() => m.openPhotoAlbum(album)}>
            {album.coverAssetId !== null && m.photoAlbumCovers[album.id] ? <img src={m.photoAlbumCovers[album.id]} alt={album.albumTitle} loading="lazy"/> : <span className="album-cover-empty"><Icon name="media" size={26}/></span>}
            <span><strong>{album.albumTitle}</strong><small>{album.photoCount ?? album.importedPhotoCount} photos</small></span></button>)}
            {!m.photoAlbums?.length && <EmptyState title="No albums found" detail="Photo albums appear here when recognized in the export."/>}
            <Pagination page={m.photoAlbumPage} total={m.photoAlbumTotal} pageSize={20} loading={m.isLoadingPhotoAlbums}
              onChange={(page) => void m.loadPhotoAlbums(page, m.albumFilter)}/></div>
          : <>
            <div className="media-filter-row"><div className="filter-pills">{(['all', 'image', 'video', 'audio', 'sticker'] as const).map((filter) =>
              <button key={filter} className={m.mediaFilter === filter ? 'active' : ''}
                onClick={() => void m.loadMediaGallery(filter, 1, m.mediaQuery)}>
                {filter === 'all' ? 'All media' : filter === 'image' ? 'Photos' : filter === 'sticker' ? 'Stickers' : filter + 's'}
              </button>)}</div><div className="media-filter-meta"><span>{m.mediaTotal.toLocaleString()} items</span><label className="page-size-control">Show <select aria-label="Items per media page" value={m.mediaPageSize}
                onChange={(event) => void m.loadMediaGallery(m.mediaFilter, 1, m.mediaQuery, Number(event.target.value))}>
                <option value={50}>50</option><option value={100}>100</option><option value={250}>250</option>
              </select> per page</label></div></div>
            {m.isLoadingMedia && <p className="loading-note">Loading local media…</p>}
            {m.mediaGallery.length ? <div className={'media-grid' + (m.mediaViewMode === 'list' ? ' media-list-view' : '')}>
              {(m.visibleMedia ?? m.mediaGallery).map((item: any) => <figure className="media-tile" key={item.id}>
                {item.mediaKind === 'image' || item.mediaKind === 'sticker'
                  ? <button className="media-image" onClick={() => void m.openMedia(item)}>
                    <img src={getArchiveMediaUrl(item.id)} alt={item.title ?? item.body ?? 'Archive media'} loading="lazy"/></button>
                  : <button className={'media-file-tile media-' + item.mediaKind} onClick={() => void m.openMedia(item)}>
                    <Icon name={item.mediaKind === 'video' ? 'media' : 'download'} size={30}/><span>{item.mediaKind.toUpperCase()}</span></button>}
                <figcaption><strong>{item.title ?? item.relativePath.split(/[\\/]/u).at(-1) ?? 'Untitled media'}</strong>
                  <small>{item.sectionKey ? sectionName(item.sectionKey) : item.mediaKind} · {dateLabel(item.timestampRaw)}</small></figcaption>
              </figure>)}</div> : <EmptyState title="No media in this view" detail="Try another media type or clear your search filter."/>}
            <Pagination page={m.mediaPage} total={m.mediaTotal} pageSize={m.mediaPageSize} loading={m.isLoadingMedia}
              onChange={(page) => void m.loadMediaGallery(m.mediaFilter, page, m.mediaQuery)}/>
          </>}
        </>}
      </div>
      <aside className="media-inspector"><div className="media-inspector-label">LIBRARY DETAILS</div>
        <div className="media-library-summary"><strong>{m.mediaTotal.toLocaleString()}</strong><span>media assets</span></div>
        <div className="media-inspector-section"><span>COLLECTIONS</span><strong>{m.photoAlbumTotal.toLocaleString()} albums</strong><button onClick={() => { setMediaPane('albums'); void m.loadPhotoAlbums(1, m.albumFilter); }}>Browse albums <Icon name="arrow" size={13}/></button></div>
        <div className="media-inspector-section"><span>FILE TYPES</span>{(['image', 'video', 'audio', 'sticker'] as const).map((kind) => <button key={kind} onClick={() => void m.loadMediaGallery(kind, 1, '')}><span>{kind === 'image' ? 'Photos' : kind.charAt(0).toUpperCase() + kind.slice(1)}</span><Icon name="chevron" size={14}/></button>)}</div>
        <div className="media-inspector-note">Original media is streamed from the selected folder or ZIP. The export is never modified.</div>
      </aside>
    </section>
  );

  const renderFiles = () => (
    <section className="files-workspace" data-screen="files">
      <header className="files-header"><div><span className="eyebrow">SOURCE EXPLORER</span><h1>Archive Files</h1><p>Browse the original backup structure. Files are read-only.</p></div>
        <div className="files-header-actions">{m.openedFromSearch && <button className="button button-secondary" onClick={m.returnToSearchResults}>Back to results</button>}
          <button className="button button-secondary" onClick={() => setFileInspectorOpen((value) => !value)}>{fileInspectorOpen ? 'Hide inspector' : 'Show inspector'}</button>
          <button className="button button-primary" onClick={() => void m.loadArchiveFiles(m.archiveFileStatus, m.archiveFileSection, m.archiveFileQuery, 1)} disabled={m.isLoadingArchiveFiles}>Refresh</button></div>
      </header>
      <div className="file-location"><Icon name="folder"/><span>{m.selectedFolder ?? 'Selected archive'}</span><Icon name="chevron"/><strong>{m.archiveFileSection === 'all' ? 'All files' : sectionName(m.archiveFileSection)}</strong><small>{fileCount.toLocaleString()} files</small></div>
      <div className={'file-workbench' + (fileInspectorOpen ? ' has-inspector' : '')}>
        <aside className="file-section-tree"><span className="tree-heading">LOCATIONS</span>
          <button className={m.archiveFileSection === 'all' ? 'active' : ''} onClick={() => void m.loadArchiveFiles(m.archiveFileStatus, 'all', m.archiveFileQuery, 1)}>
            <Icon name="folder"/> All files <small>{m.archiveFileDirectory?.counts?.all ?? m.inspection?.totalFiles ?? 0}</small></button>
          <span className="tree-heading tree-heading-spaced">ARCHIVE SECTIONS</span>
          {ARCHIVE_SECTIONS.map((section) => <button key={section.key} className={m.archiveFileSection === section.key ? 'active' : ''}
            onClick={() => void m.loadArchiveFiles(m.archiveFileStatus, section.key, m.archiveFileQuery, 1)}>
            <span className="tree-dot"/>{section.title}<small>{(m.inspection?.sectionFileCounts?.[section.key] ?? 0).toLocaleString()}</small></button>)}
        </aside>
        <section className="file-list-pane">
          <div className="file-list-tools"><label className="search-field"><Icon name="search"/><input value={m.archiveFileQuery}
            onChange={(event) => m.setArchiveFileQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') void m.loadArchiveFiles(m.archiveFileStatus, m.archiveFileSection, m.archiveFileQuery, 1); }}
            placeholder="Search files and folders"/></label>
            <select value={m.archiveFileStatus} onChange={(event) => void m.loadArchiveFiles(event.target.value, m.archiveFileSection, m.archiveFileQuery, 1)}>
              <option value="all">All statuses</option>{Object.entries(fileStatuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
          <div className="file-table-head"><span>Name</span><span>Type</span><span>Size</span><span>Status</span><span>Records</span></div>
          <div className="file-rows">{m.isLoadingArchiveFiles && <p className="loading-note">Reading inventory…</p>}
            {(m.archiveFileDirectory?.records ?? []).map((file: any) => <button key={file.id}
              className={'file-row' + (m.selectedArchiveFile?.id === file.id ? ' selected' : '')}
              onClick={() => m.setSelectedArchiveFile(file)}>
              <span className="file-title-cell"><span className={'file-type-mark mark-' + file.detectedFormat}>{file.detectedFormat.toUpperCase().slice(0, 3)}</span>
                <span><strong>{file.fileName}</strong><small>{file.relativePath}</small></span></span>
              <span>{file.detectedFormat.toUpperCase()}</span><span>{sizeLabel(file.fileSizeBytes)}</span>
              <span><i className={'status-chip status-' + file.status}>{fileStatuses[file.status] ?? file.status}</i></span>
              <span>{file.recordCount.toLocaleString()}</span>
            </button>)}
            {!m.isLoadingArchiveFiles && !m.archiveFileDirectory?.records?.length && <EmptyState title="No files match" detail="Change the selected section or clear the search filter."/>}</div>
          <Pagination page={m.archiveFileDirectory?.page ?? 1} total={m.archiveFileDirectory?.total ?? 0}
            pageSize={m.archiveFileDirectory?.pageSize ?? 50} loading={m.isLoadingArchiveFiles}
            onChange={(page) => void m.loadArchiveFiles(m.archiveFileStatus, m.archiveFileSection, m.archiveFileQuery, page)}/>
        </section>
        {fileInspectorOpen && <aside className="file-inspector"><div className="inspector-heading"><span className="eyebrow">FILE INSPECTOR</span><span className="readonly-label">READ ONLY</span></div>
          {m.selectedArchiveFile ? <><div className="inspector-file-type">{m.selectedArchiveFile.detectedFormat.toUpperCase()}</div>
            <h2>{m.selectedArchiveFile.fileName}</h2><p className="source-path-text">{m.selectedArchiveFile.relativePath}</p>
            <dl className="file-metadata"><div><dt>Section</dt><dd>{sectionName(m.selectedArchiveFile.sectionKey)}</dd></div>
              <div><dt>Format</dt><dd>{m.selectedArchiveFile.detectedFormat.toUpperCase()}</dd></div>
              <div><dt>Size</dt><dd>{sizeLabel(m.selectedArchiveFile.fileSizeBytes)}</dd></div>
              <div><dt>Status</dt><dd>{fileStatuses[m.selectedArchiveFile.status]}</dd></div>
              <div><dt>Records</dt><dd>{m.selectedArchiveFile.recordCount.toLocaleString()}</dd></div>
              <div><dt>Processed</dt><dd>{m.selectedArchiveFile.processedAt ? dateLabel(m.selectedArchiveFile.processedAt) : 'Not processed'}</dd></div></dl>
            {m.selectedArchiveFile.safeErrorCode && <p className="file-warning">Issue code: {m.selectedArchiveFile.safeErrorCode}</p>}
            <p className="inspector-note">This is source inventory metadata. The original archive file is not modified.</p>
          </> : <EmptyState title="Select a file" detail="Choose a row to inspect its source path and import status."/>}</aside>}
      </div>
    </section>
  );

  const renderPeople = () => {
    const counts = m.friendDirectory?.counts ?? { all: 0, friends: 0, received: 0, sent: 0, rejected: 0, removed: 0 };
    const filters = [
      { value: 'all', label: 'Everyone', count: counts.all },
      { value: 'friend', label: 'Friends', count: counts.friends },
      { value: 'received', label: 'Received', count: counts.received },
      { value: 'sent', label: 'Sent', count: counts.sent },
      { value: 'rejected', label: 'Rejected', count: counts.rejected },
      { value: 'removed', label: 'Removed', count: counts.removed }
    ];
    return <section className="records-screen" data-screen="people">
      <PageHeading eyebrow="PEOPLE IN YOUR ARCHIVE" title="People" description="Friends and relationship requests preserved in this backup."/>
      <div className="data-toolbar"><div className="filter-pills">{filters.map((filter) => <button key={filter.value}
        className={m.friendTypeFilter === filter.value ? 'active' : ''}
        onClick={() => void m.loadFriendsDirectory(filter.value, m.friendQuery, 1)}>{filter.label} <small>{filter.count.toLocaleString()}</small></button>)}</div>
        <label className="search-field"><Icon name="search"/><input value={m.friendQuery} onChange={(event) => m.setFriendQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') void m.loadFriendsDirectory(m.friendTypeFilter, m.friendQuery, 1); }}
          placeholder="Find someone"/><button onClick={() => void m.loadFriendsDirectory(m.friendTypeFilter, m.friendQuery, 1)}>Search</button></label></div>
      <div className="records-table"><div className="records-table-head"><span>PERSON</span><span>RELATIONSHIP</span><span>DATE</span><span>SOURCE</span></div>
        {(m.friendDirectory?.records ?? []).map((person: any) => <div className="records-table-row" key={person.id}>
          <span className="person-name"><Avatar value={person.nameRaw}/><strong>{person.nameRaw}</strong></span>
          <span>{person.recordType.replaceAll('_', ' ')}</span><span>{person.dateRaw ?? '—'}</span><small>{person.sourcePath}</small></div>)}
        {!m.isLoadingFriends && !m.friendDirectory?.records?.length && <EmptyState title="No people to show" detail="Import Friends or change the current filter."/>}
      </div>
      <Pagination page={m.friendDirectory?.page ?? 1} total={m.friendDirectory?.total ?? 0} pageSize={100}
        loading={m.isLoadingFriends} onChange={(page) => void m.loadFriendsDirectory(m.friendTypeFilter, m.friendQuery, page)}/>
    </section>;
  };

  const renderActivity = () => {
    const tabs = [{ key: 'posts', label: 'Posts', count: m.postTotal }, { key: 'comments', label: 'Comments', count: m.commentTotal },
      { key: 'reactions', label: 'Reactions', count: m.reactionTotal }, { key: 'other', label: 'Other activity', count: m.otherActivityTotal }];
    const filter = activityTab === 'posts' ? m.postFilter : activityTab === 'comments' ? m.commentFilter : activityTab === 'reactions' ? m.reactionFilter : m.otherActivityFilter;
    const setFilter = activityTab === 'posts' ? m.setPostFilter : activityTab === 'comments' ? m.setCommentFilter : activityTab === 'reactions' ? m.setReactionFilter : m.setOtherActivityFilter;
    const applyFilter = () => {
      if (activityTab === 'posts') m.applyPostFilter();
      else if (activityTab === 'comments') m.applyCommentFilter();
      else if (activityTab === 'reactions') m.applyReactionFilter();
      else m.applyOtherActivityFilter();
    };
    const items = activityTab === 'posts' ? m.postRecords : activityTab === 'comments' ? m.commentRecords
      : activityTab === 'reactions' ? m.reactionRecords : m.otherActivityRecords;
    const loading = activityTab === 'posts' ? m.isLoadingPosts : activityTab === 'comments' ? m.isLoadingComments
      : activityTab === 'reactions' ? m.isLoadingReactions : m.isLoadingOtherActivity;
    const page = activityTab === 'posts' ? m.postPage : activityTab === 'comments' ? m.commentPage
      : activityTab === 'reactions' ? m.reactionPage : m.otherActivityPage;
    const total = activityTab === 'posts' ? m.postTotal : activityTab === 'comments' ? m.commentTotal
      : activityTab === 'reactions' ? m.reactionTotal : m.otherActivityTotal;
    const changePage = (next: number) => {
      if (activityTab === 'posts') void m.loadPostActivity(next);
      else if (activityTab === 'comments') void m.loadCommentActivity(next);
      else if (activityTab === 'reactions') void m.loadReactionActivity(next);
      else void m.loadOtherActivity(next);
    };
    return <section className="records-screen" data-screen="activity">
      <PageHeading eyebrow="YOUR TIMELINE" title="Activity" description="Posts, comments, reactions and other actions from your archive."/>
      <div className="activity-tabs">{tabs.map((tab) => <button key={tab.key} className={activityTab === tab.key ? 'active' : ''}
        onClick={() => setActivityTab(tab.key as typeof activityTab)}>{tab.label}<span>{tab.count.toLocaleString()}</span></button>)}</div>
      <div className="data-toolbar"><label className="search-field"><Icon name="search"/><input value={filter} onChange={(event) => setFilter(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter') applyFilter(); }} placeholder={'Filter ' + activityTab}/><button onClick={applyFilter}>Apply</button></label>
        {activityTab !== 'other' && <div className="date-fields"><label>From<input type="date"
          value={activityTab === 'posts' ? m.postDateFrom : activityTab === 'comments' ? m.commentDateFrom : m.reactionDateFrom}
          onChange={(event) => activityTab === 'posts' ? m.setPostDateFrom(event.target.value) : activityTab === 'comments' ? m.setCommentDateFrom(event.target.value) : m.setReactionDateFrom(event.target.value)}/></label>
          <label>To<input type="date" value={activityTab === 'posts' ? m.postDateTo : activityTab === 'comments' ? m.commentDateTo : m.reactionDateTo}
            onChange={(event) => activityTab === 'posts' ? m.setPostDateTo(event.target.value) : activityTab === 'comments' ? m.setCommentDateTo(event.target.value) : m.setReactionDateTo(event.target.value)}/></label></div>}
      </div>
      <div className="activity-record-list">{items.map((record: any) => <article className="activity-record" key={record.id}>
        <span className="activity-record-icon"><Icon name={activityTab === 'posts' ? 'messages' : activityTab === 'reactions' ? 'saved' : 'activity'}/></span>
        <div><div className="activity-record-heading"><strong>{activityTab === 'posts' ? record.activityRaw ?? 'Post' : activityTab === 'comments' ? record.activityRaw ?? 'Comment' : activityTab === 'reactions' ? record.reactionType ?? 'Reaction' : record.title}</strong>
          <time>{record.eventTimeUtc ? dateLabel(record.eventTimeUtc) : record.dateRaw ?? 'Date not recorded'}</time></div>
          <p>{activityTab === 'posts' ? record.bodyRaw ?? 'No text content in this record.' : activityTab === 'comments' ? record.bodyRaw ?? 'No text content in this record.' : activityTab === 'reactions' ? record.descriptionRaw ?? 'Reaction record' : record.body ?? ''}</p>
          <small>{record.groupRaw ? 'Group: ' + record.groupRaw + ' · ' : ''}{record.sourcePath}</small></div>
      </article>)}
      {loading && <p className="loading-note">Loading activity…</p>}
      {!loading && !items.length && <EmptyState title="Nothing in this feed yet" detail="Import the relevant section or clear the filters."/>}</div>
      <Pagination page={page} total={total} pageSize={100} loading={loading} onChange={changePage}/>
    </section>;
  };

  const renderSearch = () => (
    <section className="search-workspace" data-screen="search">
      <PageHeading eyebrow="SEARCH YOUR HISTORY" title="Search & AI" description="Exact matches, typo-tolerant results, semantic search and local visual AI."/>
      <div className="search-layout">
        <section className="search-main">
          <label className="search-command"><Icon name="search" size={22}/><input value={m.searchQuery} onChange={(event) => m.updateArchiveSearchQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') void m.runArchiveSearch(); }} placeholder="Search a name, phrase, place or memory…"/>
            <button className="button button-primary" onClick={() => void m.runArchiveSearch()} disabled={m.isSearching || !m.searchQuery.trim()}>{m.isSearching ? 'Searching…' : 'Search'}</button></label>
          <div className="search-options"><select value={m.searchMode} onChange={(event) => { m.setSearchMode(event.target.value); m.setSearchResults([]); m.setSearchedQuery(null); }}>
            <option value="exact">Exact search</option><option value="fuzzy">Fuzzy search · typos</option>
            <option value="semantic" disabled={!m.semanticSearchStatus?.enabled}>Semantic search</option>
            <option value="visual" disabled={!m.visualSearchStatus?.enabled}>Visual AI search</option></select>
            <select value={m.searchSection} onChange={(event) => m.setSearchSection(event.target.value)}><option value="all">All sections</option>
              <option value="messages">Messages</option>{ARCHIVE_SECTIONS.map((section) => <option key={section.key} value={section.key}>{section.title}</option>)}</select>
            {m.searchMode === 'fuzzy' && <select value={m.searchThreshold} onChange={(event) => m.setSearchThreshold(Number(event.target.value))}>
              <option value={0.65}>65% flexible</option><option value={0.75}>75%</option><option value={0.8}>80% balanced</option><option value={0.9}>90% strict</option></select>}
            <label>From<input type="date" value={m.searchDateFrom} onChange={(event) => m.setSearchDateFrom(event.target.value)}/></label>
            <label>To<input type="date" value={m.searchDateTo} onChange={(event) => m.setSearchDateTo(event.target.value)}/></label>
          </div>
          <div className="results-heading"><strong>{m.searchedQuery === null ? 'Ready to search' : 'Results for “' + m.searchedQuery + '”'}</strong>
            <span>{m.searchResults.length.toLocaleString()} results</span>{m.searchedQuery !== null && <button className="button button-secondary" onClick={() => void m.exportArchiveSearch()}>Export results</button>}</div>
          <div className="search-results">{m.searchResults.map((result: any) => <article className="search-result" key={result.id}>
            <div className="result-meta"><span>{sectionName(result.sectionKey)}</span><small>{result.matchType.toUpperCase()} · {Math.round(result.similarity * 100)}%</small></div>
            {result.mediaAssetId !== undefined && <img src={getArchiveMediaUrl(result.mediaAssetId)} alt={result.title ?? 'Search result'} loading="lazy"/>}
            {result.title && <strong>{result.title}</strong>}{result.body && <p>{result.body}</p>}
            <small>{result.dateRaw ?? 'Date not recorded'} · {result.sourcePath}</small>
            <button className="text-action" onClick={() => void m.openArchiveSearchResult(result)}>Open source record <Icon name="arrow" size={13}/></button>
          </article>)}
          {!m.searchResults.length && !m.isSearching && <EmptyState title={m.searchedQuery ? 'No matching records' : 'Search across your archive'} detail="Try another phrase, search mode or archive section."/>}
          {m.isSearching && <p className="loading-note">Searching locally…</p>}</div>
        </section>
        <aside className="assistant-panel">
          <div className="assistant-header"><span><Icon name="spark"/></span><div><strong>Archive Assistant</strong><small>Local · Evidence based</small></div><i className={m.aiAssistantStatus?.phase === 'ready' ? 'ready' : ''}/></div>
          <div className="assistant-status"><strong>{m.aiAssistantStatus?.phase ?? 'Checking model'}</strong><small>{m.aiAssistantStatus?.enabled ? 'Model is available on this device' : 'Enable the local assistant to ask questions'}</small>
            {m.aiAssistantStatus?.phase === 'error' && <button className="button button-secondary" onClick={() => void m.retryAiAssistantModel()} disabled={m.isUpdatingAiAssistant}>Retry model</button>}</div>
          <div className="assistant-settings">
            <label><input type="checkbox" checked={m.semanticSearchStatus?.enabled ?? false} onChange={(event) => void m.updateSemanticSearchSetting(event.target.checked)} disabled={m.isUpdatingSemanticSearch || !m.semanticSearchStatus}/><span><strong>Semantic search</strong><small>{m.semanticSearchStatus?.phase ?? 'Unavailable'}</small></span></label>
            {m.semanticSearchStatus?.phase === 'error' && <button className="text-action" onClick={() => void m.retrySemanticIndexing()}>Retry semantic indexing</button>}
            <label><input type="checkbox" checked={m.visualSearchStatus?.enabled ?? false} onChange={(event) => void m.updateVisualSearchSetting(event.target.checked)} disabled={m.isUpdatingVisualSearch || !m.visualSearchStatus}/><span><strong>Visual search</strong><small>{m.visualSearchStatus?.phase ?? 'Unavailable'}</small></span></label>
            {m.visualSearchStatus?.phase === 'error' && <button className="text-action" onClick={() => void m.retryVisualSearchIndexing()}>Retry visual indexing</button>}
            <label><input type="checkbox" checked={m.aiAssistantStatus?.enabled ?? false} onChange={(event) => void m.updateAiAssistantSetting(event.target.checked)} disabled={m.isUpdatingAiAssistant || !m.aiAssistantStatus}/><span><strong>AI assistant</strong><small>{m.aiAssistantStatus?.phase ?? 'Unavailable'}</small></span></label>
          </div>
          <div className="assistant-conversation">{m.assistantConversation.map((turn: any, index: number) => <div key={index} className="assistant-turn">
            <div className="assistant-question">{turn.question}</div><div className="assistant-answer">{turn.response.answer}
              {turn.response.citations?.length > 0 && <div className="assistant-citations"><strong>Sources</strong>{turn.response.citations.map((citation: any, citationIndex: number) =>
                <button key={citationIndex} onClick={() => void m.openAssistantSource(citation)}><span>{citation.sectionKey}</span><small>{citation.sourcePath}</small></button>)}</div>}</div></div>)}
            {!m.assistantConversation.length && <div className="assistant-empty"><Icon name="spark" size={25}/><strong>Ask your archive</strong><p>Ask about a person, conversation or event.</p></div>}</div>
          <div className="assistant-compose"><textarea value={m.assistantQuestion} onChange={(event) => m.setAssistantQuestion(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void m.askArchiveAssistant(); } }}
            placeholder="Ask a question about your history…"/>
            <button className="button button-primary" disabled={m.isAskingAssistant || !m.aiAssistantStatus?.enabled || m.assistantQuestion.trim().length < 2}
              onClick={() => void m.askArchiveAssistant()}>{m.isAskingAssistant ? 'Thinking…' : 'Ask assistant'} <Icon name="arrow" size={14}/></button></div>
        </aside>
      </div>
    </section>
  );

  const renderFallback = () => {
    const visibleSections = active === 'groups' ? (m.groupsFallbackSection ? [m.groupsFallbackSection] : []) : (m.nonGroupFallbackSections ?? []);
    const activeFallback = fallbackTab || m.fallbackSectionKey || visibleSections[0]?.sectionKey || '';
    return <section className="records-screen" data-screen={active}>
      <PageHeading eyebrow="PRESERVED SOURCE DATA" title={active === 'groups' ? 'Groups' : 'Other Data'}
        description="Browse sections retained from the export. Unsupported content stays separate from verified importers."/>
      <div className="fallback-browser"><aside className="fallback-sections">
        {visibleSections.map((section: any) => <button key={section.sectionKey}
          className={activeFallback === section.sectionKey ? 'active' : ''}
          onClick={() => { setFallbackTab(section.sectionKey); void m.loadFallbackArchiveRecords(section.sectionKey, 1, ''); }}>
          <span>{sectionName(section.sectionKey)}</span><small>{section.recordCount.toLocaleString()}</small></button>)}</aside>
        <div className="fallback-content"><div className="fallback-toolbar"><label className="search-field"><Icon name="search"/><input value={m.fallbackQuery}
          onChange={(event) => m.setFallbackQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') void m.loadFallbackArchiveRecords(activeFallback, 1, m.fallbackQuery); }}
          placeholder="Search preserved records"/><button onClick={() => void m.loadFallbackArchiveRecords(activeFallback, 1, m.fallbackQuery)}>Apply</button></label>
          <span>{m.fallbackRecords?.total?.toLocaleString?.() ?? 0} records</span></div>
          {(m.fallbackRecords?.records ?? []).map((record: any) => <article className="fallback-record" key={record.id}>
            <div><span>{record.recordType.replace('_item', '').toUpperCase()}</span><time>{record.dateRaw ?? 'Date not recorded'}</time></div>
            <h3>{record.title ?? record.recordType.replaceAll('_', ' ')}</h3>{record.body && <p>{record.body}</p>}
            <small>{record.sourcePath} · item {record.sourceRecordIndex + 1}</small>
            <details><summary>View preserved source payload{record.payloadTruncated ? ' · preview truncated' : ''}</summary><pre>{record.payloadPreview}</pre></details>
          </article>)}
          {!m.isLoadingFallbackRecords && !m.fallbackRecords?.records?.length && <EmptyState title="No preserved records" detail="Choose another archive section or check the original file inventory."/>}
          <Pagination page={m.fallbackRecords?.page ?? 1} total={m.fallbackRecords?.total ?? 0}
            pageSize={m.fallbackRecords?.pageSize ?? 50} loading={m.isLoadingFallbackRecords}
            onChange={(page) => void m.loadFallbackArchiveRecords(activeFallback, page, m.fallbackAppliedQuery)}/>
        </div>
      </div>
    </section>;
  };

  const renderRecords = () => {
    if (active === 'events') return <section className="records-screen" data-screen="events">
      <PageHeading eyebrow="ARCHIVE / EVENTS" title="Events" description="Events, dates and responses preserved from your export."/>
      {m.isLoadingEvents ? <p className="loading-note">Loading events…</p> : <div className="simple-record-list">{m.eventRecords.map((event: any) =>
        <article key={event.id}><span className="record-icon"><Icon name="calendar"/></span><div><strong>{event.title}</strong><p>{event.description ?? event.locationName ?? event.address ?? 'No description recorded'}</p>
          <small>{event.startDateRaw ?? 'Date not recorded'} · {event.rsvp}</small></div>{event.url && <button className="button button-secondary" onClick={() => void m.openExternalLink(event.url)}>Open event</button>}</article>)}
        {!m.eventRecords.length && <EmptyState title="No event records" detail="Import Events from the archive to see them here."/>}</div>}</section>;
    if (active === 'marketplace') return <section className="records-screen" data-screen="marketplace">
      <PageHeading eyebrow="ARCHIVE / MARKETPLACE" title="Marketplace" description="Supported listings and their source records."/>
      {m.isLoadingMarketplace ? <p className="loading-note">Loading listings…</p> : <div className="records-table">
        <div className="records-table-head market-head"><span>LISTING</span><span>PRICE</span><span>CATEGORY</span><span>DATE</span></div>
        {m.marketplaceListings.map((item: any) => <div className="records-table-row market-row" key={item.id}>
          <span><strong>{item.title}</strong><small>{item.description ?? item.locationName ?? item.address ?? ''}</small></span>
          <span>{item.price ?? 'Not recorded'}</span><span>{item.category ?? item.marketplace ?? '—'}</span><span>{item.listingDateRaw ?? '—'}</span></div>)}
        {!m.marketplaceListings.length && <EmptyState title="No listing records" detail="Import Marketplace to see supported listings."/>}</div>}</section>;
    return <section className="records-screen" data-screen="saved-items">
      <PageHeading eyebrow="ARCHIVE / SAVED" title="Saved items" description="Things saved in your account and their original context."/>
      {m.isLoadingSavedItems ? <p className="loading-note">Loading saved items…</p> : <div className="simple-record-list">{m.savedItems.map((item: any) =>
        <article key={item.id}><span className="record-icon"><Icon name="saved"/></span><div><strong>{item.title}</strong><p>{item.description ?? ''}</p>
          <small>{item.contexts?.map((context: any) => context.name ?? context.source ?? context.url).filter(Boolean).join(' · ') || item.sourcePath}</small></div>
          <time>{item.savedDateRaw ?? 'Date not recorded'}</time></article>)}
        {!m.savedItems.length && <EmptyState title="No saved items" detail="Import Saved Items to populate this workspace."/>}</div>}</section>;
  };

  const pageTitle: Record<string, string> = {
    overview: 'Overview', conversations: 'Messages', photos: 'Media Library', files: 'Archive Files',
    friends: 'People', activity: 'Activity', search: 'Search & AI', events: 'Events',
    marketplace: 'Marketplace', 'saved-items': 'Saved Items', groups: 'Groups', other: 'Other Data'
  };

  return <div className="archive-studio-app" data-active-screen={active}>
    <aside className="app-sidebar">
      <div className="brand-lockup"><span className="brand-symbol">A</span><span><strong>Archive Studio</strong><small>Facebook Archive Explorer</small></span></div>
      <div className="sidebar-library">{m.inspection ? <><span className="sidebar-library-avatar">{initials(m.accountName)}</span><span><strong>{m.accountName}</strong><small>Local library</small></span><i/></> : <><span className="sidebar-library-avatar"><Icon name="folder"/></span><span><strong>No library open</strong><small>Choose an export to begin</small></span></>}</div>
      <nav className="sidebar-navigation" aria-label="Main workspaces">
        {navigationGroups.map((group) => group.items.length > 0 && <div className="nav-group" key={group.title}>
          <span className="nav-group-label">{group.title}</span>
          {group.items.map((item: any) => <button key={item.key}
            className={'nav-item' + (active === item.key ? ' active' : '')}
            onClick={() => navigate(item.key)} aria-current={active === item.key ? 'page' : undefined}>
            <Icon name={item.icon}/><span>{item.label}</span>{item.count != null && item.count > 0 && <small>{item.count > 9999 ? '9,999+' : item.count.toLocaleString()}</small>}
          </button>)}
        </div>)}
      </nav>
      <div className="sidebar-footer"><span className="privacy-indicator"/><span>Private · Offline</span><small>v{m.version}</small></div>
    </aside>

    <div className="app-main">
      <header className="app-topbar">
        <div className="topbar-context"><span>ARCHIVE STUDIO</span><Icon name="chevron" size={13}/><strong>{pageTitle[active] ?? 'Workspace'}</strong></div>
        <div className="topbar-tools">
          <label className="global-search"><Icon name="search"/><input ref={globalSearchRef} value={m.searchQuery}
            aria-label="Search the entire archive"
            onChange={(event) => m.updateArchiveSearchQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') m.submitTopbarSearch(); }}
            placeholder="Search the entire archive"/><kbd>Ctrl K</kbd></label>
          <button className="topbar-ai" onClick={m.openTopbarAssistant} disabled={!m.inspection}><Icon name="spark" size={15}/> Ask AI</button>
          {openArchiveButton}
        </div>
      </header>
      <main id="screen-content" className={'content-stage screen-' + active} data-active-screen={active}>
        <div className="screen-outlet">
          {m.error && <div className="app-alert" role="alert"><span>{m.error}</span><button onClick={() => m.setError(null)} aria-label="Dismiss error"><Icon name="close" size={14}/></button></div>}
          {active === 'overview' && renderHome()}
          {active === 'conversations' && renderMessages()}
          {active === 'photos' && renderMedia()}
          {active === 'files' && renderFiles()}
          {active === 'friends' && renderPeople()}
          {active === 'activity' && renderActivity()}
          {active === 'search' && renderSearch()}
          {(active === 'groups' || active === 'other') && renderFallback()}
          {['events', 'marketplace', 'saved-items'].includes(active) && renderRecords()}
        </div>
      </main>
    </div>

    {m.activeMedia && <div className="media-modal" role="dialog" aria-modal="true" aria-label="Archive media preview">
      <section><header><div><strong>{String(m.activeMedia.relativePath ?? 'Archive media').split(/[\\/]/u).at(-1)}</strong><small>{m.activeMedia.mediaKind}</small></div>
        <button onClick={() => m.setActiveMedia(null)} aria-label="Close media preview"><Icon name="close"/></button></header>
        <div className="media-modal-stage">{m.activeMedia.loading ? <p>Loading media…</p> : m.activeMedia.error ? <p>{m.activeMedia.error}</p>
          : m.activeMedia.mediaKind === 'image' || m.activeMedia.mediaKind === 'sticker'
            ? <img src={m.activeMedia.streamUrl ?? m.activeMedia.dataUrl ?? undefined} alt="Archive media preview"/>
            : m.activeMedia.mediaKind === 'video'
              ? <video src={m.activeMedia.streamUrl ?? m.activeMedia.dataUrl ?? undefined} controls/>
              : m.activeMedia.mediaKind === 'audio'
                ? <audio src={m.activeMedia.streamUrl ?? m.activeMedia.dataUrl ?? undefined} controls/>
                : <p>Preview is unavailable for this file type.</p>}</div>
        <footer>Original media remains in the selected archive.</footer>
      </section>
    </div>}
  </div>;
}
