import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useBackups } from '../../state/useBackups';
import type { NavigationKey } from '../../ui/strings.en';
import { getArchiveMediaUrl } from '../../../../shared/archive/media-url';
import { ArrowRight, File, FileArchive, FolderOpen, Images, MessagesSquare, Sparkles, Users, Video } from 'lucide-react';
import { Avatar, Badge, Button, EmptyState, Field, Panel } from '../../ui/components/Primitives';

export function HomeScreen({model,onNavigate}:{model:ArchiveModel;onNavigate:(key:NavigationKey)=>void}){
 const backupState=useBackups(model);
 const [ask,setAsk]=useState('');
 const totals=model.importCoverage?.totals;
 const imported=totals?.completedFiles??0,total=totals?.totalFiles??model.inspection?.totalFiles??0;
 const percent=total?imported/total*100:0;
 const needsReview=(model.importIssueReport?.counts.warning??0)+(model.importIssueReport?.counts.error??0);
 const nonStickerMedia=model.visibleMedia.filter(item=>item.mediaKind!=='sticker');
 const recentMedia=(nonStickerMedia.length?nonStickerMedia:model.visibleMedia).slice(0,5);
 if(!model.inspection)return <div className="home-first-run">
  <Panel className="first-run-card"><div className="first-run-orb" aria-hidden="true"/><Badge tone="success">Private by design</Badge><h2>Explore your Facebook archive</h2><p>Choose the folder or ZIP file you downloaded from Facebook. Everything stays on this PC, and your original files are never changed.</p><div className="first-run-actions"><Button variant="primary" leading={<FolderOpen/>} onClick={()=>void backupState.chooseFolder()}>Choose folder</Button><Button leading={<FileArchive/>} onClick={()=>void backupState.chooseFolder()}>Choose ZIP file</Button></div><span className="privacy-caption">Your archive is read in place. Nothing is uploaded.</span></Panel>
  {backupState.savedBackups.length>0&&<Panel className="recent-backups-panel"><div className="panel-heading"><h3>Recent backups</h3><Button size="small" variant="ghost" onClick={()=>onNavigate('backups')}>See all</Button></div>{backupState.savedBackups.slice(0,4).map(backup=><button className="backup-row" key={backup.id} onClick={()=>void backupState.openSavedBackup(backup.id)}><Avatar name={backup.accountName}/><span><strong>{backup.accountName}</strong><small>{backup.backupName} · {backup.recordsImported.toLocaleString()} records</small></span><ArrowRight/></button>)}</Panel>}
 </div>;
 return <div className="screen-stack">
  <div className="home-hero-grid"><Panel className="home-hero"><span className="hero-kicker glass-pill">LOCAL ARCHIVE · {model.inspection.archiveName}</span><h2>{model.accountName}'s archive</h2><p>Your Facebook history is open on this PC. Browse records, search conversations and review the source files without changing the original export.</p><div className="hero-actions"><Button variant="primary" onClick={()=>onNavigate('imports')}>{model.isAnyImporting?'View import':'Continue import'}</Button><Button onClick={()=>onNavigate('search')}>Search archive</Button></div><div className="hero-sphere" aria-hidden="true"/></Panel>
   <Panel className="import-overview"><div className="panel-heading"><div><span className="eyebrow">IMPORT PROGRESS</span><h3>Library status</h3></div><Badge tone={model.isAnyImporting?'info':'success'}>{model.isAnyImporting?'In progress':'Local'}</Badge></div><div className="ring-row"><div className="progress-ring" style={{'--progress':percent} as CSSProperties}><div><strong>{Math.round(percent)}%</strong><small>processed</small></div></div><div><strong>{imported.toLocaleString()} / {total.toLocaleString()}</strong><span>files processed</span><small>{needsReview.toLocaleString()} need review</small></div></div><Button onClick={()=>onNavigate('imports')}>View import details <ArrowRight size={16}/></Button></Panel>
  </div>
  <div className="stat-grid">{[{label:'Messages',count:model.conversationsTotal,icon:MessagesSquare,key:'conversations' as const},{label:'Media',count:model.mediaTotal,icon:Images,key:'photos' as const},{label:'People',count:model.friendDirectory?.total??0,icon:Users,key:'friends' as const},{label:'Posts',count:model.postTotal,icon:File,key:'activity' as const}].map(item=>{const Icon=item.icon;return <button className="stat-card glass-2" key={item.label} onClick={()=>onNavigate(item.key)}><span className="stat-icon"><Icon/></span><strong>{item.count.toLocaleString()}</strong><small>{item.label}</small><ArrowRight/></button>;})}</div>
  <div className="home-lower-grid"><Panel><div className="panel-heading"><h3>Recent media</h3><Button size="small" variant="ghost" onClick={()=>onNavigate('photos')}>See all</Button></div><div className="home-media-strip">{recentMedia.map(item=><button key={item.id} className="home-media-item" onClick={()=>void model.openMedia(item)}>{item.mediaKind==='image'||item.mediaKind==='sticker'?<img src={getArchiveMediaUrl(item.id)} alt={item.title??'Archive media'}/>:<span><Video/></span>}</button>)}{model.visibleMedia.length===0&&<EmptyState title="No media loaded" description="Import photos and videos to see them here." action={<Button onClick={()=>onNavigate('imports')}>Go to imports</Button>}/>}</div></Panel>
   <Panel className="home-ai-panel"><span className="ai-mark"><Sparkles/></span><span className="eyebrow">LOCAL AI</span><h3>Ask your archive</h3><p>Get answers from your own archive. The model runs on this PC.</p>{model.aiAssistantStatus?.enabled?<><Field label="Ask your archive" value={ask} onChange={setAsk} placeholder="Ask anything about your archive"/><Button variant="primary" loading={model.isAskingAssistant} onClick={()=>{model.setAssistantQuestion(ask);void model.askArchiveAssistant();}}>Ask</Button></>:<Button variant="primary" onClick={()=>void model.updateAiAssistantSetting(true)}>Turn on</Button>}</Panel>
  </div>
  <Panel><div className="panel-heading"><h3>Your backups</h3><Button size="small" variant="ghost" onClick={()=>onNavigate('backups')}>Manage backups</Button></div>{backupState.savedBackups.slice(0,4).map(b=><div className="backup-snapshot-row" key={b.id}><Avatar name={b.accountName}/><span><strong>{b.backupName}</strong><small>{b.createdAt} · {b.filesDiscovered} files</small></span><Badge tone={b.status==='completed'?'success':'warning'}>{b.status}</Badge><Button size="small" onClick={()=>void backupState.openSavedBackup(b.id)}>Open</Button></div>)}</Panel>
 </div>;
}
