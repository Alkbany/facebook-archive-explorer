import { useCallback,useEffect,useState } from 'react';
import { Archive,House,MessagesSquare,Images,Users,Activity,Search,FolderTree,UsersRound,CalendarDays,Store,Bookmark,Layers3,ArrowDownToLine,GitCompareArrows,Settings2,Command,Sun,Moon,Monitor,PanelLeftClose,PanelLeftOpen,PauseCircle,CircleAlert,ArrowRight,Upload,Keyboard } from 'lucide-react';
import type { ArchiveModel } from '../../state/useArchive';
import { navigationGroups,screenTitles,type NavigationKey } from '../strings.en';
import { Avatar,IconButton,Panel } from '../components/Primitives';
import { ScreenRouter } from '../../screens/ScreenRouter';
import { AuroraBackground } from './AuroraBackground';

const icons={overview:House,conversations:MessagesSquare,photos:Images,friends:Users,activity:Activity,search:Search,files:FolderTree,groups:UsersRound,events:CalendarDays,marketplace:Store,'saved-items':Bookmark,other:Layers3,imports:ArrowDownToLine,compare:GitCompareArrows,backups:Archive,settings:Settings2};
type Theme='system'|'light'|'dark';
type Direction='auto'|'ltr'|'rtl';
function readChoice<T extends string>(key:string,fallback:T,choices:readonly T[]):T{
 try{const v=localStorage.getItem(key) as T|null;return v&&choices.includes(v)?v:fallback;}catch{return fallback;}
}
export function ArchiveShell({model,initialTheme}:{model:ArchiveModel;initialTheme?:Theme}){
 const [screen,setScreen]=useState<NavigationKey>((model.activeNavigation as NavigationKey)||'overview');
 const [theme,setTheme]=useState<Theme>(()=>initialTheme??readChoice('fae.theme','system',['system','light','dark'] as const));
 const [glass,setGlass]=useState(()=>readChoice('fae.glass','on',['on','off'] as const)==='on');
 const [animated,setAnimated]=useState(()=>readChoice('fae.animated','on',['on','off'] as const)==='on');
 const [textSize,setTextSize]=useState<'100'|'110'|'125'>(()=>readChoice('fae.text-size','100',['100','110','125'] as const));
 const [direction,setDirection]=useState<Direction>(()=>readChoice('fae.direction','auto',['auto','ltr','rtl'] as const));
 const [collapsed,setCollapsed]=useState(()=>readChoice('fae.sidebar','expanded',['expanded','collapsed'] as const)==='collapsed');
 const [paletteOpen,setPaletteOpen]=useState(false),[shortcutsOpen,setShortcutsOpen]=useState(false),[paletteQuery,setPaletteQuery]=useState('');
 useEffect(()=>{
  const root=document.documentElement;
  const apply=()=>{const dark=theme==='dark'||(theme==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);root.dataset.theme=dark?'dark':'light';root.dataset.glass=glass?'on':'off';root.dataset.animated=animated?'true':'false';root.dataset.textSize=textSize;root.dir=direction==='rtl'?'rtl':'ltr';};
  apply();const media=window.matchMedia('(prefers-color-scheme: dark)');media.addEventListener('change',apply);
  try{localStorage.setItem('fae.theme',theme);localStorage.setItem('fae.glass',glass?'on':'off');localStorage.setItem('fae.animated',animated?'on':'off');localStorage.setItem('fae.text-size',textSize);localStorage.setItem('fae.direction',direction);localStorage.setItem('fae.sidebar',collapsed?'collapsed':'expanded');}catch{/* In-memory preferences remain available. */}
  return()=>media.removeEventListener('change',apply);
 },[theme,glass,animated,textSize,direction,collapsed]);
 const navigate=useCallback((next:NavigationKey)=>{
  if(!model.inspection&&!['overview','backups','settings'].includes(next))return;
  setScreen(next);model.navigateToSection(next,next);
  if(!model.inspection)return;
  if(next==='conversations')void model.loadConversationDirectory(1,'');
  if(next==='photos')void model.loadMediaGallery('all',1,'');
  if(next==='friends')void model.loadFriendsDirectory('all','',1);
  if(next==='activity'){void model.loadPostActivity(1,'');void model.loadCommentActivity(1,'');void model.loadReactionActivity(1,'');void model.loadOtherActivity(1,'');}
  if(next==='files')void model.loadArchiveFiles('all','all','',1);
  if(next==='groups')void model.loadFallbackArchiveRecords('groups',1,'');
  if(next==='events')void model.loadEvents();
  if(next==='marketplace')void model.loadMarketplace();
  if(next==='saved-items')void model.loadSavedItems();
  if(next==='other')void model.loadFallbackArchiveRecords(model.fallbackSectionKey||model.fallbackSections[0]?.sectionKey||'',1,'');
 },[model]);
 useEffect(()=>{
  const onKey=(event:KeyboardEvent)=>{
   const target=event.target as HTMLElement|null,typing=Boolean(target&&['INPUT','TEXTAREA','SELECT'].includes(target.tagName));
   if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setPaletteQuery('');setPaletteOpen(true);}
   else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='b'){event.preventDefault();setCollapsed(v=>!v);}
   else if((event.ctrlKey||event.metaKey)&&event.shiftKey&&event.key.toLowerCase()==='l'){event.preventDefault();setTheme(v=>v==='system'?'light':v==='light'?'dark':'system');}
   else if((event.ctrlKey||event.metaKey)&&event.key===','){event.preventDefault();navigate('settings');}
   else if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&/^[1-5]$/.test(event.key)){event.preventDefault();navigate((['overview','conversations','photos','friends','activity'] as NavigationKey[])[Number(event.key)-1]);}
   else if(!typing&&event.key==='?'){event.preventDefault();setShortcutsOpen(true);}
   else if(event.key==='Escape'){setPaletteOpen(false);setShortcutsOpen(false);}
  };
  window.addEventListener('keydown',onKey);
  const onNavigate=(event:Event)=>navigate((event as CustomEvent<NavigationKey>).detail);
  window.addEventListener('archive:navigate',onNavigate);
  return()=>{window.removeEventListener('keydown',onKey);window.removeEventListener('archive:navigate',onNavigate);};
 },[navigate]);
 const themeIcon=theme==='system'?<Monitor/>:theme==='light'?<Sun/>:<Moon/>;
 const groups: Array<{label:string;items:Array<[NavigationKey,string]>}> = navigationGroups.map(group=>({
  label:group.label,
  items:group.items.filter(item=>Boolean(model.inspection)||['overview','backups','settings'].includes(item[0])).map(item=>[item[0],item[1]] as [NavigationKey,string])
 }));
 const allRoutes:Array<[NavigationKey,string]>=navigationGroups.flatMap(group=>group.items.map(item=>[item[0],item[1]] as [NavigationKey,string]));
 const filteredRoutes=allRoutes.filter(([key,label])=>label.toLowerCase().includes(paletteQuery.toLowerCase())&& (model.inspection||['overview','backups','settings'].includes(key)));
 const openRoute=(key:NavigationKey)=>{if(key==='search'&&paletteQuery.trim())model.setSearchQuery(paletteQuery.trim());navigate(key);setPaletteOpen(false);};
 return <div className="aurora-app-shell">
  <AuroraBackground animated={animated}/>
  <div className="app-shell-content">
   <aside className="app-sidebar glass-2" data-collapsed={collapsed} aria-label="Main navigation">
    <div className="sidebar-brand"><span className="brand-mark"><Archive size={23}/></span>{!collapsed&&<span><strong>Archive Explorer</strong><small>Personal data library</small></span>}<IconButton label={collapsed?'Expand navigation':'Collapse navigation'} className="sidebar-toggle" onClick={()=>setCollapsed(v=>!v)}>{collapsed?<PanelLeftOpen/>:<PanelLeftClose/>}</IconButton></div>
    {!collapsed&&<button className="account-chip" onClick={()=>navigate('backups')} disabled={!model.inspection}><Avatar name={model.accountName||'Archive'}/><span><strong>{model.inspection?model.accountName:'No backup open'}</strong><small>{model.inspection?model.selectedFolder??'Local backup':'Choose or open a backup'}</small></span><i className={'status-dot'+(model.inspection?' is-ready':'')}/></button>}
    <nav className="sidebar-navigation">{groups.map(group=><div className="nav-group" key={group.label}>{!collapsed&&<span className="nav-group-label">{group.label}</span>}{group.items.map(([key,label])=>{const Icon=icons[key];return <button type="button" key={key} className={'nav-item'+(screen===key?' is-active':'')} onClick={()=>openRoute(key)} title={collapsed?label:undefined} aria-label={collapsed?label:undefined} aria-current={screen===key?'page':undefined}><Icon size={22}/>{!collapsed&&<span>{label}</span>}{key==='imports'&&model.isAnyImporting&&!collapsed&&<i className="nav-pulse"/>}</button>;})}</div>)}</nav>
    <div className="sidebar-footer"><Archive size={16}/>{!collapsed&&<span>Stays on this PC</span>}</div>
   </aside>
   <div className="app-main">
    <header className="app-topbar glass-2"><div className="topbar-title"><span className="topbar-context">{model.inspection?model.accountName:'Your private archive'}</span><h1>{screenTitles[screen]}</h1></div><div className="topbar-actions">
      <button className="topbar-search glass-pill" onClick={()=>setPaletteOpen(true)} type="button"><Command size={18}/><span>Search your archive</span><kbd>Ctrl K</kbd></button>
      {(model.isAnyImporting||model.isImportPaused)&&<button type="button" className="import-chip" onClick={()=>navigate('imports')}>{model.isImportPaused?<PauseCircle/>:<Upload/>}<span>{model.isImportPaused?'Paused':'Importing'}</span></button>}
      {!model.isAnyImporting&&!model.isImportPaused&&Boolean(model.importIssueReport?.total)&&<button type="button" className="import-chip chip-warning" onClick={()=>navigate('imports')}><CircleAlert/><span>{model.importIssueReport?.total} to review</span></button>}
      <IconButton label={'Theme: '+theme} onClick={()=>setTheme(v=>v==='system'?'light':v==='light'?'dark':'system')}>{themeIcon}</IconButton><span className="topbar-avatar"><Avatar name={model.accountName||'Archive'}/></span>
    </div></header>
    {model.error&&<div className="app-alert" role="alert">{model.error}<button onClick={()=>model.setError(null)}>Dismiss</button></div>}
    <main id="screen-content" className="screen-content" data-active-screen={screen}><div className="screen-outlet" data-screen={screen}><ScreenRouter model={model} screen={screen} onNavigate={navigate} settings={{theme,setTheme,glass,setGlass,animated,setAnimated,textSize,setTextSize,direction,setDirection,collapsed,setCollapsed}}/></div></main>
   </div>
  </div>
  {paletteOpen&&<div className="overlay-scrim" onMouseDown={()=>setPaletteOpen(false)}><section className="command-palette glass-3" role="dialog" aria-modal="true" aria-label="Command palette" onMouseDown={event=>event.stopPropagation()}><label className="palette-input"><Search/><input autoFocus value={paletteQuery} onChange={event=>setPaletteQuery(event.currentTarget.value)} placeholder="Search or jump to…" aria-label="Search or jump to"/><kbd>Esc</kbd></label><div className="palette-results"><span className="eyebrow">{paletteQuery?'Matching destinations':'Go to'}</span>{filteredRoutes.map(([key,label])=>{const Icon=icons[key];return <button key={key} className="palette-row" onClick={()=>openRoute(key)}><Icon size={18}/><strong>{label}</strong><ArrowRight size={16}/></button>;})}{!filteredRoutes.length&&<p>No destinations match this search.</p>}</div><footer className="palette-footer"><span>Enter · Open</span><span>Esc · Close</span></footer></section></div>}
  {shortcutsOpen&&<div className="overlay-scrim" onMouseDown={()=>setShortcutsOpen(false)}><Panel className="shortcuts-modal"><div className="panel-heading"><h2>Keyboard shortcuts</h2><IconButton label="Close shortcuts" onClick={()=>setShortcutsOpen(false)}><Keyboard/></IconButton></div>{[['Ctrl K','Open command palette'],['Ctrl B','Toggle sidebar'],['Ctrl Shift L','Cycle theme'],['Ctrl 1–5','Open main workspaces'],['Ctrl ,','Open settings'],['?','Show shortcuts'],['Esc','Close overlay']].map(([key,label])=><div className="shortcut-row" key={key}><kbd>{key}</kbd><span>{label}</span></div>)}</Panel></div>}
 </div>;
}
