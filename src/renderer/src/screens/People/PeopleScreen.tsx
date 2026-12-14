import { useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { usePeople } from '../../state/usePeople';
import { dateText } from '../shared';
import { Avatar, Badge, Button, EmptyState, Field, Pagination, Panel } from '../../ui/components/Primitives';

export function PeopleScreen({model}:{model:ArchiveModel}){
 const peopleState=usePeople(model);
 const [query,setQuery]=useState(model.friendQuery);
 if(!model.inspection)return <EmptyState title="Open a backup to browse people"/>;
 const values=['all','friend','received','sent','rejected','removed'] as const;
 return <div className="screen-stack"><Panel className="screen-toolbar"><div className="segmented-control" role="group" aria-label="Friend status">{values.map(value=><button type="button" key={value} aria-pressed={peopleState.friendTypeFilter===value} className={peopleState.friendTypeFilter===value?'is-active':''} onClick={()=>{model.setFriendTypeFilter(value);void peopleState.loadFriendsDirectory(value,query,1);}}>{value==='all'?'Everyone':value[0].toUpperCase()+value.slice(1)}</button>)}</div><Field label="Search people" value={query} onChange={setQuery} placeholder="Find a person" onKeyDown={event=>{if(event.key==='Enter')void peopleState.loadFriendsDirectory(peopleState.friendTypeFilter,query,1);}}/><Button size="small" onClick={()=>void peopleState.loadFriendsDirectory(peopleState.friendTypeFilter,query,1)}>Search</Button></Panel><Panel><div className="record-table-head"><span>Person</span><span>Status</span><span>Date</span><span>Source</span></div>{peopleState.friendDirectory?.records.map(person=><div className="person-row" key={person.id}><span className="person-name"><Avatar name={person.nameRaw}/><strong>{person.nameRaw}</strong></span><Badge tone={person.recordType==='friend'?'success':'neutral'}>{person.recordType}</Badge><span>{dateText(person.dateRaw)}</span><small className="record-source"><bdi dir="ltr">{person.sourcePath}</bdi></small></div>)}{!peopleState.friendDirectory?.records.length&&<EmptyState title="No people found" description="Change the filter or import Friends." action={<Button onClick={()=>model.setActiveNavigation('imports')}>Go to imports</Button>}/>}</Panel>{peopleState.friendDirectory&&<Pagination page={peopleState.friendDirectory.page} total={peopleState.friendDirectory.total} pageSize={peopleState.friendDirectory.pageSize} onChange={page=>void peopleState.loadFriendsDirectory(peopleState.friendTypeFilter,query,page)}/>}</div>;
}
