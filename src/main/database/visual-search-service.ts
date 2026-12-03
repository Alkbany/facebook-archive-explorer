import type { DatabaseSync } from 'node:sqlite';
import { mkdir } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import type { VisualSearchStatus } from '../../shared/archive/visual-search';
import { ARCHIVE_SEARCH_PAGE_SIZE, MAX_ARCHIVE_SEARCH_OFFSET, type ArchiveSearchResult } from '../../shared/archive/search';
import { readArchiveBinaryFile } from '../import/discovery/read-archive-file';
import { createSemanticPassageEmbeddings } from './semantic-search-service';

export const VISUAL_CAPTION_MODEL_ID = 'Xenova/vit-gpt2-image-captioning';
export const VISUAL_CAPTION_MODEL_VERSION = 'vit-gpt2-caption-e5-small-v1';
const EMBEDDING_DIMENSIONS = 384;
const MAX_IMAGE_FILE_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const MAX_CAPTION_CHARACTERS = 1_000;
const BATCH_SIZE = 2;
const MIN_VISUAL_SIMILARITY = 0.25;
const SUPPORTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.gif']);

interface Captioner {
  (image: unknown, options?: { max_new_tokens?: number }): Promise<unknown>;
  dispose?: () => Promise<void> | void;
}
interface RawImageLike {
  width: number;
  height: number;
  rgb(): RawImageLike;
}
interface TransformersRuntime {
  env: {
    cacheDir: string;
    allowRemoteModels: boolean;
    allowLocalModels: boolean;
    useBrowserCache: boolean;
  };
  pipeline(
    task: 'image-to-text',
    model: string,
    options: { dtype: 'q8'; progress_callback: (progress: unknown) => void }
  ): Promise<unknown>;
  RawImage: { read(input: Blob): Promise<RawImageLike> };
}
interface PendingAsset {
  mediaAssetId: number;
  snapshotId: string;
  relativePath: string;
}
interface CaptionedAsset extends PendingAsset {
  caption: string;
}
interface RuntimeState {
  phase: VisualSearchStatus['phase'];
  progressPercent: number | null;
  lastErrorCode: string | null;
}
const runtimeState: RuntimeState = { phase: 'idle', progressPercent: null, lastErrorCode: null };
let captionerPromise: Promise<Captioner> | null = null;
const activeIndexers = new WeakMap<DatabaseSync, Promise<void>>();

function recordProgress(value: unknown): void {
  if (typeof value !== 'object' || value === null) return;
  const progress = value as { status?: unknown; progress?: unknown };
  if (progress.status === 'download' || progress.status === 'progress') runtimeState.phase = 'downloading';
  else if (progress.status === 'initiate' || progress.status === 'ready') runtimeState.phase = 'loading';
  if (typeof progress.progress === 'number' && Number.isFinite(progress.progress)) {
    runtimeState.progressPercent = Math.max(0, Math.min(100, progress.progress));
  }
}

async function getCaptioner(cacheDirectory: string): Promise<Captioner> {
  if (captionerPromise) return captionerPromise;
  runtimeState.phase = 'loading';
  runtimeState.lastErrorCode = null;
  captionerPromise = (async () => {
    await mkdir(cacheDirectory, { recursive: true });
    const runtime = await import('@huggingface/transformers') as unknown as TransformersRuntime;
    runtime.env.cacheDir = cacheDirectory;
    runtime.env.allowRemoteModels = true;
    runtime.env.allowLocalModels = true;
    runtime.env.useBrowserCache = false;
    // This model repository publishes quantized 8-bit ONNX weights, not q4 weights.
    const pipeline = await runtime.pipeline('image-to-text', VISUAL_CAPTION_MODEL_ID, {
      dtype: 'q8',
      progress_callback: recordProgress
    });
    runtimeState.phase = 'ready';
    runtimeState.progressPercent = 100;
    return pipeline as Captioner;
  })().catch((error: unknown) => {
    captionerPromise = null;
    runtimeState.phase = 'error';
    runtimeState.progressPercent = null;
    runtimeState.lastErrorCode = 'VISUAL_MODEL_LOAD_FAILED';
    throw error;
  });
  return captionerPromise;
}

function mimeTypeFor(path: string): string {
  switch (extname(path).toLocaleLowerCase()) {
    case '.jpg':
    case '.jpeg': return 'image/jpeg';
    case '.png': return 'image/png';
    case '.webp': return 'image/webp';
    case '.bmp': return 'image/bmp';
    case '.gif': return 'image/gif';
    default: throw new Error('VISUAL_IMAGE_FORMAT_UNSUPPORTED');
  }
}

function cleanCaption(result: unknown): string {
  const first = Array.isArray(result) ? result[0] : result;
  if (typeof first !== 'object' || first === null || !('generated_text' in first)) {
    throw new Error('VISUAL_CAPTION_INVALID');
  }
  const caption = first.generated_text;
  if (typeof caption !== 'string' || !caption.trim()) throw new Error('VISUAL_CAPTION_EMPTY');
  const normalized = caption.replace(/\s+/gu, ' ').trim().slice(0, MAX_CAPTION_CHARACTERS);
  if (normalized.length < 3) throw new Error('VISUAL_CAPTION_EMPTY');
  return normalized;
}

async function createCaption(
  captioner: Captioner,
  runtime: TransformersRuntime,
  archiveRoot: string,
  relativePath: string
): Promise<string> {
  if (!SUPPORTED_EXTENSIONS.has(extname(relativePath).toLocaleLowerCase())) {
    throw new Error('VISUAL_IMAGE_FORMAT_UNSUPPORTED');
  }
  const bytes = await readArchiveBinaryFile(archiveRoot, relativePath, MAX_IMAGE_FILE_BYTES);
  if (!bytes.length) throw new Error('VISUAL_IMAGE_EMPTY');
  const blob = new Blob([new Uint8Array(bytes)], { type: mimeTypeFor(relativePath) });
  const image = await runtime.RawImage.read(blob);
  if (!Number.isSafeInteger(image.width) || !Number.isSafeInteger(image.height) ||
      image.width < 1 || image.height < 1 || image.width * image.height > MAX_IMAGE_PIXELS) {
    throw new Error('VISUAL_IMAGE_DIMENSIONS_UNSUPPORTED');
  }
  // The model processor resizes internally. Avoid RawImage.resize here because it uses Canvas,
  // which is not available in a standard Electron main-process Node runtime.
  return cleanCaption(await captioner(image.rgb(), { max_new_tokens: 48 }));
}

function getPendingBatch(database: DatabaseSync, snapshotId: string): PendingAsset[] {
  const sql = [
    'SELECT jobs.media_asset_id AS mediaAssetId, jobs.snapshot_id AS snapshotId, assets.relative_path AS relativePath',
    'FROM media_visual_index_jobs AS jobs',
    'INNER JOIN media_assets AS assets ON assets.id = jobs.media_asset_id AND assets.snapshot_id = jobs.snapshot_id',
    'LEFT JOIN source_files AS media_source ON media_source.id = assets.source_file_id AND media_source.snapshot_id = assets.snapshot_id',
    'WHERE jobs.snapshot_id = ? AND jobs.model_id = ? AND jobs.model_version = ?',
    "AND jobs.status = 'pending' AND assets.media_kind = 'image'",
    "AND (COALESCE(media_source.section_key, '') <> 'messages' OR",
    "(SELECT setting_value FROM app_settings WHERE setting_key = 'include_messages_in_global_search') = 'true')",
    'AND (NOT EXISTS (SELECT 1 FROM record_media AS links',
    'INNER JOIN records AS linked_records ON linked_records.id = links.record_id',
    "WHERE links.media_asset_id = assets.id AND linked_records.section_key = 'messages'",
    "AND linked_records.sensitivity = 'sensitive') OR",
    "(SELECT setting_value FROM app_settings WHERE setting_key = 'include_messages_in_global_search') = 'true')",
    'ORDER BY jobs.updated_at ASC, jobs.media_asset_id ASC LIMIT ?'
  ].join(' ');
  return database.prepare(sql).all(
    snapshotId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION, BATCH_SIZE
  ) as unknown as PendingAsset[];
}

function markProcessing(database: DatabaseSync, items: PendingAsset[]): void {
  const update = database.prepare(
    "UPDATE media_visual_index_jobs SET status = 'processing', attempts = attempts + 1, updated_at = ? " +
    "WHERE media_asset_id = ? AND model_id = ? AND model_version = ? AND status = 'pending'"
  );
  database.exec('BEGIN IMMEDIATE');
  try {
    const now = new Date().toISOString();
    for (const item of items) update.run(now, item.mediaAssetId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION);
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function markFailed(database: DatabaseSync, mediaAssetId: number, errorCode: string): void {
  database.prepare(
    "UPDATE media_visual_index_jobs SET status = 'failed', safe_error_code = ?, updated_at = ? " +
    'WHERE media_asset_id = ? AND model_id = ? AND model_version = ?'
  ).run(errorCode, new Date().toISOString(), mediaAssetId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION);
}

function saveCaptionedBatch(database: DatabaseSync, items: CaptionedAsset[], vectors: Float32Array[]): void {
  if (items.length !== vectors.length) throw new Error('Visual caption and embedding counts do not match.');
  const insert = database.prepare(
    'INSERT INTO media_visual_embeddings (media_asset_id, snapshot_id, model_id, model_version, caption, dimensions, embedding, created_at) ' +
    'SELECT ?, ?, ?, ?, ?, ?, ?, ? ' +
    "WHERE (SELECT setting_value FROM app_settings WHERE setting_key = 'visual_search_enabled') = 'true' " +
    'AND EXISTS (SELECT 1 FROM media_assets AS assets ' +
    'LEFT JOIN source_files AS src ON src.id = assets.source_file_id AND src.snapshot_id = assets.snapshot_id ' +
    'WHERE assets.id = ? AND assets.snapshot_id = ? AND assets.media_kind = ? ' +
    "AND (COALESCE(src.section_key, '') <> 'messages' OR " +
    "(SELECT setting_value FROM app_settings WHERE setting_key = 'include_messages_in_global_search') = 'true') " +
    'AND (NOT EXISTS (SELECT 1 FROM record_media AS links ' +
    'INNER JOIN records AS linked_records ON linked_records.id = links.record_id ' +
    "WHERE links.media_asset_id = assets.id AND linked_records.section_key = 'messages' " +
    "AND linked_records.sensitivity = 'sensitive') OR " +
    "(SELECT setting_value FROM app_settings WHERE setting_key = 'include_messages_in_global_search') = 'true') " +
    ' ) ON CONFLICT(media_asset_id, model_id, model_version) DO UPDATE SET ' +
    'snapshot_id = excluded.snapshot_id, caption = excluded.caption, dimensions = excluded.dimensions, ' +
    'embedding = excluded.embedding, created_at = excluded.created_at'
  );
  const complete = database.prepare(
    "UPDATE media_visual_index_jobs SET status = 'completed', safe_error_code = NULL, updated_at = ? " +
    'WHERE media_asset_id = ? AND model_id = ? AND model_version = ? ' +
    'AND EXISTS (SELECT 1 FROM media_visual_embeddings WHERE media_asset_id = ? AND model_id = ? AND model_version = ?)'
  );
  database.exec('BEGIN IMMEDIATE');
  try {
    const now = new Date().toISOString();
    for (let index = 0; index < items.length; index += 1) {
      const vector = vectors[index];
      if (!vector || vector.length !== EMBEDDING_DIMENSIONS ||
          [...vector].some((value) => !Number.isFinite(value))) throw new Error('VISUAL_EMBEDDING_INVALID');
      const item = items[index];
      const blob = Buffer.from(vector.buffer, vector.byteOffset, vector.byteLength);
      insert.run(
        item.mediaAssetId, item.snapshotId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION,
        item.caption, EMBEDDING_DIMENSIONS, blob, now, item.mediaAssetId, item.snapshotId, 'image'
      );
      complete.run(now, item.mediaAssetId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION,
        item.mediaAssetId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

async function drainQueue(
  database: DatabaseSync,
  snapshotId: string,
  archiveRoot: string,
  cacheDirectory: string
): Promise<void> {
  const enabled = database.prepare(
    "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'visual_search_enabled'"
  ).get() as { value: string } | undefined;
  if (enabled?.value !== 'true') {
    runtimeState.phase = 'disabled';
    runtimeState.progressPercent = null;
    return;
  }
  if (!archiveRoot) throw new Error('VISUAL_ARCHIVE_ROOT_UNAVAILABLE');

  database.prepare(
    "UPDATE media_visual_index_jobs SET status = 'pending', updated_at = ? " +
    "WHERE snapshot_id = ? AND model_id = ? AND model_version = ? AND status = 'processing'"
  ).run(new Date().toISOString(), snapshotId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION);

  const includeMessages = (database.prepare(
    "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'include_messages_in_global_search'"
  ).get() as { value: string } | undefined)?.value === 'true';
  if (!includeMessages) {
    const messageMediaFilter = [
      'SELECT DISTINCT assets.id FROM media_assets AS assets',
      'LEFT JOIN source_files AS message_source ON message_source.id = assets.source_file_id AND message_source.snapshot_id = assets.snapshot_id',
      "WHERE message_source.section_key = 'messages' OR EXISTS (SELECT 1 FROM record_media AS links",
      'INNER JOIN records AS linked_records ON linked_records.id = links.record_id',
      "WHERE links.media_asset_id = assets.id AND linked_records.section_key = 'messages' AND linked_records.sensitivity = 'sensitive')"
    ].join(' ');
    database.prepare('DELETE FROM media_visual_embeddings WHERE snapshot_id = ? AND media_asset_id IN (' + messageMediaFilter + ')').run(snapshotId);
    database.prepare('DELETE FROM media_visual_index_jobs WHERE snapshot_id = ? AND media_asset_id IN (' + messageMediaFilter + ')').run(snapshotId);
  }

  const firstBatch = getPendingBatch(database, snapshotId);
  if (!firstBatch.length) {
    const status = getVisualSearchStatus(database, snapshotId);
    runtimeState.phase = status.failed > 0 ? 'error' : status.completed > 0 ? 'ready' : 'idle';
    runtimeState.progressPercent = runtimeState.phase === 'ready' ? 100 : null;
    runtimeState.lastErrorCode = status.failed > 0 ? 'VISUAL_INDEXING_PARTIAL_FAILURE' : null;
    return;
  }

  const captioner = await getCaptioner(cacheDirectory);
  const runtime = await import('@huggingface/transformers') as unknown as TransformersRuntime;
  runtimeState.phase = 'indexing';

  while (true) {
    const active = database.prepare(
      "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'visual_search_enabled'"
    ).get() as { value: string } | undefined;
    if (active?.value !== 'true') {
      database.prepare(
        "UPDATE media_visual_index_jobs SET status = 'pending', updated_at = ? " +
        "WHERE snapshot_id = ? AND model_id = ? AND model_version = ? AND status = 'processing'"
      ).run(new Date().toISOString(), snapshotId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION);
      runtimeState.phase = 'disabled';
      runtimeState.progressPercent = null;
      return;
    }

    const batch = getPendingBatch(database, snapshotId);
    if (!batch.length) break;
    markProcessing(database, batch);
    const captioned: CaptionedAsset[] = [];

    for (const item of batch) {
      try {
        const caption = await createCaption(captioner, runtime, archiveRoot, item.relativePath);
        captioned.push({ ...item, caption });
      } catch (error) {
        const code = error instanceof Error && /^VISUAL_[A-Z0-9_]+$/u.test(error.message)
          ? error.message : 'VISUAL_IMAGE_READ_OR_CAPTION_FAILED';
        markFailed(database, item.mediaAssetId, code);
      }
    }

    if (captioned.length) {
      try {
        const vectors = await createSemanticPassageEmbeddings(captioned.map((item) => item.caption), cacheDirectory);
        saveCaptionedBatch(database, captioned, vectors);
      } catch {
        for (const item of captioned) markFailed(database, item.mediaAssetId, 'VISUAL_EMBEDDING_FAILED');
        runtimeState.phase = 'error';
        runtimeState.lastErrorCode = 'VISUAL_EMBEDDING_FAILED';
        break;
      }
    }

    const counts = database.prepare(
      "SELECT COUNT(*) AS completed FROM media_visual_index_jobs WHERE snapshot_id = ? " +
      "AND model_id = ? AND model_version = ? AND status = 'completed'"
    ).get(snapshotId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION) as { completed: number };
    const total = database.prepare(
      'SELECT COUNT(*) AS total FROM media_visual_index_jobs WHERE snapshot_id = ? AND model_id = ? AND model_version = ?'
    ).get(snapshotId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION) as { total: number };
    runtimeState.progressPercent = total.total > 0 ? Math.round(Number(counts.completed) / Number(total.total) * 100) : 100;
  }

  const status = getVisualSearchStatus(database, snapshotId);
  if (status.failed > 0) {
    runtimeState.phase = 'error';
    runtimeState.lastErrorCode = 'VISUAL_INDEXING_PARTIAL_FAILURE';
  } else {
    runtimeState.phase = status.pending || status.processing ? 'indexing' : status.completed ? 'ready' : 'idle';
    runtimeState.progressPercent = runtimeState.phase === 'ready' ? 100 : null;
    runtimeState.lastErrorCode = null;
  }
}

export async function processVisualIndexQueue(
  database: DatabaseSync,
  snapshotId: string,
  archiveRoot: string,
  cacheDirectory: string
): Promise<void> {
  const current = activeIndexers.get(database);
  if (current) {
    await current.catch(() => undefined);
    return processVisualIndexQueue(database, snapshotId, archiveRoot, cacheDirectory);
  }
  const task = drainQueue(database, snapshotId, archiveRoot, cacheDirectory).catch((error: unknown) => {
    runtimeState.phase = 'error';
    runtimeState.progressPercent = null;
    runtimeState.lastErrorCode = error instanceof Error && /^VISUAL_[A-Z0-9_]+$/u.test(error.message)
      ? error.message : 'VISUAL_INDEXING_FAILED';
    throw error;
  });
  activeIndexers.set(database, task);
  try { await task; } finally { activeIndexers.delete(database); }
}

export async function disposeVisualCaptioner(database?: DatabaseSync): Promise<void> {
  if (database) {
    while (activeIndexers.has(database)) {
      const active = activeIndexers.get(database);
      if (active) await active.catch(() => undefined);
    }
  }
  const pending = captionerPromise;
  captionerPromise = null;
  try {
    const captioner = pending ? await pending.catch(() => null) : null;
    await captioner?.dispose?.();
  } finally {
    runtimeState.phase = 'disabled';
    runtimeState.progressPercent = null;
    runtimeState.lastErrorCode = null;
  }
}

export function retryFailedVisualJobs(database: DatabaseSync, snapshotId?: string | null): number {
  const result = database.prepare(
    "UPDATE media_visual_index_jobs SET status = 'pending', safe_error_code = NULL, updated_at = ? " +
    "WHERE status = 'failed' AND model_id = ? AND model_version = ? AND (? IS NULL OR snapshot_id = ?)"
  ).run(new Date().toISOString(), VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION, snapshotId ?? null, snapshotId ?? null);
  runtimeState.phase = 'idle';
  runtimeState.progressPercent = null;
  runtimeState.lastErrorCode = null;
  return Number(result.changes);
}

export function getVisualSearchStatus(database: DatabaseSync, snapshotId?: string | null): VisualSearchStatus {
  const setting = database.prepare(
    "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'visual_search_enabled'"
  ).get() as { value: string } | undefined;
  const counts = database.prepare(
    'SELECT COUNT(*) AS total, ' +
    "SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed, " +
    "SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending, " +
    "SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) AS processing, " +
    "SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed " +
    'FROM media_visual_index_jobs WHERE model_id = ? AND model_version = ? AND (? IS NULL OR snapshot_id = ?)'
  ).get(VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION, snapshotId ?? null, snapshotId ?? null) as {
    total: number; completed: number | null; pending: number | null; processing: number | null; failed: number | null;
  };
  const enabled = setting?.value === 'true';
  const completed = counts.completed ?? 0;
  const pending = counts.pending ?? 0;
  const processing = counts.processing ?? 0;
  const failed = counts.failed ?? 0;
  let phase: VisualSearchStatus['phase'] = 'disabled';
  if (enabled) {
    if (runtimeState.phase === 'downloading' || runtimeState.phase === 'loading') phase = runtimeState.phase;
    else if (runtimeState.phase === 'error' || failed > 0) phase = 'error';
    else if (pending > 0 || processing > 0 || runtimeState.phase === 'indexing') phase = 'indexing';
    else if (runtimeState.phase === 'ready' || completed > 0) phase = 'ready';
    else phase = 'idle';
  }
  return {
    enabled, modelId: VISUAL_CAPTION_MODEL_ID, modelVersion: VISUAL_CAPTION_MODEL_VERSION,
    phase, total: counts.total ?? 0, completed, pending, processing, failed,
    progressPercent: enabled ? runtimeState.progressPercent : null,
    lastErrorCode: enabled ? runtimeState.lastErrorCode : null
  };
}

export function searchVisualMedia(
  database: DatabaseSync,
  snapshotId: string,
  queryVector: Float32Array,
  sectionKey: string | null = null,
  minimumSimilarity = MIN_VISUAL_SIMILARITY,
  offset = 0
): ArchiveSearchResult[] {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > MAX_ARCHIVE_SEARCH_OFFSET) {
    throw new Error('Visual Search offset is outside the supported paging window.');
  }
  if (queryVector.length !== EMBEDDING_DIMENSIONS || [...queryVector].some((value) => !Number.isFinite(value))) {
    throw new Error('Visual Search query vector is invalid.');
  }
  if (!Number.isFinite(minimumSimilarity) || minimumSimilarity < -1 || minimumSimilarity > 1) {
    throw new Error('Visual Search similarity threshold is invalid.');
  }
  if (!getVisualSearchStatus(database, snapshotId).enabled) {
    throw new Error('Enable Visual Search before searching image contents.');
  }
  const includeMessages = (database.prepare(
    "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'include_messages_in_global_search'"
  ).get() as { value: string } | undefined)?.value === 'true';
  const limit = offset + ARCHIVE_SEARCH_PAGE_SIZE;
  const sql = [
    'SELECT visual.media_asset_id AS id, assets.relative_path AS relativePath,',
    "COALESCE(primary_records.section_key, media_source.section_key, 'photos_and_videos') AS sectionKey,",
    "COALESCE(primary_records.record_type, 'image') AS recordType,",
    'visual.caption AS caption, visual.embedding AS embedding, visual.dimensions AS dimensions',
    'FROM media_visual_embeddings AS visual',
    'INNER JOIN media_assets AS assets ON assets.id = visual.media_asset_id AND assets.snapshot_id = visual.snapshot_id',
    'LEFT JOIN source_files AS media_source ON media_source.id = assets.source_file_id AND media_source.snapshot_id = assets.snapshot_id',
    'LEFT JOIN (SELECT media_asset_id, record_id, ROW_NUMBER() OVER (PARTITION BY media_asset_id ORDER BY display_order, record_id) AS link_rank FROM record_media) AS primary_link',
    'ON primary_link.media_asset_id = assets.id AND primary_link.link_rank = 1',
    'LEFT JOIN records AS primary_records ON primary_records.id = primary_link.record_id AND primary_records.snapshot_id = assets.snapshot_id',
    'WHERE visual.snapshot_id = ? AND visual.model_id = ? AND visual.model_version = ? AND assets.media_kind = ?',
    'AND (? IS NULL OR COALESCE(primary_records.section_key, media_source.section_key, ?) = ?)',
    "AND (COALESCE(media_source.section_key, '') <> 'messages' OR ? = 1)",
    "AND (NOT EXISTS (SELECT 1 FROM record_media AS message_links INNER JOIN records AS message_records ON message_records.id = message_links.record_id",
    "WHERE message_links.media_asset_id = assets.id AND message_records.section_key = 'messages' AND message_records.sensitivity = 'sensitive') OR ? = 1)",
    'ORDER BY assets.id ASC'
  ].join(' ');
  const candidates = database.prepare(sql).iterate(
    snapshotId, VISUAL_CAPTION_MODEL_ID, VISUAL_CAPTION_MODEL_VERSION, 'image',
    sectionKey, sectionKey ?? 'photos_and_videos', sectionKey,
    includeMessages ? 1 : 0, includeMessages ? 1 : 0
  ) as Iterable<Record<string, unknown>>;

  const top: ArchiveSearchResult[] = [];
  const compareWorst = (left: ArchiveSearchResult, right: ArchiveSearchResult): number =>
    left.similarity - right.similarity || right.id - left.id;
  const siftDown = (start: number): void => {
    let parent = start;
    while (true) {
      const left = parent * 2 + 1;
      const right = left + 1;
      let smallest = parent;
      if (left < top.length && compareWorst(top[left], top[smallest]) < 0) smallest = left;
      if (right < top.length && compareWorst(top[right], top[smallest]) < 0) smallest = right;
      if (smallest === parent) break;
      [top[parent], top[smallest]] = [top[smallest], top[parent]];
      parent = smallest;
    }
  };

  for (const raw of candidates) {
    const blob = raw.embedding;
    const dimensions = Number(raw.dimensions);
    if (!(blob instanceof Uint8Array) || dimensions !== EMBEDDING_DIMENSIONS || blob.byteLength !== dimensions * 4) continue;
    const view = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
    let similarity = 0;
    for (let index = 0; index < dimensions; index += 1) {
      const value = view.getFloat32(index * 4, true);
      if (!Number.isFinite(value)) { similarity = Number.NaN; break; }
      similarity += value * queryVector[index];
    }
    if (!Number.isFinite(similarity) || similarity < minimumSimilarity || similarity < -1.0001 || similarity > 1.0001) continue;
    const path = String(raw.relativePath);
    const candidate: ArchiveSearchResult = {
      id: Number(raw.id), mediaAssetId: Number(raw.id),
      sectionKey: String(raw.sectionKey), recordType: String(raw.recordType),
      sourcePath: path, sourceCardIndex: 0, title: basename(path),
      body: String(raw.caption), dateRaw: null, relevance: -similarity,
      matchType: 'visual', similarity
    };
    if (top.length < limit) {
      top.push(candidate);
      let index = top.length - 1;
      while (index > 0) {
        const parent = Math.floor((index - 1) / 2);
        if (compareWorst(top[index], top[parent]) >= 0) break;
        [top[index], top[parent]] = [top[parent], top[index]];
        index = parent;
      }
    } else if (compareWorst(candidate, top[0]) > 0) {
      top[0] = candidate;
      siftDown(0);
    }
  }
  return top.sort((left, right) => right.similarity - left.similarity || left.id - right.id).slice(offset, limit);
}
