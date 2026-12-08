import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Phase 1 renderer erasure and real Electron screenshot capture', () => {
  const root = process.cwd();
  const entry = readFileSync(join(root, 'src/renderer/src/main.tsx'), 'utf8');
  const app = readFileSync(join(root, 'src/renderer/src/App.tsx'), 'utf8');
  const main = readFileSync(join(root, 'src/main/index.ts'), 'utf8');
  const html = readFileSync(join(root, 'src/renderer/index.html'), 'utf8');
  const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');

  it('removes the old renderer presentation root and stylesheet', () => {
    expect(existsSync(join(root, 'src/renderer/src/workspace/ArchiveWorkspace.tsx'))).toBe(false);
    expect(existsSync(join(root, 'src/renderer/src/workspace.css'))).toBe(false);
    expect(app).not.toContain('ArchiveWorkspace');
    expect(entry).not.toContain('workspace.css');
    expect(entry).toContain("import App from './App';");
    expect(entry).toContain('RendererErrorBoundary');
    expect(app).toContain('data-renderer-phase="1"');
  });

  it('does not retain static HTML injection or a duplicated screenshot-only layout', () => {
    expect(main).not.toContain('embeddedHtml');
    expect(main).not.toContain('fixtureBase64');
    expect(main).not.toContain('outlet.replaceChildren');
    expect(main).toContain('window.webContents.capturePage()');
    expect(main).toContain("document.querySelector('[data-renderer-phase=\"1\"]')");
    expect(main).toContain('window.desktopApi.onImportProgress');
    expect(html).toContain("script-src 'self'");
    expect(html).not.toContain("script-src 'self' 'unsafe-inline'");
  });

  it('captures the mounted React transition screen in the Windows CI job', () => {
    expect(workflow).toContain('--capture-ui=');
    expect(workflow).toContain('phase-1-transition.png');
    expect(workflow).toContain('facebook-archive-explorer-phase-1');
    expect(workflow).not.toContain('--capture-conversation-preview');
    expect(workflow).not.toContain('--capture-other-data-preview');
    expect(workflow).not.toContain('--capture-media-preview');
    expect(workflow).not.toContain('--capture-files-preview');
  });

  it('uses the normal Electron renderer pipeline with sandbox isolation', () => {
    expect(main).toContain('contextIsolation: true');
    expect(main).toContain('nodeIntegration: false');
    expect(main).toContain('sandbox: true');
    expect(main).toContain('resolveRendererEntry');
    expect(main).toContain("window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))");
  });
});
