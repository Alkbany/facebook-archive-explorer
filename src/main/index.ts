import { app, BrowserWindow, protocol, session } from 'electron';
import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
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
const captureUiArgument = process.argv.find((argument) => argument.startsWith('--capture-ui='));
const captureUiPath = captureUiArgument?.slice('--capture-ui='.length);
const rendererCheckMode = smokeTestMode || Boolean(captureUiPath);

function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: captureUiPath ? 1680 : 1440,
    height: captureUiPath ? 1080 : 920,
    minWidth: 900,
    minHeight: 700,
    show: false,
    backgroundColor: '#eff1f7',
    title: 'Archive Studio — Facebook Archive Explorer',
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

  // CI and installer smoke tests verify the actual renderer and contextBridge.
  // Screenshot mode captures the mounted React tree; it never injects HTML fixtures.
  window.webContents.once('did-finish-load', () => {
    if (!rendererCheckMode) return;
    void window.webContents.executeJavaScript(
      `(async () => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const bridgeReady = Boolean(
            window.desktopApi &&
            typeof window.desktopApi.onImportProgress === 'function'
          );
          const root = document.querySelector('#root');
          const transitionScreen = root?.querySelector('[data-renderer-phase="1"]');
          if (bridgeReady && root?.childElementCount && transitionScreen) {
            return { ok: true, reason: '' };
          }
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        return {
          ok: false,
          reason: 'The renderer transition screen or desktopApi preload bridge did not become ready.'
        };
      })()`
    ).then((result) => {
      if (!result?.ok) {
        console.error('Renderer smoke test failed: ' + (result?.reason || 'unknown renderer failure'));
        app.exit(1);
        return;
      }

      if (captureUiPath) {
        void (async () => {
          try {
            await new Promise((resolve) => setTimeout(resolve, 150));
            const screenshot = await window.webContents.capturePage();
            if (screenshot.isEmpty()) throw new Error('Electron returned an empty renderer screenshot.');
            await writeFile(captureUiPath, screenshot.toPNG());
            console.log('Actual React renderer screenshot saved: ' + captureUiPath);
            app.exit(0);
          } catch (error) {
            console.error('UI screenshot capture failed.', error);
            app.exit(1);
          }
        })();
        return;
      }

      if (smokeTestMode) app.exit(0);
    }).catch((error: unknown) => {
      console.error('Renderer smoke test failed.', error);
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
