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

  it('marks Following and Followers as structurally sampled', () => {
    expect(getArchiveSection('following_and_followers')?.evidence).toBe('sampled');
    expect(getArchiveImportCapability('following_and_followers')).toBe('sampled-html-json');
  });

  it('describes parser availability separately from sampled section evidence', () => {
    expect(getArchiveImportCapability('friends')).toBe('known-html-json');
    expect(getArchiveImportCapability('messages')).toBe('sampled-html-json');
    expect(getArchiveSection('calls_and_messages')?.sensitivity).toBe('sensitive');
    expect(getArchiveImportCapability('calls_and_messages')).toBe('sampled-html');
    expect(getArchiveImportCapability('pages')).toBe('sampled-html');
    expect(getArchiveImportCapability('posts')).toBe('sampled-html-json');
    expect(getArchiveImportCapability('photos_and_videos')).toBe('sampled-html-json');
    expect(getArchiveImportCapability('groups')).toBe('sampled-json');
    expect(getArchiveSection('groups')?.evidence).toBe('sampled');
    expect(getArchiveSection('other_activity')?.evidence).toBe('sampled');
    expect(getArchiveImportCapability('other_activity')).toBe('sampled-html');
    expect(getArchiveImportCapability('events')).toBe('sampled-json');
    expect(getArchiveSection('events')?.evidence).toBe('sampled');
    expect(getArchiveImportCapability('marketplace')).toBe('sampled-json');
    expect(getArchiveImportCapability('saved_items_and_collections')).toBe('sampled-json');
    expect(getArchiveImportCapability('unknown-section')).toBe('generic-fallback');
  });

  it('classifies account security and payment data as sensitive', () => {
    expect(getArchiveSection('security_and_login_information')?.sensitivity).toBe('sensitive');
    expect(getArchiveSection('payment_history')?.sensitivity).toBe('sensitive');
  });
});
