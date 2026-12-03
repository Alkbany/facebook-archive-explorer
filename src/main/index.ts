import { app, BrowserWindow, protocol, session } from 'electron';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { openAppDatabase } from './database/connection';
import { DATABASE_MIGRATIONS } from './database/migrations';
import { getSelectedSnapshotId, registerIpcHandlers } from './ipc/register-handlers';
import { registerArchiveMediaProtocol } from './database/media-stream';
import { recoverInterruptedDatabaseSwap } from './database/backup';
import { recoverAllInterruptedImports } from './import/pipeline/import-all';
import { getSemanticSearchStatus, processSemanticIndexQueue } from './database/semantic-search-service';
import { getAiAssistantStatus, prepareAiAssistant } from './database/ai-assistant-service';
import { isAllowedRendererNavigation, resolveRendererEntry } from './renderer-entry';

protocol.registerSchemesAsPrivileged([{ scheme: 'archive-media', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let mainWindow: BrowserWindow | null = null;
let database: DatabaseSync | null = null;
const smokeTestMode = process.argv.includes('--smoke-test');

function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 900,
    minHeight: 700,
    show: false,
    backgroundColor: '#f4f6fa',
    title: 'Facebook Archive Explorer',
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  window.once('ready-to-show', () => {
    if (!smokeTestMode) window.show();
  });

  // CI must verify the actual contextBridge API, not merely that the Electron
  // process survives startup. The smoke-test flag is used only by the hosted
  // installer test and never changes normal application behavior.
  window.webContents.once('did-finish-load', () => {
    if (!smokeTestMode) return;
    void window.webContents.executeJavaScript(
      `(async () => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const bridgeReady = Boolean(window.desktopApi && typeof window.desktopApi.onImportProgress === 'function');
          const rendererReady = Boolean(document.querySelector('#root')?.childElementCount > 0);
          if (bridgeReady && rendererReady) {
            const workspace = document.querySelector('#workspace-content');
            const welcomePanel = document.querySelector('#welcome-panel');
            if (!workspace || !welcomePanel) return { ok: false, reason: 'The Overview workspace did not mount.' };

            const initialOverviewVisible = getComputedStyle(welcomePanel).display !== 'none';
            const previousNavigation = workspace.getAttribute('data-active-navigation');
            const previousInspection = workspace.getAttribute('data-has-inspection');
            const probe = document.createElement('section');
            probe.className = 'inspection-panel';
            probe.innerHTML = '<div class="inspection-heading"></div><div class="inventory-stats"></div><div class="import-all-action"></div>';

            workspace.setAttribute('data-active-navigation', 'overview');
            workspace.setAttribute('data-has-inspection', 'true');
            workspace.appendChild(probe);

            const inspectionPanelVisible = getComputedStyle(probe).display !== 'none';
            const headingLayout = getComputedStyle(probe.querySelector('.inspection-heading')).display;
            const inventoryStatsLayout = getComputedStyle(probe.querySelector('.inventory-stats')).display;
            const importActionLayout = getComputedStyle(probe.querySelector('.import-all-action')).display;
            probe.remove();

            if (previousNavigation === null) workspace.removeAttribute('data-active-navigation');
            else workspace.setAttribute('data-active-navigation', previousNavigation);
            if (previousInspection === null) workspace.removeAttribute('data-has-inspection');
            else workspace.setAttribute('data-has-inspection', previousInspection);

            const ok = initialOverviewVisible
              && inspectionPanelVisible
              && headingLayout === 'flex'
              && inventoryStatsLayout === 'grid'
              && importActionLayout === 'flex';
            return {
              ok,
              reason: ok ? '' : 'Overview layout check failed: ' + JSON.stringify({
                initialOverviewVisible,
                inspectionPanelVisible,
                headingLayout,
                inventoryStatsLayout,
                importActionLayout
              })
            };
          }
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        return { ok: false, reason: 'The desktopApi bridge or React root did not become ready.' };
      })()`
    ).then((result) => {
      if (!result?.ok) {
        console.error('Renderer/Overview smoke test failed: ' + (result?.reason || 'unknown renderer failure'));
        app.exit(1);
        return;
      }
      app.exit(0);
    }).catch((error: unknown) => {
      console.error('Renderer/Overview smoke test failed.', error);
      app.exit(1);
    });
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  const rendererEntry = resolveRendererEntry(app.isPackaged, process.env.ELECTRON_RENDERER_URL);
  const developmentOrigin = rendererEntry.kind === 'development-url' ? rendererEntry.origin : null;

  const allowNavigation = (targetUrl: string) => isAllowedRendererNavigation(
    targetUrl,
    window.webContents.getURL(),
    developmentOrigin
  );

  window.webContents.on('will-navigate', (event, targetUrl) => {
    if (!allowNavigation(targetUrl)) event.preventDefault();
  });

  // Redirects are a separate Electron navigation event.
  window.webContents.on('will-redirect', (event, targetUrl, _isInPlace, isMainFrame) => {
    if (!isMainFrame || !allowNavigation(targetUrl)) event.preventDefault();
  });

  if (rendererEntry.kind === 'development-url') void window.loadURL(rendererEntry.url);
  else void window.loadFile(join(__dirname, '../renderer/index.html'));

  window.on('closed', () => {
    if (mainWindow === window) mainWindow = null;
  });

  mainWindow = window;
  return window;
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.alkbany.facebookarchiveexplorer');

  // The archive explorer does not require browser device permissions.
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });
  session.defaultSession.setPermissionCheckHandler(() => false);
  const databasePath = join(app.getPath('userData'), 'data', 'facebook-archive-explorer.sqlite');
  recoverInterruptedDatabaseSwap(databasePath);
  database = openAppDatabase(databasePath, DATABASE_MIGRATIONS);
  recoverAllInterruptedImports(database);
  registerIpcHandlers(database, databasePath, DATABASE_MIGRATIONS.length);
  if (getSemanticSearchStatus(database).enabled) {
    void processSemanticIndexQueue(database, join(app.getPath('userData'), 'models')).catch(() => undefined);
  }
  if (getAiAssistantStatus(database).enabled) {
    void prepareAiAssistant(database, join(app.getPath('userData'), 'models')).catch(() => undefined);
  }
  registerArchiveMediaProtocol(database, () => getSelectedSnapshotId());
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
}).catch((error: unknown) => {
  console.error('Application startup failed.', error);
  app.quit();
});

app.on('before-quit', () => {
  const currentDatabase = database;
  database = null;
  currentDatabase?.close();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
