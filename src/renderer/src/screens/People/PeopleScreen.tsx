import { useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { usePeople } from '../../state/usePeople';
import { screenStrings } from '../../ui/strings.en';
import { dateText } from '../shared';
import { Avatar, Badge, Button, EmptyState, Field, Pagination, Panel } from '../../ui/components/Primitives';

export function PeopleScreen({model}:{model:ArchiveModel}){
 const copy=screenStrings.people;
 const peopleState=usePeople(model);
 const [query,setQuery]=useState(model.friendQuery);
 if(!model.inspection)return <EmptyState title={copy.openBackup}/>;
 const values=['all','friend','received','sent','rejected','removed'] as const;
 return <div className="screen-stack"><Panel className="screen-toolbar"><div className="segmented-control" role="group" aria-label={copy.statusLabel}>{values.map(value=><button type="button" key={value} aria-pressed={peopleState.friendTypeFilter===value} className={peopleState.friendTypeFilter===value?'is-active':''} onClick={()=>{model.setFriendTypeFilter(value);void peopleState.loadFriendsDirectory(value,query,1);}}>{copy.filters[value]}</button>)}</div><Field label={copy.searchPeople} value={query} onChange={setQuery} placeholder={copy.searchPlaceholder} onKeyDown={event=>{if(event.key==='Enter')void peopleState.loadFriendsDirectory(peopleState.friendTypeFilter,query,1);}}/><Button size="small" onClick={()=>void peopleState.loadFriendsDirectory(peopleState.friendTypeFilter,query,1)}>{copy.search}</Button></Panel><Panel role="region" aria-label={copy.resultsLabel} aria-busy={model.isLoadingFriends}><p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{copy.resultCount(peopleState.friendDirectory?.total??0)}</p><div className="record-table-head"><span>{copy.person}</span><span>{copy.status}</span><span>{copy.date}</span><span>{copy.source}</span></div>{peopleState.friendDirectory?.records.map(person=><div className="person-row" key={person.id}><span className="person-name"><Avatar name={person.nameRaw}/><strong>{person.nameRaw}</strong></span><Badge tone={person.recordType==='friend'?'success':'neutral'}>{person.recordType}</Badge><span>{dateText(person.dateRaw)}</span><small className="record-source"><bdi dir="ltr">{person.sourcePath}</bdi></small></div>)}{!peopleState.friendDirectory?.records.length&&<EmptyState title={copy.noPeople} description={copy.noPeopleHint} action={<Button onClick={()=>model.setActiveNavigation('imports')}>{copy.goToImports}</Button>}/>}</Panel>{peopleState.friendDirectory&&<Pagination page={peopleState.friendDirectory.page} total={peopleState.friendDirectory.total} pageSize={peopleState.friendDirectory.pageSize} onChange={page=>void peopleState.loadFriendsDirectory(peopleState.friendTypeFilter,query,page)}/>}</div>;
}
