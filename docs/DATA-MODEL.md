# Data model

The SQLite runtime and versioned migration runner are implemented. The current schema includes:

- **accounts** — logical Facebook account label.
- **archive_snapshots** — independent backup for one account.
- **source_files** — discovered files inside a snapshot, including relative path, detected format, processing status, and safe error code.
- **import_runs** — discovery and per-file import runs with counters and status.
- **records** — normalized records retaining snapshot, source-file, and source-card provenance.
- **record_search** — unified FTS5 index for every imported record, regardless of sensitivity metadata.
- **media_assets** — media metadata and relative source paths; no media bytes.
- **record_media** — links records to media assets.
- **media_visual_index_jobs** — resumable caption-generation status, model version, attempt count, and safe error code per eligible image.
- **media_visual_embeddings** — locally generated image captions and 384-dimensional E5 vector BLOBs, keyed by media asset and model version.
- **import_issues** — safe diagnostics for discovery, parsing, validation, and persistence.

## Implemented Friends record

The Friends importer stores:
- `record_type`: `friend`, `received`, `sent`, `rejected`, or `removed`.
- `title`: original extracted name text.
- `event_time_raw`: original date text, without assigning a guessed meaning.
- `source_file_id` and `source_record_index`: source file and original card position.
- `normalized_text`: Arabic-aware search form, separate from the original name.
- `payload_json`: optional contact information from the current friends page.

The name and normalized name are searchable. Contact information remains in `payload_json` and is not included in FTS5.

## Invariants

1. A snapshot belongs to exactly one account.
2. Multiple snapshots for one account remain independent.
3. Every imported record points to a source file and original record index.
4. Source paths stored in the database are relative to the selected export root.
5. Original text and raw timestamps are preserved separately from normalized values.
6. All imported record text is included in local FTS5 after migration 011; sensitivity is classification metadata, not an indexing filter.
7. Similar records are not automatically collapsed.

## Implemented Messages record

The conversation importer stores sender text, body text, raw timestamp, source file, and original card index. Reaction text and media references are retained separately in `payload_json`; linked local media references use `media_assets` and `record_media`. Message records are classified as sensitive but are included in the unified local FTS5 index after migration 011. Media bytes remain in the original export folder.

## Pages records

The sampled Pages importer stores one record per recognized page card with display title, remaining visible text, raw date, source file, and source-card index. The title and body are searchable; raw dates remain unconverted unless an explicit timezone is available.

## About You records

About You rows are stored as local label/value records with table and row provenance. The section is classified as sensitive; migration 011 includes imported record text in local global search regardless of the legacy `search_enabled` value.

## Ads, Apps & Websites, Marketplace, and Groups HTML records

The sampled Ads, Apps & Websites, and Marketplace HTML card importers store visible titles, optional remaining visible text, raw dates, and source-card indices. These sections are classified as personal and indexed for local search. Marketplace and Groups also retain their separately reviewed JSON importers. Link hrefs are not retained or fetched.

## Calls and Messages records

Calls and Messages records are classified as sensitive. The sampled HTML parser preserves the display title, call details, raw date, source file, and source-card index, but leaves `normalized_text` null and `search_enabled` false. They remain available for local section browsing and are included in local global search under the all-record indexing policy.

## Other Activity records

The sampled Other Activity HTML importer stores one record per recognized card. The display title, remaining visible card text, raw date, source file, and source-card index are preserved independently. Search indexes the title and body text; raw dates remain unconverted unless an explicit timezone is available.

## Following and Followers records

The Following and Followers importers preserve one record per observed relationship card or supported JSON relationship entry. The record title is the display name only; raw date text is stored separately in `event_time_raw`, with UTC left null unless an explicitly supported conversion is available. Each record retains its source file and original card/item index. HTML profile links are not imported, and JSON payload fields are not included in the searchable text. The section is classified as personal data.

Other section-specific record models and parsers are still pending.

## Search inclusion and local AI capabilities

- Every imported record is eligible for local Exact and Fuzzy global search, regardless of its sensitivity classification or archive section. The `search_enabled` column remains legacy/import metadata and is no longer a global-search eligibility gate.
- Migration 011 rebuilds the unified FTS5 index from all existing records and changes insert/update triggers so future sensitive records and messages are indexed too. The legacy message-search preference is pinned on for compatibility and cannot disable global indexing.
- Semantic indexing covers all records whenever Semantic Search is enabled. Visual AI indexing covers all still-image assets, including message-linked attachments, whenever Visual AI Search is enabled.
- `semantic_index_jobs` and `media_visual_index_jobs` store resumable model/version indexing state, attempts, and safe error codes. Embeddings, captions, and vectors remain local in SQLite.
- Sensitivity labels remain useful for data classification and presentation; they do not suppress local search results. No archive content is sent to a cloud inference provider.
- Embedding vectors are keyed to a record and model version; record updates invalidate the old vector and enqueue fresh work when the feature is enabled.
- Message embeddings are queued with all other records whenever Semantic Search is enabled; the legacy message-search preference cannot disable global indexing.
- Visual Search caption jobs and embeddings are created only after explicit Visual AI opt-in, are scoped to a snapshot and caption-model version, and include message-linked images under the all-media indexing policy.
- Visual index rows store generated captions and text embeddings only; image bytes stay in the original export folder or ZIP.

