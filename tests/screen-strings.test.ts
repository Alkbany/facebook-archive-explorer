import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Centralized renderer screen copy', () => {
  const root = process.cwd();
  const catalog = readFileSync(join(root, 'src/renderer/src/ui/strings.en.ts'), 'utf8');
  const workspaces = [
    ['Home/HomeScreen.tsx', 'home'],
    ['Messages/MessagesScreen.tsx', 'messages'],
    ['Settings/SettingsScreen.tsx', 'settings'],
    ['Files/FilesScreen.tsx', 'files'],
    ['Media/MediaScreen.tsx', 'media'],
    ['Activity/ActivityScreen.tsx', 'activity'],
    ['People/PeopleScreen.tsx', 'people'],
    ['Compare/CompareScreen.tsx', 'compare'],
    ['Search/SearchScreen.tsx', 'search'],
    ['Sections/SectionsScreen.tsx', 'sections'],
    ['Imports/ImportsScreen.tsx', 'imports'],
    ['Backups/BackupsScreen.tsx', 'backups']
  ] as const;

  it('provides a copy namespace consumed by every primary workspace', () => {
    expect(catalog).toContain('export const screenStrings');
    for (const entry of workspaces) {
      const path = entry[0];
      const namespace = entry[1];
      const source = readFileSync(join(root, 'src/renderer/src/screens', path), 'utf8');
      expect(source, path).toContain('screenStrings');
      expect(source, path).toContain('screenStrings.' + namespace);
    }
  });

  it('keeps repeated count and grammar formatting in the catalog', () => {
    const formatters = ['conversationCount:', 'messageCount:', 'messageRange:', 'accountCount:', 'albumItems:', 'savedSnapshots:', 'snapshotSummary:', 'fileProgress:', 'noRecordsForSection:', 'progressSectionName:', 'progressStarted:', 'progressMilestone:', 'progressCompleted:', 'integrityCount:', 'resultCount:', 'albumResultCount:', 'photoResultCount:', 'fallbackResultCount:'];
    for (const formatter of formatters) expect(catalog).toContain(formatter);
  });

  it('keeps archive-provided content in the model rather than the static copy catalog', () => {
    const messages = readFileSync(join(root, 'src/renderer/src/screens/Messages/MessagesScreen.tsx'), 'utf8');
    const activity = readFileSync(join(root, 'src/renderer/src/screens/Activity/ActivityScreen.tsx'), 'utf8');
    expect(messages).toContain('message.body');
    expect(activity).toContain('x.activityRaw');
    expect(catalog).not.toContain('message.body');
    expect(catalog).not.toContain('x.activityRaw');
  });
});
