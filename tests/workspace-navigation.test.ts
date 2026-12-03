import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('focused workspace navigation', () => {
  const app = readFileSync(join(process.cwd(), 'src/renderer/src/App.tsx'), 'utf8');
  const styles = readFileSync(join(process.cwd(), 'src/renderer/src/styles.css'), 'utf8');
  const mainProcess = readFileSync(join(process.cwd(), 'src/main/index.ts'), 'utf8');

  it('uses a named navigation landmark and marks the active destination', () => {
    expect(app).toContain('<nav className="workspace-nav" aria-label="Archive workspaces">');
    for (const key of ['overview', 'friends', 'files', 'conversations', 'attachments', 'photos', 'activity', 'events', 'marketplace', 'saved-items', 'search', 'groups', 'other']) {
      expect(app).toContain(`aria-current={activeNavigation === '${key}' ? 'page' : undefined}`);
    }
  });

  it('targets stable locations when a workspace has not been imported yet', () => {
    expect(app).toContain("navigateToSection('friends', 'import-actions')");
    expect(app).toContain("navigateToSection('files', 'workspace-content')");
    expect(app).toContain("navigateToSection('conversations', 'conversation-import-action')");
    expect(app).toContain("navigateToSection('photos', 'photo-import-action')");
    expect(app).toContain("navigateToSection('activity', 'activity-tools')");
  });

  it('allows the Electron window to reach the responsive navigation breakpoint', () => {
    expect(mainProcess).toContain('minWidth: 900,');
  });

  it('keeps import action rows horizontal and result status scoped to Activity', () => {
    for (const target of ['#import-actions', '#conversation-import-action', '#photo-import-action', '#activity-tools', '#comments-import-action', '#reactions-import-action']) {
      expect(styles).toContain(target);
    }
    expect(styles).toContain('display: flex !important;');
    expect(styles).not.toContain('data-active-navigation="friends"] > .inspection-panel > .friends-import-result');
    expect(styles).not.toContain('data-active-navigation="conversations"] > .inspection-panel > .friends-import-result');
    expect(styles).not.toContain('data-active-navigation="photos"] > .inspection-panel > .friends-import-result');
    for (const id of ['posts-import-result', 'comments-import-result', 'reactions-import-result']) {
      expect(app).toContain(`id="${id}"`);
      expect(styles).toContain(`#${id}`);
    }
  });
  it('does not announce a saved inventory until inspection has completed', () => {
    const selection = app.indexOf("const report = await window.desktopApi.inspectSelectedBackup();");
    const selected = app.indexOf("setSelectedFolder(selection.folderName);", selection);
    expect(selection).toBeGreaterThan(-1);
    expect(selected).toBeGreaterThan(selection);
    expect(app).toContain("setSelectedFolder(null);");
  });

  it('shows a visible, honest progress state while inspecting a selected backup', () => {
    expect(app).toContain('className="archive-inspection-progress"');
    expect(app).toContain('Preparing the backup inventory…');
    expect(app).toContain('ZIP archives are read in place; nothing is extracted or changed in the original backup.');
    expect(styles).toContain('.archive-inspection-progress {');
    expect(styles).toContain('@keyframes archive-inspection-spin');
    expect(app).not.toContain("document.getElementById('backup-inventory-panel')?.scrollIntoView");
  });

  it('keeps the completed archive summary at the top of Overview', () => {
    expect(app).toContain('className={inspection ? "welcome-panel welcome-panel-compact" : "welcome-panel"}');
    expect(app).toContain('<section className="inspection-panel" id="backup-inventory-panel">');
    expect(app).toContain('Import All Supported Data');
    expect(styles).toContain('.welcome-panel-compact {');
    expect(styles).toContain('.main-content[data-active-navigation][data-has-inspection="true"] > .inspection-panel { display:block !important; }');
    expect(styles).toContain(':not(.media-viewer-backdrop):not(.inspection-panel) { display:none !important; }');
    expect(styles).toContain('.main-content[data-active-navigation="overview"] > .inspection-panel > .inspection-heading { display:flex !important; }');
    expect(styles).toContain('.main-content[data-active-navigation="overview"] > .inspection-panel > .inventory-stats { display:grid !important; }');
    expect(styles).toContain('.main-content[data-active-navigation="overview"] > .inspection-panel > .import-all-action { display:flex !important; }');
    expect(styles).toContain('.main-content[data-active-navigation="overview"] > .page-footer { display:flex !important; }');
  });

  it('mounts the application inside a renderer error boundary with a visible recovery action', () => {
    const entry = readFileSync(join(process.cwd(), 'src/renderer/src/main.tsx'), 'utf8');
    expect(entry).toContain('class RendererErrorBoundary extends React.Component');
    expect(entry).toContain('The archive view could not be displayed');
    expect(entry).toContain('Reload application');
    expect(entry).toContain('<RendererErrorBoundary>');
  });

});
