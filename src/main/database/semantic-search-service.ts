import type { DatabaseSync } from 'node:sqlite';
import { mkdir } from 'node:fs/promises';
import { ARCHIVE_SEARCH_PAGE_SIZE, MAX_ARCHIVE_SEARCH_OFFSET, type ArchiveSearchResult, type SemanticSearchStatus } from '../../shared/archive/search';
import { getUtcDateRangeBounds } from '../../shared/text/utc-date-range';
import { getLocalModelDevicePlan, loadWithLocalDeviceFallback, type LocalModelExecutionDevice } from './model-runtime';

export const SEMANTIC_MODEL_ID = 'Xenova/multilingual-e5-small';
export const SEMANTIC_MODEL_VERSION = 'multilingual-e5-small-v1';
const EMBEDDING_DIMENSIONS = 384;
const MAX_BATCH_SIZE = 8;
const MAX_SOURCE_CHARACTERS = 4_000;
const MIN_SEMANTIC_SIMILARITY = 0.35;

interface EmbeddingTensor {
  data: Float32Array;
  dims: number[];
}

interface FeatureExtractor {
  (
    texts: string[],
    options: { pooling: 'mean'; normalize: true }
  ): Promise<EmbeddingTensor>;
  dispose?: () => Promise<void> | void;
}

interface TransformersEnvironment {
  cacheDir: string;
  allowRemoteModels: boolean;
  allowLocalModels: boolean;
  useBrowserCache: boolean;
  backends?: { onnx?: { getSupportedDevices?: () => unknown } };
}

interface TransformersRuntime {
  env: TransformersEnvironment;
  pipeline(
    task: 'feature-extraction',
    model: string,
    options: { dtype: 'q4'; device: LocalModelExecutionDevice; progress_callback: (progress: unknown) => void }
  ): Promise<unknown>;
}

interface RuntimeState {
  phase: SemanticSearchStatus['phase'];
  progressPercent: number | null;
  lastErrorCode: string | null;
  executionDevice: LocalModelExecutionDevice | null;
  deviceFallbackReasonCode: SemanticSearchStatus['deviceFallbackReasonCode'];
}

interface PendingSemanticRecord {
  recordId: number;
  snapshotId: string;
  title: string | null;
  body: string | null;
  normalizedText: string | null;
}

const runtimeState: RuntimeState = {
  phase: 'idle',
  progressPercent: null,
  lastErrorCode: null,
  executionDevice: null,
  deviceFallbackReasonCode: null
};

let extractorPromise: Promise<FeatureExtractor> | null = null;
const activeIndexers = new WeakMap<DatabaseSync, Promise<void>>();
let activeQueryEmbeddings = 0;
const queryDrainWaiters: Array<() => void> = [];
let semanticDisposalPromise: Promise<void> | null = null;
let embeddingInferenceTail: Promise<void> = Promise.resolve();

function runExclusiveEmbedding<T>(operation: () => Promise<T>): Promise<T> {
  const task = embeddingInferenceTail.then(operation, operation);
  embeddingInferenceTail = task.then(() => undefined, () => undefined);
  return task;
}

function waitForSemanticQueries(): Promise<void> {
  if (activeQueryEmbeddings === 0) return Promise.resolve();
  return new Promise((resolve) => queryDrainWaiters.push(resolve));
}

function finishSemanticQuery(): void {
  activeQueryEmbeddings -= 1;
  if (activeQueryEmbeddings === 0) {
    queryDrainWaiters.splice(0).forEach((resolve) => resolve());
  }
}

function recordRuntimeProgress(progress: unknown): void {
  if (typeof progress !== 'object' || progress === null) return;
  const item = progress as { status?: unknown; progress?: unknown };
  if (item.status === 'download' || item.status === 'progress') {
    runtimeState.phase = 'downloading';
  } else if (item.status === 'initiate' || item.status === 'ready') {
    runtimeState.phase = 'loading';
  }
  if (typeof item.progress === 'number' && Number.isFinite(item.progress)) {
    runtimeState.progressPercent = Math.max(0, Math.min(100, item.progress));
  }
}

async function getFeatureExtractor(modelCacheDirectory: string): Promise<FeatureExtractor> {
  if (extractorPromise) return extractorPromise;

  runtimeState.phase = 'loading';
  runtimeState.lastErrorCode = null;
  extractorPromise = (async () => {
    await mkdir(modelCacheDirectory, { recursive: true });
    const runtime = await import('@huggingface/transformers') as unknown as TransformersRuntime;
    runtime.env.cacheDir = modelCacheDirectory;
    runtime.env.allowRemoteModels = true;
    runtime.env.allowLocalModels = true;
    runtime.env.useBrowserCache = false;

    const plan = getLocalModelDevicePlan(runtime);
    const loaded = await loadWithLocalDeviceFallback(plan, (device) =>
      runtime.pipeline('feature-extraction', SEMANTIC_MODEL_ID, {
        dtype: 'q4', device, progress_callback: recordRuntimeProgress
      })
    );
    runtimeState.executionDevice = loaded.executionDevice;
    runtimeState.deviceFallbackReasonCode = loaded.deviceFallbackReasonCode;
    runtimeState.phase = 'ready';
    runtimeState.progressPercent = 100;
    return loaded.model as FeatureExtractor;
  })().catch((error: unknown) => {
    extractorPromise = null;
    runtimeState.phase = 'error';
    runtimeState.progressPercent = null;
    runtimeState.executionDevice = null;
    runtimeState.deviceFallbackReasonCode = null;
    runtimeState.lastErrorCode = 'SEMANTIC_MODEL_LOAD_FAILED';
    throw error;
  });

  return extractorPromise;
}

function makePassageText(record: PendingSemanticRecord): string {
  const title = record.title?.trim() ?? '';
  const body = (record.body ?? record.normalizedText ?? '').trim();
  const combined = [title, body].filter(Boolean).join('\n').slice(0, MAX_SOURCE_CHARACTERS);
  return 'passage: ' + combined;
}

async function embedTexts(
  extractor: FeatureExtractor,
  texts: string[]
): Promise<Float32Array[]> {
  const output = await extractor(texts, { pooling: 'mean', normalize: true });
  if (
    !Array.isArray(output.dims) ||
    output.dims.length < 2 ||
    output.dims[output.dims.length - 1] !== EMBEDDING_DIMENSIONS ||
    output.data.length !== texts.length * EMBEDDING_DIMENSIONS
  ) {
    throw new Error('The semantic embedding model returned an unexpected vector shape.');
  }

  for (let index = 0; index < output.data.length; index += 1) {
    if (!Number.isFinite(output.data[index])) {
      throw new Error('The semantic embedding model returned non-finite vector values.');
    }
  }

  const vectors: Float32Array[] = [];
  for (let index = 0; index < texts.length; index += 1) {
    const start = index * EMBEDDING_DIMENSIONS;
    vectors.push(Float32Array.from(output.data.subarray(start, start + EMBEDDING_DIMENSIONS)));
  }
  return vectors;
}

function beginTransaction(database: DatabaseSync): void {
  database.exec('BEGIN IMMEDIATE');
}

function saveBatch(
  database: DatabaseSync,
  rows: PendingSemanticRecord[],
  vectors: Float32Array[]
): void {
  const now = new Date().toISOString();
  const insertEmbedding = database.prepare(`
    INSERT INTO semantic_embeddings (
      record_id, snapshot_id, model_id, model_version, dimensions, embedding, created_at
    )
    SELECT ?, ?, ?, ?, ?, ?, ?
    WHERE (SELECT setting_value FROM app_settings WHERE setting_key = 'semantic_search_enabled') = 'true'
      AND EXISTS (
        SELECT 1 FROM records
        WHERE id = ? AND snapshot_id = ?

      )
    ON CONFLICT(record_id, model_id, model_version) DO UPDATE SET
      snapshot_id = excluded.snapshot_id,
      dimensions = excluded.dimensions,
      embedding = excluded.embedding,
      created_at = excluded.created_at
  `);
  const updateJob = database.prepare(`
    UPDATE semantic_index_jobs
    SET status = 'completed', safe_error_code = NULL, updated_at = ?
    WHERE record_id = ? AND model_id = ? AND model_version = ?
      AND (SELECT setting_value FROM app_settings WHERE setting_key = 'semantic_search_enabled') = 'true'
      AND EXISTS (SELECT 1 FROM semantic_embeddings
        WHERE record_id = ? AND model_id = ? AND model_version = ?)
  `);

  beginTransaction(database);
  try {
    rows.forEach((row, index) => {
      const vector = vectors[index];
      const buffer = Buffer.from(vector.buffer, vector.byteOffset, vector.byteLength);
      insertEmbedding.run(
        row.recordId, row.snapshotId, SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION,
        EMBEDDING_DIMENSIONS, buffer, now, row.recordId, row.snapshotId
      );
      updateJob.run(now, row.recordId, SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION,
        row.recordId, SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION);
    });
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function markBatchFailed(database: DatabaseSync, rows: PendingSemanticRecord[], errorCode: string): void {
  const update = database.prepare(`
    UPDATE semantic_index_jobs
    SET status = 'failed', safe_error_code = ?, updated_at = ?
    WHERE record_id = ? AND model_id = ? AND model_version = ?
  `);
  const now = new Date().toISOString();
  beginTransaction(database);
  try {
    for (const row of rows) {
      update.run(errorCode, now, row.recordId, SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function getPendingBatch(database: DatabaseSync): PendingSemanticRecord[] {
  return database.prepare(`
    SELECT jobs.record_id AS recordId, jobs.snapshot_id AS snapshotId,
      records.title AS title, records.body_text AS body,
      records.normalized_text AS normalizedText
    FROM semantic_index_jobs AS jobs
    INNER JOIN records ON records.id = jobs.record_id
      AND records.snapshot_id = jobs.snapshot_id
    WHERE jobs.model_id = ? AND jobs.model_version = ?
      AND jobs.status = 'pending'

    ORDER BY jobs.updated_at ASC, jobs.record_id ASC
    LIMIT ?
  `).all(SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION, MAX_BATCH_SIZE) as unknown as PendingSemanticRecord[];
}

function hasPendingJobs(database: DatabaseSync): boolean {
  const row = database.prepare(`
    SELECT 1 AS pending
    FROM semantic_index_jobs
    WHERE model_id = ? AND model_version = ? AND status = 'pending'
    LIMIT 1
  `).get(SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION) as { pending: number } | undefined;
  return row !== undefined;
}

async function drainIndexQueue(database: DatabaseSync, modelCacheDirectory: string): Promise<void> {
  const enabled = database.prepare(
    "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'semantic_search_enabled'"
  ).get() as { value: string } | undefined;
  if (enabled?.value !== 'true') {
    runtimeState.phase = 'disabled';
    runtimeState.progressPercent = null;
    return;
  }

  database.prepare(`
    UPDATE semantic_index_jobs
    SET status = 'pending', updated_at = ?
    WHERE model_id = ? AND model_version = ? AND status = 'processing'
  `).run(new Date().toISOString(), SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION);

  // Loading/downloading happens only after the user enabled this feature.
  // Load even for an empty archive so the explicit enable action prepares the model.
  const extractor = await getFeatureExtractor(modelCacheDirectory);

  while (true) {
    const currentEnabled = database.prepare(
      "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'semantic_search_enabled'"
    ).get() as { value: string } | undefined;
    if (currentEnabled?.value !== 'true') {
      database.prepare(
        "UPDATE semantic_index_jobs SET status = 'pending', updated_at = ? WHERE status = 'processing' AND model_id = ? AND model_version = ?"
      ).run(new Date().toISOString(), SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION);
      runtimeState.phase = 'disabled';
      runtimeState.progressPercent = null;
      return;
    }
    const batch = getPendingBatch(database);
    if (batch.length === 0) break;

    const markProcessing = database.prepare(`
      UPDATE semantic_index_jobs
      SET status = 'processing', attempts = attempts + 1, updated_at = ?
      WHERE record_id = ? AND model_id = ? AND model_version = ? AND status = 'pending'
    `);
    const now = new Date().toISOString();
    beginTransaction(database);
    try {
      for (const row of batch) {
        markProcessing.run(now, row.recordId, SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION);
      }
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }

    try {
      runtimeState.phase = 'indexing';
      runtimeState.progressPercent = null;
      const vectors = await runExclusiveEmbedding(() => embedTexts(extractor, batch.map(makePassageText)));
      saveBatch(database, batch, vectors);
      runtimeState.lastErrorCode = null;
    } catch {
      const errorCode = runtimeState.lastErrorCode === 'SEMANTIC_MODEL_LOAD_FAILED'
        ? 'SEMANTIC_MODEL_LOAD_FAILED'
        : 'SEMANTIC_EMBEDDING_FAILED';
      try {
        markBatchFailed(database, batch, errorCode);
      } catch {
        runtimeState.lastErrorCode = 'SEMANTIC_INDEX_WRITE_FAILED';
      }
      runtimeState.phase = 'error';
      runtimeState.lastErrorCode = errorCode;
      break;
    }
  }

  if (runtimeState.phase !== 'error') {
    runtimeState.phase = hasPendingJobs(database) ? 'indexing' : (extractorPromise ? 'ready' : 'idle');
    runtimeState.progressPercent = runtimeState.phase === 'ready' ? 100 : null;
    runtimeState.lastErrorCode = null;
  }
}

/**
 * Queue processing is best-effort and isolated from archive import transactions.
 * Each batch is persisted separately so a restart resumes from unfinished jobs.
 */
export async function processSemanticIndexQueue(
  database: DatabaseSync,
  modelCacheDirectory: string
): Promise<void> {
  const current = activeIndexers.get(database);
  if (current) {
    await current;
    if (hasPendingJobs(database)) return processSemanticIndexQueue(database, modelCacheDirectory);
    return;
  }

  const task = drainIndexQueue(database, modelCacheDirectory);
  activeIndexers.set(database, task);
  try {
    await task;
  } finally {
    activeIndexers.delete(database);
  }
}

export async function disposeSemanticModel(database: DatabaseSync): Promise<void> {
  if (semanticDisposalPromise) return semanticDisposalPromise;

  semanticDisposalPromise = (async () => {
    const activeIndexer = activeIndexers.get(database);
    if (activeIndexer) await activeIndexer.catch(() => undefined);
    await waitForSemanticQueries();

    const pendingExtractor = extractorPromise;
    extractorPromise = null;
    try {
      const extractor = pendingExtractor ? await pendingExtractor.catch(() => null) : null;
      await extractor?.dispose?.();
    } finally {
      runtimeState.phase = 'disabled';
      runtimeState.progressPercent = null;
      runtimeState.lastErrorCode = null;
      runtimeState.executionDevice = null;
      runtimeState.deviceFallbackReasonCode = null;
    }
  })().finally(() => {
    semanticDisposalPromise = null;
  });

  return semanticDisposalPromise;
}

export function retryFailedSemanticJobs(database: DatabaseSync): number {
  const result = database.prepare(`
    UPDATE semantic_index_jobs
    SET status = 'pending', safe_error_code = NULL, updated_at = ?
    WHERE status = 'failed'
      AND model_id = ? AND model_version = ?
  `).run(new Date().toISOString(), SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION);
  runtimeState.lastErrorCode = null;
  runtimeState.phase = 'idle';
  runtimeState.progressPercent = null;
  return Number(result.changes);
}

export function getSemanticSearchRuntimeDeviceStatus(): Pick<SemanticSearchStatus, 'executionDevice' | 'deviceFallbackReasonCode'> {
  return {
    executionDevice: runtimeState.executionDevice,
    deviceFallbackReasonCode: runtimeState.deviceFallbackReasonCode
  };
}

export function getSemanticSearchStatus(database: DatabaseSync): SemanticSearchStatus {
  const settings = database.prepare(
    "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'semantic_search_enabled'"
  ).get() as { value: string } | undefined;
  const counts = database.prepare(`
    SELECT COUNT(*) AS total,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) AS processing,
      SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed
    FROM semantic_index_jobs
    WHERE model_id = ? AND model_version = ?
  `).get(SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION) as {
    total: number; completed: number | null; pending: number | null;
    processing: number | null; failed: number | null;
  };

  const enabled = settings?.value === 'true';
  const pending = counts.pending ?? 0;
  const processing = counts.processing ?? 0;
  const failed = counts.failed ?? 0;
  const completed = counts.completed ?? 0;
  let phase: SemanticSearchStatus['phase'] = 'disabled';

  if (enabled) {
    if (runtimeState.phase === 'downloading' || runtimeState.phase === 'loading') {
      phase = runtimeState.phase;
    } else if (runtimeState.phase === 'error' || failed > 0) {
      phase = 'error';
    } else if (pending > 0 || processing > 0 || runtimeState.phase === 'indexing') {
      phase = 'indexing';
    } else if (runtimeState.phase === 'ready' || completed > 0) {
      phase = 'ready';
    } else {
      phase = 'idle';
    }
  }

  return {
    enabled,
    modelId: SEMANTIC_MODEL_ID,
    modelVersion: SEMANTIC_MODEL_VERSION,
    phase,
    total: counts.total ?? 0,
    completed,
    pending,
    processing,
    failed,
    progressPercent: enabled ? runtimeState.progressPercent : null,
    lastErrorCode: enabled ? runtimeState.lastErrorCode : null,
    executionDevice: enabled ? runtimeState.executionDevice : null,
    deviceFallbackReasonCode: enabled ? runtimeState.deviceFallbackReasonCode : null
  };
}

export async function createSemanticQueryEmbedding(
  query: string,
  modelCacheDirectory: string,
  loadExtractor: (cacheDirectory: string) => Promise<FeatureExtractor> = getFeatureExtractor
): Promise<Float32Array> {
  if (typeof query !== 'string' || !query.trim() || query.length > 2_000) {
    throw new Error('Semantic search query must be between 1 and 2,000 characters.');
  }

  activeQueryEmbeddings += 1;
  runtimeState.phase = 'loading';
  runtimeState.progressPercent = null;
  runtimeState.lastErrorCode = null;
  try {
    const extractor = await loadExtractor(modelCacheDirectory);
    const [vector] = await runExclusiveEmbedding(() => embedTexts(extractor, ['query: ' + query.trim().slice(0, 2_000)]));
    if (!vector || vector.length !== EMBEDDING_DIMENSIONS) {
      throw new Error('The semantic query model returned an invalid vector.');
    }
    runtimeState.phase = 'ready';
    runtimeState.progressPercent = 100;
    runtimeState.lastErrorCode = null;
    return vector;
  } catch (error) {
    runtimeState.phase = 'error';
    runtimeState.progressPercent = null;
    if (runtimeState.lastErrorCode !== 'SEMANTIC_MODEL_LOAD_FAILED') {
      runtimeState.lastErrorCode = 'SEMANTIC_QUERY_EMBEDDING_FAILED';
    }
    throw error;
  } finally {
    finishSemanticQuery();
  }
}

/** Embeds short visual captions with the same multilingual passage space used by text search. */
export async function createSemanticPassageEmbeddings(
  passages: string[],
  modelCacheDirectory: string,
  extractorFactory: typeof getFeatureExtractor = getFeatureExtractor
): Promise<Float32Array[]> {
  if (!Array.isArray(passages) || passages.length < 1 || passages.length > 8 ||
      passages.some((text) => typeof text !== 'string' || !text.trim() || text.length > MAX_SOURCE_CHARACTERS)) {
    throw new Error('Visual caption batches must contain 1 to 8 non-empty captions.');
  }

  activeQueryEmbeddings += 1;
  try {
    const extractor = await extractorFactory(modelCacheDirectory);
    const vectors = await runExclusiveEmbedding(() => embedTexts(
      extractor,
      passages.map((caption) => 'passage: ' + caption.trim().slice(0, MAX_SOURCE_CHARACTERS))
    ));
    if (vectors.length !== passages.length || vectors.some((vector) => vector.length !== EMBEDDING_DIMENSIONS)) {
      throw new Error('The multilingual embedding model returned an invalid visual-caption batch.');
    }
    return vectors;
  } finally {
    finishSemanticQuery();
  }
}

export function searchSemanticArchiveRecords(
  database: DatabaseSync,
  snapshotId: string,
  queryVector: Float32Array,
  sectionKey: string | null = null,
  minimumSimilarity = MIN_SEMANTIC_SIMILARITY,
  dateFrom: string | null = null,
  dateTo: string | null = null,
  offset = 0
): ArchiveSearchResult[] {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > MAX_ARCHIVE_SEARCH_OFFSET) {
    throw new Error(`Search offset must be between 0 and ${MAX_ARCHIVE_SEARCH_OFFSET}.`);
  }
  const resultLimit = offset + ARCHIVE_SEARCH_PAGE_SIZE;
  if (queryVector.length !== EMBEDDING_DIMENSIONS) {
    throw new Error('The semantic query vector has an unexpected dimension.');
  }
  for (const value of queryVector) {
    if (!Number.isFinite(value)) {
      throw new Error('The semantic query vector contains non-finite values.');
    }
  }
  if (!Number.isFinite(minimumSimilarity) || minimumSimilarity < -1 || minimumSimilarity > 1) {
    throw new Error('Semantic similarity threshold must be between -1 and 1.');
  }
  const dateRange = getUtcDateRangeBounds(dateFrom, dateTo);
  const semanticEnabled = database.prepare(
    "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'semantic_search_enabled'"
  ).get() as { value: string } | undefined;
  if (semanticEnabled?.value !== 'true') {
    throw new Error('Semantic Search is not enabled.');
  }


  const statement = database.prepare(`
    SELECT records.id AS id, records.section_key AS sectionKey,
      records.record_type AS recordType, source.relative_path AS sourcePath,
      source.id AS sourceFileId, records.source_record_index AS sourceCardIndex, records.title AS title,
      records.body_text AS body, records.event_time_raw AS dateRaw,
      embeddings.embedding AS embedding, embeddings.dimensions AS dimensions
    FROM semantic_embeddings AS embeddings
    INNER JOIN records ON records.id = embeddings.record_id
      AND records.snapshot_id = embeddings.snapshot_id
    INNER JOIN source_files AS source ON source.id = records.source_file_id
      AND source.snapshot_id = records.snapshot_id
    WHERE embeddings.snapshot_id = ? AND embeddings.model_id = ? AND embeddings.model_version = ?

      AND (? IS NULL OR records.section_key = ?)
      AND (? IS NULL OR records.event_time_utc >= ?)
      AND (? IS NULL OR records.event_time_utc < ?)
    ORDER BY records.id ASC
  `);
  const candidates = statement.iterate(
    snapshotId, SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION,
    sectionKey, sectionKey,
    dateRange.fromInclusive, dateRange.fromInclusive,
    dateRange.toExclusive, dateRange.toExclusive
  ) as unknown as Iterable<Record<string, unknown>>;

  // Keep a bounded min-heap whose root is the worst retained match.
  // This avoids repeatedly shifting a sorted array for every embedding when
  // an archive contains tens of thousands of indexed records.
  const top: ArchiveSearchResult[] = [];
  const compareResults = (left: ArchiveSearchResult, right: ArchiveSearchResult): number =>
    right.similarity - left.similarity || left.id - right.id;

  function retainCandidate(candidate: ArchiveSearchResult): void {
    if (top.length < resultLimit) {
      top.push(candidate);
      let index = top.length - 1;
      while (index > 0) {
        const parent = Math.floor((index - 1) / 2);
        if (compareResults(top[index], top[parent]) <= 0) break;
        [top[index], top[parent]] = [top[parent], top[index]];
        index = parent;
      }
      return;
    }

    if (compareResults(candidate, top[0]) >= 0) return;
    top[0] = candidate;
    let index = 0;
    while (true) {
      const left = (index * 2) + 1;
      const right = left + 1;
      let worst = index;
      if (left < top.length && compareResults(top[left], top[worst]) > 0) worst = left;
      if (right < top.length && compareResults(top[right], top[worst]) > 0) worst = right;
      if (worst === index) break;
      [top[index], top[worst]] = [top[worst], top[index]];
      index = worst;
    }
  }

  for (const raw of candidates) {
    const blob = raw.embedding;
    const dimensions = Number(raw.dimensions);
    if (!(blob instanceof Uint8Array) || dimensions !== EMBEDDING_DIMENSIONS || blob.byteLength !== dimensions * 4) {
      continue;
    }
    const view = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
    let similarity = 0;
    for (let index = 0; index < dimensions; index += 1) {
      similarity += view.getFloat32(index * 4, true) * queryVector[index];
    }
    // A valid cosine score must be finite and stay within its mathematical range.
    // Corrupt/non-finite persisted embeddings are ignored instead of entering the top-K heap.
    if (
      !Number.isFinite(similarity) ||
      similarity < -1.0001 ||
      similarity > 1.0001 ||
      similarity < minimumSimilarity
    ) continue;

    const candidate: ArchiveSearchResult = {
      id: Number(raw.id),
      sectionKey: String(raw.sectionKey),
      recordType: String(raw.recordType),
      sourcePath: String(raw.sourcePath),
      sourceFileId: Number(raw.sourceFileId),
      sourceCardIndex: Number(raw.sourceCardIndex),
      title: typeof raw.title === 'string' ? raw.title : null,
      body: typeof raw.body === 'string' ? raw.body : null,
      dateRaw: typeof raw.dateRaw === 'string' ? raw.dateRaw : null,
      relevance: -similarity,
      matchType: 'semantic',
      similarity
    };
    retainCandidate(candidate);
  }

  return top.sort(compareResults).slice(offset, resultLimit);
}
