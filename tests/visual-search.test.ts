import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppDatabase } from '../src/main/database/connection';
import { getOrCreateAccount } from '../src/main/database/archive-repository';
import { getArchiveSearchSettings, setIncludeMessagesInGlobalSearch, setVisualSearchEnabled } from '../src/main/database/search-settings-repository';
import { disposeVisualCaptioner, getVisualSearchStatus, processVisualIndexQueue, searchVisualMedia, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION } from '../src/main/database/visual-search-service';
import { createSemanticQueryEmbedding, disposeSemanticModel, getSemanticSearchStatus } from '../src/main/database/semantic-search-service';

const migrationFiles = [
  '001_initial_schema.sql', '002_account_names.sql', '003_backfill_verified_event_times.sql',
  '004_backfill_fallback_parser_keys.sql', '005_media_metadata_scan_state.sql', '006_search_preferences.sql',
  '007_semantic_search.sql', '008_ai_assistant.sql', '009_inventory_completeness.sql', '010_visual_search.sql', '011_global_search_all_records.sql'
];
const migrations = migrationFiles.map((fileName, index) => ({
  version: index + 1,
  name: fileName.slice(4, -4),
  sql: readFileSync(join(process.cwd(), 'src/main/database/migrations', fileName), 'utf8')
}));

describe('local visual search index', () => {
  let database: DatabaseSync;
  let snapshotId: string;
  let photoSourceId: number;

  beforeEach(() => {
    database = openAppDatabase(':memory:', migrations);
    const accountId = getOrCreateAccount(database, 'Visual search synthetic account');
    snapshotId = 'visual-search-snapshot';
    const now = new Date().toISOString();
    database.prepare(
      "INSERT INTO archive_snapshots (id, account_id, display_name, source_kind, source_path, status, created_at, updated_at) " +
      "VALUES (?, ?, 'Visual test export', 'directory', '/tmp/visual-test', 'completed', ?, ?)"
    ).run(snapshotId, accountId, now, now);
    photoSourceId = Number(database.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
      "VALUES (?, 'photos_and_videos/photos.html', 'photos.html', 'photos_and_videos', 'html', 'completed', ?)"
    ).run(snapshotId, now).lastInsertRowid);
  });

  afterEach(() => database.close());

  function addImage(
    path: string,
    sourceFileId: number | null = photoSourceId,
    mediaKind: 'image' | 'video' = 'image'
  ): number {
    return Number(database.prepare(
      'INSERT INTO media_assets (snapshot_id, source_file_id, relative_path, media_kind, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(snapshotId, sourceFileId, path, mediaKind, new Date().toISOString()).lastInsertRowid);
  }

  function addEmbedding(assetId: number, caption: string, values: number[]): void {
    const vector = new Float32Array(384);
    values.forEach((value, index) => { vector[index] = value; });
    const now = new Date().toISOString();
    database.prepare(
      'INSERT INTO media_visual_embeddings (media_asset_id, snapshot_id, model_id, model_version, caption, dimensions, embedding, created_at) ' +
      'VALUES (?, ?, ?, ?, ?, 384, ?, ?)'
    ).run(
      assetId, snapshotId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION,
      caption, Buffer.from(vector.buffer), now
    );
    database.prepare(
      "UPDATE media_visual_index_jobs SET status = 'completed', updated_at = ? WHERE media_asset_id = ? AND model_id = ? AND model_version = ?"
    ).run(now, assetId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION);
  }

  it('defaults off and backfills supported image assets only after explicit opt-in', () => {
    const first = addImage('photos/dog-at-the-beach.jpg');
    const second = addImage('photos/cat-on-a-chair.png');
    addImage('videos/family-clip.mp4', photoSourceId, 'video');

    expect(getArchiveSearchSettings(database).visualSearchEnabled).toBe(false);
    expect(database.prepare('SELECT COUNT(*) AS total FROM media_visual_index_jobs').get()).toMatchObject({ total: 0 });

    setVisualSearchEnabled(database, true);
    expect(database.prepare(
      "SELECT media_asset_id AS id, status FROM media_visual_index_jobs ORDER BY media_asset_id"
    ).all()).toEqual([
      { id: first, status: 'pending' },
      { id: second, status: 'pending' }
    ]);
    expect(getVisualSearchStatus(database, snapshotId)).toMatchObject({
      enabled: true, total: 2, pending: 2, completed: 0
    });

    const future = addImage('photos/new-imported-image.webp');
    expect(database.prepare(
      'SELECT status FROM media_visual_index_jobs WHERE media_asset_id = ?'
    ).get(future)).toMatchObject({ status: 'pending' });
  });

  it('ranks image results by local caption embedding similarity and returns media IDs', () => {
    const dog = addImage('photos/dog-at-the-beach.jpg');
    const dogPark = addImage('photos/dog-in-the-park.jpg');
    const unrelated = addImage('photos/mountain-lake.jpg');
    setVisualSearchEnabled(database, true);

    addEmbedding(dog, 'a dog running along a sandy beach', [1, 0]);
    addEmbedding(dogPark, 'a dog playing in a green park', [0.8, 0.6]);
    addEmbedding(unrelated, 'a mountain reflected in a lake', [0, 1]);

    const query = new Float32Array(384);
    query[0] = 1;
    const results = searchVisualMedia(database, snapshotId, query);

    expect(results.map((result) => result.mediaAssetId)).toEqual([dog, dogPark]);
    expect(results[0]).toMatchObject({
      id: dog, mediaAssetId: dog, title: 'dog-at-the-beach.jpg',
      body: 'a dog running along a sandy beach', matchType: 'visual', similarity: 1
    });
    expect(results[1].similarity).toBeCloseTo(0.8, 5);
  });

  it('indexes message attachments by default and ignores the legacy opt-out preference', () => {
    const publicPhoto = addImage('photos/holiday-photo.jpg');
    const privateSource = Number(database.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
      "VALUES (?, 'messages/inbox/family/thread.html', 'thread.html', 'messages', 'html', 'completed', ?)"
    ).run(snapshotId, new Date().toISOString()).lastInsertRowid);
    const privateAsset = addImage('messages/inbox/family/photos/private-photo.jpg', privateSource);
    const messageId = Number(database.prepare(
      "INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type, title, sensitivity, search_enabled, payload_json, created_at) " +
      "VALUES (?, ?, 0, 'messages', 'message', 'Private photo share', 'sensitive', 0, '{}', ?)"
    ).run(snapshotId, privateSource, new Date().toISOString()).lastInsertRowid);
    database.prepare(
      "INSERT INTO record_media (record_id, media_asset_id, display_order, role) VALUES (?, ?, 0, 'photo')"
    ).run(messageId, privateAsset);

    setVisualSearchEnabled(database, true);
    expect(database.prepare(
      'SELECT media_asset_id FROM media_visual_index_jobs ORDER BY media_asset_id'
    ).all()).toEqual([{ media_asset_id: publicPhoto }, { media_asset_id: privateAsset }]);

    addEmbedding(privateAsset, 'a private photo shared in a conversation', [1, 0]);
    setIncludeMessagesInGlobalSearch(database, false);
    expect(database.prepare(
      'SELECT COUNT(*) AS total FROM media_visual_embeddings WHERE media_asset_id = ?'
    ).get(privateAsset)).toMatchObject({ total: 1 });
    expect(database.prepare(
      'SELECT COUNT(*) AS total FROM media_visual_index_jobs WHERE media_asset_id = ?'
    ).get(privateAsset)).toMatchObject({ total: 1 });
  });

  it('purges an already-indexed photo when it becomes linked to a sensitive message', () => {
    const photo = addImage('photos/shared-private-photo.jpg');
    setVisualSearchEnabled(database, true);
    addEmbedding(photo, 'a person holding a family photo', [1, 0]);

    const messageSource = Number(database.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
      "VALUES (?, 'messages/inbox/family/thread.html', 'thread.html', 'messages', 'html', 'completed', ?)"
    ).run(snapshotId, new Date().toISOString()).lastInsertRowid);
    const messageId = Number(database.prepare(
      "INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type, title, sensitivity, search_enabled, payload_json, created_at) " +
      "VALUES (?, ?, 0, 'messages', 'message', 'Private photo share', 'sensitive', 0, '{}', ?)"
    ).run(snapshotId, messageSource, new Date().toISOString()).lastInsertRowid);

    database.prepare(
      "INSERT INTO record_media (record_id, media_asset_id, display_order, role) VALUES (?, ?, 0, 'photo')"
    ).run(messageId, photo);

    expect(database.prepare(
      'SELECT COUNT(*) AS total FROM media_visual_embeddings WHERE media_asset_id = ?'
    ).get(photo)).toMatchObject({ total: 1 });
    expect(database.prepare(
      'SELECT COUNT(*) AS total FROM media_visual_index_jobs WHERE media_asset_id = ?'
    ).get(photo)).toMatchObject({ total: 1 });
  });

  it.skipIf(process.env.RUN_REAL_VISUAL_SEARCH_SMOKE !== '1')(
    'indexes a synthetic photo with the real caption and E5 models and retrieves it from an Arabic query',
    async () => {
      const archiveRoot = process.env.VISUAL_AI_FIXTURE_ROOT;
      const modelCacheDirectory = process.env.MODEL_CACHE_DIR;
      expect(archiveRoot, 'VISUAL_AI_FIXTURE_ROOT must contain the downloaded public image fixture').toBeTruthy();
      expect(modelCacheDirectory, 'MODEL_CACHE_DIR must point to the isolated workflow cache').toBeTruthy();

      const assetId = addImage('photos/corgi.jpg');
      setVisualSearchEnabled(database, true);
      try {
        await processVisualIndexQueue(
          database,
          snapshotId,
          archiveRoot as string,
          modelCacheDirectory as string
        );
        const visualStatus = getVisualSearchStatus(database, snapshotId);
        expect(visualStatus).toMatchObject({
          enabled: true,
          total: 1,
          phase: 'ready',
          completed: 1,
          pending: 0,
          processing: 0,
          failed: 0
        });
        expect(['dml', 'cpu']).toContain(visualStatus.executionDevice);
        expect(['dml', 'cpu']).toContain(visualStatus.embeddingExecutionDevice);
        process.stdout.write(`Visual AI execution providers: ${JSON.stringify({
          imageCaptioner: { device: visualStatus.executionDevice, fallbackReason: visualStatus.deviceFallbackReasonCode },
          e5Embeddings: { device: visualStatus.embeddingExecutionDevice, fallbackReason: visualStatus.embeddingDeviceFallbackReasonCode }
        })}\n`);

        const stored = database.prepare(
          'SELECT caption FROM media_visual_embeddings WHERE media_asset_id = ?'
        ).get(assetId) as { caption: string } | undefined;
        expect(stored?.caption).toMatch(/dog|corgi|puppy/iu);

        const queryVector = await createSemanticQueryEmbedding(
          'كلب يلعب في العشب',
          modelCacheDirectory as string
        );
        const semanticStatus = getSemanticSearchStatus(database);
        process.stdout.write(`Visual AI caption embedding provider: ${semanticStatus.executionDevice ?? 'not reported'}\n`);
        const results = searchVisualMedia(database, snapshotId, queryVector, null, 0.25);
        process.stdout.write(
          `Real Visual AI Arabic-query result: ${JSON.stringify(results.map((item) => ({
            title: item.title,
            caption: item.body,
            similarity: item.similarity,
            sourcePath: item.sourcePath
          })))}\n`
        );

        expect(results[0]).toMatchObject({
          id: assetId,
          mediaAssetId: assetId,
          title: 'corgi.jpg',
          sourcePath: 'photos/corgi.jpg',
          matchType: 'visual'
        });
        expect(results[0].body).toMatch(/dog|corgi|puppy/iu);
        expect(results[0].similarity).toBeGreaterThan(0.25);
      } finally {
        setVisualSearchEnabled(database, false);
        await disposeVisualCaptioner(database);
        await disposeSemanticModel(database);
      }
    },
    180_000
  );

  it('rejects Visual Search when it has not been enabled and validates query dimensions', () => {
    const query = new Float32Array(384);
    expect(() => searchVisualMedia(database, snapshotId, query)).toThrow(/Enable Visual Search/u);
    setVisualSearchEnabled(database, true);
    expect(() => searchVisualMedia(database, snapshotId, new Float32Array(12))).toThrow(/invalid/u);
  });
});
