import type { DatabaseSync } from 'node:sqlite';
import { protocol } from 'electron';
import { createArchiveMediaRequestHandler } from './media-stream-handler';

export function registerArchiveMediaProtocol(
  database: DatabaseSync,
  getSelectedSnapshotId: () => string | null
): void {
  protocol.handle(
    'archive-media',
    createArchiveMediaRequestHandler(database, getSelectedSnapshotId)
  );
}
