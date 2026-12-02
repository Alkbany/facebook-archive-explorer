import { describe, expect, it } from 'vitest';
import { ARCHIVE_SECTIONS, getArchiveImportCapability, getArchiveSection } from '../src/shared/archive/section-registry';

describe('archive section catalogue', () => {
  it('contains unique section keys', () => {
    const keys = ARCHIVE_SECTIONS.map((section) => section.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('marks the two observed empty sections explicitly', () => {
    expect(getArchiveSection('location')?.evidence).toBe('no-data');
    expect(getArchiveSection('your_places')?.evidence).toBe('no-data');
  });

  it('marks About You, Ads, and Apps & Websites as structurally sampled', () => {
    for (const key of ['about_you', 'ads', 'apps_and_websites']) {
      expect(getArchiveSection(key)?.evidence).toBe('sampled');
      expect(getArchiveImportCapability(key)).toBe('sampled-html');
    }
    expect(getArchiveSection('about_you')?.sensitivity).toBe('sensitive');
  });

  it('marks Following and Followers as structurally sampled', () => {
    expect(getArchiveSection('following_and_followers')?.evidence).toBe('sampled');
    expect(getArchiveImportCapability('following_and_followers')).toBe('sampled-html-json-unverified');
  });

  it('describes parser availability separately from sampled section evidence', () => {
    expect(getArchiveImportCapability('friends')).toBe('known-html-json');
    expect(getArchiveImportCapability('messages')).toBe('sampled-html-json');
    expect(getArchiveSection('calls_and_messages')?.sensitivity).toBe('sensitive');
    expect(getArchiveImportCapability('calls_and_messages')).toBe('sampled-html');
    expect(getArchiveImportCapability('pages')).toBe('sampled-html');
    expect(getArchiveImportCapability('posts')).toBe('sampled-html-json');
    expect(getArchiveImportCapability('photos_and_videos')).toBe('sampled-html-json');
    expect(getArchiveImportCapability('groups')).toBe('sampled-html-json');
    expect(getArchiveSection('groups')?.evidence).toBe('sampled');
    expect(getArchiveSection('other_activity')?.evidence).toBe('sampled');
    expect(getArchiveImportCapability('other_activity')).toBe('sampled-html');
    expect(getArchiveImportCapability('events')).toBe('sampled-html-json');
    expect(getArchiveSection('events')?.evidence).toBe('sampled');
    expect(getArchiveImportCapability('marketplace')).toBe('sampled-html-json');
    expect(getArchiveImportCapability('saved_items_and_collections')).toBe('sampled-html-json');
    expect(getArchiveImportCapability('unknown-section')).toBe('generic-fallback');
  });

  it('marks sampled Search History as sensitive and gives it a sampled HTML importer', () => {
    expect(getArchiveSection('search_history')?.evidence).toBe('sampled');
    expect(getArchiveSection('search_history')?.sensitivity).toBe('sensitive');
    expect(getArchiveImportCapability('search_history')).toBe('sampled-html');
  });

  it('classifies account security and payment data as sensitive', () => {
    expect(getArchiveSection('security_and_login_information')?.sensitivity).toBe('sensitive');
    expect(getArchiveSection('payment_history')?.sensitivity).toBe('sensitive');
    expect(getArchiveSection('payment_history')?.evidence).toBe('sampled');
    expect(getArchiveImportCapability('payment_history')).toBe('sampled-html');
  });
});
