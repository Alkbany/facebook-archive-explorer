import type { ArchiveModel } from '../../state/useArchive';
import { useBackups } from '../../state/useBackups';
import { screenStrings } from '../../ui/strings.en';
import { Archive, FolderOpen } from 'lucide-react';
import { Avatar, Badge, Button, EmptyState, Panel } from '../../ui/components/Primitives';

export function BackupsScreen({model}:{model:ArchiveModel}){
 const copy=screenStrings.backups;
 const backupState=useBackups(model);
 const grouped=new Map<string,typeof backupState.savedBackups>();
 for(const backup of backupState.savedBackups)grouped.set(backup.accountName,[...(grouped.get(backup.accountName)??[]),backup]);
 return <div className="screen-stack"><div className="screen-heading-row"><div><span className="eyebrow">{copy.kicker}</span><h2>{copy.title}</h2><p>{copy.description}</p></div><Button variant="primary" leading={<FolderOpen/>} onClick={()=>void backupState.chooseFolder()}>{copy.addBackup}</Button></div>{[...grouped.entries()].map(([account,items])=><Panel className="backup-account-panel" key={account}><div className="backup-account-heading"><Avatar name={account} size="large"/><div><h3>{account}</h3><span>{copy.savedSnapshots(items.length)}</span></div></div>{items.map(item=><div className="backup-snapshot-row" key={item.id}><span className="snapshot-icon"><Archive/></span><div><strong>{item.backupName}</strong><small>{item.createdAt} · {item.filesDiscovered.toLocaleString()} files · {item.recordsImported.toLocaleString()} records</small></div><Badge tone={item.status==='completed'?'success':'warning'}>{item.status}</Badge><Button size="small" onClick={()=>void backupState.openSavedBackup(item.id)}>{copy.open}</Button></div>)}</Panel>)}{!backupState.savedBackups.length&&<EmptyState title={copy.noBackups} description={copy.noBackupsHint} action={<Button variant="primary" onClick={()=>void backupState.chooseFolder()}>{copy.chooseBackup}</Button>}/>}</div>;
}
