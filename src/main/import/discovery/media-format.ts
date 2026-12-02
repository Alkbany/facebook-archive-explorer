import { extname } from 'node:path';
import type { DetectedArchiveFormat } from '../../../shared/archive/inspection';

const IMAGE_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.heic', '.heif', '.avif', '.tif', '.tiff', '.jfif'
]);
const VIDEO_EXTENSIONS = new Set([
  '.mp4', '.mov', '.m4v', '.webm', '.avi', '.mkv', '.3gp', '.3gpp'
]);
const AUDIO_EXTENSIONS = new Set([
  '.mp3', '.m4a', '.aac', '.wav', '.ogg', '.opus', '.flac'
]);

/** Classifies files using extensions plus the archive-relative path. */
export function detectArchiveFileFormat(fileName: string, relativePath: string): DetectedArchiveFormat {
  const extension = extname(fileName).toLocaleLowerCase();
  if (extension === '.html' || extension === '.htm') return 'html';
  if (extension === '.json') return 'json';
  if (extension === '.txt') return 'text';
  if (IMAGE_EXTENSIONS.has(extension)) return 'image';
  const pathSegments = relativePath.split(/[\\/]+/).filter(Boolean);
  // Facebook Messenger exports may store voice clips as MP4 files under "audio".
  if (extension === '.mp4' && pathSegments.some((segment) => segment.toLocaleLowerCase() === 'audio')) {
    return 'audio';
  }
  if (VIDEO_EXTENSIONS.has(extension)) return 'video';
  if (AUDIO_EXTENSIONS.has(extension)) return 'audio';
  return 'other';
}
