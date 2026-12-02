import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppDatabase } from '../src/main/database/connection';
import { getOrCreateAccount } from '../src/main/database/archive-repository';
import { indexDiscoveredImageDimensions, indexDiscoveredVideoDurations } from '../src/main/database/media-indexer';

function atom(type: string, payload: Buffer): Buffer {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(payload.length + header.length, 0);
  header.write(type, 4, 4, 'ascii');
  return Buffer.concat([header, payload]);
}

function movieHeader(timescale: number, duration: number): Buffer {
  const payload = Buffer.alloc(20);
  payload[0] = 0;
  payload.writeUInt32BE(timescale, 12);
  payload.writeUInt32BE(duration, 16);
  return atom('mvhd', payload);
}

describe('bounded video duration indexing', () => {
  let database: DatabaseSync;
  let root: string;
  let snapshotId: string;

  beforeEach(async () => {
    const migrations = [
      { version: 1, name: 'initial_schema', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/001_initial_schema.sql'), 'utf8') },
      { version: 2, name: 'unique_account_display_names', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/002_account_names.sql'), 'utf8') },
      { version: 3, name: 'backfill_verified_event_times', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/003_backfill_verified_event_times.sql'), 'utf8') },
      { version: 4, name: 'backfill_fallback_parser_keys', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/004_backfill_fallback_parser_keys.sql'), 'utf8') },
      { version: 5, name: 'media_metadata_scan_state', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/005_media_metadata_scan_state.sql'), 'utf8') },
      { version: 6, name: 'search_preferences', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/006_search_preferences.sql'), 'utf8') },
      { version: 7, name: 'semantic_search', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/007_semantic_search.sql'), 'utf8') }
    ];
    database = openAppDatabase(':memory:', migrations);
    root = await mkdtemp(join(tmpdir(), 'media-indexer-test-'));
    snapshotId = 'video-tail-snapshot';
    const accountId = getOrCreateAccount(database, 'Synthetic video account');
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO archive_snapshots (id, account_id, display_name, source_kind, source_path, status, created_at, updated_at)
      VALUES (?, ?, 'Synthetic export', 'directory', ?, 'discovered', ?, ?)
    `).run(snapshotId, accountId, root, now, now);
  });

  afterEach(async () => {
    database.close();
    await rm(root, { recursive: true, force: true });
  });

  it('advances image metadata batches past unsupported images', async () => {
    const insert = database.prepare(
      "INSERT INTO media_assets (snapshot_id, relative_path, media_kind, created_at) VALUES (?, ?, 'image', ?)"
    );
    const now = new Date().toISOString();
    const directory = join(root, 'photos');
    await mkdir(directory, { recursive: true });

    for (let index = 0; index < 50; index += 1) {
      const name = String(index).padStart(3, '0') + '-unsupported.jpg';
      await writeFile(join(directory, name), Buffer.from('not an image header'));
      insert.run(snapshotId, 'photos/' + name, now);
    }

    const validName = '050-valid.png';
    const pngHeader = Buffer.alloc(24);
    pngHeader.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    pngHeader.writeUInt32BE(640, 16);
    pngHeader.writeUInt32BE(480, 20);
    await writeFile(join(directory, validName), pngHeader);
    insert.run(snapshotId, 'photos/' + validName, now);

    await expect(indexDiscoveredImageDimensions(database, snapshotId, root)).resolves.toBe(0);
    await expect(indexDiscoveredImageDimensions(database, snapshotId, root)).resolves.toBe(1);

    const dimensions = database.prepare(
      'SELECT width, height, metadata_scan_attempted AS metadataScanAttempted FROM media_assets WHERE snapshot_id = ? AND relative_path = ?'
    ).get(snapshotId, 'photos/' + validName) as { width: number | null; height: number | null; metadataScanAttempted: number };
    expect(dimensions).toEqual({ width: 640, height: 480, metadataScanAttempted: 1 });
    const attempted = database.prepare(
      'SELECT COUNT(*) AS count FROM media_assets WHERE snapshot_id = ? AND metadata_scan_attempted = 1'
    ).get(snapshotId) as { count: number };
    expect(attempted.count).toBe(51);
    await expect(indexDiscoveredImageDimensions(database, snapshotId, root)).resolves.toBe(0);
  });

  it('indexes ISO-BMFF 3GP files and WebM/Matroska/AVI headers in bounded batches', async () => {
    const now = new Date().toISOString();
    const entries = [
      { path: 'clips/voice-video.3gp', data: Buffer.concat([atom('ftyp', Buffer.from('3gp60000')), atom('moov', movieHeader(1000, 25000))]), duration: 25000 },
      { path: 'clips/clip.webm', data: (() => {
        const element = (id: number[], payload: Buffer) => Buffer.concat([Buffer.from(id), Buffer.from([0x80 | payload.length]), payload]);
        const header = element([0x1a,0x45,0xdf,0xa3], element([0x42,0x82], Buffer.from('webm')));
        const scale = element([0x2a,0xd7,0xb1], Buffer.from([0x0f,0x42,0x40]));
        const duration = Buffer.alloc(8);
        duration.writeDoubleBE(15000, 0);
        const info = element([0x15,0x49,0xa9,0x66], Buffer.concat([scale, element([0x44,0x89], duration)]));
        return Buffer.concat([header, Buffer.from([0x18,0x53,0x80,0x67,0xff]), info]);
      })(), duration: 15000 },
      { path: 'clips/clip.mkv', data: (() => {
        const element = (id: number[], payload: Buffer) => Buffer.concat([Buffer.from(id), Buffer.from([0x80 | payload.length]), payload]);
        const header = element([0x1a,0x45,0xdf,0xa3], element([0x42,0x82], Buffer.from('matroska')));
        const duration = Buffer.alloc(8);
        duration.writeDoubleBE(22500, 0);
        const info = element([0x15,0x49,0xa9,0x66], element([0x44,0x89], duration));
        return Buffer.concat([header, Buffer.from([0x18,0x53,0x80,0x67,0xff]), info]);
      })(), duration: 22500 },
      { path: 'clips/clip.avi', data: (() => {
        const header = Buffer.alloc(40);
        header.writeUInt32LE(20000, 0);
        header.writeUInt32LE(500, 16);
        const chunk = Buffer.concat([Buffer.from('avih'), Buffer.from([40,0,0,0]), header]);
        const list = Buffer.concat([Buffer.from('LIST'), Buffer.from([chunk.length + 4,0,0,0]), Buffer.from('hdrl'), chunk]);
        const payload = Buffer.concat([Buffer.from('AVI '), list]);
        const riff = Buffer.alloc(8);
        riff.write('RIFF', 0, 4, 'ascii');
        riff.writeUInt32LE(payload.length, 4);
        return Buffer.concat([riff, payload]);
      })(), duration: 10000 }
    ];
    await mkdir(join(root, 'clips'), { recursive: true });
    for (const entry of entries) {
      await writeFile(join(root, entry.path), entry.data);
      database.prepare(
        "INSERT INTO media_assets (snapshot_id, relative_path, media_kind, file_size_bytes, created_at) VALUES (?, ?, 'video', ?, ?)"
      ).run(snapshotId, entry.path, entry.data.length, now);
    }
    await expect(indexDiscoveredVideoDurations(database, snapshotId, root)).resolves.toBe(4);
    for (const entry of entries) {
      const row = database.prepare(
        'SELECT duration_ms AS durationMs, metadata_scan_attempted AS attempted FROM media_assets WHERE snapshot_id = ? AND relative_path = ?'
      ).get(snapshotId, entry.path) as { durationMs: number | null; attempted: number };
      expect(row).toEqual({ durationMs: entry.duration, attempted: 1 });
    }
  });

  it('finds duration metadata at the end of a non-fast-start MP4 without reading the full file', async () => {
    const relativePath = 'your_facebook_activity/posts/media/your_posts/late-moov.mp4';
    const videoPath = join(root, relativePath);
    await mkdir(join(videoPath, '..'), { recursive: true });

    const ftyp = atom('ftyp', Buffer.from('isom0000'));
    const mediaPayload = Buffer.alloc(2 * 1024 * 1024 + 4096, 0x5a);
    const mdatHeader = Buffer.alloc(8);
    mdatHeader.writeUInt32BE(mediaPayload.length + mdatHeader.length, 0);
    mdatHeader.write('mdat', 4, 4, 'ascii');
    const moov = atom('moov', movieHeader(1000, 98765));
    await writeFile(videoPath, Buffer.concat([ftyp, mdatHeader, mediaPayload, moov]));

    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO media_assets (snapshot_id, relative_path, media_kind, file_size_bytes, created_at)
      VALUES (?, ?, 'video', ?, ?)
    `).run(snapshotId, relativePath, ftyp.length + mdatHeader.length + mediaPayload.length + moov.length, now);

    await expect(indexDiscoveredVideoDurations(database, snapshotId, root)).resolves.toBe(1);
    const row = database.prepare(
      'SELECT duration_ms AS durationMs, metadata_scan_attempted AS metadataScanAttempted FROM media_assets WHERE snapshot_id = ? AND relative_path = ?'
    ).get(snapshotId, relativePath) as { durationMs: number | null; metadataScanAttempted: number };
    expect(row).toEqual({ durationMs: 98765, metadataScanAttempted: 1 });
    await expect(indexDiscoveredVideoDurations(database, snapshotId, root)).resolves.toBe(0);
  });
});
