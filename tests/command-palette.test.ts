import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

describe('Aurora Glass command palette',()=>{
 const root=process.cwd();
 const shell=readFileSync(join(root,'src/renderer/src/ui/shell/ArchiveShell.tsx'),'utf8');
 const css=readFileSync(join(root,'src/renderer/src/ui/styles/base.css'),'utf8');

 it('searches local indexed records and archive file paths after a short query debounce',()=>{
  expect(shell).toContain("window.desktopApi.searchRecordsForSelectedBackup(query,null,'exact',0.8,null,null,0)");
  expect(shell).toContain("window.desktopApi.listArchiveFilesForSelectedBackup('all','all',query,1)");
  expect(shell).toContain('query.length<2');
  expect(shell).toContain('Promise.allSettled');
  expect(shell).toContain('cancelled=true');
  expect(shell).toContain('recordResult.value.slice(0,24)');
  expect(shell).toContain('fileResult.value.records.slice(0,8)');
 });

 it('groups records into Messages, People, Media and Files and navigates to their source',()=>{
  expect(shell).toContain("result.sectionKey==='messages'?'Messages'");
  expect(shell).toContain("result.sectionKey==='friends'?'People'");
  expect(shell).toContain("result.sectionKey==='photos_and_videos'||result.mediaAssetId!==undefined?'Media':'Files'");
  expect(shell).toContain('model.openArchiveSearchResult(result)');
  expect(shell).toContain("model.loadArchiveFiles('all','all',file.relativePath,1)");
  expect(shell).toContain("navigate(target,{skipLoad:true})");
 });

 it('exposes supported quick actions without adding destructive restore',()=>{
  for(const action of ['Choose backup folder','Import everything','Resume import','Pause import','Export local database backup','Compare backups','Open settings','Show keyboard shortcuts'])expect(shell).toContain(action);
  expect(shell).not.toContain('restoreLocalDatabaseBackup()');
  expect(shell).toContain('model.chooseFolder()');
  expect(shell).toContain('model.importAllSupportedData()');
  expect(shell).toContain('model.toggleImportPause()');
  expect(shell).toContain('model.exportLocalDatabaseBackup()');
 });

 it('supports arrow-key selection, Enter, and accessible option/listbox relationships',()=>{
  expect(shell).toContain("event.key==='ArrowDown'");
  expect(shell).toContain("event.key==='ArrowUp'");
  expect(shell).toContain("event.key==='Enter'");
  expect(shell).toContain('role="listbox"');
  expect(shell).toContain('role="option"');
  expect(shell).toContain('aria-activedescendant');
  expect(shell).toContain('aria-selected={index===paletteActiveIndex}');
  expect(shell).toContain('role="status"');
 });

 it('styles grouped results, descriptions, active and disabled states using design tokens',()=>{
  for(const selector of ['.palette-results','.palette-group-heading','.palette-row-copy','.palette-row.is-active','.palette-row:disabled','.palette-feedback'])expect(css).toContain(selector);
  expect(css).toContain('var(--selected-fill)');
  expect(css).toContain('var(--text-2)');
 });
});
