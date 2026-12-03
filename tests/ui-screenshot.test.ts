import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('current renderer screenshot capture', () => {
  const theme = readFileSync(join(process.cwd(), 'src/renderer/src/theme.css'), 'utf8');
  const rendererEntry = readFileSync(join(process.cwd(), 'src/renderer/src/main.tsx'), 'utf8');

  it('loads the local dark desktop theme after the base workspace styles', () => {
    expect(rendererEntry.replace(/\r\n/gu, '\n')).toContain("import './styles.css';\nimport './theme.css';");
    expect(theme).toContain('color-scheme: dark');
    expect(theme).toContain('.conversation-list-item.selected');
    expect(theme).toContain('.media-gallery-item');    expect(theme).toContain('.nav-item[aria-current="page"]');
        expect(theme).toContain('.message-card');
        expect(theme).toContain('.fallback-record-card');
        expect(theme).toContain('#other-activity-workspace .media-gallery-item');
        expect(theme).toContain('.assistant-answer-block');
    expect(theme).toContain('.message-card .message-body');
    expect(theme).toContain('body { min-width: 900px; }');
    expect(theme).toContain('overflow-x: hidden');
    expect(theme).toContain(':focus-visible');
    expect(theme).toContain('prefers-reduced-motion: reduce');
    expect(theme).not.toMatch(/@import\s+url|https?:\/\//u);
  });

  const app = readFileSync(join(process.cwd(), 'src/renderer/src/App.tsx'), 'utf8');

  it('connects the persistent topbar search and AI shortcut to existing archive workspaces', () => {
    expect(app).toContain('className="topbar-global-search"');
    expect(app).toContain('function submitTopbarSearch()');
    expect(app).toContain("runArchiveSearch(1, { query, mode: 'exact', section: 'all' })");
    expect(app).toContain("navigateToSection('search', 'archive-assistant-panel')");
    expect(app).toContain('disabled={!inspection || isSearching || isAnyImporting}');
  });

  const main = readFileSync(join(process.cwd(), 'src/main/index.ts'), 'utf8');
  const workflow = readFileSync(join(process.cwd(), '.github/workflows/ci.yml'), 'utf8');

  it('captures only after the real preload bridge and React renderer have mounted', () => {
    expect(main).toContain("argument.startsWith('--capture-ui=')");
    expect(main).toContain('const rendererCheckMode = smokeTestMode || Boolean(captureUiPath);');
    expect(main).toContain("typeof window.desktopApi.onImportProgress === 'function'");
    expect(main).toContain("document.querySelector('#root')?.childElementCount > 0");
    expect(main).toContain('await window.webContents.capturePage()');
    expect(main).toContain('await writeFile(captureUiPath, screenshot.toPNG())');
  });

  it('clearly labels illustrative conversation content as sample data', () => {
    expect(main).toContain('--capture-conversation-preview');
    expect(main).toContain('--capture-other-data-preview');
    expect(main).toContain('UI VISUAL PREVIEW · SAMPLE DATA');
    expect(main).toContain('No personal archive data is loaded.');
    expect(main).toContain('fallback-records-panel');
    expect(main).toContain('fallback-record-body');
  });

  it('waits for the anchored message to render before scrolling to it', () => {
    const renderer = readFileSync(join(process.cwd(), 'src/renderer/src/App.tsx'), 'utf8');
    expect(renderer).toContain('const [pendingMessageAnchorId, setPendingMessageAnchorId]');
    expect(renderer).toContain('if (pendingMessageAnchorId === null) return;');
    expect(renderer).toContain("if (activeNavigation !== 'conversations')");
    expect(renderer).toContain('const anchorId = `message-record-\u0024{pendingMessageAnchorId}`;');
    expect(renderer).toContain('setPendingMessageAnchorId(recordId);');
    expect(renderer).toContain('if (anchorRecordId !== undefined) setPendingMessageAnchorId(null);');
  });

  it('returns to the existing search page without clearing its state', () => {
    const renderer = readFileSync(join(process.cwd(), 'src/renderer/src/App.tsx'), 'utf8');
    for (const state of [
      'const [searchQuery, setSearchQuery]',
      'const [searchSection, setSearchSection]',
      'const [searchResults, setSearchResults]',
      'const [searchPage, setSearchPage]',
      'const [searchMode, setSearchMode]',
      'const [searchThreshold, setSearchThreshold]',
      'const [searchDateFrom, setSearchDateFrom]',
      'const [searchDateTo, setSearchDateTo]',
      'const [searchedQuery, setSearchedQuery]',
      'const [searchedSection, setSearchedSection]',
      'const [searchedMode, setSearchedMode]',
      'const [searchedThreshold, setSearchedThreshold]',
      'const [searchedDateFrom, setSearchedDateFrom]',
      'const [searchedDateTo, setSearchedDateTo]'
    ]) {
      expect(renderer).toContain(state);
    }

    expect(renderer).toContain('function returnToSearchResults()');
    expect(renderer).toContain("navigateToSection('search', 'unified-search-panel')");
    expect(renderer).toContain('onClick={returnToSearchResults}');
    expect(renderer.match(/Back to search results/g)).toHaveLength(2);

    const openMessageStart = renderer.indexOf('async function openArchiveMessage');
    const openMessageEnd = renderer.indexOf('async function openArchiveSearchResult', openMessageStart);
    const openMessage = renderer.slice(openMessageStart, openMessageEnd);
    expect(openMessage).toContain('setOpenedFromSearch(true)');
    expect(openMessage).toContain('setPendingMessageAnchorId(recordId)');
    expect(openMessage).toContain("loadConversation(sourceFileId, 1, '', recordId)");
    expect(openMessage).not.toMatch(/set(?:Search|Searched)(?:Query|Section|Results|Page|Mode|Threshold|DateFrom|DateTo)/u);

    const openResultStart = renderer.indexOf('async function openArchiveSearchResult');
    const openResultEnd = renderer.indexOf('function returnToSearchResults', openResultStart);
    const openResult = renderer.slice(openResultStart, openResultEnd);
    expect(openResult).toContain('setOpenedFromSearch(true)');
    expect(openResult).toContain("loadArchiveFiles('all', 'all', result.sourcePath, 1)");
    expect(openResult).toContain('navigateToSection(\'files\', \'archive-files-workspace\')');

    const assistantStart = renderer.indexOf('async function openAssistantSource');
    const assistantEnd = renderer.indexOf('async function exportArchiveSearch', assistantStart);
    const openAssistant = renderer.slice(assistantStart, assistantEnd);
    expect(openAssistant).toContain('setOpenedFromSearch(true)');
    expect(openAssistant).toContain("loadArchiveFiles('all', 'all', source.sourcePath, 1)");
  });

  it('publishes both screenshot files as a separate short-lived CI artifact', () => {
    expect(workflow).toContain('overview-current.png');
    expect(workflow).toContain('conversations-layout-preview.png');
    expect(workflow).toContain('other-data-layout-preview.png');
    expect(workflow).toContain('name: facebook-archive-explorer-current-ui');
    expect(workflow).toContain('retention-days: 7');
  });
});
