# Local AI Features

Facebook Archive Explorer's local AI scope includes three independent capabilities: Semantic Search, Visual AI Search, and the AI Assistant. Each is disabled by default for privacy/resource control and downloads its model only after explicit user enablement. None requires a hosted AI account.

## Semantic Search (embeddings)

- Model: `Xenova/multilingual-e5-small`, a multilingual feature-extraction model with 384-dimensional vectors.
- Runtime: `@huggingface/transformers` in the Electron main process.
- Quantization: Q4 ONNX model selection.
- Query input uses the model's `query:` prefix. Archived records use `passage:`.
- Vectors and model-versioned jobs are stored in the local SQLite database. The model files are cached under the Electron app's local user-data directory in `models`.
- Semantic retrieval scans eligible snapshot vectors but retains only the best requested page window in a bounded top-K heap, with stable record-ID tie-breaking; it does not load every embedding into a JavaScript result array. Model outputs containing NaN or Infinity are rejected before persistence; malformed stored vectors that produce non-finite or out-of-range cosine scores are ignored during retrieval.
- Enabling Semantic Search downloads the model, queues all existing records for backfill, and queues future imported records automatically.
- Work proceeds in small batches. A crash resets unfinished jobs for restart; failed batches can be retried. Embedding failures do not roll back a successful archive import.
- Disabling Semantic Search prevents new vector retrieval and pauses the queue. The in-memory embedding pipeline is disposed after active indexing/query work finishes. Existing model files remain cached locally, and vectors remain in the local database until they are rebuilt or removed as part of data lifecycle operations.

## Visual AI Search (image captions + semantic matching)

- Image caption model: `Xenova/vit-gpt2-image-captioning`, using the published quantized Q8 ONNX encoder/decoder files.
- Runtime: `@huggingface/transformers` in the Electron main process. The model produces a short caption per image; the caption is embedded with the existing multilingual `Xenova/multilingual-e5-small` model (384 dimensions).
- Queries use the E5 `query:` prefix and captions use `passage:`. This lets Arabic or English questions match English image captions without translating the archive or calling a cloud service.
- A gated product-level Windows smoke (`RUN_REAL_VISUAL_SEARCH_SMOKE=1`) creates an in-memory SQLite snapshot, indexes a public corgi JPEG from a temporary fixture folder through `processVisualIndexQueue`, stores the generated caption and E5 vector, then calls `searchVisualMedia` with an Arabic query. It verifies the result points to the expected media asset and source path. This supplements (but does not replace) real-library recall/false-positive review.
- Visual indexing is separately opt-in and disabled by default. Enabling it backfills already discovered image assets and automatically queues newly discovered images. It uses small resumable batches and stores model-versioned caption jobs, captions, and vectors in local SQLite.
- Only supported image files are processed in this first implementation (JPEG, PNG, WebP, BMP, and GIF; bounded to 20 MiB per file and 40 megapixels). Images remain in the original folder or ZIP; the visual index stores only the generated caption and embedding. Videos are not indexed by this first implementation.
- The model repository lists Q8 encoder and decoder ONNX files of approximately 87.5 MB and 156 MB respectively; additional configuration/tokenizer files are also required. Model files are cached in the same app-local `models` directory.
- Visual Search reuses the E5 embedding pipeline and cache but has its own enable/disable setting. It can load E5 for visual queries even when the separate Semantic Search record-indexing setting is off.
- All discovered still-image assets are eligible for Visual AI indexing, including attachments linked to sensitive message records. The legacy **Include message text in global search** preference no longer gates visual indexing.
- Disabling Visual AI Search pauses indexing and search and disposes its image-caption pipeline after active work finishes. The model cache and all generated captions/vectors remain local for a later opt-in.

**Known retrieval limitation:** this is caption-based visual search, not a full object detector or a direct CLIP-style image/text embedding index. It searches what the caption model manages to describe. It may miss a dog in the background, a small object, multiple objects, or a relationship the caption does not mention; a query about something merely associated with dogs may not match unless that association is reflected in the caption. Search scores are ranking signals, not guarantees that every matching image was found. Real-archive recall and false-positive testing remains required.

## AI Assistant (local LLM)

- Model: `onnx-community/Qwen2.5-1.5B-Instruct`, using Q4 ONNX weights. The hosted model repository lists the selected `model_q4.onnx` file at approximately 1.79 GB; the complete repository includes other quantizations that this application does not select.
- Runtime: the same Transformers.js package, but a separate model pipeline and separate opt-in setting.
- Model files are cached in the same app-local `models` directory used by the embedding model; model IDs keep the two model caches distinct. Disabling the assistant disposes its in-memory text-generation pipeline after active inference finishes; cached model files remain local.
- The assistant retrieves a bounded set of locally indexed records using their populated title/body fields and passes those excerpts to the local model. Arbitrary `payload_json` values and raw event-time metadata are not automatically flattened into the evidence text. When Semantic Search is enabled, lexical BM25 and semantic cosine rankings are combined with reciprocal-rank fusion (RRF); duplicate records receive a combined rank contribution. If semantic retrieval is disabled or fails, the assistant falls back to lexical evidence. It is not an external inference API.
- Answers are required to cite source IDs such as `[S1]`. Only source IDs that exist in the retrieved evidence are kept, and every sentence or non-heading line must contain at least one valid citation. If the first answer fails citation validation, the same local model receives one constrained repair attempt using the original evidence and only the allowed source IDs; the repaired answer is validated again. The application never invents or appends citation IDs. If either attempt fails, the complete generated answer and its navigation cards are withheld. The UI shows the source file, section, card position, date, and record id, and can jump to the matching file in Archive Files.
- If no evidence is found, the UI presents that result rather than asking the model to invent an answer.
- Comparison mode can retrieve question-focused evidence independently from two saved backups belonging to the same account. Each citation identifies its source backup. A missing match in this bounded retrieval is not treated as proof that a record was deleted; use the archive comparison view for the complete indexed change list. A service-level synthetic integration test verifies both retrieval paths, source labels, prompt scope, and citation provenance without downloading a model.
- Every archive-derived value is treated as untrusted, including record titles, excerpts, source paths/filenames, section labels, raw dates, and backup names/metadata. Evidence and comparison metadata are passed as JSON data, separate from user-authored instructions. The system prompt explicitly forbids following commands embedded in any archive-derived field, including attempts to override prior instructions or reveal hidden prompts.
- Integration tests inject instruction-like text into an archived body, record title, source path, and comparison backup names, then verify those values remain inside JSON data fields. This checks prompt assembly and data separation; it does not prove that the small local model will resist every prompt-injection attempt at inference time.
- The earlier Qwen2.5-0.5B-Instruct model loaded and generated Arabic, but failed the product-level synthetic SQLite test: it answered the question correctly while omitting `[S1]`, and omitted the citation again after one repair prompt. It was replaced with the Q4 `onnx-community/Qwen2.5-1.5B-Instruct` model. The replacement passed the hosted Windows product-level synthetic SQLite test in [run `47052316961`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47052316961): the actual `askLocalArchiveAssistant` service retrieved the expected post and returned `The project called Project Atlas organizes family photo collections [S1].` The source citation resolved to the expected synthetic record. This verifies one controlled fixture; real-archive grounding, answer quality, citation entailment, prompt-injection resistance, and owner-device resource use remain open.

## Message privacy

- All populated imported record title/body/normalized-text fields, including sensitive-classified messages, are eligible for local global Exact/Fuzzy Search. Semantic Search queues all records when enabled and embeds populated title/body text; Visual AI indexes all still images when enabled.
- The legacy **Include message text in global search** setting remains for compatibility and does not control FTS5, Semantic Search, AI Assistant evidence, or Visual AI indexing.
- The legacy setting is pinned to **on** by the compatibility API. Calling the old setter with `false` does not disable indexing or erase data; Migration 011 makes all imported records searchable regardless of sensitivity and legacy preferences.
- Semantic Search and Visual AI remain independently opt-in. Disabling either pauses its indexing/retrieval path; existing local embeddings, captions, and model cache are retained.

## Network and data handling

The only expected network activity for these features is downloading model/tokenizer files after the owner explicitly enables that model. Archive contents, retrieved excerpts, embeddings, and assistant prompts stay on the device; they are not sent to a model provider or hosted inference service. Original Facebook export files remain read-only.

## Known limitations

- Comparison mode uses a bounded sample of relevant records from each snapshot, not the complete archive diff. Use the dedicated comparison workspace when you need the full added/removed/changed record list. RRF combines lexical and optional semantic rankings within each snapshot, but does not guarantee that every generated sentence is entailed by its cited excerpt.
- Sentence-level citation coverage ensures that every displayed claim has at least one retrieved source ID. It does not prove that the cited excerpt actually entails the claim or that the model interpreted the excerpt correctly; users should inspect the source cards for important conclusions.
- Model preparation, inference, and empty-output errors are isolated to the optional assistant, surfaced through its error status, and do not gate archive browsing or Exact/Fuzzy Search. Automated tests inject these failures to verify this separation; packaged-app verification on a clean Windows device remains outstanding.
- The small local LLM may simplify long or complicated questions. Missing evidence must be treated as missing, not as permission to infer.
- Model downloads require an internet connection once per model/version. Search and browsing continue to work when models are disabled or unavailable.
- Visual captioning generates one short description per image; it is not exhaustive object recognition, and it does not inspect video frames.


## Real-model smoke test

The repository provides repeatable local commands:

```powershell
npm install
npm run smoke:models
npm run smoke:visual
```

It downloads the two application model IDs into the configured local model cache, runs Arabic and English inputs through the multilingual embedding pipeline, checks that each produces a finite 384-dimensional vector, and generates an Arabic response through the Qwen assistant. While the assistant pipeline is loaded, it also runs a real inference against a small in-memory synthetic archive excerpt and checks that the answer identifies the expected synthetic project and includes its valid `[S1]` citation. It then disposes both pipelines. It does not read or send any Facebook archive data. The first run requires internet access and several GB of free disk space; later runs can reuse the downloaded model files.

The hosted workflow runs a product-level integration test: it creates an in-memory SQLite snapshot with one synthetic post, calls the application's actual `askLocalArchiveAssistant` service with the production model loader, and checks that retrieval returns the expected record, the generated answer names the synthetic project and its purpose, and the answer contains the validated `[S1]` citation. The test is gated behind `RUN_REAL_AI_ASSISTANT_SMOKE=1`, so the ordinary unit-test suite never downloads model weights. The hosted workflow also runs a product-level Semantic Search test: it creates an in-memory SQLite snapshot with three synthetic English posts, indexes them with the real multilingual E5 model, embeds an Arabic question, and verifies that the matching English photo-archive record ranks first with its source provenance. The test is gated behind `RUN_REAL_SEMANTIC_SEARCH_SMOKE=1`, so ordinary CI never downloads model weights. The model workflow can be started manually and also runs on `main` changes to the assistant/semantic integration tests, model smoke scripts, the AI/semantic runtime services, and package manifests. A deterministic fake-extractor companion test remains in normal CI to verify query/passage prefixes, queueing, result ranking, and provenance without model downloads.

**Hosted Windows verification (3 December 2026):** [Local model smoke run `47055992623`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47055992623) passed all four stages on commit `5c109dbae061cb5502a7fb420d48e86686ca01b9`.

- `Xenova/multilingual-e5-small` generated finite 384-dimensional Arabic and English embeddings.
- The product-level Semantic Search test indexed three synthetic English posts in an in-memory SQLite database, embedded the Arabic question `تنظيم وأرشفة صور العائلة في مكتبة صور شخصية`, and ranked the matching English record `Project Atlas photo archive` first. Its cosine similarity was `0.8701478266`; the unrelated travel and recipe fixtures ranked below it at `0.7585030274` and `0.7348678528`. The result retained the expected source file and card provenance. This is one controlled cross-language model smoke, not a real-archive relevance benchmark.
- `onnx-community/Qwen2.5-1.5B-Instruct` loaded with Q4 and generated Arabic. The production `askLocalArchiveAssistant` service retrieved the synthetic Atlas post and returned `The project called Project Atlas organizes family photo collections [S1].`; the citation resolved to the expected source record.
- `Xenova/vit-gpt2-image-captioning` loaded with Q8 and captioned the public corgi fixture as `a dog is playing with a ball in the grass`.
- All three pipelines were disposed after their respective inference tests.
- A further product-level Visual AI test is now included in the model workflow: it feeds a downloaded public corgi image through the actual `processVisualIndexQueue` and `searchVisualMedia` services, using an Arabic query and the same local E5 model. Its result and run are recorded after the hosted test completes.

The [same commit's CI run `47055992750`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47055992750) passed TypeScript, **487 tests across 77 files** (2 intentionally skipped), Electron build, and UI screenshot capture. The [Windows Installer run `47055992653`](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/47055992653) passed NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke testing.

These hosted runs confirm that the selected model IDs and Transformers.js APIs work on Windows, the E5 model can retrieve one related English synthetic record from an Arabic query, the assistant can return a valid citation for one synthetic SQLite question, and the image-caption model recognizes one public dog fixture. They do not establish real-archive Semantic/Visual recall, assistant answer quality or citation entailment across varied questions, adversarial prompt-injection resistance, or owner-device CPU/RAM/VRAM/cache/latency behavior. The workflow supports manual `workflow_dispatch` and automatic runs only when the assistant/semantic integration tests, model smoke scripts, AI/semantic runtime services, or package manifests change; unrelated pushes do not download model weights.

Model references: [multilingual E5 small](https://huggingface.co/Xenova/multilingual-e5-small), [ViT-GPT2 image captioning](https://huggingface.co/Xenova/vit-gpt2-image-captioning), [Qwen2.5 1.5B Instruct ONNX](https://huggingface.co/onnx-community/Qwen2.5-1.5B-Instruct), and [previous Qwen2.5 0.5B Instruct ONNX](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct).
