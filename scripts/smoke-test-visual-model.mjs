import assert from 'node:assert/strict';

const MODEL_ID = 'Xenova/vit-gpt2-image-captioning';
const DOG_FIXTURE_URL = 'https://huggingface.co/datasets/Xenova/transformers.js-docs/resolve/main/corgi.jpg';
const cacheDirectory = process.env.MODEL_CACHE_DIR;

function reportProgress(value) {
  if (!value || typeof value !== 'object') return;
  const status = typeof value.status === 'string' ? value.status : 'working';
  const progress = typeof value.progress === 'number' && Number.isFinite(value.progress)
    ? \` \${Math.max(0, Math.min(100, value.progress)).toFixed(0)}%\`
    : '';
  if (status === 'download' || status === 'progress' || status === 'initiate' || status === 'ready') {
    process.stdout.write(\`[Visual AI] \${status}\${progress}\n\`);
  }
}

async function main() {
  process.stdout.write(\`Visual AI model smoke test: \${MODEL_ID}\n\`);
  const { env, pipeline, RawImage } = await import('@huggingface/transformers');
  if (cacheDirectory) env.cacheDir = cacheDirectory;
  env.allowRemoteModels = true;
  env.allowLocalModels = true;
  env.useBrowserCache = false;

  let captioner;
  try {
    captioner = await pipeline('image-to-text', MODEL_ID, {
      dtype: 'q8',
      progress_callback: reportProgress
    });
    const image = await RawImage.read(DOG_FIXTURE_URL);
    assert.ok(image.width > 0 && image.height > 0, 'The dog fixture must decode into a valid image.');

    const result = await captioner(image, { max_new_tokens: 48 });
    const first = Array.isArray(result) ? result[0] : result;
    const caption = first?.generated_text;
    assert.equal(typeof caption, 'string', 'The caption model must return generated_text.');
    assert.ok(caption.trim().length >= 3, 'The model must generate a non-empty image caption.');
    assert.match(
      caption,
      /\b(dog|corgi|puppy)\b/iu,
      \`The known corgi fixture should be recognized as a dog. Caption returned: \${caption}\`
    );
    process.stdout.write(\`PASS: dog image caption: \${caption.trim()}\n\`);
  } finally {
    await captioner?.dispose?.();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(\`FAIL: \${message}\n\`);
  process.exitCode = 1;
});
