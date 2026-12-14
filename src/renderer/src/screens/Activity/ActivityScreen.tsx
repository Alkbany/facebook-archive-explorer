import { useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useActivity } from '../../state/useActivity';
import { dateText } from '../shared';
import { Badge, Button, EmptyState, Field, Pagination, Panel } from '../../ui/components/Primitives';

export function ActivityScreen({model}:{model:ArchiveModel}){
 const activityState=useActivity(model);
 const [tab,setTab]=useState<'posts'|'comments'|'reactions'|'other'>('posts'),[query,setQuery]=useState('');
 if(!model.inspection)return <EmptyState title="Open a backup to browse activity"/>;
 const load=(value:'posts'|'comments'|'reactions'|'other',page=1)=>{setTab(value);if(value==='posts')void model.loadPostActivity(page,query);if(value==='comments')void model.loadCommentActivity(page,query);if(value==='reactions')void model.loadReactionActivity(page,query);if(value==='other')void model.loadOtherActivity(page,query);};
 const records=tab==='posts'?activityState.postRecords.map(x=>({id:x.id,title:x.activityRaw??'Post',body:x.bodyRaw??'',date:x.dateRaw,path:x.sourcePath})):tab==='comments'?activityState.commentRecords.map(x=>({id:x.id,title:x.activityRaw??'Comment',body:x.bodyRaw??'',date:x.dateRaw,path:x.sourcePath})):tab==='reactions'?activityState.reactionRecords.map(x=>({id:x.id,title:x.reactionType??'Reaction',body:x.descriptionRaw??'',date:x.dateRaw,path:x.sourcePath})):activityState.otherActivityRecords.map(x=>({id:x.id,title:x.title,body:x.body??'',date:x.dateRaw,path:x.sourcePath}));
 const total=tab==='posts'?activityState.postTotal:tab==='comments'?activityState.commentTotal:tab==='reactions'?activityState.reactionTotal:activityState.otherActivityTotal;
 const page=tab==='posts'?activityState.postPage:tab==='comments'?activityState.commentPage:tab==='reactions'?activityState.reactionPage:activityState.otherActivityPage;
 return <div className="screen-stack"><Panel className="screen-toolbar"><div className="segmented-control" role="group" aria-label="Activity type">{(['posts','comments','reactions','other'] as const).map(value=><button type="button" key={value} aria-pressed={tab===value} className={tab===value?'is-active':''} onClick={()=>load(value)}>{value==='other'?'Other activity':value[0].toUpperCase()+value.slice(1)}</button>)}</div><Field label="Filter activity" value={query} onChange={setQuery} placeholder="Find text in this section" onKeyDown={event=>{if(event.key==='Enter')load(tab);}}/><Button size="small" onClick={()=>load(tab)}>Apply filter</Button></Panel><div className="activity-list">{records.map(item=><Panel level={1} key={item.id} className="activity-record"><div className="activity-record-meta"><Badge>{tab}</Badge><time>{dateText(item.date)}</time></div><h3>{item.title}</h3>{item.body&&<p dir="auto">{item.body}</p>}<small className="record-source"><bdi dir="ltr">{item.path}</bdi></small></Panel>)}{!records.length&&<EmptyState title="No activity found" description="Import the related section or change the filter."/>}</div><Pagination page={page} total={total} pageSize={50} onChange={next=>load(tab,next)}/></div>;
}
