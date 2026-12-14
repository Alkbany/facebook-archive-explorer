import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

describe('Aurora Glass visual system and Electron renderer capture',()=>{
 const root=process.cwd();
 const tokens=readFileSync(join(root,'src/renderer/src/ui/styles/tokens.css'),'utf8');
 const themes=readFileSync(join(root,'src/renderer/src/ui/styles/themes.css'),'utf8');
 const glass=readFileSync(join(root,'src/renderer/src/ui/styles/glass.css'),'utf8');
 const css=readFileSync(join(root,'src/renderer/src/ui/styles/base.css'),'utf8');
 const entry=readFileSync(join(root,'src/renderer/src/main.tsx'),'utf8');
 const app=readFileSync(join(root,'src/renderer/src/App.tsx'),'utf8');
 const shell=readFileSync(join(root,'src/renderer/src/ui/shell/ArchiveShell.tsx'),'utf8');
 const primitives=readFileSync(join(root,'src/renderer/src/ui/components/Primitives.tsx'),'utf8');
 const main=readFileSync(join(root,'src/main/index.ts'),'utf8');
 const html=readFileSync(join(root,'src/renderer/index.html'),'utf8');
 const workflow=readFileSync(join(root,'.github/workflows/ci.yml'),'utf8');

 it('loads bundled fonts, replacement CSS and the new shell',()=>{
  expect(entry).toContain("@fontsource-variable/plus-jakarta-sans");
  expect(entry).toContain("@fontsource-variable/noto-sans-arabic");
  expect(entry).toContain("./ui/styles/base.css");
  expect(app).toContain("import { ArchiveShell } from './ui/shell/ArchiveShell';");
  expect(app).toContain("key={preview.theme + '-' + preview.screen}");
  const messages=readFileSync(join(root,'src/renderer/src/screens/Messages/MessagesScreen.tsx'),'utf8');
  expect(messages).toContain('window.innerWidth>1279');
  expect(existsSync(join(root,'src/renderer/src/workspace.css'))).toBe(false);
  expect(existsSync(join(root,'src/renderer/src/workspace/ArchiveWorkspace.tsx'))).toBe(false);
 });

 it('defines Night and Day palettes plus the solid transparency fallback',()=>{
  for(const value of ['#0A0620','#F4F1FF','#7C5CFF','#22D3EE','#FF4D8D','#FFB547','#6D4DFF','#C9248E'])expect(themes).toContain(value);
  const darkPalette=themes.slice(themes.indexOf('[data-theme="dark"]'),themes.indexOf('[data-theme="light"]'));
  const lightPalette=themes.slice(themes.indexOf('[data-theme="light"]'));
  expect(darkPalette).toContain('--grad-hero-text: linear-gradient(90deg,#FFFFFF,#C9B8FF 45%,#FF9BC4)');
  expect(lightPalette).toContain('--grad-hero-text: linear-gradient(90deg,#1A1240,#5630A8 48%,#8F245F)');
  expect(css).toContain('.home-hero h2 { max-width:100%;font-size:var(--text-h1);line-height:1.15;letter-spacing:-.02em; }');
  expect(css).toContain('.setting-row>div:first-child { display:grid;gap:var(--space-1);flex:1;min-width:0; }');
  expect(css).toContain('.compare-stat { display:flex;align-items:baseline;gap:var(--space-2);min-width:0; }');
  expect(css).toContain('.topbar-title h1 { font-size:var(--text-h3);line-height:1.1;white-space:nowrap; }');
  expect(css).toContain('.import-chip,.import-chip span { flex-shrink:0;white-space:nowrap; }');
  for(const value of ['--glass-2-fill','--glass-1-fill','--glass-3-fill','--solid-panel','--solid-overlay','--semantic-success','--semantic-danger'])expect(themes).toContain(value);
  expect(tokens).toContain('--sidebar-width: 272px');
  expect(tokens).toContain('--topbar-height: 68px');
  expect(tokens).toContain('--window-min-width: 1024px');
  expect(css).toContain(':lang(ar),[dir="rtl"] { line-height:1.5;letter-spacing:0; }');
  expect(css).toContain('.file-row { display:grid; }');
  expect(css).not.toContain('.file-row,.section-record-row { display:flex');
  expect(css).toContain('.settings-nav a {');
  expect(css).toContain('.compare-selects select {');
  expect(css).toContain('.record-table-head,.person-row {');
  expect(glass).toContain('blur(28px) saturate(170%)');
  expect(glass).toContain('blur(40px) saturate(170%)');
  expect(glass).toContain('[data-glass="off"]');
  expect(css).toContain('prefers-reduced-motion:reduce');
  expect(glass).toContain('prefers-reduced-transparency: reduce');
 });

 it('applies the saved theme before first paint without weakening script CSP',()=>{
  expect(html).toContain("localStorage.getItem('fae.theme')");
  expect(html).toContain("script-src 'self' 'sha256-");
  expect(html).not.toContain("script-src 'self' 'unsafe-inline'");
  expect(html).toContain("localStorage.getItem('fae.glass')");
 });

 it('supports theme preferences, glass, shortcuts, command palette and navigation',()=>{
  for(const route of ['overview','conversations','photos','friends','activity','search','files','groups','events','marketplace','saved-items','other','imports','compare','backups','settings'])expect(shell).toContain(route);
  expect(shell).toContain("event.key.toLowerCase()==='k'");
  expect(shell).toContain("event.key.toLowerCase()==='b'");
  expect(shell).toContain("event.key==='?'");
  expect(shell).toContain('<Dialog open={paletteOpen}');
  expect(primitives).toContain('aria-modal="true"');
  expect(primitives).toContain('aria-label={label}');
  expect(shell).toContain('fae.theme');
  expect(shell).toContain('fae.glass');
  expect(shell).toContain('navigator.language');
  const settings=readFileSync(join(root,'src/renderer/src/screens/Settings/SettingsScreen.tsx'),'utf8');
  expect(settings).toContain('aria-label={label}');
  expect(settings).toContain('<Toggle label={label}');
 });

 it('captures the live React renderer and contains no injected screenshot fixture markup',()=>{
  expect(main).toContain('--capture-suite=');
  expect(main).toContain('const captureCases =');
  expect(main).toContain("width: 1664, height: 967");
  expect(main).toContain("width: 1024, height: 700");
  expect(main).toContain("width: 1280, height: 800");
  for(const screen of ['overview','conversations','photos','friends','activity','search','files','groups','events','marketplace','saved-items','other','imports','compare','backups','settings'])expect(main).toContain("'" + screen + "'");
  expect(workflow).toContain('Expected $expectedCount renderer screenshots');
  expect(workflow).toContain('overview-dark-1024x700.png');
  expect(workflow).toContain('files-light-1024x700.png');
  expect(workflow).toContain('settings-dark-1280x800.png');
  expect(main+workflow).toContain('--capture-ui=');
  expect(main).toContain("document.querySelector('.aurora-app-shell')");
  expect(main).toContain("outlet?.matches('[data-screen=\"overview\"]')");
  expect(main).toContain("shell?.querySelector('.app-shell-content')");
  expect(main).toContain("window.location.hash = '#/preview/${captureTheme}/${previewScreen}'");
  expect(main).toContain('window.webContents.capturePage()');
  expect(main).not.toContain('embeddedHtml');
  expect(main).not.toContain('outlet.replaceChildren(panel)');
  expect(main).not.toContain('fixtureBase64');
  expect(workflow).toContain("$expectedCount = 76");
  expect(workflow).toContain('Capture all 16 screens in Night and Day at full and minimum width');
 });
});
