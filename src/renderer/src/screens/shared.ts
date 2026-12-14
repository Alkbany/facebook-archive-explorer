export type NavigationKey = 'overview'|'conversations'|'photos'|'friends'|'activity'|'search'|'files'|'groups'|'events'|'marketplace'|'saved-items'|'other'|'imports'|'compare'|'backups'|'settings';
export interface SettingsProps {
 theme:'system'|'light'|'dark';setTheme:(value:'system'|'light'|'dark')=>void;
 glass:boolean;setGlass:(value:boolean)=>void;animated:boolean;setAnimated:(value:boolean)=>void;
 textSize:'100'|'110'|'125';setTextSize:(value:'100'|'110'|'125')=>void;
 direction:'auto'|'ltr'|'rtl';setDirection:(value:'auto'|'ltr'|'rtl')=>void;
 collapsed:boolean;setCollapsed:(value:boolean)=>void;
}
export function dateText(value:string|null|undefined){
 if(!value)return 'Date unavailable';
 const date=new Date(value);
 return Number.isNaN(date.getTime())?value:new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'}).format(date);
}

export function conversationTitle(participants:string[],fallback:string){
 const names=participants.map(name=>name.trim()).filter(Boolean);
 if(!names.length)return fallback;
 if(names.length<=3)return names.join(', ');
 return names.slice(0,3).join(', ')+' +'+(names.length-3).toLocaleString()+' more';
}
