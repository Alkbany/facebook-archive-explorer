import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('reference-led desktop UI and screenshot capture', () => {
  const styles = readFileSync(join(process.cwd(), 'src/renderer/src/styles.css'), 'utf8');
  const shell = readFileSync(join(process.cwd(), 'src/renderer/src/theme.css'), 'utf8');
  const rendererEntry = readFileSync(join(process.cwd(), 'src/renderer/src/main.tsx'), 'utf8');
  const app = readFileSync(join(process.cwd(), 'src/renderer/src/App.tsx'), 'utf8');
  const frame = readFileSync(join(process.cwd(), 'src/renderer/src/components/AppFrame.tsx'), 'utf8');
  const topbar = readFileSync(join(process.cwd(), 'src/renderer/src/components/WorkspaceTopbar.tsx'), 'utf8');
  const heading = readFileSync(join(process.cwd(), 'src/renderer/src/components/WorkspaceHeading.tsx'), 'utf8');
  const main = readFileSync(join(process.cwd(), 'src/main/index.ts'), 'utf8');
  const workflow = readFileSync(join(process.cwd(), '.github/workflows/ci.yml'), 'utf8');

  it('loads foundation CSS before the single workspace layout system', () => {
    expect(rendererEntry.replace(/\r\n/gu, '\n')).toContain("import './styles.css';\nimport './theme.css';");
    expect(styles).toContain('--canvas: #f2f5fa;');
    expect(styles).toContain('--accent: #1688ef;');
    expect(styles).not.toMatch(/\.sidebar\s*\{|\.conversation-browser\s*\{|\.media-gallery-list/u);
    expect(shell).toContain('.app-shell {');
    expect(shell).toContain('grid-template-columns:68px minmax(0,1fr);');
    expect(shell).toContain('.workspace-surface[hidden] { display:none !important; }');
    expect(shell).not.toMatch(/@import\s+url|https?:\/\//u);
  });

  it('uses distinct compositions based on all four external design references', () => {
    expect(shell).toContain('Equa-inspired dashboard');
    expect(shell).toContain('Messenger — a real inbox / conversation / context composition');
    expect(shell).toContain('Photomator-inspired dark, image-first browsing canvas.');
    expect(shell).toContain('OneCommander-style section tree');
    expect(shell).toContain('grid-template-columns:238px minmax(0,1fr) 218px;');
    expect(shell).toContain('grid-template-columns:205px minmax(0,1fr) 230px;');
    expect(shell).toContain('.media-gallery-list.media-gallery-grid');
  });

  it('keeps the global search and assistant connected to local services', () => {
    expect(app).toContain('className="topbar-global-search"');
    expect(topbar).toContain('className="topbar"');
    expect(heading).toContain('workspace-heading-copy');
    expect(app).toContain('function submitTopbarSearch()');
    expect(app).toContain("runArchiveSearch(1, { query, mode: 'exact', section: 'all' })");
    expect(app).toContain("navigateToSection('search', 'archive-assistant-panel')");
    expect(app).toContain('className="topbar-backup-button"');
    expect(app).toContain('window.desktopApi.searchRecordsForSelectedBackup');
  });

  it('uses the real local media protocol in the live gallery and conversation inspector', () => {
    expect(app).toMatch(/className="conversation-context-media-item"[\s\S]*?media\.mediaKind === 'image' \|\| media\.mediaKind === 'sticker'[\s\S]*?getArchiveMediaUrl\(media\.id\)/u);
    expect(app).toContain('className="media-gallery-thumbnail"');
    expect(app).toContain('getArchiveMediaUrl(media.id)');
    expect(app).toContain('window.desktopApi.listMediaForSelectedBackup');
  });

  it('builds the Messenger-style inbox heading inside the left pane', () => {
    expect(app).toContain('className="conversation-list-heading"');
    expect(app).toContain('className="conversation-list-panel"');
    expect(app).toContain('className="conversation-detail-panel"');
    expect(app).toContain('className="conversation-context-panel"');
    expect(app).toContain('className="message-timeline"');
    expect(app).toContain("active={activeNavigation === 'conversations'}");
  });

  it('builds the OneCommander-style archive tree, list, and read-only inspector', () => {
    expect(app).toContain('className="archive-files-workbench"');
    expect(app).toContain('className="archive-files-sidebar"');
    expect(app).toContain('className="archive-files-main"');
    expect(app).toContain('className="archive-files-preview"');
    expect(app).toContain('setSelectedArchiveFile(result.records[0] ?? null)');
    expect(app).toContain('onClick={() => setSelectedArchiveFile(file)}');
  });

  it('marks synthetic visual fixtures as sample data only', () => {
    expect(main).toContain('--capture-conversation-preview');
    expect(main).toContain('--capture-other-data-preview');
    expect(main).toContain('--capture-media-preview');
    expect(main).toContain('--capture-files-preview');
    expect(main).toContain('UI VISUAL PREVIEW · SAMPLE DATA');
    expect(main).toContain('No personal archive data is loaded.');
  });

  it('captures only after the actual renderer and preload bridge are mounted', () => {
    expect(main).toContain("argument.startsWith('--capture-ui=')");
    expect(main).toContain('const rendererCheckMode = smokeTestMode || Boolean(captureUiPath);');
    expect(main).toContain("typeof window.desktopApi.onImportProgress === 'function'");
    expect(main).toContain("document.querySelector('#root')?.childElementCount > 0");
    expect(main).toContain('width: captureUiPath ? 1680 : 1440,');
    expect(main).toContain('height: captureUiPath ? 1080 : 920,');
    expect(main).toContain('await window.webContents.capturePage()');
    expect(main).toContain('await writeFile(captureUiPath, screenshot.toPNG())');
  });

  it('hides Home-only surfaces before capturing a separate workspace', () => {
    expect(main).toContain("outlet.querySelectorAll('.workspace-surface, .saved-backups-panel, .page-footer')");
    expect(main).toContain("pageHeading.textContent = 'Messages'");
    expect(main).toContain("panel.id = 'ui-screenshot-other-data-panel'");
    expect(main).toContain("panel.id = 'ui-screenshot-media-panel'");
    expect(main).toContain("panel.id = 'ui-screenshot-files-panel'");
  });

  it('publishes all five current workspace screenshots from Electron CI', () => {
    for (const imageName of [
      'overview-current.png',
      'conversations-layout-preview.png',
      'media-gallery-layout-preview.png',
      'archive-files-layout-preview.png',
      'other-data-layout-preview.png'
    ]) expect(workflow).toContain(imageName);
    expect(workflow).toContain('--capture-files-preview');
    expect(workflow).toContain('name: facebook-archive-explorer-current-ui');
    expect(workflow).toContain('retention-days: 7');
  });

  it('preserves search result navigation after opening a record', () => {
    expect(app).toContain('function returnToSearchResults()');
    expect(frame).toContain('className="skip-link"');
    expect(app).toContain("navigateToSection('search', 'unified-search-panel')");
    expect(app).toContain('onClick={returnToSearchResults}');
    expect(app).toContain('setOpenedFromSearch(true)');
    expect(app).toContain('setPendingMessageAnchorId(recordId)');
  });
});
