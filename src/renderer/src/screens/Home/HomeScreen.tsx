import type { CSSProperties } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useBackups } from '../../state/useBackups';
import { screenStrings, type NavigationKey } from '../../ui/strings.en';
import { getArchiveMediaUrl } from '../../../../shared/archive/media-url';
import { ArrowRight, File, FolderOpen, Images, MessagesSquare, Sparkles, Users, Video } from 'lucide-react';
import { Avatar, Badge, Button, EmptyState, Field, Panel } from '../../ui/components/Primitives';

export function HomeScreen({model,onNavigate}:{model:ArchiveModel;onNavigate:(key:NavigationKey)=>void}){
 const copy=screenStrings.home;
 const backupState=useBackups(model);
 const totals=model.importCoverage?.totals;
 const imported=totals?.completedFiles??0,total=totals?.totalFiles??model.inspection?.totalFiles??0;
 const percent=total?imported/total*100:0;
 const needsReview=(model.importIssueReport?.counts.warning??0)+(model.importIssueReport?.counts.error??0);
 const nonStickerMedia=model.visibleMedia.filter(item=>item.mediaKind!=='sticker');
 const recentMedia=(nonStickerMedia.length?nonStickerMedia:model.visibleMedia).slice(0,5);
 if(!model.inspection)return <div className="home-first-run">
  <Panel className="first-run-card"><div className="first-run-orb" aria-hidden="true"/><Badge tone="success">{copy.privateByDesign}</Badge><h2>{copy.exploreTitle}</h2><p>{copy.firstRunDescription}</p><div className="first-run-actions"><Button variant="primary" leading={<FolderOpen/>} onClick={()=>void backupState.chooseFolder()}>{copy.chooseBackup}</Button></div><span className="privacy-caption">{copy.archiveReadInPlace}</span></Panel>
  {backupState.savedBackups.length>0&&<Panel className="recent-backups-panel"><div className="panel-heading"><h3>{copy.recentBackups}</h3><Button size="small" variant="ghost" onClick={()=>onNavigate('backups')}>{copy.seeAll}</Button></div>{backupState.savedBackups.slice(0,4).map(backup=><button className="backup-row" key={backup.id} onClick={()=>void backupState.openSavedBackup(backup.id)}><Avatar name={backup.accountName}/><span><strong>{backup.accountName}</strong><small>{backup.backupName} · {copy.backupRecordCount(backup.recordsImported)}</small></span><ArrowRight/></button>)}</Panel>}
 </div>;
 return <div className="screen-stack">
  <div className="home-hero-grid"><Panel className="home-hero"><span className="hero-kicker glass-pill">{copy.localArchive} · {model.inspection.archiveName}</span><h2>{copy.archiveHeading(model.accountName)}</h2><p>{copy.archiveDescription}</p><div className="hero-actions"><Button variant="primary" onClick={()=>onNavigate('imports')}>{model.isAnyImporting?copy.viewImport:copy.continueImport}</Button><Button onClick={()=>onNavigate('search')}>{copy.searchArchive}</Button></div><div className="hero-sphere" aria-hidden="true"/></Panel>
   <Panel className="import-overview"><div className="panel-heading"><div><span className="eyebrow">{copy.importProgress}</span><h3>{copy.libraryStatus}</h3></div><Badge tone={model.isAnyImporting?'info':'success'}>{model.isAnyImporting?copy.inProgress:copy.local}</Badge></div><div className="ring-row"><div className="progress-ring" style={{'--progress':percent} as CSSProperties}><div><strong>{Math.round(percent)}%</strong><small>{copy.processed}</small></div></div><div><strong>{imported.toLocaleString()} / {total.toLocaleString()}</strong><span>{copy.filesProcessed}</span><small>{copy.needReview(needsReview)}</small></div></div><Button onClick={()=>onNavigate('imports')}>{copy.viewImportDetails} <ArrowRight size={16}/></Button></Panel>
  </div>
  <div className="stat-grid">{[{label:copy.statMessages,count:model.conversationsTotal,icon:MessagesSquare,key:'conversations' as const},{label:copy.statMedia,count:model.mediaTotal,icon:Images,key:'photos' as const},{label:copy.statPeople,count:model.friendDirectory?.total??0,icon:Users,key:'friends' as const},{label:copy.statPosts,count:model.postTotal,icon:File,key:'activity' as const}].map(item=>{const Icon=item.icon;return <button className="stat-card glass-2" key={item.label} onClick={()=>onNavigate(item.key)}><span className="stat-icon"><Icon/></span><strong>{item.count.toLocaleString()}</strong><small>{item.label}</small><ArrowRight/></button>;})}</div>
  <div className="home-lower-grid"><Panel><div className="panel-heading"><h3>{copy.recentMedia}</h3><Button size="small" variant="ghost" onClick={()=>onNavigate('photos')}>{copy.seeAll}</Button></div><div className="home-media-strip">{recentMedia.map(item=><button key={item.id} className="home-media-item" onClick={()=>void model.openMedia(item)}>{item.mediaKind==='image'||item.mediaKind==='sticker'?<img src={getArchiveMediaUrl(item.id)} alt={item.title??copy.archiveMediaAlt}/>:<span><Video/></span>}</button>)}{model.visibleMedia.length===0&&<EmptyState title={copy.noMediaLoaded} description={copy.importMediaHint} action={<Button onClick={()=>onNavigate('imports')}>{copy.goToImports}</Button>}/>}</div></Panel>
   <Panel className="home-ai-panel"><span className="ai-mark"><Sparkles/></span><span className="eyebrow">{copy.localAI}</span><h3>{copy.askArchive}</h3><p>{copy.aiDescription}</p>{model.aiAssistantStatus?.enabled?<><Field label={copy.askArchive} value={model.assistantQuestion} onChange={model.setAssistantQuestion} placeholder={copy.askPlaceholder} onKeyDown={event=>{if(event.key==='Enter')void model.askArchiveAssistant();}}/><Button variant="primary" loading={model.isAskingAssistant} disabled={!model.assistantQuestion.trim()||model.isAskingAssistant} onClick={()=>void model.askArchiveAssistant()}>{copy.ask}</Button></>:<Button variant="primary" onClick={()=>void model.updateAiAssistantSetting(true)}>{copy.turnOn}</Button>}</Panel>
  </div>
  <Panel><div className="panel-heading"><h3>{copy.yourBackups}</h3><Button size="small" variant="ghost" onClick={()=>onNavigate('backups')}>{copy.manageBackups}</Button></div>{backupState.savedBackups.slice(0,4).map(b=><div className="backup-snapshot-row" key={b.id}><Avatar name={b.accountName}/><span><strong>{b.backupName}</strong><small>{b.createdAt} · {b.filesDiscovered} files</small></span><Badge tone={b.status==='completed'?'success':'warning'}>{b.status}</Badge><Button size="small" onClick={()=>void backupState.openSavedBackup(b.id)}>{copy.open}</Button></div>)}</Panel>
 </div>;
}
