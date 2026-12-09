import type { ArchiveModel } from '../../state/useArchive';
import { useBackups } from '../../state/useBackups';
import { Archive, FolderOpen } from 'lucide-react';
import { Avatar, Badge, Button, EmptyState, Panel } from '../../ui/components/Primitives';

export function BackupsScreen({model}:{model:ArchiveModel}){
 const backupState=useBackups(model);
 const grouped=new Map<string,typeof backupState.savedBackups>();
 for(const backup of backupState.savedBackups)grouped.set(backup.accountName,[...(grouped.get(backup.accountName)??[]),backup]);
 return <div className="screen-stack"><div className="screen-heading-row"><div><span className="eyebrow">LOCAL SNAPSHOTS</span><h2>Your backups</h2><p>Each snapshot stays separate. Importing never silently merges backups.</p></div><Button variant="primary" leading={<FolderOpen/>} onClick={()=>void backupState.chooseFolder()}>Add a backup</Button></div>{[...grouped.entries()].map(([account,items])=><Panel className="backup-account-panel" key={account}><div className="backup-account-heading"><Avatar name={account} size="large"/><div><h3>{account}</h3><span>{items.length} saved snapshots</span></div></div>{items.map(item=><div className="backup-snapshot-row" key={item.id}><span className="snapshot-icon"><Archive/></span><div><strong>{item.backupName}</strong><small>{item.createdAt} · {item.filesDiscovered.toLocaleString()} files · {item.recordsImported.toLocaleString()} records</small></div><Badge tone={item.status==='completed'?'success':'warning'}>{item.status}</Badge><Button size="small" onClick={()=>void backupState.openSavedBackup(item.id)}>Open</Button></div>)}</Panel>)}{!backupState.savedBackups.length&&<EmptyState title="No saved backups yet" description="Choose the folder or ZIP file that you exported from Facebook." action={<Button variant="primary" onClick={()=>void backupState.chooseFolder()}>Choose backup</Button>}/>}</div>;
}
