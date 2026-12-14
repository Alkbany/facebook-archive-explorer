import { useEffect,useId,useRef,useState,type ButtonHTMLAttributes,type HTMLAttributes,type InputHTMLAttributes,type KeyboardEvent as ReactKeyboardEvent,type ReactNode } from 'react';
import { ChevronDown,ChevronLeft,ChevronRight,CircleAlert,LoaderCircle,X } from 'lucide-react';

type Variant='primary'|'glass'|'ghost'|'danger';
export function Button({variant='glass',size='normal',loading=false,leading,trailing,className='',children,disabled,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:Variant;size?:'normal'|'small';loading?:boolean;leading?:ReactNode;trailing?:ReactNode}){
 return <button {...props} className={['button','button-'+variant,size==='small'?'button-small':'',className].filter(Boolean).join(' ')} disabled={disabled||loading} aria-busy={loading||undefined}>{loading?<LoaderCircle className="spin"/>:leading}<span>{children}</span>{trailing}</button>;
}
export function IconButton({label,children,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{label:string;children:ReactNode}){
 return <button {...props} type={props.type??'button'} className={['icon-button',className].filter(Boolean).join(' ')} aria-label={label} title={label}>{children}</button>;
}
export function Panel({children,className='',level=2,...props}:HTMLAttributes<HTMLElement>&{level?:1|2|3}){
 return <section {...props} className={['glass-'+level,'panel',className].filter(Boolean).join(' ')}>{children}</section>;
}
export function Badge({children,tone='neutral'}:{children:ReactNode;tone?:'neutral'|'success'|'warning'|'danger'|'info'}){
 return <span className={'badge badge-'+tone}>{children}</span>;
}
export function Avatar({name,size='normal'}:{name:string;size?:'small'|'normal'|'large'}){
 const seed=[...name].reduce((sum,char)=>sum+char.charCodeAt(0),0);
 const initials=name.trim().split(/\s+/).slice(0,2).map(part=>part[0]??'').join('').toLocaleUpperCase()||'?';
 return <span aria-hidden="true" className={'avatar avatar-'+size+' avatar-palette-'+(seed%6)}>{initials}</span>;
}
export function Field({value,onChange,placeholder,label,type='text',className='',onKeyDown}:Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'>&{label:string;value:string;onChange:(value:string)=>void}){
 return <label className={['field',className].filter(Boolean).join(' ')}><span className="sr-only">{label}</span><input type={type} value={value} onChange={event=>onChange(event.currentTarget.value)} placeholder={placeholder} aria-label={label} onKeyDown={onKeyDown}/></label>;
}
export function EmptyState({title='Nothing to show yet',description='Open a backup and import its contents to explore this section.',action}:{title?:string;description?:string;action?:ReactNode}){
 return <div className="empty-state"><span className="empty-icon"><CircleAlert aria-hidden="true"/></span><h3>{title}</h3><p>{description}</p>{action}</div>;
}
export function ProgressBar({value,label}:{value:number;label:string}){
 const bounded=Math.max(0,Math.min(100,value));
 return <div className="progress-wrap"><div className="progress-track" role="progressbar" aria-label={label} aria-valuenow={Math.round(bounded)} aria-valuemin={0} aria-valuemax={100}><span style={{width:bounded+'%'}}/></div><span className="progress-value">{Math.round(bounded)}%</span></div>;
}
export function Pagination({page,total,pageSize,onChange}:{page:number;total:number;pageSize:number;onChange:(page:number)=>void}){
 const pages=Math.max(1,Math.ceil(total/Math.max(1,pageSize))),start=total===0?0:(page-1)*pageSize+1,end=Math.min(total,page*pageSize);
 return <nav className="pagination" aria-label="Pagination"><IconButton label="Previous page" disabled={page<=1} onClick={()=>onChange(Math.max(1,page-1))}><ChevronLeft/></IconButton><span aria-live="polite" aria-atomic="true">{start.toLocaleString()}–{end.toLocaleString()} of {total.toLocaleString()}</span><IconButton label="Next page" disabled={page>=pages} onClick={()=>onChange(Math.min(pages,page+1))}><ChevronRight/></IconButton></nav>
}

export type SelectOption={value:string;label:string;disabled?:boolean};
export function Select({label,value,onChange,options,placeholder='Select an option',disabled=false,error,hint,className=''}:{
 label:string;value:string;onChange:(value:string)=>void;options:readonly SelectOption[];placeholder?:string;disabled?:boolean;error?:string;hint?:string;className?:string
}){
 const generatedId=useId();
 const selectId='select-'+generatedId;
 const messageId=error?selectId+'-error':hint?selectId+'-hint':undefined;
 return <div className={['control-field',className].filter(Boolean).join(' ')}>
  <label className="control-label" htmlFor={selectId}>{label}</label>
  <select id={selectId} className="control-select" value={value} disabled={disabled} onChange={event=>onChange(event.currentTarget.value)} aria-invalid={error?true:undefined} aria-describedby={messageId}>
   <option value="" disabled>{placeholder}</option>
   {options.map(option=><option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
  </select>
  {error&&<span className="control-error" id={messageId}>{error}</span>}
  {!error&&hint&&<span className="control-hint" id={messageId}>{hint}</span>}
 </div>;
}
export function Switch({label,checked,onChange,disabled=false,hint,className=''}:{
 label:string;checked:boolean;onChange:(checked:boolean)=>void;disabled?:boolean;hint?:string;className?:string
}){
 const generatedId=useId();
 const labelId='switch-'+generatedId;
 const hintId=hint?labelId+'-hint':undefined;
 return <div className={['switch-field',className].filter(Boolean).join(' ')}>
  <div className="switch-copy"><span id={labelId}>{label}</span>{hint&&<small id={hintId}>{hint}</small>}</div>
  <button type="button" role="switch" className="switch" aria-labelledby={labelId} aria-describedby={hintId} aria-checked={checked} disabled={disabled} onClick={()=>onChange(!checked)}><span aria-hidden="true"/></button>
 </div>;
}
export type TabOption={value:string;label:string;disabled?:boolean};
export function Tabs({id,label,tabs,value,onChange,className=''}:{
 id:string;label:string;tabs:readonly TabOption[];value:string;onChange:(value:string)=>void;className?:string
}){
 const tabRefs=useRef<Array<HTMLButtonElement|null>>([]);
 const selectedIndex=tabs.findIndex(tab=>tab.value===value&&!tab.disabled);
 const firstEnabledIndex=tabs.findIndex(tab=>!tab.disabled);
 const tabStopIndex=selectedIndex>=0?selectedIndex:firstEnabledIndex;
 const handleKeyDown=(event:ReactKeyboardEvent<HTMLButtonElement>,currentIndex:number)=>{
  const enabledIndexes=tabs.map((tab,index)=>tab.disabled?-1:index).filter(index=>index>=0);
  if(!enabledIndexes.length)return;
  const currentPosition=enabledIndexes.indexOf(currentIndex);
  let nextIndex:number|undefined;
  if(event.key==='Home')nextIndex=enabledIndexes[0];
  else if(event.key==='End')nextIndex=enabledIndexes[enabledIndexes.length-1];
  else if(event.key==='ArrowRight')nextIndex=enabledIndexes[(Math.max(0,currentPosition)+1)%enabledIndexes.length];
  else if(event.key==='ArrowLeft')nextIndex=enabledIndexes[(Math.max(0,currentPosition)-1+enabledIndexes.length)%enabledIndexes.length];
  if(nextIndex!==undefined){event.preventDefault();onChange(tabs[nextIndex].value);tabRefs.current[nextIndex]?.focus();}
 };
 return <div className={['segmented-control','kit-tabs',className].filter(Boolean).join(' ')} role="tablist" aria-label={label}>
  {tabs.map((tab,index)=>{
   const selected=tab.value===value;
   return <button key={tab.value} ref={element=>{tabRefs.current[index]=element;}} id={id+'-tab-'+index} type="button" role="tab" aria-selected={selected} aria-controls={id+'-panel'} tabIndex={index===tabStopIndex?0:-1} disabled={tab.disabled} className={selected?'is-active':''} onClick={()=>onChange(tab.value)} onKeyDown={event=>handleKeyDown(event,index)}>{tab.label}</button>;
  })}
 </div>;
}
export function TabPanel({id,labelledBy,children,className='',...props}:HTMLAttributes<HTMLDivElement>&{labelledBy:string;children:ReactNode}){
 return <div {...props} id={id} role="tabpanel" aria-labelledby={labelledBy} tabIndex={0} className={['tab-panel',className].filter(Boolean).join(' ')}>{children}</div>;
}
export function Toast({tone='info',title,children,className=''}:{
 tone?:'success'|'info'|'warning'|'error';title?:string;children:ReactNode;className?:string
}){
 const isError=tone==='error';
 return <div className={['toast','toast-'+tone,className].filter(Boolean).join(' ')} role={isError?'alert':'status'} aria-live={isError?'assertive':'polite'} aria-atomic="true">
  {title&&<strong>{title}</strong>}
  <span>{children}</span>
 </div>;
}

export type MenuItem={id:string;label:string;onSelect:()=>void;disabled?:boolean;tone?:'normal'|'danger'};
export function Menu({label,items,disabled=false,align='end'}:{
 label:string;items:readonly MenuItem[];disabled?:boolean;align?:'start'|'end'
}){
 const generatedId=useId();
 const triggerId='menu-trigger-'+generatedId;
 const menuId='menu-'+generatedId;
 const rootRef=useRef<HTMLDivElement>(null);
 const triggerRef=useRef<HTMLButtonElement>(null);
 const itemRefs=useRef<Array<HTMLButtonElement|null>>([]);
 const [open,setOpen]=useState(false);
 const enabledIndexes=items.map((item,index)=>item.disabled?-1:index).filter(index=>index>=0);
 const focusItem=(index:number)=>itemRefs.current[index]?.focus();
 const closeMenu=(restoreFocus:boolean)=>{
  setOpen(false);
  if(restoreFocus)triggerRef.current?.focus();
 };
 useEffect(()=>{
  if(open&&enabledIndexes.length)focusItem(enabledIndexes[0]);
 },[open,items.length]);
 useEffect(()=>{
  if(!open)return;
  const handleOutsidePointer=(event:PointerEvent)=>{
   const target=event.target;
   if(target instanceof Node&&!rootRef.current?.contains(target))setOpen(false);
  };
  document.addEventListener('pointerdown',handleOutsidePointer);
  return()=>document.removeEventListener('pointerdown',handleOutsidePointer);
 },[open]);
 const moveFocus=(current:number,direction:-1|1)=>{
  if(!enabledIndexes.length)return;
  const position=enabledIndexes.indexOf(current);
  const next=enabledIndexes[(Math.max(0,position)+direction+enabledIndexes.length)%enabledIndexes.length];
  focusItem(next);
 };
 const handleItemKeyDown=(event:ReactKeyboardEvent<HTMLButtonElement>,index:number)=>{
  if(event.key==='ArrowDown'){event.preventDefault();moveFocus(index,1);}
  else if(event.key==='ArrowUp'){event.preventDefault();moveFocus(index,-1);}
  else if(event.key==='Home'){event.preventDefault();focusItem(enabledIndexes[0]);}
  else if(event.key==='End'){event.preventDefault();focusItem(enabledIndexes[enabledIndexes.length-1]);}
  else if(event.key==='Escape'){event.preventDefault();closeMenu(true);}
  else if(event.key==='Tab'){setOpen(false);}
 };
 return <div ref={rootRef} className="menu-root" onBlurCapture={event=>{
  const next=event.relatedTarget;
  if(!(next instanceof Node)||!event.currentTarget.contains(next))setOpen(false);
 }}>
  <button ref={triggerRef} id={triggerId} type="button" className="menu-trigger" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId} disabled={disabled} onClick={()=>setOpen(value=>!value)} onKeyDown={event=>{
   if(event.key==='ArrowDown'){event.preventDefault();setOpen(true);}
   else if(event.key==='ArrowUp'){event.preventDefault();setOpen(true);requestAnimationFrame(()=>focusItem(enabledIndexes[enabledIndexes.length-1]));}
   else if(event.key==='Escape'&&open){event.preventDefault();closeMenu(true);}
  }}>{label}<ChevronDown aria-hidden="true"/></button>
  {open&&<div id={menuId} className={'menu-surface menu-align-'+align} role="menu" aria-labelledby={triggerId}>
   {items.map((item,index)=><button key={item.id} ref={element=>{itemRefs.current[index]=element;}} type="button" role="menuitem" className={'menu-item'+(item.tone==='danger'?' menu-item-danger':'')} disabled={item.disabled} tabIndex={-1} onKeyDown={event=>handleItemKeyDown(event,index)} onClick={()=>{setOpen(false);item.onSelect();}}>{item.label}</button>)}
  </div>}
 </div>;
}


export function Tooltip({content,children,className=''}:{
 content:string;children:(describedById:string)=>ReactNode;className?:string
}){
 const generatedId=useId();
 const tooltipId='tooltip-'+generatedId;
 return <span className={['tooltip-root',className].filter(Boolean).join(' ')}>
  {children(tooltipId)}
  <span id={tooltipId} role="tooltip" className="tooltip-content">{content}</span>
 </span>;
}
export type SkeletonVariant='text'|'line'|'avatar'|'card';
export function Skeleton({variant='text',className=''}:{variant?:SkeletonVariant;className?:string}){
 return <span aria-hidden="true" className={['skeleton','skeleton-'+variant,className].filter(Boolean).join(' ')}/>;
}


const dialogFocusableSelector='a[href],button:not(:disabled),input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),video[controls],audio[controls],[tabindex]:not([tabindex="-1"])';

export function Dialog({open,onClose,label,children,className='',overlayClassName='',closeOnBackdrop=true}:{
 open:boolean;onClose:()=>void;label:string;children:ReactNode;className?:string;overlayClassName?:string;closeOnBackdrop?:boolean
}){
 const surfaceRef=useRef<HTMLElement>(null);
 const onCloseRef=useRef(onClose);
 onCloseRef.current=onClose;

 useEffect(()=>{
  if(!open)return;
  const previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const previousBodyOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const surface=surfaceRef.current;
  const getFocusable=()=>Array.from(surface?.querySelectorAll<HTMLElement>(dialogFocusableSelector)??[])
   .filter(element=>!element.hasAttribute('hidden')&&element.getAttribute('aria-hidden')!=='true');
  const initialFocus=surface?.querySelector<HTMLElement>('[autofocus]')??getFocusable()[0]??surface;
  initialFocus?.focus();

  const handleKeyDown=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){
    event.preventDefault();
    onCloseRef.current();
    return;
   }
   if(event.key!=='Tab'||!surface)return;
   const focusable=getFocusable();
   if(!focusable.length){event.preventDefault();surface.focus();return;}
   const first=focusable[0],last=focusable[focusable.length-1],active=document.activeElement;
   if(event.shiftKey&&(active===first||!surface.contains(active))){
    event.preventDefault();
    last.focus();
   }else if(!event.shiftKey&&(active===last||!surface.contains(active))){
    event.preventDefault();
    first.focus();
   }
  };
  document.addEventListener('keydown',handleKeyDown,true);
  return ()=>{
   document.removeEventListener('keydown',handleKeyDown,true);
   document.body.style.overflow=previousBodyOverflow;
   if(previousFocus?.isConnected)previousFocus.focus();
  };
 },[open]);

 if(!open)return null;
 return <div className={['overlay-scrim',overlayClassName].filter(Boolean).join(' ')} onMouseDown={event=>{
  if(closeOnBackdrop&&event.target===event.currentTarget)onCloseRef.current();
 }}>
  <section ref={surfaceRef} className={['dialog-surface',className].filter(Boolean).join(' ')} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{children}</section>
 </div>;
}

export function Drawer({open,onClose,title,children,className=''}:{
 open:boolean;onClose:()=>void;title:string;children:ReactNode;className?:string
}){
 return <Dialog open={open} onClose={onClose} label={title} overlayClassName="drawer-overlay" className={['drawer-surface','glass-3',className].filter(Boolean).join(' ')}>
  <header className="drawer-heading"><h2>{title}</h2><IconButton label={'Close '+title} onClick={onClose}><X/></IconButton></header>
  <div className="drawer-content">{children}</div>
 </Dialog>;
}
