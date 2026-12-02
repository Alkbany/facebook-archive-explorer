import assert from 'node:assert/strict';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const SEMANTIC_MODEL_ID = 'Xenova/multilingual-e5-small';
const AI_ASSISTANT_MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct';
const EMBEDDING_DIMENSIONS = 384;
const cacheDirectory = resolve(
  process.env.MODEL_CACHE_DIR || join(homedir(), '.cache', 'facebook-archive-explorer', 'models')
);

function reportProgress(label) {
  return (value) => {
    if (!value || typeof value !== 'object') return;
    const status = typeof value.status === 'string' ? value.status : 'working';
    const percent = typeof value.progress === 'number' && Number.isFinite(value.progress)
      ? ` ${Math.max(0, Math.min(100, value.progress)).toFixed(0)}%`
      : '';
    if (status === 'download' || status === 'progress' || status === 'initiate' || status === 'ready') {
      process.stdout.write(`[${label}] ${status}${percent}\n`);
    }
  };
}

function extractAssistantText(output) {
  const generated = Array.isArray(output) ? output[0]?.generated_text : output?.generated_text;
  if (typeof generated === 'string') return generated.trim();
  if (Array.isArray(generated)) {
    const assistant = [...generated].reverse().find(
      (message) => message?.role === 'assistant' && typeof message.content === 'string'
    );
    return assistant?.content?.trim() ?? '';
  }
  return '';
}

async function main() {
  process.stdout.write('Local model smoke test (no archive files are read).\n');
  process.stdout.write(`Model cache: ${cacheDirectory}\n`);

  const { env, pipeline } = await import('@huggingface/transformers');
  env.cacheDir = cacheDirectory;
  env.allowRemoteModels = true;
  env.allowLocalModels = true;
  env.useBrowserCache = false;

  let extractor;
  try {
    process.stdout.write(`Loading Semantic Search model: ${SEMANTIC_MODEL_ID}\n`);
    extractor = await pipeline('feature-extraction', SEMANTIC_MODEL_ID, {
      dtype: 'q4',
      progress_callback: reportProgress('Semantic Search')
    });
    const embedding = await extractor(
      ['query: بحث عن صور العائلة', 'query: find family photos'],
      { pooling: 'mean', normalize: true }
    );
    assert.ok(Array.isArray(embedding.dims), 'Embedding output must expose tensor dimensions.');
    assert.equal(embedding.dims.at(-1), EMBEDDING_DIMENSIONS, 'Embedding dimension must match the app index.');
    assert.equal(embedding.data.length, 2 * EMBEDDING_DIMENSIONS, 'Two input strings must produce two 384-value vectors.');
    for (const value of embedding.data) {
      assert.ok(Number.isFinite(value), 'Embedding values must be finite numbers.');
    }
    process.stdout.write('Semantic Search model: load and Arabic/English embedding smoke passed.\n');
  } finally {
    if (extractor) await extractor.dispose();
  }

  let generator;
  try {
    process.stdout.write(`Loading AI Assistant model: ${AI_ASSISTANT_MODEL_ID}\n`);
    generator = await pipeline('text-generation', AI_ASSISTANT_MODEL_ID, {
      dtype: 'q4',
      progress_callback: reportProgress('AI Assistant')
    });
    const output = await generator([
      { role: 'system', content: 'You are a concise assistant. Answer in the language of the user.' },
      { role: 'user', content: 'اكتب جملة قصيرة تؤكد أن الاختبار يعمل.' }
    ], { max_new_tokens: 48, do_sample: false });
    const answer = extractAssistantText(output);
    assert.ok(answer.length > 0, 'AI Assistant model must return non-empty generated text.');
    process.stdout.write('AI Assistant model: chat input and non-empty Arabic generation smoke passed.\n');
  } finally {
    if (generator) await generator.dispose();
  }

  process.stdout.write('PASS: both local models loaded, ran inference, and were disposed.\n');
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`FAIL: ${message}\n`);
  process.exitCode = 1;
});
