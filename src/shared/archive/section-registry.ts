export type SectionEvidence = 'sampled' | 'filename-only' | 'no-data';
export type SectionSensitivity = 'standard' | 'personal' | 'sensitive';

export interface ArchiveSectionDefinition {
  key: string;
  title: string;
  evidence: SectionEvidence;
  sensitivity: SectionSensitivity;
}

/**
 * Planning catalogue only. "sampled" means a representative structure was
 * reviewed; it does not mean a production parser exists. Runtime discovery
 * must always verify the actual export contents.
 */
export const ARCHIVE_SECTIONS: readonly ArchiveSectionDefinition[] = [
  { key: 'about_you', title: 'About you', evidence: 'sampled', sensitivity: 'sensitive' },
  { key: 'ads', title: 'Ads', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'apps_and_websites', title: 'Apps and websites', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'calls_and_messages', title: 'Calls and messages', evidence: 'sampled', sensitivity: 'sensitive' },
  { key: 'comments', title: 'Comments', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'events', title: 'Events', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'following_and_followers', title: 'Following and followers', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'friends', title: 'Friends', evidence: 'sampled', sensitivity: 'sensitive' },
  { key: 'groups', title: 'Groups', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'likes_and_reactions', title: 'Likes and reactions', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'location', title: 'Location', evidence: 'no-data', sensitivity: 'sensitive' },
  { key: 'marketplace', title: 'Marketplace', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'messages', title: 'Messages', evidence: 'sampled', sensitivity: 'sensitive' },
  { key: 'other_activity', title: 'Other activity', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'pages', title: 'Pages', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'payment_history', title: 'Payment history', evidence: 'sampled', sensitivity: 'sensitive' },
  { key: 'photos_and_videos', title: 'Photos and videos', evidence: 'sampled', sensitivity: 'sensitive' },
  { key: 'posts', title: 'Posts', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'profile_information', title: 'Profile information', evidence: 'sampled', sensitivity: 'sensitive' },
  { key: 'saved_items_and_collections', title: 'Saved items and collections', evidence: 'sampled', sensitivity: 'personal' },
  { key: 'search_history', title: 'Search history', evidence: 'sampled', sensitivity: 'sensitive' },
  { key: 'security_and_login_information', title: 'Security and login information', evidence: 'sampled', sensitivity: 'sensitive' },
  { key: 'your_places', title: 'Your places', evidence: 'no-data', sensitivity: 'sensitive' }
];

export function getArchiveSection(key: string): ArchiveSectionDefinition | undefined {
  return ARCHIVE_SECTIONS.find((section) => section.key === key);
}

export type SectionImportCapability = 'known-html-json' | 'sampled-html-json' | 'sampled-html-json-unverified' | 'sampled-json' | 'known-html' | 'sampled-html' | 'generic-fallback' | 'media-index-only' | 'not-implemented';

const SECTION_IMPORT_CAPABILITIES: Readonly<Record<string, SectionImportCapability>> = {
  friends: 'known-html-json',
  messages: 'sampled-html-json',
  posts: 'sampled-html-json',
  comments: 'sampled-html-json',
  likes_and_reactions: 'sampled-html-json',
  photos_and_videos: 'sampled-html-json',
  groups: 'sampled-html-json',
  events: 'sampled-html-json',
  marketplace: 'sampled-html-json',
  saved_items_and_collections: 'sampled-html-json',
  search_history: 'sampled-html',
  following_and_followers: 'sampled-html-json-unverified',
  calls_and_messages: 'sampled-html',
  about_you: 'sampled-html',
  ads: 'sampled-html',
  apps_and_websites: 'sampled-html',
  pages: 'sampled-html',
  other_activity: 'sampled-html',
  profile_information: 'sampled-html',
  security_and_login_information: 'sampled-html',
  payment_history: 'sampled-html'
};

/** Describes actual importer scope; filename evidence alone never implies parser support. */
export function getArchiveImportCapability(key: string): SectionImportCapability {
  return SECTION_IMPORT_CAPABILITIES[key] ?? 'generic-fallback';
}
