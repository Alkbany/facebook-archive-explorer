import { readFileSync } from 'node:fs';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppDatabase } from '../src/main/database/connection';
import { getOrCreateAccount } from '../src/main/database/archive-repository';
import { createArchiveMediaRequestHandler } from '../src/main/database/media-stream-handler';

interface ZipEntryFixture {
  name: string;
  content: Buffer;
}

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeDeflatedZip(entries: ZipEntryFixture[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let localOffset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const compressed = deflateRawSync(entry.content);
    const checksum = crc32(entry.content);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(entry.content.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, name, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x0314, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(entry.content.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(localOffset, 42);
    centralParts.push(central, name);
    localOffset += local.length + name.length + compressed.length;
  }

  const centralBytes = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBytes.length, 12);
  end.writeUInt32LE(localOffset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, centralBytes, end]);
}

describe('local archive media protocol request handler', () => {
  let database: DatabaseSync;
  let root: string;
  let selectedSnapshotId: string | null;
  let handler: (request: Request) => Promise<Response>;

  beforeEach(async () => {
    const migrationNames = ['001_initial_schema.sql', '002_account_names.sql'];
    const migrations = migrationNames.map((fileName, index) => ({
      version: index + 1,
      name: fileName.replace(/^\d+_/u, '').replace(/\.sql$/u, ''),
      sql: readFileSync(join(process.cwd(), 'src/main/database/migrations', fileName), 'utf8')
    }));
    database = openAppDatabase(':memory:', migrations);
    root = await fs.mkdtemp(join(tmpdir(), 'archive-media-protocol-'));
    selectedSnapshotId = 'directory-snapshot';
    handler = createArchiveMediaRequestHandler(database, () => selectedSnapshotId);
  });

  afterEach(async () => {
    database.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  function addSnapshot(id: string, sourceKind: 'directory' | 'zip', sourcePath: string): void {
    const accountId = getOrCreateAccount(database, 'Synthetic media account');
    const now = new Date().toISOString();
    database.prepare(
      'INSERT INTO archive_snapshots ' +
      '(id, account_id, display_name, source_kind, source_path, status, created_at, updated_at) ' +
      "VALUES (?, ?, ?, ?, ?, 'discovered', ?, ?)"
    ).run(id, accountId, 'Synthetic ' + id, sourceKind, sourcePath, now, now);
  }

  function addAsset(snapshotId: string, relativePath: string, mediaKind = 'image'): number {
    const now = new Date().toISOString();
    return Number(database.prepare(
      'INSERT INTO media_assets (snapshot_id, relative_path, media_kind, created_at) VALUES (?, ?, ?, ?)'
    ).run(snapshotId, relativePath, mediaKind, now).lastInsertRowid);
  }

  function makeRequest(
    mediaAssetId: number | string,
    options: { method?: string; range?: string; hostname?: string; pathname?: string } = {}
  ): Request {
    const hostname = options.hostname ?? 'media';
    const pathname = options.pathname ?? '/' + String(mediaAssetId);
    const headers = new Headers();
    if (options.range) headers.set('range', options.range);
    return new Request('https://' + hostname + pathname, {
      method: options.method ?? 'GET',
      headers
    });
  }

  it('streams a directory image with validated MIME and security headers', async () => {
    const imageBytes = Buffer.from('local image bytes');
    await fs.mkdir(join(root, 'photos'), { recursive: true });
    await fs.writeFile(join(root, 'photos', 'photo.jpg'), imageBytes);
    addSnapshot('directory-snapshot', 'directory', root);
    const assetId = addAsset('directory-snapshot', 'photos/photo.jpg');

    const response = await handler(makeRequest(assetId));
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(response.headers.get('content-length')).toBe(String(imageBytes.length));
    expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(Buffer.from(await response.arrayBuffer())).toEqual(imageBytes);
  });

  it('serves partial content and rejects invalid byte ranges', async () => {
    const imageBytes = Buffer.from('0123456789');
    await fs.mkdir(join(root, 'photos'), { recursive: true });
    await fs.writeFile(join(root, 'photos', 'range.jpg'), imageBytes);
    addSnapshot('directory-snapshot', 'directory', root);
    const assetId = addAsset('directory-snapshot', 'photos/range.jpg');

    const partial = await handler(makeRequest(assetId, { range: 'bytes=2-5' }));
    expect(partial.status).toBe(206);
    expect(partial.headers.get('content-range')).toBe('bytes 2-5/10');
    expect(partial.headers.get('content-length')).toBe('4');
    expect(await partial.text()).toBe('2345');

    const invalid = await handler(makeRequest(assetId, { range: 'bytes=10-' }));
    expect(invalid.status).toBe(416);
    expect(invalid.headers.get('content-range')).toBe('bytes */10');
    expect(invalid.headers.get('accept-ranges')).toBe('bytes');
  });

  it('streams compressed ZIP media and honors byte ranges without extraction', async () => {
    const zipPath = join(root, 'backup.zip');
    const imageBytes = Buffer.from('zip-image-content-0123456789');
    await fs.writeFile(zipPath, makeDeflatedZip([
      { name: 'photos/zipped.jpg', content: imageBytes }
    ]));
    addSnapshot('zip-snapshot', 'zip', zipPath);
    selectedSnapshotId = 'zip-snapshot';
    const assetId = addAsset('zip-snapshot', 'photos/zipped.jpg');

    const full = await handler(makeRequest(assetId));
    expect(full.status).toBe(200);
    expect(full.headers.get('content-type')).toBe('image/jpeg');
    expect(Buffer.from(await full.arrayBuffer())).toEqual(imageBytes);

    const partial = await handler(makeRequest(assetId, { range: 'bytes=4-11' }));
    expect(partial.status).toBe(206);
    expect(partial.headers.get('content-range')).toBe('bytes 4-11/' + imageBytes.length);
    expect(await partial.text()).toBe(imageBytes.subarray(4, 12).toString());
  });

  it('isolates media IDs to the currently selected backup snapshot', async () => {
    await fs.mkdir(join(root, 'photos'), { recursive: true });
    await fs.writeFile(join(root, 'photos', 'private.jpg'), Buffer.from('private'));
    addSnapshot('directory-snapshot', 'directory', root);
    const assetId = addAsset('directory-snapshot', 'photos/private.jpg');
    addSnapshot('other-snapshot', 'directory', root);

    selectedSnapshotId = 'other-snapshot';
    const response = await handler(makeRequest(assetId));
    expect(response.status).toBe(404);
    expect(await response.text()).toBe('Not found');
  });

  it('rejects wrong hosts, paths, methods, missing IDs, and unsupported MIME types', async () => {
    await fs.mkdir(join(root, 'photos'), { recursive: true });
    addSnapshot('directory-snapshot', 'directory', root);
    const unsupportedId = addAsset('directory-snapshot', 'photos/unsafe.svg');

    expect((await handler(makeRequest(unsupportedId, { hostname: 'other' }))).status).toBe(404);
    expect((await handler(makeRequest(unsupportedId, { pathname: '/1/2' }))).status).toBe(404);
    expect((await handler(makeRequest(unsupportedId, { method: 'POST' }))).status).toBe(404);
    expect((await handler(makeRequest('not-a-number', { pathname: '/not-a-number' }))).status).toBe(404);
    expect((await handler(makeRequest(unsupportedId))).status).toBe(415);
    expect((await handler(makeRequest(unsupportedId, { pathname: '/999999' }))).status).toBe(404);
  });

  it('rejects paths outside the selected archive and missing source files', async () => {
    addSnapshot('directory-snapshot', 'directory', root);
    const traversalId = addAsset('directory-snapshot', '../outside.jpg');
    const missingId = addAsset('directory-snapshot', 'photos/missing.jpg');

    expect((await handler(makeRequest(traversalId))).status).toBe(404);
    expect((await handler(makeRequest(missingId))).status).toBe(404);
  });

  it('returns a safe 404 when there is no selected backup or media is empty', async () => {
    addSnapshot('directory-snapshot', 'directory', root);
    await fs.mkdir(join(root, 'photos'), { recursive: true });
    await fs.writeFile(join(root, 'photos', 'empty.jpg'), Buffer.alloc(0));
    const emptyId = addAsset('directory-snapshot', 'photos/empty.jpg');

    selectedSnapshotId = null;
    expect((await handler(makeRequest(emptyId))).status).toBe(404);
    selectedSnapshotId = 'directory-snapshot';
    expect((await handler(makeRequest(emptyId))).status).toBe(404);
  });
});
