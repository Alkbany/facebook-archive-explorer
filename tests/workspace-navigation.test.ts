import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('rebuilt archive workspace experience', () => {
  const app = readFileSync(join(process.cwd(), 'src/renderer/src/App.tsx'), 'utf8');
  const frame = readFileSync(join(process.cwd(), 'src/renderer/src/components/AppFrame.tsx'), 'utf8');
  const surfaces = readFileSync(join(process.cwd(), 'src/renderer/src/components/WorkspaceSurface.tsx'), 'utf8');
  const headings = readFileSync(join(process.cwd(), 'src/renderer/src/components/WorkspaceHeading.tsx'), 'utf8');
  const styles = readFileSync(join(process.cwd(), 'src/renderer/src/styles.css'), 'utf8');
  const shell = readFileSync(join(process.cwd(), 'src/renderer/src/theme.css'), 'utf8');
  const mainProcess = readFileSync(join(process.cwd(), 'src/main/index.ts'), 'utf8');

  it('uses a compact product navigation rather than a long list of archive subsections', () => {
    expect(app).toContain('<nav className="workspace-nav" aria-label="Archive workspaces">');
    for (const label of ['Home', 'Messages', 'Media library', 'People', 'Activity', 'Search &amp; AI', 'Archive files']) {
      expect(app).toContain(label);
    }
    expect(app).toContain("aria-current={activeNavigation === 'conversations' ? 'page' : undefined}");
    expect(app).toContain("aria-current={activeNavigation === 'photos' ? 'page' : undefined}");
    expect(shell).toContain('.sidebar {');
    expect(shell).toContain('.workspace-nav {');
    expect(shell).toContain('.nav-item[aria-current="page"]');
  });

  it('uses the Archive Studio icon rail and its graphite/lime design tokens', () => {
    expect(frame).toContain('data-shell-version="3"');
    expect(frame).toContain('data-visual-system="archive-studio"');
    expect(app).toContain('title="Messages"');
    expect(app).toContain('title="Media library"');
    expect(app).toContain('title="Search and AI"');
    expect(shell).toContain('--studio-accent: #c5ea63;');
    expect(shell).toContain('grid-template-columns:72px minmax(0,1fr);');
    expect(shell).toContain('.conversation-workspace,#conversation-explorer');
    expect(shell).toContain('.media-gallery-panel,#media-gallery-workspace');
  });

  it('uses readable base typography and consistent default control styling', () => {
    expect(styles).toContain('font-size: 14px;');
    expect(styles).toContain('button {');
    expect(styles).toContain('border: 1px solid var(--line-strong);');
    expect(styles).toContain('.fallback-record-heading > span');
  });

  it('keeps conversation details available on medium-width windows', () => {
    expect(shell).toContain('grid-column:1 / -1;');
    expect(shell).toContain('.conversation-context-panel {');
    expect(shell).not.toContain('.conversation-context-panel { display: none; }');
  });

  it('keeps the Home onboarding card and privacy footer exclusive to Home', () => {
    expect(app).toContain("active={activeNavigation === 'overview'}");
    expect(surfaces).toContain('hidden={!active}');
    expect(shell).toContain('.main-content .page-footer,.main-content .saved-backups-panel { display:none; }');
    expect(shell).toContain('.main-content[data-active-navigation="overview"] .page-footer { display:flex; }');
  });

  it('keeps each archive workspace independent without scroll-to-hidden-element navigation', () => {
    expect(app).toContain('function navigateToSection(section: string, _targetId: string)');
    expect(app).not.toContain("target?.scrollIntoView({ behavior: 'smooth', block: 'start' })");
    expect(shell).toContain('.main-content[data-active-navigation="conversations"]');
    expect(frame).toContain('className="workspace-outlet"');
    expect(app).toContain('WorkspaceSurface');
    expect(app).toContain('WorkspaceHeading');
    expect(headings).toContain('workspace-heading-trailing');
    expect(surfaces).toContain('hidden={!active}');
    expect(surfaces).toContain('aria-hidden={!active}');
    expect(app).toContain("active={activeNavigation === 'conversations'}");
    expect(app).toContain("active={activeNavigation === 'photos'}");
    expect(shell).toContain('.main-content[data-active-navigation="photos"]');
    expect(shell).toContain('.main-content[data-active-navigation="friends"]');
    expect(shell).toContain('.main-content[data-active-navigation="files"]');
    expect(app).toContain("active={activeNavigation === 'search'}");
  });

  it('keeps backup selection and inspection as the only path to a loaded archive workspace', () => {
    const selection = app.indexOf('const selection = await window.desktopApi.selectBackupDirectory(accountName);');
    const inspection = app.indexOf('const report = await window.desktopApi.inspectSelectedBackup();', selection);
    const selected = app.indexOf('setSelectedFolder(selection.folderName);', inspection);
    expect(selection).toBeGreaterThan(-1);
    expect(inspection).toBeGreaterThan(selection);
    expect(selected).toBeGreaterThan(inspection);
    expect(app).toContain('Open backup folder or ZIP');
    expect(app).toContain('Switch backup');
    expect(app).toContain('ZIP archives are read in place; original files are not modified.');
    expect(app).toContain('className="archive-inspection-progress"');
  });

  it('retains the reviewed import action and progress flow in the home workspace', () => {
    expect(app).toContain('kind="inventory" className="inspection-panel" id="backup-inventory-panel"');
    expect(app).toContain('Import All Supported Data');
    expect(app).toContain('Pause import');
    expect(app).toContain('Resume import');
    expect(app).toContain('className="import-progress-track"');
    expect(shell).toContain('.main-content[data-active-navigation="overview"] #backup-inventory-panel');
    expect(shell).toContain('.main-content[data-active-navigation="overview"] .saved-backups-panel');
  });

  it('opens the Messages workspace automatically after the existing message importer succeeds', () => {
    const start = app.indexOf('async function importMessages()');
    const end = app.indexOf('const selectedConversation', start);
    const importer = app.slice(start, end);
    expect(importer).toContain('window.desktopApi.importMessagesForSelectedBackup()');
    expect(importer).toContain("window.desktopApi.listMessagesForSelectedBackup(1, '')");
    expect(importer).toContain("setActiveNavigation('conversations')");
    expect(importer).toContain("loadConversation(foundConversations.items[0].sourceFileId, 1, '')");
  });

  it('builds the conversation workspace as a real three-pane Messenger layout', () => {
    expect(app).toContain('className="conversation-browser"');
    expect(app).toContain('className="conversation-list-panel"');
    expect(app).toContain('className="conversation-detail-panel"');
    expect(app).toContain('className="conversation-context-panel"');
    expect(app).toContain('className="conversation-context-stats"');
    expect(app).toContain('className="conversation-participant"');
    expect(app).toContain('className="conversation-context-media"');
    expect(app).toContain('className="message-timeline"');
    expect(app).toContain('className="message-body"');
    expect(app).toContain('getMessagesForSelectedConversation');
    expect(shell).toContain('grid-template-columns:258px minmax(320px,1fr) 218px;');
  });

  it('uses the full archive media inventory as one library with real local previews', () => {
    expect(app).toContain('window.desktopApi.listMediaForSelectedBackup');
    expect(app).toContain('getArchiveMediaUrl(media.id)');
    expect(app).toContain('className="media-gallery-thumbnail"');
    expect(app).toContain('className="media-gallery-file-preview"');
    expect(app).toContain('"media-gallery-list media-gallery-grid"');
    expect(app).toContain("loadMediaGallery('all', 1, '')");
    expect(styles).toContain('.media-gallery-thumbnail img');
    expect(shell).toContain('.media-gallery-grid,.media-gallery-list');
    expect(surfaces).toContain('data-workspace-surface={kind}');
  });

  it('keeps People, Activity, Files and unverified fallback data as distinct data workspaces', () => {
    for (const id of ['friends-directory', 'posts-explorer', 'comments-explorer', 'reactions-explorer',
      'other-activity-workspace', 'archive-files-workspace', 'fallback-records-workspace']) {
      expect(app).toContain('id="' + id + '"');
    }
    expect(app).toContain('className="fallback-record-payload"');
    expect(app).toContain('className="import-coverage-panel"');
    expect(app).toContain('className="import-issues-panel"');
  });

  it('keeps the Electron minimum width aligned with the desktop layout and exposes a mobile fallback', () => {
    expect(mainProcess).toContain('minWidth: 900,');
    expect(shell).toContain('@media (max-width: 960px)');
    expect(styles).toContain('min-width: 900px');
    expect(shell).toContain('@media (max-width: 960px)');
  });

  it('keeps renderer recovery and keyboard navigation available', () => {
    const entry = readFileSync(join(process.cwd(), 'src/renderer/src/main.tsx'), 'utf8');
    expect(frame).toContain('className="skip-link"');
    expect(styles).toContain('.skip-link:focus');
    expect(entry).toContain('class RendererErrorBoundary extends React.Component');
    expect(entry).toContain('The archive view could not be displayed');
    expect(entry).toContain('Reload application');
    expect(entry).toContain('<RendererErrorBoundary>');
  });
});
