import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

const root=process.cwd();
const primitives=readFileSync(join(root,'src/renderer/src/ui/components/Primitives.tsx'),'utf8');
const kit=readFileSync(join(root,'src/renderer/src/ui/shell/UiKit.tsx'),'utf8');
const css=readFileSync(join(root,'src/renderer/src/ui/styles/base.css'),'utf8');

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

});
