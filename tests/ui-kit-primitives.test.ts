import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

const root=process.cwd();
const primitives=readFileSync(join(root,'src/renderer/src/ui/components/Primitives.tsx'),'utf8');
const kit=readFileSync(join(root,'src/renderer/src/ui/shell/UiKit.tsx'),'utf8');
const css=readFileSync(join(root,'src/renderer/src/ui/styles/base.css'),'utf8');
const shell=readFileSync(join(root,'src/renderer/src/ui/shell/ArchiveShell.tsx'),'utf8');
const messages=readFileSync(join(root,'src/renderer/src/screens/Messages/MessagesScreen.tsx'),'utf8');
const media=readFileSync(join(root,'src/renderer/src/screens/Media/MediaScreen.tsx'),'utf8');

describe('Aurora Glass selection and feedback primitives',()=>{
 it('provides a labelled native select with validation, hint and disabled-option states',()=>{
  const start=primitives.indexOf('export function Select(');
  const end=primitives.indexOf('export function Switch(',start);
  const source=primitives.slice(start,end);
  for(const contract of ['<label','<select','htmlFor={selectId}','aria-invalid={error?true:undefined}','aria-describedby={messageId}','option.disabled','control-error','control-hint','disabled={disabled}'])expect(source).toContain(contract);
 });

 it('provides a controlled accessible switch with checked, disabled and hint states',()=>{
  const start=primitives.indexOf('export function Switch(');
  const end=primitives.indexOf('export type TabOption=',start);
  const source=primitives.slice(start,end);
  for(const contract of ['role="switch"','aria-labelledby={labelId}','aria-describedby={hintId}','aria-checked={checked}','disabled={disabled}','onClick={()=>onChange(!checked)}'])expect(source).toContain(contract);
 });

 it('provides keyboard-operable tabs with one tab stop and disabled-tab skipping',()=>{
  const start=primitives.indexOf('export function Tabs(');
  const end=primitives.indexOf('export function TabPanel(',start);
  const source=primitives.slice(start,end);
  for(const contract of ['role="tablist"','role="tab"','aria-selected={selected}','aria-controls={id+\'-panel\'}','tabIndex={index===tabStopIndex?0:-1}','tab.disabled?-1:index','ArrowRight','ArrowLeft','Home','End','tabRefs.current[nextIndex]?.focus()'])expect(source).toContain(contract);
 });

 it('provides a linked, keyboard-focusable tab panel',()=>{
  const start=primitives.indexOf('export function TabPanel(');
  const end=primitives.indexOf('export function Toast(',start);
  const source=primitives.slice(start,end);
  expect(source).toContain('role="tabpanel"');
  expect(source).toContain('aria-labelledby={labelledBy}');
  expect(source).toContain('tabIndex={0}');
 });

 it('announces ordinary feedback politely and errors assertively',()=>{
  const start=primitives.indexOf('export function Toast(');
  const source=primitives.slice(start);
  expect(source).toContain("role={isError?'alert':'status'}");
  expect(source).toContain("aria-live={isError?'assertive':'polite'}");
  expect(source).toContain('aria-atomic="true"');
 });

 it('shows each new control and representative states in the development kit',()=>{
  for(const name of ['<Switch ','<Select ','<Tabs ','<TabPanel ','<Toast '])expect(kit).toContain(name);
  expect(kit).toContain('disabled={disabled}');
  expect(kit).toContain('tone="error"');
  expect(kit).toContain('disabled:true');
 });

 it('styles modal surfaces, drawers and the media lightbox with overlay depth and responsive sizing',()=>{
  for(const selector of ['.dialog-surface {','.drawer-overlay {','.drawer-surface {','.drawer-heading {','.drawer-content {','.lightbox-overlay {','.dialog-surface.lightbox {','.dialog-actions {'])expect(css).toContain(selector);
  expect(css).toContain('max-height:calc(100dvh - var(--space-8))');
  expect(css).toContain('border-start-start-radius:var(--dimension-28)');
  expect(css).toContain('.overlay-scrim.drawer-overlay { display:flex;align-items:stretch;justify-content:flex-end;justify-items:initial;padding:0; }');
  expect(css).toContain('width:min(var(--dimension-360),calc(100vw - var(--space-8)))');
  expect(css).toContain('.kit-dialog { width:min(var(--dimension-460),calc(100vw - var(--space-8)));padding:var(--space-5); }');
 });

 it('styles keyboard focus, disabled, validation and semantic feedback using design tokens',()=>{
  for(const selector of ['.control-select:focus-visible','.control-select:disabled','.control-select[aria-invalid="true"]','.switch:focus-visible','.switch:disabled','.kit-tabs [role="tab"]:focus-visible','.kit-tabs [role="tab"]:disabled','.tab-panel:focus-visible','.toast-error'])expect(css).toContain(selector);
  expect(css).toContain('var(--semantic-danger-bg)');
  expect(css).toContain('var(--text-2)');
 });

 it('provides a tooltip tied to the real focusable trigger with role=tooltip',()=>{
  const start=primitives.indexOf('export function Tooltip(');
  const end=primitives.indexOf('export type SkeletonVariant=',start);
  const source=primitives.slice(start,end);
  expect(source).toContain("const tooltipId='tooltip-'+generatedId");
  expect(source).toContain('{children(tooltipId)}');
  expect(source).toContain('id={tooltipId}');
  expect(source).toContain('role="tooltip"');
  expect(kit).toContain('<Tooltip content=');
  expect(kit).toContain('aria-describedby={id}');
 });

 it('provides decorative skeleton variants and respects reduced-motion preferences',()=>{
  const start=primitives.indexOf('export type SkeletonVariant=');
  const source=primitives.slice(start);
  expect(source).toContain("type SkeletonVariant='text'|'line'|'avatar'|'card'");
  expect(source).toContain('aria-hidden="true"');
  for(const variant of ['skeleton-text','skeleton-line','skeleton-avatar','skeleton-card'])expect(css).toContain('.'+variant);
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).toContain('.skeleton { animation:none');
  expect(kit).toContain('<Skeleton variant="avatar"/>');
  expect(kit).toContain('<Skeleton variant="card"/>');
 });


 it('provides a menu with trigger semantics, disabled actions and danger treatment',()=>{
  const start=primitives.indexOf('export type MenuItem=');
  const end=primitives.indexOf('export function Tooltip(',start);
  const source=primitives.slice(start,end);
  for(const contract of ['aria-haspopup="menu"','aria-expanded={open}','aria-controls={menuId}','role="menu"','aria-labelledby={triggerId}','role="menuitem"','disabled={item.disabled}','item.tone===\'danger\'','onSelect()'])expect(source).toContain(contract);
  expect(kit).toContain('<Menu label=');
  expect(kit).toContain("tone:'danger'");
 });

 it('supports menu arrow, Home/End, Escape and Tab keyboard behavior',()=>{
  const start=primitives.indexOf('export type MenuItem=');
  const end=primitives.indexOf('export function Tooltip(',start);
  const source=primitives.slice(start,end);
  for(const key of ['ArrowDown','ArrowUp','Home','End','Escape','Tab'])expect(source).toContain("event.key==='"+key+"'");
  expect(source).toContain('enabledIndexes[(Math.max(0,position)+direction+enabledIndexes.length)%enabledIndexes.length]');
  expect(source).toContain('closeMenu(true)');
  expect(source).toContain('setOpen(false)');
  expect(source).toContain('focusItem(enabledIndexes[0])');
 });

 it('closes when a pointer interaction happens outside the menu root',()=>{
  const start=primitives.indexOf('export function Menu(');
  const end=primitives.indexOf('export function Tooltip(',start);
  const source=primitives.slice(start,end);
  expect(source).toContain('const rootRef=useRef<HTMLDivElement>(null)');
  expect(source).toContain('ref={rootRef}');
  expect(source).toContain("document.addEventListener('pointerdown',handleOutsidePointer)");
  expect(source).toContain("document.removeEventListener('pointerdown',handleOutsidePointer)");
  expect(source).toContain('!rootRef.current?.contains(target)');
 });


 it('provides a modal dialog with accessible semantics, Escape, a Tab focus trap and focus restoration',()=>{
  const start=primitives.indexOf('export function Dialog(');
  const end=primitives.indexOf('export function Drawer(',start);
  const source=primitives.slice(start,end);
  for(const contract of ['role="dialog"','aria-modal="true"','aria-label={label}','event.key===\'Escape\'','event.key!==\'Tab\'','surface.contains(active)','last.focus()','first.focus()','previousFocus?.isConnected','previousFocus.focus()','event.target===event.currentTarget'])expect(source).toContain(contract);
  expect(source).toContain("document.addEventListener('keydown',handleKeyDown,true)");
  expect(source).toContain("document.removeEventListener('keydown',handleKeyDown,true)");
  expect(source).toContain("document.body.style.overflow='hidden'");
  expect(source).toContain('const previousBodyOverflow=document.body.style.overflow');
  expect(source).toContain('document.body.style.overflow=previousBodyOverflow');
 });

 it('provides a labelled drawer with its own close action and shared dialog behavior',()=>{
  const start=primitives.indexOf('export function Drawer(');
  const source=primitives.slice(start);
  expect(source).toContain('<Dialog open={open}');
  expect(source).toContain('overlayClassName="drawer-overlay"');
  expect(source).toContain('className="drawer-heading"');
  expect(source).toContain("{'Close '+title}");
  expect(source).toContain('onClick={onClose}');
 });

 it('migrates command palette, shortcuts, media preview and compact message details to dialog primitives',()=>{
  expect(shell).toContain('<Dialog open={paletteOpen}');
  expect(shell).toContain('<Dialog open={shortcutsOpen}');
  expect(media).toContain('<Dialog open={Boolean(mediaState.activeMedia)}');
  expect(messages).toContain('<Drawer open={details}');
  expect(kit).toContain('<Dialog open={dialogOpen}');
  expect(kit).toContain('<Drawer open={drawerOpen}');
 });

 it('styles the menu surface and visible keyboard focus states',()=>{
  for(const selector of ['.menu-root','.menu-trigger:focus-visible','.menu-surface','.menu-item:focus-visible','.menu-item:disabled','.menu-item-danger'])expect(css).toContain(selector);
  expect(css).toContain('var(--text-link)');
  expect(css).toContain('var(--semantic-danger-bg)');
 });

});
