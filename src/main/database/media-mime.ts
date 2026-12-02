import { extname } from 'node:path';

const IMAGE_MIME_BY_EXTENSION: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg',
  '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
  '.bmp': 'image/bmp', '.tif': 'image/tiff', '.tiff': 'image/tiff',
  '.heic': 'image/heic', '.heif': 'image/heif', '.avif': 'image/avif'
};

const MIME_BY_EXTENSION: Record<string, { kind: 'audio' | 'video'; mime: string }> = {
  '.m4v': { kind: 'video', mime: 'video/mp4' },
  '.mov': { kind: 'video', mime: 'video/quicktime' },
  '.webm': { kind: 'video', mime: 'video/webm' },
  '.avi': { kind: 'video', mime: 'video/x-msvideo' },
  '.mkv': { kind: 'video', mime: 'video/x-matroska' },
  '.3gp': { kind: 'video', mime: 'video/3gpp' },
  '.3gpp': { kind: 'video', mime: 'video/3gpp' },
  '.mp3': { kind: 'audio', mime: 'audio/mpeg' },
  '.m4a': { kind: 'audio', mime: 'audio/mp4' },
  '.aac': { kind: 'audio', mime: 'audio/aac' },
  '.wav': { kind: 'audio', mime: 'audio/wav' },
  '.ogg': { kind: 'audio', mime: 'audio/ogg' },
  '.opus': { kind: 'audio', mime: 'audio/ogg' },
  '.flac': { kind: 'audio', mime: 'audio/flac' }
};

/** Selects a safe streaming MIME type using the indexed media kind and file extension. */
export function getArchiveMediaMimeType(relativePath: string, mediaKind: string): string | null {
  const extension = extname(relativePath).toLowerCase();
  if (mediaKind === 'image' || mediaKind === 'sticker') {
    return IMAGE_MIME_BY_EXTENSION[extension] ?? null;
  }
  if (extension === '.mp4') {
    if (mediaKind === 'audio') return 'audio/mp4';
    if (mediaKind === 'video') return 'video/mp4';
    return null;
  }
  const entry = MIME_BY_EXTENSION[extension];
  return entry?.kind === mediaKind ? entry.mime : null;
}
