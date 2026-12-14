import { useCallback,useEffect,useState,type KeyboardEvent as ReactKeyboardEvent,type ReactNode } from 'react';
import { Archive,House,MessagesSquare,Images,Users,Activity,Search,FolderTree,UsersRound,CalendarDays,Store,Bookmark,Layers3,ArrowDownToLine,GitCompareArrows,Settings2,Command,Sun,Moon,Monitor,PanelLeftClose,PanelLeftOpen,PauseCircle,CircleAlert,ArrowRight,Upload,Keyboard,FolderOpen,Download,FileText } from 'lucide-react';
import type { ArchiveModel } from '../../state/useArchive';
import type { ArchiveSearchResult } from '../../../../shared/archive/search';
import type { ArchiveFileRecord } from '../../../../shared/archive/inspection';
import { navigationGroups,paletteStrings,screenTitles,type NavigationKey } from '../strings.en';
import { Avatar,IconButton,Panel } from '../components/Primitives';
import { ScreenRouter } from '../../screens/ScreenRouter';
import { AuroraBackground } from './AuroraBackground';

const icons={overview:House,conversations:MessagesSquare,photos:Images,friends:Users,activity:Activity,search:Search,files:FolderTree,groups:UsersRound,events:CalendarDays,marketplace:Store,'saved-items':Bookmark,other:Layers3,imports:ArrowDownToLine,compare:GitCompareArrows,backups:Archive,settings:Settings2};
type Theme='system'|'light'|'dark';
type Direction='auto'|'ltr'|'rtl';
type PaletteGroupName=(typeof paletteStrings.groups)[keyof typeof paletteStrings.groups];
type PaletteEntry={id:string;group:PaletteGroupName;label:string;description:string;keywords?:string;icon:ReactNode;disabled?:boolean;run:()=>void};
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
 const [paletteResults,setPaletteResults]=useState<ArchiveSearchResult[]>([]);
 const [paletteFiles,setPaletteFiles]=useState<ArchiveFileRecord[]>([]);
 const [paletteSearching,setPaletteSearching]=useState(false),[paletteSearchError,setPaletteSearchError]=useState(false),[paletteActiveIndex,setPaletteActiveIndex]=useState(0);
 useEffect(()=>{
  const root=document.documentElement;
  const apply=()=>{const dark=theme==='dark'||(theme==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);root.dataset.theme=dark?'dark':'light';root.dataset.glass=glass?'on':'off';root.dataset.animated=animated?'true':'false';root.dataset.textSize=textSize;const systemDirection=/^(ar|fa|he|ur)(?:-|$)/i.test(navigator.language)?'rtl':'ltr';root.dir=direction==='auto'?systemDirection:direction;};
  apply();const media=window.matchMedia('(prefers-color-scheme: dark)');media.addEventListener('change',apply);
  try{localStorage.setItem('fae.theme',theme);localStorage.setItem('fae.glass',glass?'on':'off');localStorage.setItem('fae.animated',animated?'on':'off');localStorage.setItem('fae.text-size',textSize);localStorage.setItem('fae.direction',direction);localStorage.setItem('fae.sidebar',collapsed?'collapsed':'expanded');}catch{/* In-memory preferences remain available. */}
  return()=>media.removeEventListener('change',apply);
 },[theme,glass,animated,textSize,direction,collapsed]);
 const navigate=useCallback((next:NavigationKey,options?:{skipLoad?:boolean})=>{
  if(!model.inspection&&!['overview','backups','settings'].includes(next))return;
  setScreen(next);model.navigateToSection(next,next);
  if(!model.inspection||options?.skipLoad)return;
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
 const closePalette=useCallback(()=>{setPaletteOpen(false);setPaletteQuery('');setPaletteActiveIndex(0);},[]);
 useEffect(()=>{
  const onKey=(event:WindowEventMap['keydown'])=>{
   const target=event.target as HTMLElement|null,typing=Boolean(target&&['INPUT','TEXTAREA','SELECT'].includes(target.tagName));
   if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setPaletteQuery('');setPaletteOpen(true);}
   else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='b'){event.preventDefault();setCollapsed(v=>!v);}
   else if((event.ctrlKey||event.metaKey)&&event.shiftKey&&event.key.toLowerCase()==='l'){event.preventDefault();setTheme(v=>v==='system'?'light':v==='light'?'dark':'system');}
   else if((event.ctrlKey||event.metaKey)&&event.key===','){event.preventDefault();navigate('settings');}
   else if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&/^[1-5]$/.test(event.key)){event.preventDefault();navigate((['overview','conversations','photos','friends','activity'] as NavigationKey[])[Number(event.key)-1]);}
   else if(!typing&&event.key==='?'){event.preventDefault();setShortcutsOpen(true);}
   else if(event.key==='Escape'){closePalette();setShortcutsOpen(false);}
  };
  window.addEventListener('keydown',onKey);
  const onNavigate=(event:Event)=>navigate((event as CustomEvent<NavigationKey>).detail);
  window.addEventListener('archive:navigate',onNavigate);
  return()=>{window.removeEventListener('keydown',onKey);window.removeEventListener('archive:navigate',onNavigate);};
 },[navigate,closePalette]);
 const issueCount=(model.importIssueReport?.counts.warning??0)+(model.importIssueReport?.counts.error??0);
 const themeIcon=theme==='system'?<Monitor/>:theme==='light'?<Sun/>:<Moon/>;
 const groups: Array<{label:string;items:Array<[NavigationKey,string]>}> = navigationGroups.map(group=>({
  label:group.label,
  items:group.items.filter(item=>Boolean(model.inspection)||['overview','backups','settings'].includes(item[0])).map(item=>[item[0],item[1]] as [NavigationKey,string])
 }));
 const allRoutes:Array<[NavigationKey,string]>=navigationGroups.flatMap(group=>group.items.map(item=>[item[0],item[1]] as [NavigationKey,string]));
 const normalizedPaletteQuery=paletteQuery.trim().toLocaleLowerCase();
 const matchingRoutes=allRoutes.filter(([key,label])=>label.toLocaleLowerCase().includes(normalizedPaletteQuery)&& (model.inspection||['overview','backups','settings'].includes(key)));
 const filteredRoutes:Array<[NavigationKey,string]>=normalizedPaletteQuery&&model.inspection
  ?[['search',paletteStrings.navigation.searchAllResults] as [NavigationKey,string],...matchingRoutes.filter(([key])=>key!=='search')]
  :matchingRoutes;
 const openRoute=(key:NavigationKey)=>{if(key==='search'&&paletteQuery.trim())model.setSearchQuery(paletteQuery.trim());navigate(key);closePalette();};
 const openSearchRecord=(result:ArchiveSearchResult)=>{
  closePalette();
  const target=result.sectionKey==='messages'&&result.sourceFileId!==undefined?'conversations':'files';
  navigate(target,{skipLoad:true});
  void model.openArchiveSearchResult(result);
 };
 const openFileRecord=(file:ArchiveFileRecord)=>{
  closePalette();navigate('files',{skipLoad:true});
  void model.loadArchiveFiles('all','all',file.relativePath,1);
 };
 useEffect(()=>{
  const query=paletteQuery.trim();
  if(!paletteOpen||!model.inspection||query.length<2){
   setPaletteResults([]);setPaletteFiles([]);setPaletteSearching(false);setPaletteSearchError(false);
   return;
  }
  let cancelled=false;
  setPaletteResults([]);setPaletteFiles([]);
  setPaletteSearching(true);setPaletteSearchError(false);
  const timer=window.setTimeout(()=>{
   Promise.allSettled([
    window.desktopApi.searchRecordsForSelectedBackup(query,null,'exact',0.8,null,null,0),
    window.desktopApi.listArchiveFilesForSelectedBackup('all','all',query,1)
   ]).then(([recordResult,fileResult])=>{
    if(cancelled)return;
    if(recordResult.status==='fulfilled')setPaletteResults(recordResult.value.slice(0,24));
    else setPaletteResults([]);
    if(fileResult.status==='fulfilled')setPaletteFiles(fileResult.value.records.slice(0,8));
    else setPaletteFiles([]);
    setPaletteSearchError(recordResult.status==='rejected'&&fileResult.status==='rejected');
    setPaletteSearching(false);
   });
  },220);
  return()=>{cancelled=true;window.clearTimeout(timer);};
 },[paletteOpen,paletteQuery,model.inspection?.snapshotId]);
 useEffect(()=>{setPaletteActiveIndex(0);},[paletteOpen,paletteQuery]);
 const actionCommands:PaletteEntry[]=[
  {id:'action-choose-backup',group:paletteStrings.groups.actions,label:paletteStrings.actions.chooseBackup.label,description:paletteStrings.actions.chooseBackup.description,keywords:paletteStrings.actions.chooseBackup.keywords,icon:<FolderOpen/>,run:()=>{closePalette();navigate('overview',{skipLoad:true});void model.chooseFolder();}},
  {id:'action-import-all',group:paletteStrings.groups.actions,label:paletteStrings.actions.importAll.label,description:paletteStrings.actions.importAll.description,keywords:paletteStrings.actions.importAll.keywords,icon:<Download/>,disabled:!model.inspection||model.isAnyImporting,run:()=>{closePalette();navigate('imports');void model.importAllSupportedData();}},
  {id:'action-import-pause',group:paletteStrings.groups.actions,label:model.isImportPaused?paletteStrings.actions.resumeImport.label:paletteStrings.actions.pauseImport.label,description:paletteStrings.actions.pauseImport.description,keywords:paletteStrings.actions.pauseImport.keywords,icon:<PauseCircle/>,disabled:!model.isAnyImporting,run:()=>{closePalette();navigate('imports',{skipLoad:true});void model.toggleImportPause();}},
  {id:'action-database-export',group:paletteStrings.groups.actions,label:paletteStrings.actions.exportDatabase.label,description:paletteStrings.actions.exportDatabase.description,keywords:paletteStrings.actions.exportDatabase.keywords,icon:<Archive/>,disabled:model.isExportingDatabase,run:()=>{closePalette();void model.exportLocalDatabaseBackup();}},
  {id:'action-compare',group:paletteStrings.groups.actions,label:paletteStrings.actions.compare.label,description:paletteStrings.actions.compare.description,keywords:paletteStrings.actions.compare.keywords,icon:<GitCompareArrows/>,disabled:!model.inspection,run:()=>{navigate('compare');closePalette();}},
  {id:'action-settings',group:paletteStrings.groups.actions,label:paletteStrings.actions.settings.label,description:paletteStrings.actions.settings.description,keywords:paletteStrings.actions.settings.keywords,icon:<Settings2/>,run:()=>{navigate('settings');closePalette();}},
  {id:'action-shortcuts',group:paletteStrings.groups.actions,label:paletteStrings.actions.shortcuts.label,description:paletteStrings.actions.shortcuts.description,keywords:paletteStrings.actions.shortcuts.keywords,icon:<Keyboard/>,run:()=>{closePalette();setShortcutsOpen(true);}}
 ];
 const filteredActions=actionCommands.filter(entry=>!normalizedPaletteQuery||[entry.label,entry.description,entry.keywords??''].join(' ').toLocaleLowerCase().includes(normalizedPaletteQuery));
 const routeEntries:PaletteEntry[]=filteredRoutes.map(([key,label])=>({id:'route-'+key,group:paletteStrings.groups.goTo,label,description:paletteStrings.navigation.openWorkspace,keywords:key,icon:(()=>{const Icon=icons[key];return <Icon/>;})(),run:()=>openRoute(key)}));
 const recordEntries:PaletteEntry[]=paletteResults.map(result=>{
  const group:PaletteGroupName=result.sectionKey==='messages'?paletteStrings.groups.messages:result.sectionKey==='friends'?paletteStrings.groups.people:result.sectionKey==='photos_and_videos'||result.mediaAssetId!==undefined?paletteStrings.groups.media:paletteStrings.groups.files;
  const label=result.title?.trim()||result.body?.trim().slice(0,72)||result.recordType;
  const description=[result.sectionKey.replaceAll('_',' '),result.sourcePath].filter(Boolean).join(' · ');
  const Icon=group===paletteStrings.groups.messages?MessagesSquare:group===paletteStrings.groups.people?Users:group===paletteStrings.groups.media?Images:FileText;
  return {id:'record-'+result.sectionKey+'-'+result.id,group,label,description,icon:<Icon/>,run:()=>openSearchRecord(result)};
 });
 const fileEntries:PaletteEntry[]=paletteFiles.map(file=>({id:'file-'+file.id,group:paletteStrings.groups.files,label:file.fileName,description:file.relativePath+' · '+file.status,icon:<FileText/>,run:()=>openFileRecord(file)}));
 const paletteGroups:Array<{label:PaletteGroupName;entries:PaletteEntry[]}>= [
  {label:paletteStrings.groups.actions,entries:filteredActions},
  {label:paletteStrings.groups.goTo,entries:routeEntries},
  {label:paletteStrings.groups.messages,entries:recordEntries.filter(entry=>entry.group===paletteStrings.groups.messages)},
  {label:paletteStrings.groups.people,entries:recordEntries.filter(entry=>entry.group===paletteStrings.groups.people)},
  {label:paletteStrings.groups.media,entries:recordEntries.filter(entry=>entry.group===paletteStrings.groups.media)},
  {label:paletteStrings.groups.files,entries:[...recordEntries.filter(entry=>entry.group===paletteStrings.groups.files),...fileEntries]}
 ];
 const paletteEntries=paletteGroups.flatMap(group=>group.entries);
 const movePaletteSelection=(direction:-1|1)=>{
  if(!paletteEntries.length)return;
  setPaletteActiveIndex(current=>{
   for(let offset=1;offset<=paletteEntries.length;offset++){
    const next=(current+direction*offset+paletteEntries.length)%paletteEntries.length;
    if(!paletteEntries[next].disabled)return next;
   }
   return current;
  });
 };
 const handlePaletteKeyDown=(event:ReactKeyboardEvent<HTMLInputElement>)=>{
  if(event.key==='ArrowDown'){event.preventDefault();movePaletteSelection(1);}
  else if(event.key==='ArrowUp'){event.preventDefault();movePaletteSelection(-1);}
  else if(event.key==='Enter'){event.preventDefault();const active=paletteEntries[paletteActiveIndex];if(active&&!active.disabled)active.run();}
 };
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
      <button className="topbar-search glass-pill" onClick={()=>{setPaletteQuery('');setPaletteOpen(true);}} type="button"><Command size={18}/><span>Search your archive</span><kbd>Ctrl K</kbd></button>
      {(model.isAnyImporting||model.isImportPaused)&&<button type="button" className="import-chip" onClick={()=>navigate('imports')}>{model.isImportPaused?<PauseCircle/>:<Upload/>}<span>{model.isImportPaused?'Paused':'Importing'}</span></button>}
      {!model.isAnyImporting&&!model.isImportPaused&&issueCount>0&&<button type="button" className="import-chip chip-warning" onClick={()=>navigate('imports')}><CircleAlert/><span>{issueCount.toLocaleString()} need review</span></button>}
      <IconButton label={'Theme: '+theme} onClick={()=>setTheme(v=>v==='system'?'light':v==='light'?'dark':'system')}>{themeIcon}</IconButton><span className="topbar-avatar"><Avatar name={model.accountName||'Archive'}/></span>
    </div></header>
    {model.error&&<div className="app-alert" role="alert">{model.error}<button onClick={()=>model.setError(null)}>Dismiss</button></div>}
    <main id="screen-content" className="screen-content" data-active-screen={screen}><div className="screen-outlet" data-screen={screen}><ScreenRouter model={model} screen={screen} onNavigate={navigate} settings={{theme,setTheme,glass,setGlass,animated,setAnimated,textSize,setTextSize,direction,setDirection,collapsed,setCollapsed}}/></div></main>
   </div>
  </div>
  {paletteOpen&&<div className="overlay-scrim" onMouseDown={closePalette}><section className="command-palette glass-3" role="dialog" aria-modal="true" aria-label={paletteStrings.dialog.label} onMouseDown={event=>event.stopPropagation()}>
   <label className="palette-input"><Search/><input autoFocus value={paletteQuery} onChange={event=>setPaletteQuery(event.currentTarget.value)} onKeyDown={handlePaletteKeyDown} placeholder={paletteStrings.dialog.placeholder} aria-label={paletteStrings.dialog.inputLabel} aria-controls="palette-options" aria-activedescendant={paletteEntries[paletteActiveIndex]?'palette-option-'+paletteActiveIndex:undefined}/><kbd>Esc</kbd></label>
   <div className="palette-results" id="palette-options" role="listbox" aria-label={paletteStrings.dialog.resultsLabel}>
    {paletteGroups.map(group=>group.entries.length>0&&<div className="palette-group" key={group.label} role="group" aria-label={group.label}>
     <span className="palette-group-heading">{group.label}</span>
     {group.entries.map(entry=>{const index=paletteEntries.indexOf(entry);return <button type="button" id={'palette-option-'+index} key={entry.id} role="option" aria-selected={index===paletteActiveIndex} disabled={entry.disabled} className={'palette-row'+(index===paletteActiveIndex?' is-active':'')} onMouseEnter={()=>setPaletteActiveIndex(index)} onClick={entry.run}>{entry.icon}<span className="palette-row-copy"><strong dir="auto">{entry.label}</strong><small dir="auto">{entry.description}</small></span><ArrowRight size={16}/></button>;})}
    </div>)}
    {normalizedPaletteQuery.length>=2&&paletteSearching&&<p className="palette-feedback" role="status">{paletteStrings.feedback.searching}</p>}
    {paletteSearchError&&<p className="palette-feedback" role="alert">{paletteStrings.feedback.error}</p>}
    {!paletteEntries.length&&!paletteSearching&&!paletteSearchError&&<p className="palette-feedback">{paletteStrings.feedback.empty}</p>}
   </div>
   <footer className="palette-footer"><span>{paletteStrings.footer.select}</span><span>{paletteStrings.footer.open}</span><span>{paletteStrings.footer.close}</span></footer>
  </section></div>}
  {shortcutsOpen&&<div className="overlay-scrim" onMouseDown={()=>setShortcutsOpen(false)}><Panel className="shortcuts-modal"><div className="panel-heading"><h2>Keyboard shortcuts</h2><IconButton label="Close shortcuts" onClick={()=>setShortcutsOpen(false)}><Keyboard/></IconButton></div>{[['Ctrl K','Open command palette'],['Ctrl B','Toggle sidebar'],['Ctrl Shift L','Cycle theme'],['Ctrl 1–5','Open main workspaces'],['Ctrl ,','Open settings'],['?','Show shortcuts'],['Esc','Close overlay']].map(([key,label])=><div className="shortcut-row" key={key}><kbd>{key}</kbd><span>{label}</span></div>)}</Panel></div>}
 </div>;
}
