import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('from-scratch desktop renderer', () => {
  const root = process.cwd();
  const css = readFileSync(join(root, 'src/renderer/src/desktop.css'), 'utf8');
  const rendererEntry = readFileSync(join(root, 'src/renderer/src/main.tsx'), 'utf8');
  const app = readFileSync(join(root, 'src/renderer/src/App.tsx'), 'utf8');
  const desktop = readFileSync(join(root, 'src/renderer/src/desktop/ArchiveDesktop.tsx'), 'utf8');
  const main = readFileSync(join(root, 'src/main/index.ts'), 'utf8');
  const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');

  it('loads one new renderer stylesheet and no legacy layout sheets', () => {
    expect(rendererEntry).toContain("import './desktop.css';");
    expect(rendererEntry).not.toContain("import './styles.css'");
    expect(rendererEntry).not.toContain("import './theme.css'");
    expect(existsSync(join(root, 'src/renderer/src/styles.css'))).toBe(false);
    expect(existsSync(join(root, 'src/renderer/src/theme.css'))).toBe(false);
  });

  it('removes the previous reusable UI shell and workspace components', () => {
    for (const path of [
      'src/renderer/src/components/AppFrame.tsx',
      'src/renderer/src/components/WorkspaceHeading.tsx',
      'src/renderer/src/components/WorkspaceSurface.tsx',
      'src/renderer/src/components/WorkspaceTopbar.tsx'
    ]) expect(existsSync(join(root, path))).toBe(false);
    expect(app).not.toMatch(/AppFrame|WorkspaceSurface|WorkspaceHeading|WorkspaceTopbar/u);
    expect(app).not.toMatch(/className="(?:sidebar|topbar|welcome-panel|conversation-explorer)"/u);
    expect(app).toContain("import { ArchiveDesktop } from './desktop/ArchiveDesktop';");
    expect(app).toContain('return <ArchiveDesktop model={model} />;');
  });

  it('uses separate visual systems for Home, Messenger, Photomator, and OneCommander', () => {
    for (const className of [
      'home-view',
      'home-dashboard-grid',
      'messenger-workspace',
      'messenger-inbox',
      'messenger-thread',
      'messenger-inspector',
      'photomator-workspace',
      'photo-library-sidebar',
      'photo-grid',
      'onecommander-workspace',
      'file-tree',
      'file-table-pane',
      'file-inspector'
    ]) expect(desktop).toContain('className="' + className + '"');
    expect(css).toContain('Equa-inspired home');
    expect(css).toContain('Messenger Desktop reference');
    expect(css).toContain('Photomator library');
    expect(css).toContain('OneCommander file workbench');
    expect(css).toContain('.messenger-workspace { display: grid;');
    expect(css).toContain('.photomator-workspace { display: grid;');
    expect(css).toContain('.file-browser.with-inspector {');
  });

  it('keeps actual local media and read-only archive file browsing', () => {
    expect(desktop).toContain('getArchiveMediaUrl(item.id)');
    expect(desktop).toContain('getArchiveMediaUrl(media.id)');
    expect(desktop).toContain('className="file-inspector"');
    expect(desktop).toContain('Original files remain in their source folder');
    expect(app).toContain('window.desktopApi.listMediaForSelectedBackup');
    expect(app).toContain('window.desktopApi.listArchiveFilesForSelectedBackup');
  });

  it('captures five separate workspaces from the Electron renderer', () => {
    for (const flag of [
      '--capture-ui=',
      '--capture-conversation-preview',
      '--capture-other-data-preview',
      '--capture-media-preview',
      '--capture-files-preview'
    ]) expect(main + workflow).toContain(flag);
    for (const screenshot of [
      'overview-current.png',
      'conversations-layout-preview.png',
      'media-gallery-layout-preview.png',
      'archive-files-layout-preview.png',
      'other-data-layout-preview.png'
    ]) expect(workflow).toContain(screenshot);
    expect(main).toContain("document.querySelector('.archive-desktop')");
    expect(main).toContain('outlet.replaceChildren(panel)');
    expect(main).not.toContain("document.querySelector('.topbar h1')");
    expect(main).not.toContain("'.workspace-nav .nav-item'");
  });
});
