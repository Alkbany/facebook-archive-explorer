import type { ArchiveModel } from './useArchive';
export function useBackups(model:ArchiveModel){return {savedBackups:model.savedBackups,inspection:model.inspection,accountName:model.accountName,selectedFolder:model.selectedFolder,chooseFolder:model.chooseFolder,openSavedBackup:model.openSavedBackup};}
