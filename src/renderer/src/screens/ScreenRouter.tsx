import type { ArchiveModel } from '../state/useArchive';
import type { NavigationKey } from '../ui/strings.en';
import { HomeScreen } from './Home/HomeScreen';
import { MessagesScreen } from './Messages/MessagesScreen';
import { MediaScreen } from './Media/MediaScreen';
import { PeopleScreen } from './People/PeopleScreen';
import { ActivityScreen } from './Activity/ActivityScreen';
import { SearchScreen } from './Search/SearchScreen';
import { FilesScreen } from './Files/FilesScreen';
import { SectionsScreen } from './Sections/SectionsScreen';
import { ImportsScreen } from './Imports/ImportsScreen';
import { CompareScreen } from './Compare/CompareScreen';
import { BackupsScreen } from './Backups/BackupsScreen';
import { SettingsScreen } from './Settings/SettingsScreen';
import type { SettingsProps } from './shared';

export function ScreenRouter({model,screen,onNavigate,settings}:{model:ArchiveModel;screen:NavigationKey;onNavigate:(key:NavigationKey)=>void;settings:SettingsProps}){
 if(screen==='overview')return <HomeScreen model={model} onNavigate={onNavigate}/>;
 if(screen==='conversations')return <MessagesScreen model={model}/>;
 if(screen==='photos')return <MediaScreen model={model}/>;
 if(screen==='friends')return <PeopleScreen model={model}/>;
 if(screen==='activity')return <ActivityScreen model={model}/>;
 if(screen==='search')return <SearchScreen model={model}/>;
 if(screen==='files')return <FilesScreen model={model}/>;
 if(['groups','events','marketplace','saved-items','other'].includes(screen))return <SectionsScreen model={model} section={screen as 'groups'|'events'|'marketplace'|'saved-items'|'other'} onNavigate={onNavigate}/>;
 if(screen==='imports')return <ImportsScreen model={model}/>;
 if(screen==='compare')return <CompareScreen model={model}/>;
 if(screen==='backups')return <BackupsScreen model={model}/>;
 return <SettingsScreen model={model} settings={settings}/>;
}
