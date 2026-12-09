import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';
import { Select,Switch,Tabs,TabPanel,Toast } from '../src/renderer/src/ui/components/Primitives';

const root=process.cwd();
const primitivesSource=readFileSync(join(root,'src/renderer/src/ui/components/Primitives.tsx'),'utf8');
const kitSource=readFileSync(join(root,'src/renderer/src/ui/shell/UiKit.tsx'),'utf8');
const css=readFileSync(join(root,'src/renderer/src/ui/styles/base.css'),'utf8');

describe('Aurora Glass selection and feedback primitives',()=>{
 it('renders a labelled switch with checked and disabled states',()=>{
  const html=renderToStaticMarkup(createElement(Switch,{label:'Local notifications',checked:true,onChange:()=>{},disabled:true,hint:'Saved only on this PC.'}));
  expect(html).toContain('role="switch"');
  expect(html).toContain('aria-checked="true"');
  expect(html).toContain('aria-labelledby=');
  expect(html).toContain('disabled=""');
  expect(html).toContain('Saved only on this PC.');
 });

 it('renders a labelled select with hint, validation error, and disabled options',()=>{
  const html=renderToStaticMarkup(createElement(Select,{
   label:'Theme',value:'',onChange:()=>{},error:'Choose a theme.',
   options:[{value:'night',label:'Night'},{value:'legacy',label:'Unavailable',disabled:true}]
  }));
  expect(html).toContain('<label');
  expect(html).toContain('Theme</label>');
  expect(html).toContain('aria-invalid="true"');
  expect(html).toContain('Choose a theme.');
  expect(html).toContain('disabled=""');
 });

 it('renders a tablist with one tab stop and explicit disabled-tab state',()=>{
  const html=renderToStaticMarkup(createElement(Tabs,{
   id:'settings-tabs',label:'Settings sections',value:'general',onChange:()=>{},
   tabs:[{value:'general',label:'General'},{value:'privacy',label:'Privacy'},{value:'future',label:'Future',disabled:true}]
  }));
  expect(html).toContain('role="tablist"');
  expect(html).toContain('aria-label="Settings sections"');
  expect(html).toContain('role="tab"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain('aria-controls="settings-tabs-panel"');
  expect(html.match(/tabindex="0"/g)?.length).toBe(1);
  expect(html).toContain('disabled=""');
  expect(primitivesSource).toContain("event.key==='ArrowRight'");
  expect(primitivesSource).toContain("event.key==='ArrowLeft'");
  expect(primitivesSource).toContain("event.key==='Home'");
  expect(primitivesSource).toContain("event.key==='End'");
 });

 it('links tab panels to their selected tab',()=>{
  const html=renderToStaticMarkup(createElement(TabPanel,{id:'settings-tabs-panel',labelledBy:'settings-tabs-tab-0'},'General preferences'));
  expect(html).toContain('role="tabpanel"');
  expect(html).toContain('aria-labelledby="settings-tabs-tab-0"');
  expect(html).toContain('tabindex="0"');
 });

 it('exposes polite status and assertive error feedback',()=>{
  const info=renderToStaticMarkup(createElement(Toast,{tone:'info',title:'Working',children:'Processing locally.'}));
  const error=renderToStaticMarkup(createElement(Toast,{tone:'error',title:'Failed',children:'Try again.'}));
  expect(info).toContain('role="status"');
  expect(info).toContain('aria-live="polite"');
  expect(error).toContain('role="alert"');
  expect(error).toContain('aria-live="assertive"');
 });

 it('shows the new controls and their states in the development kit',()=>{
  for(const name of ['<Switch ','<Select ','<Tabs ','<TabPanel ','<Toast '])expect(kitSource).toContain(name);
  expect(kitSource).toContain("disabled={disabled}");
  expect(kitSource).toContain("tone=\"error\"");
 });

 it('styles keyboard focus, disabled, validation, and semantic feedback using existing tokens',()=>{
  for(const selector of ['.control-select:focus-visible','.control-select:disabled','.control-select[aria-invalid="true"]','.switch:focus-visible','.switch:disabled','.kit-tabs [role="tab"]:focus-visible','.kit-tabs [role="tab"]:disabled','.tab-panel:focus-visible','.toast-error'])expect(css).toContain(selector);
  expect(css).toContain('var(--semantic-danger-bg)');
  expect(css).toContain('var(--text-2)');
 });
});
