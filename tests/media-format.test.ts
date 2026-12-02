import { describe, expect, it } from 'vitest';
import { detectArchiveFileFormat } from '../src/main/import/discovery/media-format';

describe('archive media format classification', () => {
  it('classifies HEIC, HEIF, and AVIF as image assets', () => {
    expect(detectArchiveFileFormat('photo.heic', 'photos_and_videos/photo.heic')).toBe('image');
    expect(detectArchiveFileFormat('photo.heif', 'photos_and_videos/photo.heif')).toBe('image');
    expect(detectArchiveFileFormat('photo.avif', 'photos_and_videos/photo.avif')).toBe('image');
  });

  it('keeps Messenger MP4 voice clips separate from ordinary MP4 videos', () => {
    expect(detectArchiveFileFormat('clip.mp4', 'messages/inbox/thread/audio/clip.mp4')).toBe('audio');
    expect(detectArchiveFileFormat('clip.mp4', 'photos_and_videos/clip.mp4')).toBe('video');
  });

  it('recognizes the reviewed bounded-duration video containers', () => {
    for (const extension of ['3gp', '3gpp', 'avi', 'webm', 'mkv']) {
      expect(detectArchiveFileFormat('clip.' + extension, 'photos_and_videos/clip.' + extension)).toBe('video');
    }
  });
});
