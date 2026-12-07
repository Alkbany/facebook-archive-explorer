import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('from-scratch archive workspace renderer', () => {
  const root = process.cwd();
  const cssPath = join(root, 'src/renderer/src/workspace.css');
  const componentPath = join(root, 'src/renderer/src/workspace/ArchiveWorkspace.tsx');
  const css = readFileSync(cssPath, 'utf8');
  const rendererEntry = readFileSync(join(root, 'src/renderer/src/main.tsx'), 'utf8');
  const app = readFileSync(join(root, 'src/renderer/src/App.tsx'), 'utf8');
  const workspace = readFileSync(componentPath, 'utf8');
  const main = readFileSync(join(root, 'src/main/index.ts'), 'utf8');
  const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');

  it('uses only the new workspace entry and stylesheet', () => {
    expect(rendererEntry).toContain("import './workspace.css';");
    expect(app).toContain("import { ArchiveWorkspace } from './workspace/ArchiveWorkspace';");
    expect(app).toContain('return <ArchiveWorkspace model={model} />;');
    expect(existsSync(cssPath)).toBe(true);
    expect(existsSync(componentPath)).toBe(true);
    for (const path of [
      'src/renderer/src/desktop.css',
      'src/renderer/src/desktop/ArchiveDesktop.tsx',
      'src/renderer/src/styles.css',
      'src/renderer/src/theme.css'
    ]) expect(existsSync(join(root, path))).toBe(false);
  });

  it('contains no prior shell, page wrapper, or legacy renderer dependency', () => {
    for (const legacyName of [
      'ArchiveDesktop',
      'archive-desktop',
      'desktop.css',
      'AppFrame',
      'WorkspaceSurface',
      'WorkspaceTopbar',
      'WorkspaceHeading'
    ]) {
      expect(app).not.toContain(legacyName);
      expect(workspace).not.toContain(legacyName);
      expect(css).not.toContain(legacyName);
      expect(main).not.toContain(legacyName);
    }
    expect(workspace).toContain('className="archive-studio-app"');
    expect(workspace).toContain('className="app-sidebar"');
    expect(workspace).toContain('className="app-topbar"');
    expect(css).toContain('.archive-studio-app {');
    expect(workspace).toContain('data-screen="overview"');
    expect(workspace).not.toContain('description="Your export is open locally. Choose a workspace or continue building your searchable library."\n        action={openArchiveButton}');
    expect(workspace).toContain('Items per media page');
    expect(workspace).toContain('m.retrySemanticIndexing()');
    expect(workspace).toContain('m.retryVisualSearchIndexing()');
  });

  it('builds four reference-led workspaces as independent compositions', () => {
    for (const className of [
      'home-dashboard',
      'home-library-card',
      'messages-workspace',
      'messages-inbox',
      'message-thread',
      'message-inspector',
      'media-workspace',
      'media-sidebar',
      'media-grid',
      'files-workspace',
      'file-section-tree',
      'file-list-pane',
      'file-inspector'
    ]) expect(workspace).toContain('className="' + className + '"');
    expect(css).toContain('.home-dashboard');
    expect(css).toContain('.search-workspace { display: grid;');
    expect(css).toContain('.messages-workspace { display: grid;');
    expect(css).toContain('.media-workspace { display: grid;');
    expect(css).toContain('.file-workbench { display: grid;');
    expect(workspace).toContain('Messages');
    expect(workspace).toContain('Media Library');
    expect(workspace).toContain('Archive Files');
  });

  it('keeps local media streams and read-only source file inspection', () => {
    expect(workspace).toContain('getArchiveMediaUrl(item.id)');
    expect(workspace).toContain('getArchiveMediaUrl(media.id)');
    expect(workspace).toContain('className="file-inspector"');
    expect(workspace).toContain('original archive file is not modified');
    expect(app).toContain('window.desktopApi.listMediaForSelectedBackup');
    expect(app).toContain('window.desktopApi.listArchiveFilesForSelectedBackup');
  });

  it('captures the new workspace compositions in the real Electron renderer', () => {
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
    expect(main).toContain("document.querySelector('.archive-studio-app')");
    expect(main).toContain("document.querySelectorAll('.nav-item')");
    expect(main).toContain('outlet.replaceChildren(panel)');
    expect(main).not.toContain('.archive-desktop');
    expect(main).not.toContain('.rail-link');
    expect(main).not.toContain('workspace-stage');
    expect(main).not.toContain('workspace-outlet');
    expect(main).not.toContain('data-workspace');
    expect(main).toContain("Buffer.from(embeddedHtml, 'utf8').toString('base64')");
    expect(main).toContain('new TextDecoder().decode(');
    expect(main).toContain('atob(\'${fixtureBase64}\')');
    expect(main).toContain('return { ok: false, error: String(error), stack:');
    expect(main).toContain('records-screen');
    expect(main).toContain('OVERVIEW · SAMPLE DATA');
    expect(main).toContain('From export to searchable library');
    expect(main).toContain('936 / 1,284 files processed');
    expect(main).toContain('Showing 1–50 of 148 messages');
    expect(main).toContain('message-day-divider');
    expect(main).toContain('First message page');
    expect(main).toContain('Last');
    expect(main).not.toContain('heading-actions');
    expect(workflow).toContain('Set-DisplayResolution -Width 1920 -Height 1080 -Force');
    expect(main).toContain("stage.setAttribute('data-active-screen', 'photos')");
    expect(main).toContain('shell.setAttribute(\'data-active-screen\', \'conversations\')');
    expect(main).toContain("breadcrumb.textContent = 'Media Library'");
    expect(main).toContain("breadcrumb.textContent = 'Archive Files'");
  });
});
