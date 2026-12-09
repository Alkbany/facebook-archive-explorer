# Privacy and security

## Local-first design

The application has no project server. Archive discovery, parsing, indexing, search, and media browsing are intended to run on the user's device. Do not add analytics, telemetry, remote crash reporting, CDN assets, remote fonts, or automatic external URL fetching.

## Renderer presentation boundary\n\nThe Aurora Glass renderer and its command-palette/component-kit follow-ups change presentation, navigation and local UI interactions only. Feature screens continue to use the existing typed preload API; they do not receive direct filesystem, database, Node.js, or unrestricted IPC access. The original export remains a read-only input, and the renderer does not upload archive data or add telemetry. The development-only UI kit does not widen the preload or data-access boundary.\n\n## Repository contents

The Git repository is for source code and generic documentation only. Never commit user exports, extracted content, personal media, local databases, search indexes, thumbnails, caches, model files, or secrets. A public repository makes source code and documentation visible; it does not expose files that remain on the user's computer.

## File access

- Ask the user to select the source directory or ZIP explicitly.
- Never modify, rename, move, or delete original export files.
- Directory and ZIP inventory skip symbolic-link entries. ZIP reads reject Unix symbolic-link entries rather than interpreting their stored target text as file content.
- ZIP inventory rejects duplicate file paths after slash normalization. Duplicate central-directory names are ambiguous because a path-based read could otherwise resolve a different payload than the inventory row suggests; the archive is rejected rather than silently importing one copy.
- Resolve relative paths against the correct export root and reject path traversal.
- Do not follow symlinks outside the selected archive root.
- Do not scan unrelated folders or fetch external URLs embedded in exports.

## Electron security

- Keep `contextIsolation` enabled.
- Keep `nodeIntegration` disabled.
- Keep the renderer sandbox enabled.
- Validate all IPC arguments in the main process.
- Expose only typed, purpose-specific preload methods.
- Deny unexpected navigation, cross-origin redirects, subframe redirects, and new windows.
- Deny browser permissions through the default session; archive browsing does not require camera, microphone, geolocation, notifications, or MIDI.
- In packaged builds, always load the bundled renderer and ignore `ELECTRON_RENDERER_URL`. Unpackaged development may use only a loopback HTTP renderer URL without embedded credentials.
- Serve archive audio/video through a dedicated custom protocol using opaque media IDs, selected-snapshot checks, path validation, MIME allowlists, and HTTP byte-range responses. The renderer CSP allows the `archive-media:` scheme only under `media-src`; it is not enabled for scripts, images, or general network connections.
- Never expose unrestricted `ipcRenderer`, `fs`, `process`, or database handles to the renderer.

## Sensitive data

Contact details, payment records, precise location, IP addresses, login/session information, message content, Search History queries, Profile Information label/value rows, and other high-sensitivity records must be classified during import. **The current user-approved policy intentionally includes every imported record's populated title, body-text, and normalized-text fields in local global Exact/Fuzzy search**, regardless of sensitivity classification or the legacy `search_enabled` flag. Migration 011 backfills existing records and updates future insert/update triggers. Values retained only inside `payload_json` or raw event-time metadata are not automatically flattened into FTS5. Semantic Search queues all records when its local model is enabled and embeds populated title/body text (not arbitrary payload JSON or raw date columns); Visual AI indexes all discovered still images, including message-linked attachments, when its local model is enabled. These optional model features remain disabled until explicitly enabled. This policy is a deliberate local-search inclusion choice, not a claim that the indexed data is non-sensitive: the SQLite database and Windows user account must be protected, and search results may reveal message text, Search History titles, profile values, and other sensitive imported text. Section-scoped Other Data filtering remains available for browsing. In the implemented Friends importer, optional contact information is stored separately in a local record payload and is not copied into FTS5 title/body fields. Profile Information import retains only the label/value rows from the specifically sampled `table._4nkx` structure. Search History import retains only the sampled query title and raw date and omits body/link content; the populated title is eligible for global search and Semantic embedding, while the raw date remains separate metadata. Sensitive values must not appear in logs or diagnostics. Visual AI stores generated captions and vectors, not image bytes, and includes message-linked media under the all-media indexing policy.

Semantic Search, Visual AI Search, and the AI Assistant are implemented optional local capabilities; real-archive quality, owner-device resource use, and release acceptance remain open. Their runtime use is optional, independently configurable, and disabled by default for privacy and resource control. Visual AI Search runs a local image-caption model and reuses the local multilingual text-embedding model; it stores captions and vectors, not copies of image bytes. Enabling any feature must not upload archive contents or call an external AI inference service automatically. Model files are downloaded only after explicit user enablement. Disabling a feature disposes its in-memory model pipeline after active work finishes; the on-disk model cache remains local.


## Local application database backups

- Database export uses the SQLite online backup API instead of copying the live database file and its WAL/SHM sidecars.
- Before restore, the selected file is checked for SQLite integrity, foreign-key violations, required archive tables, and a schema version supported by this app.
- A validated copy of the current database is preserved as a local pre-restore recovery file. The app restarts to reopen the restored database, and startup can recover the old file if the swap was interrupted.
- The exported database is a normal, unencrypted SQLite file. The app displays a warning and asks for confirmation before exporting; it may contain personal archive metadata and imported records, so store it somewhere private and do not share it unintentionally.
- Database backups do not include Facebook export folders, ZIP files, or original media bytes. The saved archive references still depend on those original files remaining at their recorded paths.


## External links: Events, Marketplace, and Saved Items

- Marketplace seller and raw listing source fields are retained only in the local record payload for provenance. Seller values are not copied into Marketplace search text or rendered in the listing workspace by the current importer.
- The sampled Saved Items HTML importer stores visible card titles/details and raw dates as personal local records, removes anchor elements from extracted details, and does not retain or fetch hrefs. It remains complementary to the `saves_v2` JSON importer; unknown layouts stay on fallback.
- Event, saved-item, and Marketplace external links are retained only when their scheme is HTTP or HTTPS. Events and Saved Items use the shared URL validator at import and read time, which rejects malformed URLs, embedded credentials, and values longer than 4,096 characters. The application does not fetch or preview these URLs automatically. An explicit click routes the URL through a narrow main-process IPC handler, which validates the URL again before opening the operating system's default browser. Arbitrary renderer navigation and new windows remain denied.
- Conversation content, Marketplace messages, saved searches, and unsupported Marketplace/Collections files are not treated as listing records. They remain in generic fallback and follow the applicable sensitivity rules.


## Source-level review record (2026-12-02)

The following security boundaries were reviewed in the current implementation and are covered by automated regression tests:

- Electron uses context isolation, disabled Node integration, and renderer sandboxing. Packaged startup loads the bundled renderer; unexpected navigation, redirects, new windows, and browser permissions are denied.
- The renderer Content Security Policy restricts active content to the local application. The preload exposes typed, purpose-specific operations instead of unrestricted Electron IPC or filesystem access.
- The archive-media handler accepts opaque numeric asset identifiers scoped to the currently selected snapshot, validates MIME types and safe archive-relative paths, supports byte ranges, sets no-store/nosniff headers, and hides local filesystem details from renderer-facing errors.
- ZIP path validation rejects absolute paths, drive-qualified paths, parent traversal, duplicate normalized paths, and symbolic-link entries. Reads are bounded and archives are not extracted for inventory.
- Diagnostic samples preserve bounded structure while replacing string values with synthetic placeholders and omitting raw text, original paths, and media bytes. Local database restore validates integrity and preserves a recovery copy.
- TypeScript, unit tests, and packaged Windows smoke checks passed on the current candidate. This source-level review does not replace a clean-device review or a full real-archive acceptance test.
