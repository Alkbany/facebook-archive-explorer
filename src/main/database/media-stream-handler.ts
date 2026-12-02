import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import type { DatabaseSync } from 'node:sqlite';
import { resolveSafeArchiveFile } from '../import/discovery/read-archive-file';
import { parseSingleByteRange } from './media-range';
import { getArchiveMediaMimeType } from './media-mime';
import { getZipEntrySize, openZipEntryReadStream } from '../import/discovery/zip-archive';

/**
 * Creates the request handler for the privileged local media protocol.
 * Exported separately from Electron registration so the complete read path
 * can be exercised with real SQLite, directory, and ZIP fixtures in tests.
 */
export function createArchiveMediaRequestHandler(
  database: DatabaseSync,
  getSelectedSnapshotId: () => string | null
): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
    try {
      const url = new URL(request.url);
      if (url.hostname !== 'media' || !/^\/\d+$/u.test(url.pathname) || request.method !== 'GET') {
        return new Response('Not found', { status: 404 });
      }

      const mediaAssetId = Number(url.pathname.slice(1));
      if (!Number.isSafeInteger(mediaAssetId) || mediaAssetId < 1) {
        return new Response('Not found', { status: 404 });
      }

      const snapshotId = getSelectedSnapshotId();
      if (!snapshotId) return new Response('No selected backup', { status: 404 });

      const row = database.prepare(
        'SELECT assets.relative_path AS relativePath, assets.media_kind AS mediaKind, ' +
        'snapshots.source_path AS sourcePath, snapshots.source_kind AS sourceKind ' +
        'FROM media_assets AS assets ' +
        'INNER JOIN archive_snapshots AS snapshots ON snapshots.id = assets.snapshot_id ' +
        'WHERE assets.id = ? AND assets.snapshot_id = ?'
      ).get(mediaAssetId, snapshotId) as {
        relativePath: string;
        mediaKind: string;
        sourcePath: string;
        sourceKind: 'directory' | 'zip';
      } | undefined;
      if (!row) return new Response('Not found', { status: 404 });

      const mimeType = getArchiveMediaMimeType(row.relativePath, row.mediaKind);
      if (!mimeType) return new Response('Unsupported media', { status: 415 });

      let filePath: string | null = null;
      let fileSize: number;
      if (row.sourceKind === 'zip') {
        fileSize = await getZipEntrySize(row.sourcePath, row.relativePath);
      } else {
        filePath = await resolveSafeArchiveFile(
          row.sourcePath,
          row.relativePath,
          Number.POSITIVE_INFINITY
        );
        const fileStats = await stat(filePath);
        if (!fileStats.isFile()) return new Response(null, { status: 404 });
        fileSize = fileStats.size;
      }

      if (!Number.isSafeInteger(fileSize) || fileSize < 1) {
        return new Response(null, { status: 404 });
      }

      const range = parseSingleByteRange(request.headers.get('range'), fileSize);
      if (range === 'invalid') {
        return new Response(null, {
          status: 416,
          headers: {
            'Content-Range': 'bytes */' + String(fileSize),
            'Accept-Ranges': 'bytes'
          }
        });
      }

      const start = range?.start ?? 0;
      const end = range?.end ?? fileSize - 1;
      const stream = row.sourceKind === 'zip'
        ? (await openZipEntryReadStream(
          row.sourcePath,
          row.relativePath,
          range ? start : undefined,
          range ? end : undefined
        )).stream
        : createReadStream(filePath as string, { start, end });

      const headers = new Headers({
        'Content-Type': mimeType,
        'Content-Length': String(end - start + 1),
        'Accept-Ranges': 'bytes',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store'
      });
      if (range) {
        headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + fileSize);
      }

      return new Response(Readable.toWeb(stream) as ReadableStream, {
        status: range ? 206 : 200,
        headers
      });
    } catch {
      // Never expose local paths, ZIP internals, or filesystem details to the renderer.
      return new Response('Media unavailable', { status: 404 });
    }
  };
}
