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
    minWidth: 1080,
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
      "(async () => { const deadline = Date.now() + 10000; while (Date.now() < deadline) { const bridgeReady = Boolean(window.desktopApi && typeof window.desktopApi.onImportProgress === 'function'); const rendererReady = Boolean(document.querySelector('#root')?.childElementCount > 0); if (bridgeReady && rendererReady) return true; await new Promise(resolve => setTimeout(resolve, 100)); } return false; })()"
    ).then((ready) => {
      if (!ready) {
        console.error('Renderer/preload smoke test failed: desktopApi bridge or React root is unavailable.');
        app.exit(1);
        return;
      }
      app.exit(0);
    }).catch((error: unknown) => {
      console.error('Renderer/preload smoke test failed.', error);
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
