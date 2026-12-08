export type NavigationKey='overview'|'conversations'|'photos'|'friends'|'activity'|'search'|'files'|'groups'|'events'|'marketplace'|'saved-items'|'other'|'imports'|'compare'|'backups'|'settings';
export const navigationGroups=[
 {label:'Browse',items:[['overview','Home'],['conversations','Messages'],['photos','Media'],['friends','People'],['activity','Activity']]},
 {label:'Find',items:[['search','Search']]},
 {label:'Archive',items:[['files','Files'],['groups','Groups'],['events','Events'],['marketplace','Marketplace'],['saved-items','Saved items'],['other','Other records']]},
 {label:'Manage',items:[['imports','Imports'],['compare','Compare'],['backups','Backups'],['settings','Settings']]}
] as const;
export const screenTitles:Record<NavigationKey,string>={
 overview:'Home',conversations:'Messages',photos:'Media',friends:'People',activity:'Activity',search:'Search',
 files:'Files',groups:'Groups',events:'Events',marketplace:'Marketplace','saved-items':'Saved items',other:'Other records',
 imports:'Imports',compare:'Compare backups',backups:'Backups',settings:'Settings'
};
