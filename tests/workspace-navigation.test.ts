import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('reference-led archive workspaces', () => {
  const app = readFileSync(join(process.cwd(), 'src/renderer/src/App.tsx'), 'utf8');
  const frame = readFileSync(join(process.cwd(), 'src/renderer/src/components/AppFrame.tsx'), 'utf8');
  const surfaces = readFileSync(join(process.cwd(), 'src/renderer/src/components/WorkspaceSurface.tsx'), 'utf8');
  const headings = readFileSync(join(process.cwd(), 'src/renderer/src/components/WorkspaceHeading.tsx'), 'utf8');
  const styles = readFileSync(join(process.cwd(), 'src/renderer/src/styles.css'), 'utf8');
  const shell = readFileSync(join(process.cwd(), 'src/renderer/src/theme.css'), 'utf8');
  const mainProcess = readFileSync(join(process.cwd(), 'src/main/index.ts'), 'utf8');

  it('uses a compact accessible primary navigation rail', () => {
    expect(app).toContain('<nav className="workspace-nav" aria-label="Archive workspaces">');
    for (const label of ['Home', 'Messages', 'Media library', 'People', 'Activity', 'Search &amp; AI', 'Archive files']) {
      expect(app).toContain(label);
    }
    expect(app).toContain('title="Messages"');
    expect(app).toContain('title="Media library"');
    expect(app).toContain('title="Search and AI"');
    expect(frame).toContain('data-shell-version="4"');
    expect(frame).toContain('data-visual-system="reference-led-workspaces"');
    expect(shell).toContain('grid-template-columns:68px minmax(0,1fr);');
    expect(shell).toContain('.nav-item[aria-current="page"]');
  });

  it('keeps foundation styles separate from workspace layout styles', () => {
    expect(styles).toContain('--canvas: #f2f5fa;');
    expect(styles).toContain('button {');
    expect(styles).toContain('border:1px solid var(--line-strong);');
    expect(styles).not.toContain('.sidebar {');
    expect(styles).not.toContain('.conversation-browser {');
    expect(shell).toContain('.conversation-browser {');
    expect(shell).toContain('.archive-files-workbench {');
  });

  it('keeps Home-only backup management out of Messages, Media, and Files', () => {
    expect(app).toContain('<WorkspaceSurface kind="home-management" className="home-management" active={activeNavigation === \'overview\'}>');
    expect(app).toContain('<WorkspaceSurface kind="home-footer" className="home-footer" active={activeNavigation === \'overview\'}>');
    expect(app).toContain('{savedBackups.length >= 2 && (');
    expect(surfaces).toContain('hidden={!active}');
    expect(shell).toContain('.workspace-surface[hidden] { display:none !important; }');
  });

  it('keeps backup selection and inspection as the only path to a loaded archive', () => {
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

  it('keeps the reviewed import action and progress flow on Home', () => {
    expect(app).toContain('kind="inventory" className="inspection-panel" id="backup-inventory-panel"');
    expect(app).toContain('Import All Supported Data');
    expect(app).toContain('Pause import');
    expect(app).toContain('Resume import');
    expect(app).toContain('className="import-progress-track"');
    expect(app).toContain("active={activeNavigation === 'overview'}");
    expect(shell).toContain('#backup-inventory-panel {');
  });

  it('opens Messages after the existing message importer succeeds', () => {
    const start = app.indexOf('async function importMessages()');
    const end = app.indexOf('const selectedConversation', start);
    const importer = app.slice(start, end);
    expect(importer).toContain('window.desktopApi.importMessagesForSelectedBackup()');
    expect(importer).toContain("window.desktopApi.listMessagesForSelectedBackup(1, '')");
    expect(importer).toContain("setActiveNavigation('conversations')");
    expect(importer).toContain("loadConversation(foundConversations.items[0].sourceFileId, 1, '')");
  });

  it('builds the Messenger three-pane layout with the inbox heading in its left rail', () => {
    for (const className of ['conversation-browser','conversation-list-panel','conversation-list-heading',
      'conversation-detail-panel','conversation-context-panel','conversation-context-stats',
      'conversation-participant','conversation-context-media','message-timeline','message-body']) {
      expect(app).toContain('className="' + className + '"');
    }
    expect(app).toContain('getMessagesForSelectedConversation');
    expect(shell).toContain('grid-template-columns:238px minmax(0,1fr) 218px;');
  });

  it('uses the archive-wide media inventory with actual local preview URLs', () => {
    expect(app).toContain('window.desktopApi.listMediaForSelectedBackup');
    expect(app).toContain('getArchiveMediaUrl(media.id)');
    expect(app).toContain('className="media-gallery-thumbnail"');
    expect(app).toContain('className="media-gallery-file-preview"');
    expect(app).toContain('"media-gallery-list media-gallery-grid"');
    expect(app).toContain("loadMediaGallery('all', 1, '')");
    expect(shell).toContain('.media-gallery-thumbnail img');
    expect(shell).toContain('.media-gallery-list.media-gallery-grid');
  });

  it('gives Archive Files a section tree, selectable list, and metadata inspector', () => {
    expect(app).toContain('className="archive-files-sidebar"');
    expect(app).toContain('className="archive-files-main"');
    expect(app).toContain('className="archive-files-preview"');
    expect(app).toContain('setSelectedArchiveFile(result.records[0] ?? null)');
    expect(app).toContain('onClick={() => setSelectedArchiveFile(file)}');
    expect(shell).toContain('OneCommander-style section tree');
    expect(shell).toContain('grid-template-columns:205px minmax(0,1fr) 230px;');
  });

  it('keeps People, Activity, and unverified fallback records as distinct workspaces', () => {
    for (const id of ['friends-directory','posts-explorer','comments-explorer','reactions-explorer',
      'other-activity-workspace','archive-files-workspace','fallback-records-workspace']) {
      expect(app).toContain('id="' + id + '"');
    }
    expect(app).toContain('className="fallback-record-payload"');
    expect(app).toContain('className="import-coverage-panel"');
    expect(app).toContain('className="import-issues-panel"');
  });

  it('keeps the Electron window minimum width and responsive fallback', () => {
    expect(mainProcess).toContain('minWidth: 900,');
    expect(shell).toContain('@media (max-width:960px)');
    expect(styles).toContain('min-width:900px');
    expect(shell).toContain('@media (max-width:740px)');
  });

  it('preserves renderer recovery and keyboard navigation', () => {
    const entry = readFileSync(join(process.cwd(), 'src/renderer/src/main.tsx'), 'utf8');
    expect(frame).toContain('className="skip-link"');
    expect(styles).toContain('.skip-link:focus');
    expect(entry).toContain('class RendererErrorBoundary extends React.Component');
    expect(entry).toContain('The archive view could not be displayed');
    expect(entry).toContain('Reload application');
    expect(entry).toContain('<RendererErrorBoundary>');
  });
});
