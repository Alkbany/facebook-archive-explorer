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
const captureConversationPreview = process.argv.includes('--capture-conversation-preview');
const captureOtherDataPreview = process.argv.includes('--capture-other-data-preview');
const captureMediaPreview = process.argv.includes('--capture-media-preview');
const captureFilesPreview = process.argv.includes('--capture-files-preview');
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
          const shell = document.querySelector('.archive-studio-app');
          const home = outlet?.querySelector('[data-screen="overview"]');
          if (bridgeReady && rootReady && stage && outlet && shell && home) {
            const layoutReady = getComputedStyle(shell).display === 'grid'
              && getComputedStyle(stage).display !== 'none'
              && stage.getAttribute('data-active-screen') === 'overview';
            return { ok: layoutReady, reason: layoutReady ? '' : 'The new desktop workspace did not initialize correctly.' };
          }
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        return { ok: false, reason: 'The new renderer or desktopApi preload bridge did not become ready.' };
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
            const previewMode = captureConversationPreview ? 'conversations'
              : captureOtherDataPreview ? 'other'
              : captureMediaPreview ? 'media'
              : captureFilesPreview ? 'files'
              : 'overview';
                        if (previewMode === 'overview') {
              const embeddedHtml = "<section class=\"home-dashboard\" data-screen=\"overview\">\n  <header class=\"screen-heading\"><div><span class=\"eyebrow\">OVERVIEW · SAMPLE DATA</span><h1>Welcome back, My Archive</h1><p>A local preview of your archive dashboard. All figures and names below are illustrative sample data.</p></div></header>\n  <section class=\"archive-journey\" aria-label=\"Archive setup steps\">\n    <div class=\"journey-heading\"><div><span class=\"eyebrow\">YOUR NEXT STEPS</span><h2>From export to searchable library</h2></div><span>Ready to explore</span></div>\n    <div class=\"journey-steps\">\n      <div class=\"journey-step journey-complete\"><span class=\"journey-number\">01</span><div><small>STEP 1 · COMPLETE</small><strong>Archive inspected</strong><p>1,284 files · 94 folders</p></div><span>✓</span></div>\n      <div class=\"journey-step journey-complete\"><span class=\"journey-number\">02</span><div><small>STEP 2 · COMPLETE</small><strong>Build your library</strong><p>936 of 1,284 files processed</p></div><span>Imported</span></div>\n      <button class=\"journey-step journey-action journey-complete\"><span class=\"journey-number\">03</span><div><small>STEP 3 · EXPLORE</small><strong>Search your history</strong><p>Search across imported records</p></div><span>→</span></button>\n    </div>\n  </section>\n  <section class=\"home-overview-grid\">\n    <article class=\"home-library-card\">\n      <div class=\"card-label-row\"><span class=\"eyebrow\">ACTIVE LIBRARY</span><span class=\"local-status\"><i></i> Sample preview</span></div>\n      <div class=\"library-identity\"><span class=\"library-avatar\">MA</span><div><h2>My Archive</h2><p>facebook-export · sample data only</p></div></div>\n      <div class=\"metric-grid\">\n        <div><span>Files discovered</span><strong>1,284</strong></div><div><span>Directories</span><strong>94</strong></div><div><span>Records imported</span><strong>936</strong></div><div><span>Media assets</span><strong>248</strong></div>\n      </div>\n      <div class=\"card-footnote\">Synthetic dashboard content · no personal archive loaded</div>\n    </article>\n    <article class=\"home-import-card\">\n      <div class=\"card-label-row\"><span class=\"eyebrow\">BUILD YOUR LIBRARY</span><span>✦</span></div>\n      <h2>Continue building your library.</h2><p>Local import coverage · illustrative sample data.</p>\n      <div class=\"import-idle\">\n        <div class=\"import-coverage-head\"><strong>936 / 1,284 files processed</strong><span>348 waiting</span></div>\n        <div class=\"progress-track\"><i style=\"width:73%\"></i></div>\n        <small>11 unsupported or failed · 24 empty files</small>\n      </div>\n      <button class=\"button button-primary button-wide\">Import all supported data <span>→</span></button>\n      <div class=\"import-complete-actions\"><p class=\"success-note\">936 sample records indexed locally</p><div><button class=\"button button-secondary button-small\">Open messages</button><button class=\"button button-secondary button-small\">Search archive</button><button class=\"text-action\">Review source files</button></div></div>\n    </article>\n  </section>\n  <section class=\"home-section\">\n    <div class=\"section-heading\"><div><span class=\"eyebrow\">QUICK ACCESS</span><h2>Explore your archive</h2></div><span class=\"muted-note\">Sample data</span></div>\n    <div class=\"quick-access-grid\">\n      <button><span class=\"quick-icon icon-blue\">☷</span><strong>Messages</strong><b>148</b><small>Conversations</small></button>\n      <button><span class=\"quick-icon icon-purple\">▧</span><strong>Media Library</strong><b>248</b><small>Photos, videos and audio</small></button>\n      <button><span class=\"quick-icon icon-green\">♙</span><strong>People</strong><b>214</b><small>Friends and requests</small></button>\n      <button><span class=\"quick-icon icon-orange\">▤</span><strong>Archive Files</strong><b>1,284</b><small>Source inventory</small></button>\n    </div>\n  </section>\n  <div class=\"home-bottom-grid\">\n    <section class=\"home-section section-panel\"><div class=\"section-heading\"><div><span class=\"eyebrow\">SOURCE CONTENT</span><h2>Archive sections</h2></div><span class=\"muted-note\">8 sections</span></div>\n      <div class=\"section-list\"><button><span>Messages</span><strong>216</strong><span class=\"section-bar\"><i style=\"width:100%\"></i></span></button><button><span>Photos and videos</span><strong>185</strong><span class=\"section-bar\"><i style=\"width:86%\"></i></span></button><button><span>Posts</span><strong>84</strong><span class=\"section-bar\"><i style=\"width:39%\"></i></span></button><button><span>Friends</span><strong>12</strong><span class=\"section-bar\"><i style=\"width:16%\"></i></span></button></div>\n    </section>\n    <section class=\"home-section section-panel\"><div class=\"section-heading\"><div><span class=\"eyebrow\">SAVED LIBRARIES</span><h2>Recent backups</h2></div><span class=\"muted-note\">2 saved</span></div>\n      <div class=\"backup-list\"><div class=\"backup-row\"><span class=\"backup-icon\">▰</span><div><strong>My Archive</strong><small>December export · 936 records</small></div><button class=\"button button-small\">Current</button></div><div class=\"backup-row\"><span class=\"backup-icon\">▰</span><div><strong>Previous export</strong><small>November export · 812 records</small></div><button class=\"button button-small\">Open</button></div></div>\n    </section>\n  </div>\n</section>";
              const fixtureBase64 = Buffer.from(embeddedHtml, 'utf8').toString('base64');
              const previewReady = await window.webContents.executeJavaScript(`
                (() => {
                  try {
                    const stage = document.querySelector('#screen-content');
                    const outlet = stage?.querySelector('.screen-outlet');
                    const shell = document.querySelector('.archive-studio-app');
                    if (!stage || !outlet || !shell) return false;
                    const panel = document.createElement('div');
                    panel.className = 'capture-panel';
                    const fixtureHtml = new TextDecoder().decode(
                      Uint8Array.from(atob('${fixtureBase64}'), (character) => character.charCodeAt(0))
                    );
                    panel.innerHTML = fixtureHtml;
                    outlet.replaceChildren(panel);
                    stage.className = 'content-stage screen-overview';
                    stage.setAttribute('data-active-screen', 'overview');
                    shell.setAttribute('data-active-screen', 'overview');
                    const breadcrumb = document.querySelector('.topbar-context strong');
                    if (breadcrumb) breadcrumb.textContent = 'Overview';
                    document.querySelectorAll('.nav-item').forEach((item) => {
                      const active = (item.textContent ?? '').includes('Overview');
                      item.classList.toggle('active', active);
                      if (active) item.setAttribute('aria-current', 'page');
                      else item.removeAttribute('aria-current');
                    });
                    return true;
                  } catch (error) {
                    return { ok: false, error: String(error), stack: error instanceof Error ? error.stack : '' };
                  }
                })()
              `);
              if (previewReady !== true) throw new Error('overview preview could not be mounted: ' + JSON.stringify(previewReady));
            } else if (previewMode === 'conversations') {
              const embeddedHtml = "<section class=\"messages-workspace\" data-screen=\"messages\">\n  <aside class=\"messages-inbox\">\n    <div class=\"inbox-heading\"><div><span class=\"eyebrow\">YOUR ARCHIVE</span><h1>Messages</h1><p>3 sample conversations</p></div><span class=\"inbox-count\">3</span></div>\n    <label class=\"search-field\">⌕ <input placeholder=\"Search conversations\" aria-label=\"Search conversations\"/><button>↵</button></label>\n    <div class=\"inbox-label\"><span>ALL MESSAGES</span><span>3 loaded</span></div>\n    <div class=\"conversation-list\">\n      <button class=\"conversation-row selected\"><span class=\"avatar\">MH</span><span class=\"conversation-copy\"><strong>Mona Hassan</strong><small>Did you get the documents?</small><em>148 messages</em></span><span class=\"conversation-kind\">Chat</span></button>\n      <button class=\"conversation-row\"><span class=\"avatar\">FG</span><span class=\"conversation-copy\"><strong>Family group</strong><small>Sunday lunch plans</small><em>326 messages</em></span><span class=\"conversation-kind\">Group</span></button>\n      <button class=\"conversation-row\"><span class=\"avatar\">WC</span><span class=\"conversation-copy\"><strong>Work colleagues</strong><small>Project notes</small><em>82 messages</em></span><span class=\"conversation-kind\">Group</span></button>\n    </div>\n  </aside>\n  <section class=\"message-thread\">\n    <header class=\"thread-heading\"><div class=\"thread-person\"><span class=\"avatar avatar-large\">MH</span><div><strong>Mona Hassan</strong><small>2 participants · 148 messages</small></div></div><span class=\"readonly-label\">ARCHIVED · READ ONLY</span></header>\n    <div class=\"thread-search\"><label class=\"search-field\">⌕ <input placeholder=\"Find in this conversation\" aria-label=\"Search within this conversation\"/><button>Find</button></label></div>\n    <div class=\"thread-search-summary\">Showing 1–50 of 148 messages</div>\n    <div class=\"message-timeline\">\n      <div class=\"message-day-divider\"><span>Sunday, December 6, 2026</span></div>\n      <article class=\"message-record\"><span class=\"avatar\">MH</span><div class=\"message-bubble\"><div class=\"message-byline\"><strong>Mona Hassan</strong><time>10:24 AM</time></div><p>Did you get the documents I sent yesterday? I added the notes to the shared folder.</p></div></article>\n      <article class=\"message-record\"><span class=\"avatar\">A</span><div class=\"message-bubble\"><div class=\"message-byline\"><strong>You</strong><time>10:28 AM</time></div><p>Yes, everything is clear now. I’ll review the last section and get back to you.</p></div></article>\n      <article class=\"message-record\"><span class=\"avatar\">MH</span><div class=\"message-bubble\"><div class=\"message-byline\"><strong>Mona Hassan</strong><time>10:31 AM</time></div><p>Perfect. I also attached the reference image here.</p><div class=\"message-attachments\"><button>▧ Image</button></div></div></article>\n      <div class=\"message-day-divider\"><span>Saturday, December 5, 2026</span></div>\n      <article class=\"message-record\"><span class=\"avatar\">A</span><div class=\"message-bubble\"><div class=\"message-byline\"><strong>You</strong><time>8:42 PM</time></div><p>I found the earlier notes in the exported conversation and added them to the review document.</p></div></article>\n    </div>\n    <footer class=\"thread-pagination\"><span>Archived messages are read-only</span><div><button disabled aria-label=\"First message page\">First</button><button disabled>Previous</button><span>Page 1 of 3</span><button>Next</button><button>Last</button></div></footer>\n  </section>\n  <aside class=\"message-inspector\"><div class=\"inspector-heading\"><span class=\"eyebrow\">DETAILS</span><strong>Conversation</strong></div>\n    <div class=\"profile-card\"><span class=\"avatar avatar-large\">MH</span><h2>Mona Hassan</h2><span>Individual conversation</span></div>\n    <div class=\"inspector-metrics\"><div><strong>148</strong><span>Messages</span></div><div><strong>2</strong><span>People</span></div></div>\n    <div class=\"inspector-section\"><div class=\"inspector-section-title\"><strong>Participants</strong><span>2</span></div><div class=\"participant-row\"><span class=\"avatar\">MH</span><strong>Mona Hassan</strong></div><div class=\"participant-row\"><span class=\"avatar\">A</span><strong>You</strong></div></div>\n    <div class=\"inspector-section\"><div class=\"inspector-section-title\"><strong>Shared in this conversation</strong><span>3</span></div><div class=\"shared-media\"><button>▧</button><button>▶</button><button>♫</button></div></div>\n    <div class=\"source-path\"><span>ARCHIVE SOURCE</span><p>messages/inbox/mona_hassan/message_1.html</p></div>\n  </aside>\n</section>";
              const fixtureBase64 = Buffer.from(embeddedHtml, 'utf8').toString('base64');
              const previewReady = await window.webContents.executeJavaScript(`
                (() => {
                  try {
                    const stage = document.querySelector('#screen-content');
                  const outlet = stage?.querySelector('.screen-outlet');
                  const shell = document.querySelector('.archive-studio-app');
                  if (!stage || !outlet || !shell) return false;
                  const panel = document.createElement('div');
                  panel.className = 'capture-panel';
                  const fixtureHtml = new TextDecoder().decode(
                    Uint8Array.from(atob('${fixtureBase64}'), (character) => character.charCodeAt(0))
                  );
                  panel.innerHTML = fixtureHtml;
                  outlet.replaceChildren(panel);
                  stage.className = 'content-stage screen-conversations';
                  stage.setAttribute('data-active-screen', 'conversations');
                  shell.setAttribute('data-active-screen', 'conversations');
                  const breadcrumb = document.querySelector('.topbar-context strong');
                  if (breadcrumb) breadcrumb.textContent = 'Messages';
                  document.querySelectorAll('.nav-item').forEach((item) => {
                    const active = (item.textContent ?? '').includes('Messages');
                    item.classList.toggle('active', active);
                    if (active) item.setAttribute('aria-current', 'page');
                    else item.removeAttribute('aria-current');
                  });
                  return true;
                  } catch (error) {
                    return { ok: false, error: String(error), stack: error instanceof Error ? error.stack : '' };
                  }
                
                })()
              `);
              if (previewReady !== true) throw new Error('conversations preview could not be mounted: ' + JSON.stringify(previewReady));
            } else             if (previewMode === 'other') {
              const embeddedHtml = "<section class=\"records-screen\" data-screen=\"other\">\n  <header class=\"screen-heading\"><div><span class=\"eyebrow\">PRESERVED SOURCE DATA · SAMPLE DATA</span><h1>Other Data</h1><p>Unclassified archive records shown with their original section and source.</p></div></header>\n  <div class=\"fallback-browser\"><aside class=\"fallback-sections\"><button class=\"active\"><span>Profile Information</span><small>12</small></button><button><span>Security and Login</span><small>7</small></button><button><span>Search History</span><small>5</small></button></aside>\n    <div class=\"fallback-content\"><div class=\"fallback-toolbar\"><label class=\"search-field\">⌕ <input placeholder=\"Search preserved records\"/><button>Apply</button></label><span>24 records</span></div>\n      <article class=\"fallback-record\"><div><span>JSON ITEM</span><time>Dec 02, 2026</time></div><h3>Profile details</h3><p>Account information preserved from the downloaded export.</p><small>personal_information/profile_information.json · item 1</small><details><summary>View preserved source payload</summary><pre>Sample profile payload</pre></details></article>\n      <article class=\"fallback-record\"><div><span>HTML ITEM</span><time>Nov 27, 2026</time></div><h3>Account activity settings</h3><p>Settings and preferences from the archive.</p><small>security_and_login/settings.html · item 2</small></article>\n      <article class=\"fallback-record\"><div><span>TEXT ITEM</span><time>Nov 20, 2026</time></div><h3>Search history</h3><p>Three preserved search entries.</p><small>search_history/your_searches.json · item 3</small></article>\n    </div>\n  </div>\n</section>";
              const fixtureBase64 = Buffer.from(embeddedHtml, 'utf8').toString('base64');
              const previewReady = await window.webContents.executeJavaScript(`
                (() => {
                  try {
                    const stage = document.querySelector('#screen-content');
                  const outlet = stage?.querySelector('.screen-outlet');
                  const shell = document.querySelector('.archive-studio-app');
                  if (!stage || !outlet || !shell) return false;
                  const panel = document.createElement('div');
                  panel.className = 'capture-panel';
                  const fixtureHtml = new TextDecoder().decode(
                    Uint8Array.from(atob('${fixtureBase64}'), (character) => character.charCodeAt(0))
                  );
                  panel.innerHTML = fixtureHtml;
                  outlet.replaceChildren(panel);
                  stage.className = 'content-stage screen-other';
                  stage.setAttribute('data-active-screen', 'other');
                  shell.setAttribute('data-active-screen', 'other');
                  const breadcrumb = document.querySelector('.topbar-context strong');
                  if (breadcrumb) breadcrumb.textContent = 'Other Data';
                  document.querySelectorAll('.nav-item').forEach((item) => {
                    const active = (item.textContent ?? '').includes('Other Data');
                    item.classList.toggle('active', active);
                    if (active) item.setAttribute('aria-current', 'page');
                    else item.removeAttribute('aria-current');
                  });
                  return true;
                  } catch (error) {
                    return { ok: false, error: String(error), stack: error instanceof Error ? error.stack : '' };
                  }
                
                })()
              `);
              if (previewReady !== true) throw new Error('other preview could not be mounted: ' + JSON.stringify(previewReady));
            } else             if (previewMode === 'media') {
              const embeddedHtml = "<section class=\"media-workspace\">\n  <aside class=\"media-sidebar\"><div class=\"media-brand\"><span>▧</span><div><strong>Media Library</strong><small>Sample collection</small></div></div>\n    <button class=\"media-nav-item active\">▦ All media <span>248</span></button><button class=\"media-nav-item\">▧ Photos <span>164</span></button><button class=\"media-nav-item\">▶ Videos <span>32</span></button><button class=\"media-nav-item\">♫ Audio <span>28</span></button><button class=\"media-nav-item\">✦ Stickers <span>24</span></button>\n    <div class=\"media-sidebar-divider\"></div><div class=\"media-album-heading\"><span>ALBUMS</span><button>View all</button></div>\n    <button class=\"media-album-link\"><span class=\"album-cover-empty\">▧</span><span><strong>Camera Roll</strong><small>74 photos</small></span></button>\n    <button class=\"media-album-link\"><span class=\"album-cover-empty\">▧</span><span><strong>Shared with friends</strong><small>32 photos</small></span></button>\n    <div class=\"media-library-foot\"><span>LOCAL LIBRARY</span><strong>248 items</strong></div>\n  </aside>\n  <div class=\"media-main\"><header class=\"media-toolbar\"><div><span class=\"eyebrow\">LIBRARY / VISUAL COLLECTION</span><h1>All media</h1><p>Sample images, video, stickers and audio from an export.</p></div><label class=\"media-search\">⌕ <input placeholder=\"Search your library\"/></label></header>\n    <div class=\"media-filter-row\"><div class=\"filter-pills\"><button class=\"active\">All media</button><button>Photos</button><button>Videos</button><button>Audio</button><button>Stickers</button></div><span>248 items</span></div>\n    <div class=\"media-grid\">\n      <figure class=\"media-tile\"><button class=\"media-image\"><img src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='480'%3E%3Crect width='640' height='480' fill='%237ea4c3'/%3E%3Cpath d='M0 350 150 190 260 310 405 130 640 325V480H0Z' fill='%233f5e6a'/%3E%3C/svg%3E\" alt=\"Sample landscape\"/></button><figcaption><strong>coastline_sunset.jpg</strong><small>Photos · Oct 12, 2025</small></figcaption></figure>\n      <figure class=\"media-tile\"><button class=\"media-image\"><img src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='480'%3E%3Crect width='640' height='480' fill='%23606a73'/%3E%3Ccircle cx='320' cy='230' r='160' fill='%23c7ad86'/%3E%3Crect x='100' y='170' width='440' height='160' rx='18' fill='%23313b47'/%3E%3Ccircle cx='320' cy='250' r='65' fill='%239aaab8'/%3E%3C/svg%3E\" alt=\"Sample camera\"/></button><figcaption><strong>IMG_2025_0412.jpg</strong><small>Photos · Apr 12, 2025</small></figcaption></figure>\n      <figure class=\"media-tile\"><button class=\"media-file-tile media-file-video\">▶ VIDEO</button><figcaption><strong>birthday_clip.mp4</strong><small>Videos · Mar 03, 2025</small></figcaption></figure>\n      <figure class=\"media-tile\"><button class=\"media-file-tile media-file-audio\">♫ AUDIO</button><figcaption><strong>voice_message.mp3</strong><small>Audio · Feb 18, 2025</small></figcaption></figure>\n      <figure class=\"media-tile\"><button class=\"media-image\"><img src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='480'%3E%3Crect width='640' height='480' fill='%237e7870'/%3E%3Ccircle cx='320' cy='230' r='128' fill='%23d7b886'/%3E%3Cpath d='M200 300Q320 390 440 300' stroke='%233d4646' stroke-width='26' fill='none'/%3E%3C/svg%3E\" alt=\"Sample sticker\"/></button><figcaption><strong>smile_sticker.png</strong><small>Stickers · Jan 14, 2025</small></figcaption></figure>\n    </div>\n  </div>\n  <aside class=\"media-inspector\"><div class=\"media-inspector-label\">LIBRARY DETAILS</div><div class=\"media-library-summary\"><strong>248</strong><span>media assets</span></div>\n    <div class=\"media-inspector-section\"><span>COLLECTIONS</span><strong>12 albums</strong><button>Browse albums</button></div>\n    <div class=\"media-inspector-section\"><span>FILE TYPES</span><strong>Images · Video · Audio</strong></div>\n    <div class=\"media-inspector-note\">Sample data only. Original archive media remains read-only.</div>\n  </aside>\n</section>";
              const fixtureBase64 = Buffer.from(embeddedHtml, 'utf8').toString('base64');
              const previewReady = await window.webContents.executeJavaScript(`
                (() => {
                  try {
                    const stage = document.querySelector('#screen-content');
                  const outlet = stage?.querySelector('.screen-outlet');
                  const shell = document.querySelector('.archive-studio-app');
                  if (!stage || !outlet || !shell) return false;
                  const panel = document.createElement('div');
                  panel.className = 'capture-panel';
                  const fixtureHtml = new TextDecoder().decode(
                    Uint8Array.from(atob('${fixtureBase64}'), (character) => character.charCodeAt(0))
                  );
                  panel.innerHTML = fixtureHtml;
                  outlet.replaceChildren(panel);
                  stage.className = 'content-stage screen-photos';
                  stage.setAttribute('data-active-screen', 'photos');
                  shell.setAttribute('data-active-screen', 'photos');
                  const breadcrumb = document.querySelector('.topbar-context strong');
                  if (breadcrumb) breadcrumb.textContent = 'Media Library';
                  document.querySelectorAll('.nav-item').forEach((item) => {
                    const active = (item.textContent ?? '').includes('Media Library');
                    item.classList.toggle('active', active);
                    if (active) item.setAttribute('aria-current', 'page');
                    else item.removeAttribute('aria-current');
                  });
                  return true;
                  } catch (error) {
                    return { ok: false, error: String(error), stack: error instanceof Error ? error.stack : '' };
                  }
                
                })()
              `);
              if (previewReady !== true) throw new Error('media preview could not be mounted: ' + JSON.stringify(previewReady));
            } else             if (previewMode === 'files') {
              const embeddedHtml = "<section class=\"files-workspace\">\n  <header class=\"files-header\"><div><span class=\"eyebrow\">SOURCE EXPLORER · SAMPLE DATA</span><h1>Archive Files</h1><p>Browse the original backup structure. Files are read-only.</p></div><div class=\"files-header-actions\"><button class=\"button button-secondary\">Show inspector</button><button class=\"button button-primary\">Refresh</button></div></header>\n  <div class=\"file-location\">▰ <span>facebook-Alkbany1</span><span>›</span><strong>All files</strong><small>1,284 files</small></div>\n  <div class=\"file-workbench has-inspector\">\n    <aside class=\"file-section-tree\"><span class=\"tree-heading\">LOCATIONS</span><button class=\"active\">▰ All files <small>1,284</small></button><span class=\"tree-heading tree-heading-spaced\">ARCHIVE SECTIONS</span>\n      <button><span class=\"tree-dot\"></span>Messages <small>216</small></button><button><span class=\"tree-dot\"></span>Photos and videos <small>185</small></button><button><span class=\"tree-dot\"></span>Posts <small>24</small></button><button><span class=\"tree-dot\"></span>Friends <small>5</small></button><button><span class=\"tree-dot\"></span>Groups <small>16</small></button>\n    </aside>\n    <section class=\"file-list-pane\"><div class=\"file-list-tools\"><label class=\"search-field\">⌕ <input placeholder=\"Search files and folders\"/></label><select><option>All statuses</option></select></div>\n      <div class=\"file-table-head\"><span>Name</span><span>Type</span><span>Size</span><span>Status</span><span>Records</span></div>\n      <div class=\"file-rows\">\n        <button class=\"file-row selected\"><span class=\"file-title-cell\"><span class=\"file-type-mark\">HTM</span><span><strong>message_1.html</strong><small>messages/inbox/mona_hassan/message_1.html</small></span></span><span>HTML</span><span>42 KB</span><span><i class=\"status-chip status-completed\">Completed</i></span><span>148</span></button>\n        <button class=\"file-row\"><span class=\"file-title-cell\"><span class=\"file-type-mark mark-json\">JSN</span><span><strong>profile_information.json</strong><small>personal_information/profile_information.json</small></span></span><span>JSON</span><span>8 KB</span><span><i class=\"status-chip status-completed\">Completed</i></span><span>1</span></button>\n        <button class=\"file-row\"><span class=\"file-title-cell\"><span class=\"file-type-mark mark-image\">JPG</span><span><strong>coastline_sunset.jpg</strong><small>your_photos/album_1/coastline_sunset.jpg</small></span></span><span>JPG</span><span>2.4 MB</span><span><i class=\"status-chip status-processing\">Not processed</i></span><span>—</span></button>\n        <button class=\"file-row\"><span class=\"file-title-cell\"><span class=\"file-type-mark\">HTM</span><span><strong>posts_2024.html</strong><small>posts/your_posts_1.html</small></span></span><span>HTML</span><span>166 KB</span><span><i class=\"status-chip status-completed\">Completed</i></span><span>32</span></button>\n      </div>\n    </section>\n    <aside class=\"file-inspector\"><div class=\"inspector-heading\"><span class=\"eyebrow\">FILE INSPECTOR</span><span class=\"readonly-label\">READ ONLY</span></div><div class=\"inspector-file-type\">HTML</div><h2>message_1.html</h2><p class=\"source-path-text\">messages/inbox/mona_hassan/message_1.html</p>\n      <dl class=\"file-metadata\"><div><dt>Section</dt><dd>Messages</dd></div><div><dt>Format</dt><dd>HTML</dd></div><div><dt>Size</dt><dd>42 KB</dd></div><div><dt>Status</dt><dd>Completed</dd></div><div><dt>Records</dt><dd>148</dd></div></dl><p class=\"inspector-note\">Sample data only. Original files are not modified.</p>\n    </aside>\n  </div>\n</section>";
              const fixtureBase64 = Buffer.from(embeddedHtml, 'utf8').toString('base64');
              const previewReady = await window.webContents.executeJavaScript(`
                (() => {
                  try {
                    const stage = document.querySelector('#screen-content');
                  const outlet = stage?.querySelector('.screen-outlet');
                  const shell = document.querySelector('.archive-studio-app');
                  if (!stage || !outlet || !shell) return false;
                  const panel = document.createElement('div');
                  panel.className = 'capture-panel';
                  const fixtureHtml = new TextDecoder().decode(
                    Uint8Array.from(atob('${fixtureBase64}'), (character) => character.charCodeAt(0))
                  );
                  panel.innerHTML = fixtureHtml;
                  outlet.replaceChildren(panel);
                  stage.className = 'content-stage screen-files';
                  stage.setAttribute('data-active-screen', 'files');
                  shell.setAttribute('data-active-screen', 'files');
                  const breadcrumb = document.querySelector('.topbar-context strong');
                  if (breadcrumb) breadcrumb.textContent = 'Archive Files';
                  document.querySelectorAll('.nav-item').forEach((item) => {
                    const active = (item.textContent ?? '').includes('Archive Files');
                    item.classList.toggle('active', active);
                    if (active) item.setAttribute('aria-current', 'page');
                    else item.removeAttribute('aria-current');
                  });
                  return true;
                  } catch (error) {
                    return { ok: false, error: String(error), stack: error instanceof Error ? error.stack : '' };
                  }
                
                })()
              `);
              if (previewReady !== true) throw new Error('files preview could not be mounted: ' + JSON.stringify(previewReady));
            }
            await new Promise((resolve) => setTimeout(resolve, 700));
            const screenshot = await window.webContents.capturePage();
            if (screenshot.isEmpty()) throw new Error('Electron returned an empty UI screenshot.');
            await writeFile(captureUiPath, screenshot.toPNG());
            console.log('UI screenshot saved: ' + captureUiPath);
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
