import { useEffect,useRef,useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useImport } from '../../state/useImport';
import { screenStrings } from '../../ui/strings.en';
import { CheckCircle2, Download, Pause, Play } from 'lucide-react';
import { Badge, Button, EmptyState, Panel, ProgressBar } from '../../ui/components/Primitives';

export function ImportsScreen({model}:{model:ArchiveModel}){
 const copy=screenStrings.imports;
 const importState=useImport(model);
 const progress=importState.importProgress,percent=progress&&progress.filesTotal?progress.filesCompleted/progress.filesTotal*100:0,busy=model.isAnyImporting;
 const [progressAnnouncement,setProgressAnnouncement]=useState('');
 const lastProgressAnnouncement=useRef('');
 useEffect(()=>{
  if(!progress){lastProgressAnnouncement.current='';setProgressAnnouncement('');return;}
  const section=copy.progressSectionName(progress.sectionKey);
  let key:string,message:string;
  if(progress.phase==='started'){
   key=progress.sectionKey+':started';
   message=copy.progressStarted(section);
  }else if(progress.phase==='completed'){
   key=progress.sectionKey+':completed';
   message=copy.progressCompleted(section,progress.recordsImported,progress.unsupportedFiles,progress.failedFiles);
  }else{
   const percent=progress.filesTotal>0?Math.min(100,Math.floor(progress.filesCompleted/progress.filesTotal*100)):0;
   const milestone=Math.floor(percent/25)*25;
   if(milestone<25)return;
   key=progress.sectionKey+':progress:'+milestone;
   message=copy.progressMilestone(section,milestone,progress.filesCompleted,progress.filesTotal,progress.recordsImported);
  }
  if(key===lastProgressAnnouncement.current)return;
  lastProgressAnnouncement.current=key;
  setProgressAnnouncement(message);
 },[progress,copy]);
 if(!model.inspection)return <EmptyState title={copy.openBackup} action={<Button variant="primary" onClick={()=>void model.chooseFolder()}>{copy.chooseBackup}</Button>}/>;
 const rows=[[copy.sections.friends,model.importFriends,model.isImportingFriends],[copy.sections.messages,model.importMessages,model.isImportingMessages],[copy.sections.posts,model.importPosts,model.isImportingPosts],[copy.sections.comments,model.importComments,model.isImportingComments],[copy.sections.reactions,model.importReactions,model.isImportingReactions],[copy.sections.photos,model.importPhotosAndVideos,model.isImportingPhotos],[copy.sections.events,model.importEvents,model.isImportingEvents],[copy.sections.marketplace,model.importMarketplace,model.isImportingMarketplace],[copy.sections.savedItems,model.importSavedItems,model.isImportingSavedItems]] as const;
 return <div className="screen-stack"><div className="screen-heading-row"><div><span className="eyebrow">{copy.kicker}</span><h2>{copy.title}</h2><p>{copy.description}</p></div>{busy?<Button leading={model.isImportPaused?<Play/>:<Pause/>} onClick={()=>void model.toggleImportPause()}>{model.isImportPaused?copy.resume:copy.pause}</Button>:<Button variant="primary" loading={model.isImportingAll} onClick={()=>void importState.importAllSupportedData()}>{copy.importAll}</Button>}</div><Panel aria-busy={busy}><div className="panel-heading"><div><span className="eyebrow">{copy.currentRun}</span><h3>{model.isImportPaused?copy.paused:busy?copy.inProgress:copy.status}</h3></div><Badge tone={model.isImportPaused?'warning':busy?'info':'success'}>{model.isImportPaused?copy.pausedBadge:busy?copy.running:copy.ready}</Badge></div><ProgressBar value={percent} label={copy.progress}/><p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{progressAnnouncement}</p><div className="progress-details" aria-busy={busy}><span>{copy.fileProgress(progress?.filesCompleted??0,progress?.filesTotal??0)}</span><span>{(progress?.recordsImported??0).toLocaleString()} {copy.recordsImported}</span></div></Panel><Panel><div className="panel-heading"><h3>{copy.importBySection}</h3><span className="muted">{copy.runSingle}</span></div>{rows.map(([label,run,isRunning])=><div className="import-section-row" key={label}><CheckCircle2/><div><strong>{label}</strong><small>{isRunning?copy.importRunning:copy.usesImporter}</small></div><Badge tone={isRunning?'info':'neutral'}>{isRunning?copy.running:copy.ready}</Badge><Button size="small" disabled={busy&&!isRunning} loading={isRunning} onClick={()=>void run()}>{copy.import}</Button></div>)}</Panel><Panel><div className="panel-heading"><div><h3>{copy.needsAttention}</h3><span className="muted">{copy.attentionHint}</span></div><Button size="small" onClick={()=>{void model.refreshImportIssues();void model.refreshImportCoverage();}}>{copy.refresh}</Button></div><div role="region" aria-label={copy.needsAttention} aria-busy={model.isRefreshingImportIssues||model.isRefreshingImportCoverage}><p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{copy.integrityCount(importState.importIssueReport?.items.length??0)}</p><div className="coverage-grid">{Object.entries(importState.importCoverage?.totals??{}).map(([key,value])=><div key={key}><span>{key.replace(/[A-Z]/g,' $&')}</span><strong>{value.toLocaleString()}</strong></div>)}</div>{importState.importIssueReport?.items.map(issue=><div className="issue-row" key={issue.id}><Badge tone={issue.severity==='error'?'danger':issue.severity==='warning'?'warning':'info'}>{copy.statusValues[issue.severity]}</Badge><span>{issue.safeMessage}</span><small>{issue.sourceFileName??issue.sourcePath??''}</small></div>)}<details><summary>{copy.integrityDiagnostics}</summary><pre>{JSON.stringify(importState.importCoverage?.integrity??{},null,2)}</pre></details><Button size="small" variant="ghost" leading={<Download/>} onClick={()=>void model.exportDiagnosticSample()}>{copy.exportDiagnostic}</Button>{model.diagnosticSampleStatus&&<p>{model.diagnosticSampleStatus}</p>}</div></Panel></div>;
}
