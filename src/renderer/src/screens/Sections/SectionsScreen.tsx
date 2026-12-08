import { useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useSections } from '../../state/useSections';
import { dateText } from '../shared';
import type { NavigationKey } from '../../ui/strings.en';
import { Badge, Button, EmptyState, Panel } from '../../ui/components/Primitives';

export function SectionsScreen({model,section,onNavigate}:{model:ArchiveModel;section:'groups'|'events'|'marketplace'|'saved-items'|'other';onNavigate:(key:NavigationKey)=>void}){
 const sectionState=useSections(model);
 const [selected,setSelected]=useState<number|null>(null),[sectionKey,setSectionKey]=useState(model.fallbackSectionKey);
 if(!model.inspection)return <EmptyState title="Open a backup to browse archive sections"/>;
 const fallback=section==='other'||section==='groups';
 const fallbackItems=sectionState.fallbackRecords?.records??[];
 const title=section==='saved-items'?'Saved items':section[0].toUpperCase()+section.slice(1);
 const empty=fallbackItems.length===0&&section==='groups'?'No groups found':'No '+title.toLowerCase()+' found';
 if(fallback)return <div className="sections-layout"><Panel><h2>{title}</h2>{section==='other'?sectionState.fallbackSections.map(item=><button className={'section-index-row'+(sectionKey===item.sectionKey?' is-selected':'')} key={item.sectionKey} onClick={()=>{setSectionKey(item.sectionKey);model.setFallbackSectionKey(item.sectionKey);void model.loadFallbackArchiveRecords(item.sectionKey,1,model.fallbackQuery);}}><span>{item.sectionKey.replaceAll('_',' ')}</span><Badge>{item.recordCount}</Badge></button>):<p>Groups are preserved in the fallback records available in this archive.</p>}</Panel><Panel><h3>{section==='other'?sectionKey||title:title}</h3>{fallbackItems.map((record,index)=><button className="section-record-row" key={record.id} onClick={()=>setSelected(index)}><span><strong>{record.title??record.sectionKey}</strong><small>{record.body??record.sourcePath}</small></span><Badge>{record.recordType}</Badge></button>)}{selected!==null&&fallbackItems[selected]&&<details open><summary>Original data</summary><pre>{fallbackItems[selected].payloadPreview}</pre></details>}{!fallbackItems.length&&<EmptyState title={empty} description="This backup may not include this section, or it has not been imported yet." action={<Button onClick={()=>onNavigate('imports')}>Go to imports</Button>}/>}</Panel></div>;
 const records=section==='events'?sectionState.eventRecords:section==='marketplace'?sectionState.marketplaceListings:sectionState.savedItems;
 return <div className="sections-layout"><Panel><h2>{title}</h2><p className="muted">Records imported from this archive section appear here.</p></Panel><Panel>{section==='events'&&sectionState.eventRecords.map(item=><article className="section-record-row" key={item.id}><span><strong>{item.title}</strong><small>{item.description??item.locationName??item.rsvp}</small></span><Badge>{dateText(item.startDateRaw)}</Badge></article>)}{section==='marketplace'&&sectionState.marketplaceListings.map(item=><article className="section-record-row" key={item.id}><span><strong>{item.title}</strong><small>{item.price??item.description??item.category}</small></span><Badge>{item.marketplace??'Marketplace'}</Badge></article>)}{section==='saved-items'&&sectionState.savedItems.map(item=><article className="section-record-row" key={item.id}><span><strong>{item.title}</strong><small>{item.description??item.contexts.map(x=>x.name).filter(Boolean).join(', ')}</small></span><Badge>{dateText(item.savedDateRaw)}</Badge></article>)}{records.length===0&&<EmptyState title={empty} description="This backup may not include any, or they have not been imported yet." action={<Button onClick={()=>onNavigate('imports')}>Go to imports</Button>}/>}</Panel></div>;
}
