import { app, BrowserWindow, nativeTheme, protocol, session } from 'electron';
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
const captureSuiteArgument = process.argv.find((argument) => argument.startsWith('--capture-suite='));
const captureSuiteDirectory = captureSuiteArgument?.slice('--capture-suite='.length);
const captureConversationPreview = process.argv.includes('--capture-conversation-preview');
const captureOtherDataPreview = process.argv.includes('--capture-other-data-preview');
const captureMediaPreview = process.argv.includes('--capture-media-preview');
const captureFilesPreview = process.argv.includes('--capture-files-preview');
const captureScreen = process.argv.find((argument) => argument.startsWith('--capture-screen='))?.split('=')[1];
const captureTheme = process.argv.find((argument) => argument.startsWith('--capture-theme='))?.split('=')[1] ?? 'dark';
const captureSize = process.argv.find((argument) => argument.startsWith('--capture-size='))?.split('=')[1] ?? '1664x967';
const captureDimensions = captureSize.match(/^(\d{3,4})x(\d{3,4})$/);
const captureWidth = captureDimensions ? Number(captureDimensions[1]) : 1664;
const captureHeight = captureDimensions ? Number(captureDimensions[2]) : 967;
const rendererCheckMode = smokeTestMode || Boolean(captureUiPath || captureSuiteDirectory);

function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: captureUiPath || captureSuiteDirectory ? captureWidth : 1440,
    height: captureUiPath || captureSuiteDirectory ? captureHeight : 900,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0A0620' : '#F4F1FF',
    title: 'Facebook Archive Explorer',
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  nativeTheme.on('updated', () => { window.setBackgroundColor(nativeTheme.shouldUseDarkColors ? '#0A0620' : '#F4F1FF'); });
  window.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    console.error('[renderer console]', { level, message, line, sourceId });
  });
  window.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error('[preload error]', preloadPath, error);
  });
  window.webContents.on('render-process-gone', (_event, details) => {
    console.error('[renderer process gone]', details.reason, details.exitCode);
  });
  window.webContents.on('did-fail-load', (_event, code, description, url) => {
    console.error('[renderer load failed]', code, description, url);
  });

  window.once('ready-to-show', () => {
    if (!smokeTestMode) window.show();
  });

  // CI must verify the actual contextBridge API, not merely that the Electron
  // process survives startup. The smoke-test flag is used only by the hosted
  // installer test and never changes normal application behavior.
  window.webContents.once('did-finish-load', () => {
    if (!rendererCheckMode) return;
    void window.webContents.executeJavaScript(
      `(async () => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const bridgeReady = Boolean(window.desktopApi && typeof window.desktopApi.onImportProgress === 'function');
          const rootReady = Boolean(document.querySelector('#root')?.childElementCount > 0);
          const stage = document.querySelector('#screen-content');
          const outlet = stage?.querySelector('.screen-outlet');
          const shell = document.querySelector('.aurora-app-shell');
          const home = outlet?.matches('[data-screen="overview"]') ? outlet : outlet?.querySelector('[data-screen="overview"]');
          if (bridgeReady && rootReady && stage && outlet && shell && home) {
            const layout = shell?.querySelector('.app-shell-content');
            const layoutReady = Boolean(layout) && getComputedStyle(layout).display === 'grid'
              && getComputedStyle(stage).display !== 'none'
              && stage.getAttribute('data-active-screen') === 'overview';
            return { ok: layoutReady, reason: layoutReady ? '' : 'The new desktop workspace did not initialize correctly.' };
          }
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        const root = document.querySelector('#root');
        const stage = document.querySelector('#screen-content');
        const outlet = stage?.querySelector('.screen-outlet');
        return {
          ok: false,
          reason: JSON.stringify({
            bridgeReady: Boolean(window.desktopApi && typeof window.desktopApi.onImportProgress === 'function'),
            rootChildren: root?.childElementCount ?? 0,
            stageReady: Boolean(stage),
            outletReady: Boolean(outlet),
            shellReady: Boolean(document.querySelector('.aurora-app-shell')),
            homeReady: Boolean(outlet?.matches('[data-screen="overview"]') || outlet?.querySelector('[data-screen="overview"]')),
            title: document.title
          })
        };
      })()`
    ).then((result) => {
      if (!result?.ok) {
        console.error('Renderer smoke test failed: ' + (result?.reason || 'unknown renderer failure'));
        app.exit(1);
        return;
      }
      if (captureUiPath || captureSuiteDirectory) {
        void (async () => {
          try {
            if (captureSuiteDirectory) {
              const screens = [
                'overview', 'conversations', 'photos', 'friends', 'activity', 'search',
                'files', 'groups', 'events', 'marketplace', 'saved-items', 'other',
                'imports', 'compare', 'backups', 'settings'
              ] as const;
              const captureCases = [
                ...(['dark', 'light'] as const).flatMap((theme) =>
                  screens.map((screen) => ({ theme, screen, width: 1664, height: 967 }))
                ),
                ...(['dark', 'light'] as const).flatMap((theme) =>
                  screens.map((screen) => ({ theme, screen, width: 1024, height: 700 }))
                ),
                ...(['dark', 'light'] as const).flatMap((theme) =>
                  (['overview', 'conversations', 'photos', 'files', 'compare', 'settings'] as const).map((screen) => ({
                    theme, screen, width: 1280, height: 800
                  }))
                )
              ];

              for (const item of captureCases) {
                window.setSize(item.width, item.height);
                window.center();
                await window.webContents.executeJavaScript(
                  `window.location.hash = '#/preview/${item.theme}/${item.screen}'; true;`
                );
                await new Promise((resolve) => setTimeout(resolve, 700));
                const routeReady = await window.webContents.executeJavaScript(
                  `document.querySelector('#screen-content')?.getAttribute('data-active-screen') === '${item.screen}'`
                );
                if (!routeReady) throw new Error('Preview route did not become ready: ' + item.screen);
                const screenshot = await window.webContents.capturePage();
                if (screenshot.isEmpty()) throw new Error('Electron returned an empty screenshot: ' + item.screen);
                const output = join(captureSuiteDirectory, `${item.screen}-${item.theme}-${item.width}x${item.height}.png`);
                await writeFile(output, screenshot.toPNG());
                console.log('Synthetic React screenshot saved: ' + output);
              }
              console.log('Complete Aurora screenshot suite saved: ' + captureCases.length + ' images.');
            } else if (captureUiPath) {
              const previewScreen = captureScreen ?? (captureConversationPreview ? 'conversations'
                : captureOtherDataPreview ? 'other'
                : captureMediaPreview ? 'photos'
                : captureFilesPreview ? 'files'
                : 'overview');
              await window.webContents.executeJavaScript(
                `window.location.hash = '#/preview/${captureTheme}/${previewScreen}'; true;`
              );
              await new Promise((resolve) => setTimeout(resolve, 700));
              const screenshot = await window.webContents.capturePage();
              if (screenshot.isEmpty()) throw new Error('Electron returned an empty renderer screenshot.');
              await writeFile(captureUiPath, screenshot.toPNG());
              console.log('Synthetic React screenshot saved: ' + captureUiPath);
            }
            app.exit(0);
          } catch (error) {
            console.error('UI screenshot capture failed.', error);
            app.exit(1);
          }
        })();
        return;
      }
      app.exit(0);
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
