import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('current renderer screenshot capture', () => {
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

    const backStart = renderer.indexOf('{openedFromSearch && <button');
    const backEnd = renderer.indexOf('</button>}', backStart);
    expect(backStart).toBeGreaterThanOrEqual(0);
    expect(backEnd).toBeGreaterThan(backStart);
    const backAction = renderer.slice(backStart, backEnd);
    expect(backAction).toContain('setOpenedFromSearch(false)');
    expect(backAction).toContain("navigateToSection('search', 'unified-search-panel')");
    expect(backAction).not.toMatch(/set(?:Search|Searched)(?:Query|Section|Results|Page|Mode|Threshold|DateFrom|DateTo)/u);

    const openStart = renderer.indexOf('async function openArchiveMessage');
    const openEnd = renderer.indexOf('async function openAssistantSource', openStart);
    const openAction = renderer.slice(openStart, openEnd);
    expect(openAction).toContain('setOpenedFromSearch(true)');
    expect(openAction).toContain('setPendingMessageAnchorId(recordId)');
    expect(openAction).toContain('loadConversation(sourceFileId, 1, \'\', recordId)');
    expect(openAction).not.toMatch(/set(?:Search|Searched)(?:Query|Section|Results|Page|Mode|Threshold|DateFrom|DateTo)/u);
  });

  it('publishes both screenshot files as a separate short-lived CI artifact', () => {
    expect(workflow).toContain('overview-current.png');
    expect(workflow).toContain('conversations-layout-preview.png');
    expect(workflow).toContain('other-data-layout-preview.png');
    expect(workflow).toContain('name: facebook-archive-explorer-current-ui');
    expect(workflow).toContain('retention-days: 7');
  });
});
