import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

describe('Aurora Glass command palette',()=>{
 const root=process.cwd();
 const shell=readFileSync(join(root,'src/renderer/src/ui/shell/ArchiveShell.tsx'),'utf8');
 const primitives=readFileSync(join(root,'src/renderer/src/ui/components/Primitives.tsx'),'utf8');
 const css=readFileSync(join(root,'src/renderer/src/ui/styles/base.css'),'utf8');
 const strings=readFileSync(join(root,'src/renderer/src/ui/strings.en.ts'),'utf8');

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
  expect(shell).toContain("result.sectionKey==='messages'?paletteStrings.groups.messages");
  expect(shell).toContain("result.sectionKey==='friends'?paletteStrings.groups.people");
  expect(shell).toContain("result.sectionKey==='photos_and_videos'||result.mediaAssetId!==undefined?paletteStrings.groups.media:paletteStrings.groups.files");
  expect(shell).toContain('model.openArchiveSearchResult(result)');
  expect(shell).toContain("model.loadArchiveFiles('all','all',file.relativePath,1)");
  expect(shell).toContain("navigate(target,{skipLoad:true})");
 });

 it('exposes supported quick actions without adding destructive restore',()=>{
  for(const action of ['chooseBackup','importAll','resumeImport','pauseImport','exportDatabase','compare','settings','shortcuts'])expect(strings).toContain(action);
  expect(shell).toContain('paletteStrings.actions.chooseBackup.label');
  expect(shell).toContain('paletteStrings.actions.importAll.label');
  expect(shell).toContain('paletteStrings.actions.pauseImport.label');
  expect(shell).toContain('paletteStrings.actions.resumeImport.label');
  expect(shell).toContain('paletteStrings.actions.exportDatabase.label');
  expect(shell).toContain('paletteStrings.actions.compare.label');
  expect(shell).toContain('paletteStrings.actions.settings.label');
  expect(shell).toContain('paletteStrings.actions.shortcuts.label');
  expect(shell).not.toContain("group:'Actions'");
  expect(shell).not.toContain("group:'Go to'");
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
 it('keeps command-palette interface, groups, feedback and footer copy in the shared English strings module',()=>{
  for(const phrase of ['Command palette','Search your archive or run a command','Commands and archive results','Actions','Go to','Messages','People','Media','Files','Searching this backup on your device','Archive search failed','No matching commands','↑↓ · Select','Enter · Open','Esc · Close'])expect(strings).toContain(phrase);
  expect(shell).toContain('<Dialog open={paletteOpen}');
  expect(primitives).toContain('aria-label={label}');
  expect(primitives).toContain('aria-modal="true"');
  expect(shell).toContain('placeholder={paletteStrings.dialog.placeholder}');
  expect(shell).toContain('{paletteStrings.feedback.searching}');
  expect(shell).toContain('{paletteStrings.feedback.error}');
  expect(shell).toContain('{paletteStrings.feedback.empty}');
  expect(shell).toContain('{paletteStrings.footer.select}');
 });

});
