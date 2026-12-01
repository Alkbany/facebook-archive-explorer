import { describe, expect, it } from 'vitest';
import { getSectionKeyForArchivePath } from '../src/main/import/discovery/section-path';

describe('Facebook archive root section classification', () => {
  it.each([
    ['about_you/about_you.json', 'about_you'],
    ['ads/story_views.json', 'ads'],
    ['apps_and_websites/apps.json', 'apps_and_websites'],
    ['calls_and_messages/calls.json', 'calls_and_messages'],
    ['events/events.json', 'events'],
    ['connections/followers_and_following/followers_1.json', 'following_and_followers'],
    ['connections/following_and_followers/following.json', 'following_and_followers'],
    ['groups/groups.json', 'groups'],
    ['marketplace/items.json', 'marketplace'],
    ['search_history/search.json', 'search_history'],
    ['security_and_login/login.json', 'security_and_login_information'],
    ['security_and_login_information/login.json', 'security_and_login_information'],
    ['your_places/no-data.txt', 'your_places']
  ])('maps %s to its canonical section', (path, expected) => {
    expect(getSectionKeyForArchivePath(path)).toBe(expected);
  });

  it('normalizes path separators and case without changing the section', () => {
    expect(getSectionKeyForArchivePath('SECURITY_AND_LOGIN\\LOGIN.JSON'))
      .toBe('security_and_login_information');
  });

  it('preserves unknown root sections instead of assigning a guessed parser section', () => {
    expect(getSectionKeyForArchivePath('future_export_section/data.json'))
      .toBe('future_export_section');
  });
});
