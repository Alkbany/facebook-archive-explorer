import { describe, expect, it } from 'vitest';
import { getArchiveMediaMimeType } from '../src/main/database/media-mime';

describe('archive media MIME selection', () => {
  it('serves MP4 files classified from Messenger audio paths as audio', () => {
    expect(getArchiveMediaMimeType('messages/inbox/thread/audio/voice.mp4', 'audio')).toBe('audio/mp4');
    expect(getArchiveMediaMimeType('messages/inbox/thread/audio/nested/voice.MP4', 'audio')).toBe('audio/mp4');
  });

  it('keeps MP4 files outside audio paths as video', () => {
    expect(getArchiveMediaMimeType('messages/inbox/thread/videos/clip.mp4', 'video')).toBe('video/mp4');
    expect(getArchiveMediaMimeType('your_facebook_activity/posts/clip.mp4', 'video')).toBe('video/mp4');
  });

  it('rejects mismatched or unsupported media kinds', () => {
    expect(getArchiveMediaMimeType('messages/inbox/thread/audio/voice.mp4', 'video')).toBe('video/mp4');
    expect(getArchiveMediaMimeType('videos/clip.mp4', 'image')).toBeNull();
    expect(getArchiveMediaMimeType('audio/voice.m4a', 'video')).toBeNull();
    expect(getArchiveMediaMimeType('files/unknown.bin', 'audio')).toBeNull();
  });
});
