import { useState } from 'react';
import { Archive,Sparkles } from 'lucide-react';
import { Button,Badge,Panel,Field,ProgressBar,Avatar,EmptyState,Select,Switch,Tabs,TabPanel,Toast,Tooltip,Skeleton,Menu } from '../components/Primitives';

const kitTabs=[{value:'overview',label:'Overview'},{value:'details',label:'Details'},{value:'unavailable',label:'Unavailable',disabled:true}] as const;
export function UiKit(){
 const [theme,setTheme]=useState<'dark'|'light'>('dark');
 const [glass,setGlass]=useState(true);
 const [disabled,setDisabled]=useState(false);
 const [value,setValue]=useState('Sample text');
 const [switchValue,setSwitchValue]=useState(true);
 const [selectValue,setSelectValue]=useState('night');
 const [activeTab,setActiveTab]=useState('overview');
 const [lastMenuAction,setLastMenuAction]=useState('None');
 document.documentElement.dataset.theme=theme;
 document.documentElement.dataset.glass=glass?'on':'off';
 return <main className="kit-page">
  <header><span className="brand-mark"><Archive/></span><h1>Aurora Glass component kit</h1><p>Development-only UI states</p></header>
  <div className="kit-toolbar"><div className="segmented-control"><button className={theme==='dark'?'is-active':''} onClick={()=>setTheme('dark')}>Night</button><button className={theme==='light'?'is-active':''} onClick={()=>setTheme('light')}>Day</button></div><Button onClick={()=>setGlass(v=>!v)}>Glass {glass?'on':'off'}</Button></div>
  <div className="kit-grid">
   <Panel>
    <h2>Buttons</h2><Button variant="primary">Primary</Button><Button>Glass</Button><Button variant="ghost">Ghost</Button><Button variant="danger">Danger</Button><Button loading>Loading</Button>
    <label><input type="checkbox" checked={disabled} onChange={event=>setDisabled(event.currentTarget.checked)}/> Disabled state</label><Button disabled={disabled}>Toggle disabled</Button>
   </Panel>
   <Panel>
    <h2>Fields and progress</h2><Field label="Text field" value={value} onChange={setValue} placeholder="Type here"/><ProgressBar value={73} label="Sample progress"/>
   </Panel>
   <Panel>
    <h2>Selection controls</h2>
    <Switch label="Local notifications" checked={switchValue} onChange={setSwitchValue} hint="This is a controlled switch state." disabled={disabled}/>
    <Select label="Theme preference" value={selectValue} onChange={setSelectValue} disabled={disabled} options={[{value:'night',label:'Night'},{value:'day',label:'Day'},{value:'system',label:'System default'}]} hint="Native select with a visible label and keyboard support."/>
    <Tabs id="kit-sample" label="Sample content" tabs={kitTabs} value={activeTab} onChange={setActiveTab}/>
    <TabPanel id="kit-sample-panel" labelledBy={'kit-sample-tab-'+Math.max(0,kitTabs.findIndex(tab=>tab.value===activeTab))}>
     {activeTab==='details'?'The selected tab controls this panel.':'Selected tab content with a linked accessible tab panel.'}
    </TabPanel>
   </Panel>
   <Panel>
    <h2>Feedback states</h2>
    <Toast tone="success" title="Saved">Your settings were saved locally.</Toast>
    <Toast tone="info" title="Working">Your archive is being indexed.</Toast>
    <Toast tone="warning" title="Needs review">Some archive files use unsupported formats.</Toast>
    <Toast tone="error" title="Could not open backup">Check the selected folder and try again.</Toast>
   </Panel>
   <Panel>
    <h2>Helpful hints and loading</h2>
    <Tooltip content="This description is connected to the keyboard-focusable trigger.">{id=><Button variant="ghost" aria-describedby={id}>Hover or focus for help</Button>}</Tooltip>
    <div className="kit-skeleton-row"><Skeleton variant="avatar"/><div><Skeleton variant="text"/><Skeleton variant="line"/><Skeleton variant="line"/></div></div>
    <Skeleton variant="card"/>
   </Panel>
   <Panel>
    <h2>Menus</h2>
    <Menu label="File actions" items={[
     {id:'open',label:'Open archive',onSelect:()=>setLastMenuAction('Open archive')},
     {id:'rename',label:'Rename backup',onSelect:()=>setLastMenuAction('Rename backup')},
     {id:'unavailable',label:'Unavailable action',disabled:true,onSelect:()=>setLastMenuAction('Unavailable action')},
     {id:'remove',label:'Remove local copy',tone:'danger',onSelect:()=>setLastMenuAction('Remove local copy')}
    ]}/>
    <p className="control-hint">Last action: {lastMenuAction}</p>
   </Panel>
   <Panel>
    <h2>Badges and avatars</h2><Badge tone="success">Imported</Badge><Badge tone="warning">Needs review</Badge><Badge tone="danger">Failed</Badge><Badge tone="info">Processing</Badge><Avatar name="Mona Hassan"/><Avatar name="Ahmed" size="large"/>
   </Panel>
   <Panel>
    <h2>Surface depth</h2><div className="glass-1 kit-surface">Glass 1</div><div className="glass-2 kit-surface">Glass 2</div><div className="glass-3 kit-surface">Glass 3</div><Sparkles/>
   </Panel>
   <Panel><EmptyState title="Empty state" description="Centered, readable content with an optional action."/></Panel>
  </div>
 </main>;
}
