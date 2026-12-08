import type { ArchiveModel } from './useArchive';
export function usePeople(model:ArchiveModel){return {friendDirectory:model.friendDirectory,friendTypeFilter:model.friendTypeFilter,friendQuery:model.friendQuery,friendPage:model.friendPage,loadFriendsDirectory:model.loadFriendsDirectory};}
