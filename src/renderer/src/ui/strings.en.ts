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

export const paletteStrings={
 groups:{
  actions:'Actions',
  goTo:'Go to',
  messages:'Messages',
  people:'People',
  media:'Media',
  files:'Files'
 },
 dialog:{
  label:'Command palette',
  placeholder:'Search your archive or run a command…',
  inputLabel:'Search your archive or run a command',
  resultsLabel:'Commands and archive results'
 },
 navigation:{
  searchAllResults:'Search all results',
  openWorkspace:'Open workspace'
 },
 actions:{
  chooseBackup:{
   label:'Choose backup folder',
   description:'Open a local Facebook export folder',
   keywords:'open add choose folder backup'
  },
  importAll:{
   label:'Import everything',
   description:'Import all supported sections into the local library',
   keywords:'run start import archive'
  },
  pauseImport:{
   label:'Pause import',
   description:'Pause or resume the current import safely',
   keywords:'pause resume continue import'
  },
  resumeImport:{
   label:'Resume import'
  },
  exportDatabase:{
   label:'Export local database backup',
   description:'Save a recovery copy of the local database',
   keywords:'database backup export save recovery'
  },
  compare:{
   label:'Compare backups',
   description:'Open the snapshot comparison workspace',
   keywords:'compare snapshots differences'
  },
  settings:{
   label:'Open settings',
   description:'Appearance, search, privacy and local database',
   keywords:'preferences appearance privacy configuration'
  },
  shortcuts:{
   label:'Show keyboard shortcuts',
   description:'View the available keyboard commands',
   keywords:'help hotkeys keyboard keys'
  }
 },
 feedback:{
  searching:'Searching this backup on your device…',
  error:'Archive search failed. Try again.',
  empty:'No matching commands, destinations, or archive records.'
 },
 footer:{
  select:'↑↓ · Select',
  open:'Enter · Open',
  close:'Esc · Close'
 }
} as const;
