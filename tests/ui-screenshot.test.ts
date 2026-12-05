import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('rebuilt desktop renderer and screenshot capture', () => {
  const styles = readFileSync(join(process.cwd(), 'src/renderer/src/styles.css'), 'utf8');
  const shell = readFileSync(join(process.cwd(), 'src/renderer/src/theme.css'), 'utf8');
  const rendererEntry = readFileSync(join(process.cwd(), 'src/renderer/src/main.tsx'), 'utf8');
  const app = readFileSync(join(process.cwd(), 'src/renderer/src/App.tsx'), 'utf8');
  const frame = readFileSync(join(process.cwd(), 'src/renderer/src/components/AppFrame.tsx'), 'utf8');
  const topbar = readFileSync(join(process.cwd(), 'src/renderer/src/components/WorkspaceTopbar.tsx'), 'utf8');
  const heading = readFileSync(join(process.cwd(), 'src/renderer/src/components/WorkspaceHeading.tsx'), 'utf8');
  const main = readFileSync(join(process.cwd(), 'src/main/index.ts'), 'utf8');
  const workflow = readFileSync(join(process.cwd(), '.github/workflows/ci.yml'), 'utf8');

  it('loads the new base component system and desktop shell in the expected order', () => {
    expect(rendererEntry.replace(/\r\n/gu, '\n')).toContain("import './styles.css';\nimport './theme.css';");
    expect(styles).toContain('--canvas: #14181d;');
    expect(styles).toContain('.conversation-context-panel');
    expect(styles).toContain('.media-gallery-thumbnail');
    expect(styles).toContain('.home-backup-card');
    expect(shell).toContain('grid-template-columns:72px minmax(0,1fr);');
    expect(shell).toContain('.sidebar-backup-context');
    expect(shell).toContain('--studio-accent: #c5ea63;');
    expect(shell).toContain('ARCHIVE STUDIO — new desktop visual language');
    expect(shell).toContain('grid-template-columns:258px minmax(320px,1fr) 218px;');
    expect(shell).toContain('.nav-item[aria-current="page"]');
    expect(shell).toContain('.main-content[data-active-navigation="conversations"]');
    expect(shell).not.toMatch(/@import\s+url|https?:\/\//u);
  });

  it('connects the topbar search and assistant to the existing local services', () => {
    expect(app).toContain('className="topbar-global-search"');
    expect(topbar).toContain('className="topbar"');
    expect(heading).toContain('workspace-heading-copy');
    expect(app).toContain('function submitTopbarSearch()');
    expect(app).toContain("runArchiveSearch(1, { query, mode: 'exact', section: 'all' })");
    expect(app).toContain("navigateToSection('search', 'archive-assistant-panel')");
    expect(app).toContain('className="topbar-backup-button"');
    expect(app).toContain('window.desktopApi.searchRecordsForSelectedBackup');
  });

  it('shows genuine media asset previews and conversation media shortcuts', () => {
    expect(app).toMatch(/className="conversation-context-media-item"[\s\S]*?media\.mediaKind === 'image' \|\| media\.mediaKind === 'sticker'[\s\S]*?getArchiveMediaUrl\(media\.id\)/u);
    expect(app).toContain('className="conversation-context-media-item"');
    expect(app).toContain('className="media-gallery-thumbnail"');
    expect(frame).toContain('className="workspace-outlet"');
    expect(app).toContain('window.desktopApi.listMediaForSelectedBackup');
  });

  it('labels the synthetic conversation and other-data previews explicitly', () => {
    expect(main).toContain('--capture-conversation-preview');
    expect(main).toContain('--capture-other-data-preview');
    expect(main).toContain('UI VISUAL PREVIEW · SAMPLE DATA');
    expect(main).toContain('No personal archive data is loaded.');
  });

  it('checks Overview layout inside the inventory container targeted by workspace CSS', () => {
    expect(main).toContain("workspace.querySelector('#backup-inventory-panel')");
    expect(main).toContain("probe.id = 'backup-inventory-panel'");
    expect(main).toContain("const createdProbe = existingInspectionPanel === null");
  });

  it('uses a complete three-pane conversation fixture for screenshot review', () => {
    expect(main).toContain('<aside class="conversation-context-panel">');
    expect(main).toContain('<strong>Participants</strong>');
    expect(main).toContain('<strong>Shared in this page</strong>');
  });

  it('captures only after the real preload bridge and renderer have mounted', () => {
    expect(main).toContain("argument.startsWith('--capture-ui=')");
    expect(main).toContain('const rendererCheckMode = smokeTestMode || Boolean(captureUiPath);');
    expect(main).toContain("typeof window.desktopApi.onImportProgress === 'function'");
    expect(main).toContain("document.querySelector('#root')?.childElementCount > 0");
    expect(main).toContain('width: captureUiPath ? 1680 : 1440,');
    expect(main).toContain('height: captureUiPath ? 1080 : 920,');
    expect(main).toContain('await window.webContents.capturePage()');
    expect(main).toContain('await writeFile(captureUiPath, screenshot.toPNG())');
  });

  it('captures each workspace preview without leaving Home visible above it', () => {
    expect(main).toContain("workspace.querySelectorAll('.workspace-surface, .saved-backups-panel, .page-footer')");
    expect(main).toContain("item.textContent?.includes('Messages')");
    expect(main).toContain("pageHeading.textContent = 'Messages'");
    expect(main).toContain("panel.id = 'ui-screenshot-other-data-panel'");
    expect(main).toContain("process.argv.includes('--capture-media-preview')");
    expect(main).toContain('media-gallery-filter-row');
    expect(main).toContain('media-gallery-pagination');
  });

  it('preserves search result navigation and the query after opening a record', () => {
    expect(app).toContain('function returnToSearchResults()');
    expect(frame).toContain('className="skip-link"');
    expect(app).toContain("navigateToSection('search', 'unified-search-panel')");
    expect(app).toContain('onClick={returnToSearchResults}');
    expect(app).toContain('setOpenedFromSearch(true)');
    expect(app).toContain('setPendingMessageAnchorId(recordId)');
  });

  it('publishes the three current workspace screenshots as a short-lived CI artifact', () => {
    expect(workflow).toContain('overview-current.png');
    expect(workflow).toContain('conversations-layout-preview.png');
    expect(workflow).toContain('other-data-layout-preview.png');
    expect(workflow).toContain('media-gallery-layout-preview.png');
    expect(workflow).toContain('--capture-media-preview');
    expect(workflow).toContain('name: facebook-archive-explorer-current-ui');
    expect(workflow).toContain('retention-days: 7');
  });
});
