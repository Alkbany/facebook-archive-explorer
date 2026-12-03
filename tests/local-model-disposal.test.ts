import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const modelRuntime = vi.hoisted(() => ({
  pipeline: vi.fn(),
  dispose: vi.fn(),
  getSupportedDevices: vi.fn(() => ['dml', 'cpu'])
}));

vi.mock('@huggingface/transformers', () => ({
  env: {
    cacheDir: '',
    allowRemoteModels: true,
    allowLocalModels: true,
    useBrowserCache: false,
    backends: { onnx: { getSupportedDevices: modelRuntime.getSupportedDevices } }
  },
  pipeline: modelRuntime.pipeline
}));

import { disposeAiAssistantModel, getAiAssistantStatus, prepareAiAssistant } from '../src/main/database/ai-assistant-service';
import { openAppDatabase } from '../src/main/database/connection';
import { disposeSemanticModel, getSemanticSearchStatus, processSemanticIndexQueue } from '../src/main/database/semantic-search-service';
import { setAiAssistantEnabled, setSemanticSearchEnabled } from '../src/main/database/search-settings-repository';

const migrationFiles = [
  '001_initial_schema.sql',
  '002_account_names.sql',
  '003_backfill_verified_event_times.sql',
  '004_backfill_fallback_parser_keys.sql',
  '005_media_metadata_scan_state.sql',
  '006_search_preferences.sql',
  '007_semantic_search.sql',
  '008_ai_assistant.sql'
];

const migrations = migrationFiles.map((fileName, index) => ({
  version: index + 1,
  name: fileName.slice(4, -4),
  sql: readFileSync(join(process.cwd(), 'src/main/database/migrations', fileName), 'utf8')
}));

describe('local model resource lifecycle', () => {
  let database: DatabaseSync;

  beforeEach(() => {
    database = openAppDatabase(':memory:', migrations);
    modelRuntime.dispose.mockReset();
    modelRuntime.pipeline.mockReset();
    modelRuntime.pipeline.mockImplementation(async (task: string) => {
      const callable = async (input: unknown) => {
        if (task === 'feature-extraction') {
          const texts = input as string[];
          return {
            dims: [texts.length, 384],
            data: new Float32Array(texts.length * 384)
          };
        }
        return [{
          generated_text: [{ role: 'assistant', content: 'A local test response.' }]
        }];
      };
      return Object.assign(callable, { dispose: modelRuntime.dispose });
    });
  });

  afterEach(async () => {
    setSemanticSearchEnabled(database, false);
    await disposeSemanticModel(database);
    setAiAssistantEnabled(database, false);
    await disposeAiAssistantModel(database);
    database.close();
  });

  it('disposes the embedding pipeline when Semantic Search is disabled', async () => {
    setSemanticSearchEnabled(database, true);
    await processSemanticIndexQueue(database, '/unused-model-cache');

    expect(getSemanticSearchStatus(database)).toMatchObject({
      enabled: true,
      phase: 'ready',
      executionDevice: 'dml',
      deviceFallbackReasonCode: null
    });
    expect(modelRuntime.pipeline).toHaveBeenCalledWith(
      'feature-extraction',
      'Xenova/multilingual-e5-small',
      expect.objectContaining({ dtype: 'q4', device: 'dml' })
    );

    setSemanticSearchEnabled(database, false);
    await disposeSemanticModel(database);

    expect(modelRuntime.dispose).toHaveBeenCalledOnce();
    expect(getSemanticSearchStatus(database)).toMatchObject({
      enabled: false,
      phase: 'disabled'
    });
  });

  it('falls back to CPU if DirectML initialization fails for Semantic Search', async () => {
    modelRuntime.pipeline.mockRejectedValueOnce(new Error('DirectML failed'));
    setSemanticSearchEnabled(database, true);
    await processSemanticIndexQueue(database, '/unused-model-cache');
    expect(modelRuntime.pipeline).toHaveBeenNthCalledWith(1, 'feature-extraction', 'Xenova/multilingual-e5-small', expect.objectContaining({ dtype: 'q4', device: 'dml' }));
    expect(modelRuntime.pipeline).toHaveBeenNthCalledWith(2, 'feature-extraction', 'Xenova/multilingual-e5-small', expect.objectContaining({ dtype: 'q4', device: 'cpu' }));
    expect(getSemanticSearchStatus(database)).toMatchObject({ enabled: true, phase: 'ready', executionDevice: 'cpu', deviceFallbackReasonCode: 'DML_INITIALIZATION_FAILED' });
  });
  it('disposes the text-generation pipeline when the AI Assistant is disabled', async () => {
    setAiAssistantEnabled(database, true);
    await prepareAiAssistant(database, '/unused-model-cache');

    expect(getAiAssistantStatus(database)).toMatchObject({
      enabled: true,
      phase: 'ready',
      executionDevice: 'dml',
      deviceFallbackReasonCode: null
    });
    expect(modelRuntime.pipeline).toHaveBeenCalledWith(
      'text-generation',
      'onnx-community/Qwen2.5-1.5B-Instruct',
      expect.objectContaining({ dtype: 'q4' })
    );

    setAiAssistantEnabled(database, false);
    await disposeAiAssistantModel(database);

    expect(modelRuntime.dispose).toHaveBeenCalledOnce();
    expect(getAiAssistantStatus(database)).toMatchObject({
      enabled: false,
      phase: 'disabled'
    });
  });
});
