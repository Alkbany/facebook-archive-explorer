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
    backgroundColor: '#f2f5fa',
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
    if (!rendererCheckMode) return;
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
            const existingInspectionPanel = workspace.querySelector('#backup-inventory-panel');
            const probe = existingInspectionPanel ?? document.createElement('section');
            const createdProbe = existingInspectionPanel === null;
            if (createdProbe) {
              probe.id = 'backup-inventory-panel';
              probe.className = 'inspection-panel';
              probe.innerHTML = '<div class="inspection-heading"></div><div class="inventory-stats"></div><div class="import-all-action"></div>';
            }

            workspace.setAttribute('data-active-navigation', 'overview');
            workspace.setAttribute('data-has-inspection', 'true');
            if (createdProbe) workspace.appendChild(probe);

            const inspectionPanelVisible = getComputedStyle(probe).display !== 'none';
            const headingElement = probe.querySelector('.inspection-heading');
            const inventoryStatsElement = probe.querySelector('.inventory-stats');
            const importActionElement = probe.querySelector('.import-all-action');
            const headingLayout = headingElement ? getComputedStyle(headingElement).display : 'missing';
            const inventoryStatsLayout = inventoryStatsElement ? getComputedStyle(inventoryStatsElement).display : 'missing';
            const importActionLayout = importActionElement ? getComputedStyle(importActionElement).display : 'missing';
            if (createdProbe) probe.remove();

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
      if (captureUiPath) {
        void (async () => {
          try {
            if (captureConversationPreview) {
              const previewReady = await window.webContents.executeJavaScript(`
                (() => {
                  const workspace = document.querySelector('#workspace-content');
                  const outlet = workspace?.querySelector('.workspace-outlet');
                  if (!workspace || !outlet) return false;
                  const panel = document.createElement('section');
                  panel.className = 'conversation-workspace';
                  panel.id = 'ui-screenshot-preview-panel';
                  panel.innerHTML = \`
                      <div class="conversation-browser">
                        <aside class="conversation-list-panel">
                          <header class="conversation-list-heading">
                            <div>
                              <p class="eyebrow">UI VISUAL PREVIEW · SAMPLE DATA</p>
                              <h3>Messages</h3>
                              <p>Illustrative content only · No personal archive is loaded</p>
                            </div>
                            <span>3 conversations</span>
                          </header>
                          <div class="conversation-list-search">
                            <label class="conversation-search"><span>⌕</span><input aria-label="Find a conversation" placeholder="Find a person or conversation…" /></label>
                            <button class="secondary-button">Find</button>
                          </div>
                          <div class="conversation-list">
                            <button class="conversation-list-item selected">
                              <span class="conversation-avatar">M</span>
                              <span class="conversation-list-copy">
                                <strong>Mona Hassan</strong>
                                <span class="conversation-list-meta"><span>148 messages</span><span>Individual</span></span>
                              </span>
                            </button>
                            <button class="conversation-list-item">
                              <span class="conversation-avatar">F</span>
                              <span class="conversation-list-copy">
                                <strong>Family group</strong>
                                <span class="conversation-list-meta"><span>326 messages</span><span>Group</span></span>
                              </span>
                            </button>
                            <button class="conversation-list-item">
                              <span class="conversation-avatar">W</span>
                              <span class="conversation-list-copy">
                                <strong>Work colleagues</strong>
                                <span class="conversation-list-meta"><span>82 messages</span><span>Group</span></span>
                              </span>
                            </button>
                          </div>
                          <div class="conversation-list-pagination">
                            <span>Showing 1–3 of 3 conversations</span>
                            <div><button class="secondary-button">Previous</button><button class="secondary-button">Next</button></div>
                          </div>
                        </aside>
                        <div class="conversation-detail-panel">
                          <div class="conversation-detail-heading">
                            <div>
                              <strong>Mona Hassan</strong>
                              <span>148 imported records · Showing 1–4 · Original order preserved</span>
                            </div>
                            <span class="conversation-type-pill">Individual</span>
                          </div>
                          <div class="conversation-message-search">
                            <div class="conversation-message-search-controls">
                              <input aria-label="Search messages" placeholder="Search message text in this conversation…" />
                              <button class="secondary-button">Find</button>
                            </div>
                            <small>Search is limited to the selected conversation.</small>
                          </div>
                          <div class="message-timeline">
                            <article class="message-card message-sender-0">
                              <div class="message-card-meta">
                                <div class="message-sender-identity"><span class="message-sender-avatar">M</span><strong>Mona Hassan</strong></div>
                                <time class="message-time">Today · 10:24 AM</time>
                              </div>
                              <p class="message-body">Did you get the documents I sent yesterday? I added the notes to the shared folder.</p>
                            </article>
                            <article class="message-card message-sender-1">
                              <div class="message-card-meta">
                                <div class="message-sender-identity"><span class="message-sender-avatar">A</span><strong>You</strong></div>
                                <time class="message-time">Today · 10:28 AM</time>
                              </div>
                              <p class="message-body">Yes, everything is clear now. I’ll review the last section and get back to you.</p>
                            </article>
                            <article class="message-card message-sender-0">
                              <div class="message-card-meta">
                                <div class="message-sender-identity"><span class="message-sender-avatar">M</span><strong>Mona Hassan</strong></div>
                                <time class="message-time">Today · 10:31 AM</time>
                              </div>
                              <p class="message-body">Perfect. I also attached the reference image here.</p>
                              <div class="message-attachments"><div class="message-attachment"><div class="media-open-button">▧ Open image</div></div></div>
                              <div class="message-reactions">👍  ❤️  2 reactions</div>
                            </article>
                            <article class="message-card message-sender-1">
                              <div class="message-card-meta">
                                <div class="message-sender-identity"><span class="message-sender-avatar">A</span><strong>You</strong></div>
                                <time class="message-time">Today · 10:34 AM</time>
                              </div>
                              <p class="message-body">Received, thank you.</p>
                            </article>
                          </div>
                          <div class="conversation-pagination">
                            <button class="secondary-button">Previous</button><span>Page 1 of 12</span><button class="secondary-button">Next</button>
                          </div>
                        </div>
                        <aside class="conversation-context-panel">
                          <div class="conversation-context-heading"><span class="context-kicker">CONVERSATION</span><h4>Details</h4></div>
                          <div class="conversation-context-profile">
                            <div class="conversation-context-avatar">M</div>
                            <strong>Mona Hassan</strong>
                            <span>Individual conversation</span>
                          </div>
                          <div class="conversation-context-stats">
                            <div><strong>148</strong><span>Messages</span></div>
                            <div><strong>2</strong><span>People</span></div>
                          </div>
                          <div class="conversation-context-section">
                            <div class="conversation-context-section-heading"><strong>Participants</strong><span>2</span></div>
                            <div class="conversation-participant"><span>M</span><strong>Mona Hassan</strong></div>
                            <div class="conversation-participant"><span>A</span><strong>You</strong></div>
                          </div>
                          <div class="conversation-context-section">
                            <div class="conversation-context-section-heading"><strong>Shared in this page</strong><span>1</span></div>
                            <div class="conversation-context-media">
                              <button class="conversation-context-media-item" aria-label="Sample image attachment">▧</button>
                              <button class="conversation-context-media-item" aria-label="Sample video attachment">▶</button>
                              <button class="conversation-context-media-item" aria-label="Sample audio attachment">♫</button>
                            </div>
                            <button class="context-link-button">Open full media library</button>
                          </div>
                          <div class="conversation-context-source">
                            <span>ARCHIVE SOURCE</span><p>messages/inbox/mona_hassan/message_1.html</p>
                          </div>
                        </aside>
                      </div>
                  \`;
                  outlet.querySelectorAll('.workspace-surface, .saved-backups-panel, .page-footer').forEach((element) => {
                    element.hidden = true;
                    element.setAttribute('aria-hidden', 'true');
                  });
                  outlet.appendChild(panel);
                  workspace.setAttribute('data-active-navigation', 'conversations');
                  workspace.setAttribute('data-has-inspection', 'true');
                  document.querySelectorAll('.workspace-nav .nav-item').forEach((item) => {
                    const active = item.textContent?.includes('Messages') ?? false;
                    item.classList.toggle('nav-item-active', active);
                    if (active) item.setAttribute('aria-current', 'page');
                    else item.removeAttribute('aria-current');
                  });
                  const pageHeading = document.querySelector('.topbar h1');
                  if (pageHeading) pageHeading.textContent = 'Messages';
                  const pageSubtitle = document.querySelector('.topbar .page-subtitle');
                  if (pageSubtitle) pageSubtitle.textContent = 'Browse your conversations, message history and shared media locally.';
                  return true;
                })()
              `);
              if (!previewReady) throw new Error('Conversation preview could not be mounted.');
            } else if (captureOtherDataPreview) {
              const previewReady = await window.webContents.executeJavaScript(`
                (() => {
                  const workspace = document.querySelector('#workspace-content');
                  if (!workspace) return false;
                  const panel = document.createElement('section');
                  panel.className = 'fallback-records-panel';
                  panel.id = 'ui-screenshot-other-data-panel';
                  panel.innerHTML = \`
                    <div class="media-gallery-heading">
                      <div>
                        <p class="eyebrow">UI VISUAL PREVIEW · SAMPLE DATA</p>
                        <h3>Other data</h3>
                        <p>Preserved archive entries grouped by section. The examples below are illustrative only; no personal archive data is loaded.</p>
                      </div>
                      <span>24 records</span>
                    </div>
                    <div class="fallback-section-grid" aria-label="Archive data sections">
                      <button class="fallback-section-tile active"><span>Profile Information</span><strong>12</strong></button>
                      <button class="fallback-section-tile"><span>Security and Login</span><strong>7</strong><small>Sensitive</small></button>
                      <button class="fallback-section-tile"><span>Search History</span><strong>5</strong></button>
                    </div>
                    <div class="fallback-record-controls">
                      <label><span>Archive section</span><select><option>Profile Information (12)</option></select></label>
                      <label class="fallback-query-label"><span>Search within this section</span><input placeholder="Search titles, text, or source paths…" /></label>
                      <div class="fallback-query-actions"><button class="secondary-button">Search</button><button class="text-button">Clear</button></div>
                    </div>
                    <div class="fallback-record-list">
                      <article class="fallback-record-card">
                        <div class="fallback-record-heading"><strong>Profile summary</strong><span>HTML · standard</span></div>
                        <details class="fallback-record-body">
                          <summary>Basic profile information and account details…</summary>
                          <p>Example profile description and exported account information are kept together in this record. Long text expands only when requested.</p>
                        </details>
                        <details class="fallback-record-payload">
                          <summary>Inspect original HTML item data</summary>
                          <pre>{
  "section": "profile_information",
  "title": "Profile summary",
  "fields": {
    "description": "Example text",
    "export_format": "HTML"
  }
}</pre>
                        </details>
                        <div class="fallback-record-meta"><span>Date not provided</span><span>Source: personal_information/profile.html</span><span>Item 1</span></div>
                      </article>
                      <article class="fallback-record-card">
                        <div class="fallback-record-heading"><strong>Contact information</strong><span>JSON · standard</span></div>
                        <details class="fallback-record-body">
                          <summary>Exported contact details and profile fields…</summary>
                          <p>Another illustrative record. Extracted content and original source payload remain separate and independently expandable.</p>
                        </details>
                        <details class="fallback-record-payload">
                          <summary>Inspect original JSON fields</summary>
                          <pre>{
  "section": "profile_information",
  "record_type": "json_item",
  "source_index": 2
}</pre>
                        </details>
                        <div class="fallback-record-meta"><span>Date not provided</span><span>Source: personal_information/profile.json</span><span>Item 2</span></div>
                      </article>
                    </div>
                    <div class="fallback-record-pagination">
                      <span>Showing 1–2 of 12 records</span>
                      <div><button class="secondary-button">Previous</button><span>Page 1 / 6</span><button class="secondary-button">Next</button></div>
                    </div>
                    <p class="fallback-record-note">Fallback records are preserved for local reference. Their field meanings and relationships are not inferred.</p>
                  \`;
                  outlet.querySelectorAll('.workspace-surface, .saved-backups-panel, .page-footer').forEach((element) => {
                    element.hidden = true;
                    element.setAttribute('aria-hidden', 'true');
                  });
                  outlet.appendChild(panel);
                  workspace.setAttribute('data-active-navigation', 'other');
                  workspace.setAttribute('data-has-inspection', 'true');
                  document.querySelectorAll('.workspace-nav .nav-item').forEach((item) => {
                    const active = item.textContent?.trim() === 'Other data';
                    item.classList.toggle('nav-item-active', active);
                    if (active) item.setAttribute('aria-current', 'page');
                    else item.removeAttribute('aria-current');
                  });
                  const pageHeading = document.querySelector('.topbar h1');
                  if (pageHeading) pageHeading.textContent = 'Other data';
                  const pageSubtitle = document.querySelector('.topbar .page-subtitle');
                  if (pageSubtitle) pageSubtitle.textContent = 'Browse preserved archive records by section.';
                  return true;
                })()
              `);
              if (!previewReady) throw new Error('Other data preview could not be mounted.');
            } else if (captureMediaPreview) {
              const previewReady = await window.webContents.executeJavaScript(`
                (() => {
                  const workspace = document.querySelector('#workspace-content');
                  if (!workspace) return false;
                  const panel = document.createElement('section');
                  panel.className = 'media-gallery-panel';
                  panel.id = 'ui-screenshot-media-panel';
                  panel.innerHTML = \`
                    <div class="media-gallery-heading">
                      <div>
                        <p class="eyebrow">UI VISUAL PREVIEW · SAMPLE DATA</p>
                        <h3>Media library</h3>
                        <p>One library for photos, stickers, video and audio from across the backup, including message attachments.</p>
                      </div>
                      <span>248 sample files</span>
                    </div>
                    <div class="media-gallery-toolbar">
                      <div class="media-gallery-filters">
                        <button class="active">All media <strong>248</strong></button>
                        <button >Photos <strong>164</strong></button>
                        <button >Videos <strong>32</strong></button>
                        <button>Audio <strong>28</strong></button>
                        <button>Stickers <strong>24</strong></button>
                      </div>
                      <label class="media-gallery-search"><span>⌕</span><input aria-label="Search media" placeholder="Search file names, conversations or dates…" /></label>
                    </div>
                    <div class="media-gallery-list media-gallery-grid">
                      <article class="media-gallery-item">
                        <div class="media-gallery-thumbnail media-thumbnail-sample media-thumb-coast"><span aria-hidden="true"></span></div>
                        <div class="media-gallery-copy"><strong>coastline_sunset.jpg</strong><span>Photo · Conversation with Mona</span><small>May 10, 2025</small></div>
                        <button class="media-gallery-open secondary-button">Open</button>
                      </article>
                      <article class="media-gallery-item">
                        <div class="media-gallery-thumbnail media-thumbnail-sample media-thumb-camera"><span aria-hidden="true"></span></div>
                        <div class="media-gallery-copy"><strong>weekend_trip.jpeg</strong><span>Photo · Album · Weekend</span><small>April 22, 2025</small></div>
                        <button class="media-gallery-open secondary-button">Open</button>
                      </article>
                      <article class="media-gallery-item">
                        <div class="media-gallery-file-preview media-thumbnail-sample media-thumb-video"><span aria-hidden="true"></span><small>VIDEO</small></div>
                        <div class="media-gallery-copy"><strong>birthday_clip.mp4</strong><span>Video · Family group</span><small>March 18, 2025</small></div>
                        <button class="media-gallery-open secondary-button">Open</button>
                      </article>
                      <article class="media-gallery-item">
                        <div class="media-gallery-file-preview media-thumbnail-sample media-thumb-audio"><span aria-hidden="true"></span><small>AUDIO</small></div>
                        <div class="media-gallery-copy"><strong>voice_note.m4a</strong><span>Audio · Message attachment</span><small>February 6, 2025</small></div>
                        <button class="media-gallery-open secondary-button">Open</button>
                      </article>
                      <article class="media-gallery-item">
                        <div class="media-gallery-thumbnail media-thumbnail-sample media-thumb-sticker"><span aria-hidden="true"></span></div>
                        <div class="media-gallery-copy"><strong>favorite_sticker.png</strong><span>Sticker · Messages</span><small>January 29, 2025</small></div>
                        <button class="media-gallery-open secondary-button">Open</button>
                      </article>
                      <article class="media-gallery-item">
                        <div class="media-gallery-thumbnail media-thumbnail-sample media-thumb-shared"><span aria-hidden="true"></span></div>
                        <div class="media-gallery-copy"><strong>shared_reference.png</strong><span>Image · Work colleagues</span><small>January 14, 2025</small></div>
                        <button class="media-gallery-open secondary-button">Open</button>
                      </article>
                    </div>
                    <div class="media-gallery-pagination"><span>Showing 1–24 of 248 files</span><div><button class="secondary-button">Previous</button><span>Page 1 of 11</span><button class="secondary-button">Next</button></div></div>
                  \`;
                  outlet.querySelectorAll('.workspace-surface, .saved-backups-panel, .page-footer').forEach((element) => {
                    element.hidden = true;
                    element.setAttribute('aria-hidden', 'true');
                  });
                  outlet.appendChild(panel);
                  workspace.setAttribute('data-active-navigation', 'photos');
                  workspace.setAttribute('data-has-inspection', 'true');
                  document.querySelectorAll('.workspace-nav .nav-item').forEach((item) => {
                    const active = item.textContent?.toLocaleLowerCase().includes('media library') ?? false;
                    item.classList.toggle('nav-item-active', active);
                    if (active) item.setAttribute('aria-current', 'page');
                    else item.removeAttribute('aria-current');
                  });
                  const pageHeading = document.querySelector('.topbar h1');
                  if (pageHeading) pageHeading.textContent = 'Media Library';
                  const pageSubtitle = document.querySelector('.topbar .page-subtitle');
                  if (pageSubtitle) pageSubtitle.textContent = 'Browse photos, videos, audio and stickers across this backup.';
                  return true;
                })()
              `);
              if (!previewReady) throw new Error('Media Library preview could not be mounted.');
            } else if (captureFilesPreview) {
              const previewReady = await window.webContents.executeJavaScript(\`
                (() => {
                  const workspace = document.querySelector('#workspace-content');
                  if (!workspace) return false;
                  const panel = document.createElement('section');
                  panel.className = 'archive-files-panel';
                  panel.id = 'ui-screenshot-files-panel';
                  panel.innerHTML = \\\`
                    <div class="archive-files-heading">
                      <div>
                        <p class="eyebrow">UI VISUAL PREVIEW · SAMPLE DATA</p>
                        <h3>Archive files</h3>
                        <p>Read-only view of the selected backup · Illustrative file inventory</p>
                      </div>
                      <span>1,284 items</span>
                    </div>
                    <div class="archive-files-stats">
                      <div><strong>936</strong><span>Completed</span></div>
                      <div><strong>214</strong><span>Not processed</span></div>
                      <div><strong>74</strong><span>Unsupported</span></div>
                      <div><strong>12</strong><span>Failed</span></div>
                      <div><strong>48</strong><span>Empty</span></div>
                    </div>
                    <div class="archive-files-workbench">
                      <aside class="archive-files-sidebar">
                        <div class="files-sidebar-label">BROWSE</div>
                        <button class="file-section-link active"><span class="file-section-icon">▦</span><span>All files</span><small>1,284</small></button>
                        <div class="files-sidebar-label files-sidebar-label-spaced">ARCHIVE SECTIONS</div>
                        <button class="file-section-link"><span class="file-section-icon">▤</span><span>Messages</span></button>
                        <button class="file-section-link"><span class="file-section-icon">▤</span><span>Photos and videos</span></button>
                        <button class="file-section-link"><span class="file-section-icon">▤</span><span>Posts</span></button>
                        <button class="file-section-link"><span class="file-section-icon">▤</span><span>Friends</span></button>
                        <button class="file-section-link"><span class="file-section-icon">▤</span><span>Groups</span></button>
                        <button class="file-section-link"><span class="file-section-icon">▤</span><span>Security and login</span></button>
                      </aside>
                      <section class="archive-files-main">
                        <div class="archive-files-controls">
                          <input placeholder="Search files and folders…" />
                          <select><option>All statuses</option></select>
                          <button class="secondary-button">Refresh</button>
                        </div>
                        <div class="archive-files-list-header"><span></span><span>NAME</span><span>STATUS</span></div>
                        <div class="archive-files-list">
                          <button class="archive-file-row selected"><span class="archive-file-format archive-file-format-html">HTML</span><span class="archive-file-copy"><strong>message_1.html</strong><span>Messages · Individual conversations</span><small>messages/inbox/mona_hassan/message_1.html</small></span><span class="archive-file-row-meta"><span class="archive-file-status archive-file-status-completed">Completed</span><small>42 KB · 148 records</small></span></button>
                          <button class="archive-file-row"><span class="archive-file-format archive-file-format-json">JSON</span><span class="archive-file-copy"><strong>profile_information.json</strong><span>Personal information</span><small>personal_information/profile_information.json</small></span><span class="archive-file-row-meta"><span class="archive-file-status archive-file-status-completed">Completed</span><small>8 KB · 1 record</small></span></button>
                          <button class="archive-file-row"><span class="archive-file-format archive-file-format-image">JPG</span><span class="archive-file-copy"><strong>coastline_sunset.jpg</strong><span>Photos and videos</span><small>your_photos/album_1/coastline_sunset.jpg</small></span><span class="archive-file-row-meta"><span class="archive-file-status archive-file-status-processing">Not processed</span><small>2.4 MB · Media</small></span></button>
                          <button class="archive-file-row"><span class="archive-file-format archive-file-format-html">HTML</span><span class="archive-file-copy"><strong>posts_2024.html</strong><span>Posts and comments</span><small>posts/your_posts_1.html</small></span><span class="archive-file-row-meta"><span class="archive-file-status archive-file-status-completed">Completed</span><small>166 KB · 32 records</small></span></button>
                          <button class="archive-file-row"><span class="archive-file-format archive-file-format-json">JSON</span><span class="archive-file-copy"><strong>group_posts.json</strong><span>Groups</span><small>groups/your_posts.json</small></span><span class="archive-file-row-meta"><span class="archive-file-status archive-file-status-unsupported">Unsupported</span><small>12 KB · 0 records</small></span></button>
                        </div>
                        <div class="archive-files-pagination"><span>Showing 1–50 of 1,284 files</span><div><button class="secondary-button">Previous</button><span>Page 1 / 26</span><button class="secondary-button">Next</button></div></div>
                      </section>
                      <aside class="archive-files-preview">
                        <div class="files-preview-topline"><span>PREVIEW</span><span>READ ONLY</span></div>
                        <div class="files-preview-format archive-file-format-html">HTML</div>
                        <h4>message_1.html</h4>
                        <p class="files-preview-path">messages/inbox/mona_hassan/message_1.html</p>
                        <div class="files-preview-divider"></div>
                        <dl class="files-preview-metadata">
                          <div><dt>Section</dt><dd>Messages</dd></div>
                          <div><dt>Status</dt><dd>Completed</dd></div>
                          <div><dt>File size</dt><dd>42 KB</dd></div>
                          <div><dt>Records</dt><dd>148</dd></div>
                          <div><dt>Format</dt><dd>HTML</dd></div>
                          <div><dt>Processed</dt><dd>Dec 02, 2026</dd></div>
                        </dl>
                        <p class="files-preview-note">Source metadata only. Original archive files are never modified.</p>
                      </aside>
                    </div>
                  \\\`;
                  outlet.querySelectorAll('.workspace-surface, .saved-backups-panel, .page-footer').forEach((element) => {
                    element.hidden = true;
                    element.setAttribute('aria-hidden', 'true');
                  });
                  outlet.appendChild(panel);
                  workspace.setAttribute('data-active-navigation', 'files');
                  workspace.setAttribute('data-has-inspection', 'true');
                  document.querySelectorAll('.workspace-nav .nav-item').forEach((item) => {
                    const active = item.getAttribute('title') === 'Archive files';
                    item.classList.toggle('nav-item-active', active);
                    if (active) item.setAttribute('aria-current', 'page');
                    else item.removeAttribute('aria-current');
                  });
                  const pageHeading = document.querySelector('.topbar h1');
                  if (pageHeading) pageHeading.textContent = 'Archive files';
                  const pageSubtitle = document.querySelector('.topbar .page-subtitle');
                  if (pageSubtitle) pageSubtitle.textContent = 'Browse the backup as a read-only file system.';
                  return true;
                })()
              \`);
              if (!previewReady) throw new Error('Archive Files preview could not be mounted.');
            }

            await new Promise((resolve) => setTimeout(resolve, 900));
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
