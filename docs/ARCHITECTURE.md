# Architecture

## Electron process boundaries

1. **Main process** owns native windows, file dialogs, filesystem access, SQLite access, import orchestration, local model lifecycle, and media handling.
2. **Preload** exposes a narrow, typed allowlist of operations to the renderer.
3. **Renderer** contains the React UI. It must not receive unrestricted Node.js or filesystem access.

The renderer must not import Node built-ins, Electron APIs, database drivers, or parser implementations directly. Validate IPC arguments in the main process and keep the preload surface purpose-specific.

## Current source layout

The following is the implemented high-level layout (not an exhaustive file list):

```text
src/
  main/
    database/
      migrations/
    import/
      discovery/
      parsers/
      pipeline/
    ipc/
    index.ts
    renderer-entry.ts
  preload/
    index.ts
  renderer/
    index.html
    src/
      App.tsx                 # state, import/search handlers and desktop API orchestration
      workspace/
        ArchiveWorkspace.tsx  # replacement React presentation root and workspace screens
      workspace.css           # sole renderer stylesheet for the replacement interface
      main.tsx
      types/
  shared/
    archive/
    desktop-api.ts
    request-gate.ts
```

- SQLite repositories, migrations, media metadata, and local AI services live under `src/main/database/`.
- Archive inventory and safe file reading live under `src/main/import/discovery/`.
- Evidence-based HTML/JSON parsers live under `src/main/import/parsers/`; importer orchestration and bounded fallbacks live under `src/main/import/pipeline/`.
- IPC handlers and the import-operation lock live under `src/main/ipc/`.
- Shared archive contracts, typed desktop API definitions, and stale-request guards live under `src/shared/`.

## Data ownership

- An account can have multiple independent backup snapshots.
- A later backup must not overwrite or merge an earlier one.
- Source files and imported records retain snapshot and source-file provenance.
- Media is referenced by relative path and metadata; media bytes are not copied into SQLite.
- Duplicate detection is advisory. Similar content must not be automatically deleted or merged.
- The original selected directory or ZIP is a read-only source. The app database and model cache are stored separately in the app's local user-data area.

## Import formats

The import pipeline supports section-specific HTML and JSON parsers plus bounded generic fallbacks. A discovery pass inventories files before parsing. Parser selection considers both section and observed structure, not filename alone. The sampled Following and Followers HTML parser recognizes repeated relationship cards; its JSON parser accepts only reviewed relationship-list filenames and conservative entry shapes. The sampled About You parser emits sensitive label/value rows; populated record title/body fields are still subject to the all-record global indexing policy introduced by migration 011. The sampled Ads parser supports both observed card variants; Apps & Websites and Marketplace parsers emit searchable records from their observed cards. Marketplace and Groups HTML/JSON imports are combined in Import All. Saved Items combines the reviewed `saves_v2` JSON collection with the sampled HTML card layout and exposes both through the Saved Items workspace. Search History has a sampled HTML title/date importer that persists sensitive records and surfaces them in Other Data; populated title fields are eligible for global search under migration 011. The sampled Pages HTML parser emits one searchable record per observed page card with source provenance. The sampled Calls and Messages HTML parser emits sensitive call records; populated title/body fields are globally indexed under migration 011. The sampled Other Activity HTML parser covers both observed card layouts, retaining nested list details as visible text without assigning input semantics. Unrecognized layouts remain available to generic fallback rather than being force-parsed.

HTML must be parsed with a DOM parser. External URLs found in exports are data only and must not be fetched during import.

## Search and local AI pipeline

- Exact Search and Fuzzy Search use local SQLite indexes and metadata.
- Conversation listing and name/path filtering run in SQLite with 50-item pages; the renderer receives only the current page and the matching total.
- Unified global FTS5 indexes populated `title`, `body_text`, and `normalized_text` fields from all imported records, including messages and sensitive-classified sections, regardless of the legacy `search_enabled` flag (migration 011). The legacy `message_search` table is kept synchronized for compatibility, not as a separate opt-in index.
- Conversation-scoped message search builds a short-lived FTS5 index in SQLite's in-memory temp database from only the selected conversation, requires all query tokens to match as complete tokens, and paginates at 50 results. The temp index is cleared after retrieval; it supplements, rather than gates or replaces, the global index.
- Text retained only in `payload_json` is not automatically flattened into the global full-text fields.
- Semantic Search uses a separate local embedding pipeline. SQLite stores model-versioned jobs and embedding BLOBs; import code drains the queue between sections and on completion of individual section imports. Startup resumes unfinished work.
- Visual AI Search locally captions eligible still images, embeds the captions with multilingual E5, and stores model-versioned visual jobs/caption/vector rows. Original images remain in the selected directory or ZIP; the first implementation does not index video frames.
- The AI Assistant has an independent local text-generation model, queries local lexical evidence and optional semantic evidence, and returns bounded source citations. Its model pipeline is separate from the embedding pipeline.
- No archive content is sent to a cloud inference endpoint. Model assets are downloaded only after the corresponding feature setting is explicitly enabled.
- Semantic Search and the AI Assistant are required 1.0 capabilities, but are independently disabled by default and must not block ordinary import, browsing, Exact Search, or Fuzzy Search.

See [Local AI Features](LOCAL-AI.md) for model details, message privacy, and validation limitations.

## Packaged preload

The preload is intentionally emitted as a single CommonJS file at `out/preload/index.cjs`. The main process resolves that exact path relative to its bundled directory. Keep `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`; do not switch to an unsandboxed ESM preload merely to work around a filename mismatch. The Windows installer smoke test checks that `window.desktopApi.onImportProgress` is available and that the React root has mounted.


## Renderer presentation boundary

The renderer uses the Aurora Glass presentation introduced by PR [#48](https://github.com/Alkbany/facebook-archive-explorer/pull/48). The shared shell, design tokens, reusable primitives and Night/Day themes live under `src/renderer/src/ui/`; typed feature screens live under `src/renderer/src/screens/`. The central archive/controller state remains in `src/renderer/src/state/useArchive.ts`.

The renderer consumes the existing typed preload API. It must not gain direct filesystem, database, Node.js, or unrestricted IPC access. Archive discovery, import orchestration, SQLite ownership, media streaming and local-model services remain outside the presentation layer. PRs [#49](https://github.com/Alkbany/facebook-archive-explorer/pull/49)–[#53](https://github.com/Alkbany/facebook-archive-explorer/pull/53) extend the command palette and development-only component kit; they do not change the archive/import/IPC/database boundaries.

The development-only `#/kit` route demonstrates the shared controls and feedback primitives. It is not a claim that every production screen has migrated to every primitive. Modal/dialog and drawer primitives, further feature-hook decomposition, real-archive acceptance and detailed accessibility review remain open. Synthetic screenshot fixtures demonstrate renderer mounting/layout only, not correctness on a real personal archive.
