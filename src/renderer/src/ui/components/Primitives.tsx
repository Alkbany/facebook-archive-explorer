import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { ChevronLeft,ChevronRight,CircleAlert,LoaderCircle } from 'lucide-react';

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
 return <div className="pagination" aria-label="Pagination"><IconButton label="Previous page" disabled={page<=1} onClick={()=>onChange(Math.max(1,page-1))}><ChevronLeft/></IconButton><span>{start.toLocaleString()}–{end.toLocaleString()} of {total.toLocaleString()}</span><IconButton label="Next page" disabled={page>=pages} onClick={()=>onChange(Math.min(pages,page+1))}><ChevronRight/></IconButton></div>;
}
