# Import pipeline

## Discovery atomicity

Directory and ZIP inventory callbacks are persisted in bounded batches, but the complete discovery operation is wrapped in one SQLite savepoint. If ZIP validation fails late (including duplicate normalized paths), all earlier batches are rolled back and the snapshot is marked partial without exposing an incomplete file inventory. Successfully completed discovery releases the savepoint before the snapshot is finalized.

## Required stages

1. **Selection** — the user selects one source directory or ZIP archive through the native picker.
2. **Discovery** — inventory directory and file names without opening file contents or changing the source. The current implementation has a safety cap and reports when an inventory is incomplete.
3. **Classification** — identify likely section and basic file format. Runtime discovery remains authoritative.
4. **Validation** — check path containment, symbolic links, readability, and file-size limits before opening supported text files.
5. **Parsing** — use a DOM parser for HTML and a JSON parser for JSON.
6. **Normalization** — preserve original values and generate separate normalized search values.
7. **Persistence** — save records and source references transactionally.
8. **Indexing** — add each imported record's populated title, body text, and normalized text fields to the unified local FTS5 index, regardless of `sensitivity` or the legacy `search_enabled` flag (migration 011). Build typo-tolerant token lookup from that index; if Semantic Search is explicitly enabled, queue all records for bounded embedding batches. Embedding failures are tracked separately and must never roll back imported archive records. Text that exists only inside `payload_json` is not automatically flattened into the full-text fields.
9. **Reporting** — summarize processed, unsupported, empty, skipped, and failed files. A snapshot-scoped Import Diagnostics view lists safe issue messages by severity, source file, and card index (latest 250 shown; counts cover the full report).

## Legacy root-section compatibility

Directory and ZIP discovery use the same path classifier. In addition to the current nested Accounts Center layout, root-level export folders are classified by their known section keys (including `about_you`, `ads`, `apps_and_websites`, `calls_and_messages`, `events`, `groups`, `marketplace`, `search_history`, and `your_places`). The older `security_and_login` folder name is normalized to the canonical `security_and_login_information` key. Unknown folder names are retained as their own section keys; classification does not imply that a semantic parser exists.

## ZIP discovery and reads

- ZIP files are selected as archives without extracting or rewriting the original file.
- The central directory is read incrementally; entry contents are not decompressed during inventory.
- Entries are normalized to safe archive-relative paths. Absolute paths, parent traversal, encrypted entries, and symbolic-link entries are rejected or skipped.
- The inventory remains bounded by the same 100,000-entry safety cap and delivers discovered metadata in batches.
- Text entries are read on demand with a strict byte limit. Gallery images and album covers remain in the ZIP and stream through the local media protocol with MIME validation; inline conversation image/sticker thumbnails are streamed through the local media protocol rather than copied into renderer base64 strings. Audio/video entries also stream through the local media protocol with byte-range support; deflated entries are decompressed as a stream when seeking.

## Current discovery behavior

- The native picker selects a directory or `.zip` file and keeps its absolute path in the Electron main process.
- The renderer receives only the selected folder's display name and a summary report, not the full local path.
- The first pass reads directory entries, file extensions, and file-size metadata only. Directory sizes use `lstat` without following symbolic links; ZIP sizes come from the central directory. It does not open HTML, JSON, messages, photos, or other file contents.
- A discovery session, account label, independent backup snapshot, and source-file rows are persisted in the local SQLite database.
- The renderer can list saved backup inventories after the application restarts.
- Symbolic links are skipped during discovery.
- Inaccessible folders are counted as warnings.
- Inventory stops at a fixed entry limit and sets `truncated` when the limit is reached. The truncation flag, skipped symbolic-link count, and unreadable-directory count are persisted with the snapshot, restored when a saved backup is reopened, and shown again in the inventory warning.
- A truncated inventory or unreadable directory keeps the snapshot status `partial`, including after Import All finishes. Successfully importing every file that was discovered does not relabel an incomplete inventory as `completed`.
- Explicit `no-data.txt` markers are reported by section.

## First supported importer: Friends

The overview screen exposes an explicit **Import Friends** action after a folder has been inspected. It currently processes only these five known filenames in the `friends` section:

- `friends.html`
- `received_friend_requests.html`
- `sent_friend_requests.html`
- `rejected_friend_requests.html`
- `removed_friends.html`

The importer reads each file only after validating every path component. It rejects symbolic links, paths outside the selected archive, non-regular files, and files above the configured size limit. HTML is parsed with Cheerio's DOM parser.

Each imported record retains its record type, raw name, raw date, source file, and original card index. Repeated names remain separate records. No Facebook profile IDs or date meanings are invented. On the current friends page, optional contact details are stored separately in the record payload and are not copied into FTS5 title/body fields.

A file with no recognized Friends cards is marked unsupported and gets a safe import issue instead of being reported as successfully imported with zero records. Cards without readable names generate warnings while valid cards are still imported.

## Messages conversation importer

An explicit **Import Messages** action processes discovered HTML conversation files under `messages/inbox`, `messages/archived_threads`, `messages/filtered_threads`, and `messages/message_requests`. The parser uses the observed Facebook message-card DOM structure and retains source card order, sender text, message body, raw timestamp, and reaction text separately. Call-event text is classified as a best-effort record type without inferring call duration or outcome metadata.

Attachment references are resolved using the document's relative `base` element. Only relative paths that remain inside the archive are considered, and they are linked only when the corresponding file exists in the discovered snapshot inventory. The importer stores references and media metadata; it does not copy media bytes or fetch external URLs. Audio and video are identified from their DOM elements, not from an MP4 extension alone. Repeated references to the same archive-relative attachment within one card are collapsed. If a link wraps an image or audio/video element, the actual media element wins over the wrapper link; this prevents a linked MP4 audio clip from being counted again as a video.

Message records remain classified as sensitive, but migration 011 makes their populated title/body/normalized-text fields eligible for the unified global FTS5 index regardless of the legacy `search_enabled` value. The conversation folder type is retained as payload metadata. Files with unrecognized card structures are marked unsupported, and empty cards generate warnings.

## Posts and Comments activity importers

The sampled Posts and Comments card structures have DOM-based parsers and snapshot-scoped importers. Posts retain observed author labels, body text, raw dates, opaque Facebook links, and verified local media references. Comments retain their activity heading, group label, comment body, raw date, and opaque link separately. No parent-comment relationship or destination post is inferred from display text alone.

For the reviewed Arabic legacy HTML date form (`D/M/YYYY h:mm ص|م`), the parsers also read an explicit `UTC±HH[:MM]` value from that same file's `._4t5o` export footer. Importers convert the date to UTC using that fixed stated offset, while retaining the original date string. The same rule is used for HTML Messenger and Likes & Reactions cards. If the footer has no valid single offset, or the raw date is not in the reviewed Arabic format, the UTC value remains null. No timezone is taken from Windows settings and no historical DST rule is inferred. TNG Unix timestamps and timezone-qualified ISO values continue through the existing numeric/ISO converter.

## Groups JSON importer

The reviewed Accounts Center Groups importer preserves each source timestamp as exported and also fills the normalized UTC field when the value is an unambiguous Unix timestamp or timezone-qualified ISO value accepted by the shared Facebook date converter. Unrecognized numeric widths and unsupported date strings remain available in the raw field with a null UTC value; the importer never guesses a timezone.

## Events HTML importer

The sampled Events HTML layout has an outer `div.pam._3-95` card containing a nested `div._2let > div._3-95` content block. The importer stores the visible nested text as an Events record and the observed `div._3-94._2lem` value as a raw date. It does not infer event identifiers, RSVP state, location, or UTC timestamps from the HTML card. Visible link text may be preserved as text, but href values are never retained or fetched. HTML records use the existing `event` record type so they appear in the dedicated Events workspace and its search. The reviewed Events JSON importer remains complementary. Unknown layouts continue through the generic fallback. Reads are bounded to 20 MiB per file and 10,000 characters per record.

## Pages HTML importer

The sampled Pages export contains a `div.pam._3-95` card with a display title in `div._3-96._2pio` and optional raw date in `div._3-94._2lem`. The schema-v2 layout also contains a page-level `h1._19ea` heading and a secondary `div._3-8y._3-95` detail card. The importer stores those extra elements as neutral generic records (`Page heading` and `Page export text`) using visible text only; it removes links/images/scripts/styles from the secondary card and never stores hrefs or media paths. The existing `pam` activity card still retains its visible title, remaining body text, raw date, and source-card provenance. Unknown layouts remain in generic HTML fallback. Reads are bounded to 20 MiB per file and each record to 10,000 characters. Synthetic parser fixtures cover both observed layouts.

## About You, Ads, Apps & Websites, Marketplace, and Groups HTML importers

The anonymized schema-v2 sample shows About You as a two-cell `table.uiGrid._51mz` table with five rows; the importer stores one sensitive record per valid two-cell row, preserves label/value provenance locally, and leaves `normalized_text` null with `search_enabled=0`. Ads uses repeated `div.pam._3-95` cards in two sampled variants: an action label in `div._2lek`, or a title in `div._3-96._2pio`; both include a raw date in `div._3-94._2lem`. Apps & Websites uses the same card container with a title in `div._3-96._2pio` and raw date in `div._3-94._2lem`. Marketplace HTML uses a title in `div._3-96._2pio`, details in `div._3-96._2let`, and raw date in `div._3-94._2lem`; it complements, rather than replaces, the existing Marketplace JSON importer. The sampled Groups HTML variant uses the same repeated card container with a group title in `div._3-96._2pio` and raw date in `div._3-94._2lem`; it complements the existing Groups TNG JSON importer. The other sampled Groups HTML layout does not match this card parser and remains generic fallback. Both card importers read visible text only, remove links from the body, and do not store or fetch hrefs. The sensitivity classification is retained as metadata; populated title/body fields are globally indexed under the all-record policy. Files are read with a 20 MiB bound; unrecognized variants remain eligible for generic HTML fallback.

## Calls and Messages HTML importer

The sampled Calls and Messages export contains repeated `div.pam._3-95` cards with a display title in `div._3-96._2pio`, raw date in `div._3-94._2lem`, and call details under `div._2let`. The importer stores one sensitive `html_item` per card with source-card provenance. `sensitivity` is `sensitive`, the legacy `search_enabled` value is `0`, and `normalized_text` remains null. Migration 011 nevertheless places any populated title/body fields in global FTS5; the legacy flag is not an exclusion gate. No hrefs are fetched or indexed. Unknown layouts remain in generic HTML fallback. Reads are bounded to 20 MiB per file and details to 10,000 characters per record.

## Other Activity HTML importer

The sampled Other Activity exports contain two repeated-card variants. Both use `div.pam._3-95` cards with title/date nodes in `div._3-96._2pio` and `div._3-94._2lem`; the second variant nests list and input elements under `div._3-96._2let`. The importer stores one `html_item` per card, preserving the nested list's visible text as body text without assigning semantic labels to individual inputs or options. It does not import anchor hrefs or fetch external resources. Unknown layouts remain in the generic HTML fallback. Reads are bounded to 20 MiB per file and body text to 10,000 characters per record. Synthetic parser fixtures cover both sampled card structures; real-export validation remains a release gate. Reviewed cards also appear in a dedicated, SQLite-paginated Activity feed that searches only these imported records. Raw dates remain as exported and are not assigned UTC because this layout supplies no reliable timezone offset.

## Following and Followers HTML and JSON importers

The HTML importer recognizes the sampled repeated `div.pam._3-95` cards and extracts only the account display name from `div._3-96._2pio` or the alternate direct `div._2lek` child, plus the optional raw date from `div._3-94._2lem`. It does not import profile hrefs. Unknown HTML layouts remain available to the generic HTML fallback.

The JSON importer recognizes the relationship-list filenames `followers_1.json` (and numbered `followers_N.json` chunks), `following.json`, `pending_follow_requests.json`, `follow_requests_received.json`, `follow_requests_sent.json`, `recently_followed_accounts.json`, and `recently_unfollowed_accounts.json` inside the `following_and_followers` section. It accepts only a root array, or an object containing exactly one array collection, whose entries expose a display name through `name`, `title`, or `string_list_data[].value`, plus an optional `timestamp` (including the nested timestamp in the first string-list entry). Unknown or ambiguous shapes are left to the generic JSON fallback. Each accepted entry is stored as a searchable `json_item` with source order and original payload provenance; only the account name is indexed, and timestamps are normalized only when the shared Facebook date converter can establish UTC. The importer is bounded to 20,000 records per file, 50 MiB per file, and 1 MiB per record.

The 2026-12-02 schema-v2 sample confirms both HTML name selectors: two sampled files use `div._3-96._2pio`, and one uses the alternate `div._2lek`; all three show matching raw-date nodes. No Following & Followers JSON file was sampled, so the conservative JSON parser remains covered by synthetic fixtures only. Do not claim complete JSON compatibility or every export variant without direct evidence.

## Marketplace HTML card importer

The sampled Marketplace HTML importer stores the observed title, visible details, raw date, and source-card provenance as one local record per card. These `html_item` records are included in the Marketplace workspace alongside structured JSON listings; fields not present in the HTML card (such as price or seller identifiers) remain empty rather than inferred. The standalone **Import Marketplace** action runs both the reviewed JSON importer and this HTML importer in sequence, forwards progress from both, and aggregates their result counts, matching Import All. Unknown layouts remain generic fallback.

## Saved Items HTML card importer

The 2026-12-02 schema-v2 sample contains a Saved Items & Collections HTML file with 90 repeated `div.pam._3-95` cards. Each sampled card has a direct `div._3-96._2pio` title and `div._3-94._2lem` raw date; 13 cards also expose visible details under `div._3-96._2let`. The importer stores each recognized card as a `saved_item` record with its source-card index, raw date, and optional remaining visible text, so the dedicated Saved Items workspace can display it alongside `saves_v2` JSON entries. Anchor elements are removed from the extracted details; hrefs are neither stored nor fetched. Dates remain raw and `event_time_utc` remains null because the sample does not establish timezone semantics. Unknown layouts remain eligible for generic fallback. Parser and Import All tests use synthetic non-personal values.

The standalone **Import Saved Items** action runs both the reviewed JSON importer and this sampled HTML importer in sequence, using the same exclusive import lock and forwarding per-file progress from both formats. Its result totals are the sum of the two importers; it does not invoke unrelated personal-section importers. This keeps the dedicated action behavior consistent with Import All.

## Search History HTML importer

The 2026-12-02 schema-v2 sample contains 741 repeated Search History cards. The structural paths identify a `div.pam._3-95` container with a direct `div._3-96._2pio` title and `div._3-94._2lem` raw-date node. The importer stores the title and raw date only as `html_item` records. Search History is classified as sensitive: `body_text` and `normalized_text` remain null and the legacy `search_enabled` value is 0. The imported title remains in the record's searchable title field and is eligible for global FTS5 and Semantic Search when enabled; the raw date is retained separately and is not converted into searchable body text. Anchor labels/hrefs and unobserved card content are not imported. Dates remain raw with no UTC conversion because the sample does not establish timezone semantics. The parser reads at most 20 MiB per file; unknown card structures remain generic fallback. Parser, Import All, registry, and privacy regression tests use synthetic values.

## Unified media indexing

After directory or ZIP discovery, every file classified as image, video, or audio is registered in `media_assets` using its discovered source-file row. Format classification uses the archive-relative path as well as the extension: an `.mp4` file beneath a path segment named `audio` (case-insensitive, including nested folders) is classified as audio; MP4 files elsewhere remain video. This narrow override supports Messenger exports that store voice clips as MP4 files inside conversation `audio` folders, without reclassifying ordinary videos. This does not open or copy media bytes. The media browser shows both unlinked files and associations created by supported record importers. Gallery images, album covers, and inline conversation image/sticker thumbnails are read from the original directory/ZIP through the local `archive-media` protocol, with MIME validation; they are not copied into renderer base64 strings. The separate bounded data-URL preview IPC remains capped at 4 MiB for images and 24 MiB for audio/video, but the conversation and gallery interfaces use streaming for image/sticker display. The Content Security Policy permits the local media scheme in `img-src` and `media-src`, never in script or network connection directives. Image dimensions are read from bounded PNG, JPEG, GIF, WebP, BMP, classic TIFF, BigTIFF, HEIC/HEIF, and AVIF headers; HEIF dimensions must come from the primary item's associated `ispe` property, while missing or ambiguous metadata remains unknown. Video duration metadata is read only from bounded headers: ISO-BMFF MP4/MOV/M4V/3GP/3GPP movie headers (prefix and optional suffix), AVI RIFF `hdrl/avih` headers, and WebM/Matroska EBML Segment Info. At most 10 previously unscanned videos are attempted per gallery open; unsupported or incomplete headers remain unknown rather than being guessed. Browser decoding support for a particular image/audio/video codec still depends on the Electron/Chromium runtime. The streaming response chooses MIME type from both the indexed media kind and extension, so Messenger MP4 voice clips use `audio/mp4` while ordinary MP4 videos remain `video/mp4`.

## Import diagnostics

Startup recovery records an `IMPORT_INTERRUPTED` error for each recovered source file (or an archive-level issue when a run has no active file), links the issue to its import run, and keeps raw paths and archive contents out of the safe message. All recovery updates run inside one SQLite savepoint; if writing a diagnostic fails, the source-file, import-run, snapshot, and issue changes are rolled back together. The local Import Diagnostics report is scoped to the active snapshot. It joins issue records to their import run and source file, shows only the stored safe message and source-relative path, and extracts a source-card index when the parser recorded one. It does not display raw message text, raw archive payloads, or the full issue context JSON. It exposes only a strict allowlist of non-negative numeric diagnostics (such as maximum, available, and skipped record counts, or omitted nested contexts), so useful truncation counts are visible without exposing arbitrary parser context. The UI shows the latest 250 issues while severity totals are calculated across the full snapshot.

## Import coverage

The per-snapshot coverage summary groups discovered files by section and format. It labels importer capability separately from file state: Friends has five known HTML exports plus the reviewed `friends_v2` JSON collection; Messages, Posts, Comments, Likes & Reactions, and sampled Photos & Videos use parsers for explicitly reviewed HTML/JSON structures; Groups, Events, and Marketplace have partial importers for their reviewed structures; Saved Items combines its reviewed `saves_v2` JSON importer with the sampled HTML card importer; Search History has a sampled HTML parser that stores sensitive title/date records; the title field is eligible for global indexing under migration 011. Other sections and unrecognized variants remain generic fallback or not implemented.

## Photos & Videos albums and photo pages

The sampled root-level Photos & Videos HTML index is parsed into one local record per album. The parser keeps album names, numeric photo counts when the heading explicitly contains one, the album-detail relative path, the preview-image relative path, the original heading, and the date text exactly as exported. Arabic-Indic and Eastern Arabic-Indic numerals are normalized only for the numeric count; the raw count text is retained.

For each album path referenced by that index, the importer parses the sampled album-detail page (for example, `photos_and_videos/album/0.html`). It supports the reviewed photo-card shape with the fully styled `div.pam._3-95` card as well as the compact schema-v2 variant identified by `div.pam._3-95 > div._3-96._2let`. Each photo card retains its local image path, caption when present, raw photo date, and source-card index. Comment entries are stored with their author, text, and raw date in original order; the compact comment container omits the optional `uiBoxGray.noborder` classes, so both observed forms are accepted. Two-cell `table.uiGrid._51mz` rows are exposed as ordered raw value pairs in the album viewer without assigning field names or meanings. Link targets are not retained or fetched. Dates are not converted or assigned a timezone.

An image or album preview is linked only when its path is relative, remains inside the Photos & Videos section, and matches a discovered image source-file row in the selected backup. The importer does not copy media bytes or fetch URLs. The album browser displays captions and comments, and the original image opens through the bounded local preview path. Pages not referenced by a parsed album index are left untouched.

## Search and comparison

Unified global FTS5 indexes the populated title, body-text, and normalized-text fields of every imported record, regardless of `search_enabled` or sensitivity metadata. Migration 011 backfills existing records and updates insert/update triggers; the legacy flag is retained for compatibility and importer metadata only. `payload_json` values are not automatically flattened into searchable text. Search results can be saved as JSON through the native save dialog. Snapshot comparison matches records by section, source-relative path, and original card index; the comparison workspace shows record-level before/after values with change-type and section filters, text/path search, pagination, and CSV/JSON export. It does not infer dates or compare binary media contents.

## Activity feed pagination

Posts, Comments, and Likes & Reactions are read from SQLite in bounded pages of 100 records. The page response includes the filtered total, so the UI can navigate beyond the previous fixed limits. Text filtering uses stored normalized text and source paths; date filters use the same half-open UTC range as global search and exclude records without a verified UTC value whenever a date bound is active. Filtering and counting occur in SQLite rather than only against the currently displayed page.

## Message attachment browsing

The message attachment library reads linked media references from SQLite in pages of 100. Media-kind filtering and text filtering across file path, sender, and message context are applied in the database with a matching total count. Each result keeps its conversation path, sender, raw timestamp, message context, media role, and snapshot-scoped local preview/stream identifier. Message text in populated record fields is included in global search under migration 011; the legacy message-search setting cannot disable it.

## Photo album browsing

Photo album indexes and each album's imported photo cards are served from SQLite in pages of 100. Album title/text and archive-path filtering is applied in SQLite with a matching total count; album detail paging also counts the complete imported photo set and clamps requests to the final page. The renderer only holds the current page, while each card retains its original source path, caption, date, local media link, and exported comments.

## Opening external references

Saved-item source links and event links are normalized through the shared external-URL validator during import and again when records are read, so legacy database entries receive the same protection. Only well-formed HTTP/HTTPS URLs up to 4,096 characters without embedded credentials are retained as links. Opening still requires an explicit user click and passes through the main-process validator before the operating system's default browser is called. Arbitrary renderer navigation and new windows remain denied. Import never fetches external links automatically.

## Remaining implementation and validation

- Broaden schema-specific parsing beyond the reviewed structures: additional activity-card sections, more Groups/Pages formats, Marketplace listing variants, Saved Items collections, and other Facebook export sections. Current Groups, Events, and Marketplace importers cover only their documented structures. Saved Items covers the reviewed `saves_v2` JSON collection and one sampled HTML card layout; Search History covers one sampled HTML title/date layout as sensitive records whose title field is globally searchable under migration 011. Other collections and variants remain fallback-preserved or unsupported.
- Expand Photos & Videos parsing for unreviewed album and media-detail layouts. The bounded 256 KiB image-header scan now reads PNG, JPEG, GIF, WebP, Windows BMP, classic TIFF, BigTIFF, HEIC/HEIF, and AVIF metadata; the ISO-BMFF HEIF reader resolves the primary item rather than using thumbnail dimensions. Gallery image bytes stream locally from directory/ZIP archives instead of base64-loading the full image into React. The bounded 2 MiB video-header scan supports MP4/MOV/M4V/3GP/3GPP, AVI, WebM, and Matroska. Unsupported or incomplete metadata layouts remain unknown rather than guessed.
- Broaden localized HTML date parsing only when a real export sample establishes the exact format and timezone semantics. The observed Arabic 12-hour HTML form is already normalized for Messages, Posts, Comments, and Likes & Reactions when the same file's Facebook footer contains one valid explicit `UTC±HH[:MM]` offset. Raw dates remain unchanged; missing/conflicting offsets and unsupported formats stay unnormalized. Historical DST semantics and other locales remain unverified.
- A 50,000-record synthetic SQLite/FTS benchmark exercises Exact and Fuzzy Search and records observed lookup timings. It does not measure import throughput, ZIP decompression, media indexing/streaming, Semantic Search model inference, or real-backup behavior. Full directory/ZIP performance benchmarks and a complete end-to-end pass against representative real Facebook backups are still required.
- Per-file atomic commits, retry/recovery, pause/resume at file boundaries, and integrity diagnostics are implemented. Durable checkpoints inside a single very large file are not; an interrupted file is retried as a unit.
- Clean-device Windows install, launch, upgrade, and uninstall smoke tests plus the final privacy/security review remain required before the stable 1.0.0 release.

## Import progress events

Each section importer emits a start event, a progress event after each attempted file, and a completion event. The event contains only the section key, phase, file counts, record count, and unsupported/failed counts; it never includes archive paths, message text, or file contents. The main process forwards these events to the invoking renderer over a dedicated IPC channel. A disconnected progress listener cannot interrupt an import. A process-wide import lock serializes all import entry points; backup selection, opening another snapshot, database export, and database restore are rejected while an import is active.

## One-click import and resume behavior

The overview offers **Import All Supported Data**, which runs Friends, Messages, Posts, Comments, Likes & Reactions, the Photos & Videos album index and referenced album-detail pages, reviewed Groups/Events/Marketplace importers, Saved Items JSON and HTML importers, Search History HTML, and bounded HTML/JSON/plain-text fallbacks. Each importer maintains per-file status and its own transaction. Completed files are skipped on the next run; failed or unsupported files are retried. The overall summary reports attempted files, imported records, media references, unsupported files, and failed files. The automated Import All integration suite includes synthetic Events, Marketplace, and Saved Items JSON+HTML inputs and Search History HTML input, then checks the records written to SQLite and the completion/parser state of each source file. This validates orchestration between those reviewed importers without claiming every real Facebook export variant is supported.

At startup, source files left in `processing` and their still-running import rows are marked as interrupted/failed with safe diagnostics, then become eligible for retry. Each file is committed atomically; a failed retry preserves the last successful records. User-controlled pause/resume takes effect at file boundaries. Import Coverage reports record/media consistency and unfinished-work diagnostics. ZIP archives use the same flow because importer reads are archive-source agnostic. ZIP inventory fails closed when two file entries normalize to the same archive-relative path (including slash/backslash aliases), preventing ambiguous path-based reads from selecting one of multiple payloads.

## Duplicate handling

Do not delete or merge records because names, timestamps, or text look similar. The Friends importer uses source file plus card index for stable per-file upserts; this does not merge different cards with the same name.

## Evidence levels

- `sampled`: a representative HTML structure was reviewed; a parser may be implemented only for the explicitly listed file types.
- `filename-only`: only file and folder names have been identified.
- `no-data`: an explicit no-data marker was observed.

Runtime discovery remains authoritative.


## Local application database backup and restore

- Export uses the Node.js SQLite online-backup API to produce a consistent standalone database instead of manually copying the active database and WAL/SHM files.
- A candidate restore file must be a regular non-empty SQLite file, pass `PRAGMA integrity_check` and `PRAGMA foreign_key_check`, contain the required archive tables, and use a schema version no newer than the running app.
- Restore is refused while a database transaction, import, or discovery run is active.
- The current database is backed up to a recovery file before the staged restore is swapped into place. Startup restores the previous file if the process was interrupted before the new file was installed.
- Restoring restarts the application. The database file contains local archive indexes and imported records, not the original Facebook export folders, ZIP files, or media.


## Generic fallbacks

After reviewed section-specific HTML importers run, Import All checks remaining HTML files outside those reviewed sections, plus files that a reviewed importer explicitly marked unsupported. The generic HTML fallback reads at most 20 MiB per file, extracts visible text from semantic article/list/paragraph blocks, caps output at 5,000 records and 20,000 characters per record, and stores source path/card order. It does not execute scripts, fetch links, or modify source files. Sensitive and unknown sections are stored locally with their classification metadata. Migration 011 globally indexes populated title/body/normalized-text fields for these records too; a parser-rejected file in a known section uses that section's classification and remains available in Other Data. Text retained only in payload JSON is not automatically indexed.

The JSON fallback separately reads JSON files with bounded file/record/count limits and preserves parsed values in a local payload. When the 5,000-root-entry limit is exceeded, diagnostics report the available and skipped entry counts; a file containing exactly 5,000 entries is not incorrectly reported as truncated. Neither fallback claims to understand an unreviewed Facebook schema. A reviewed section parser remains necessary for reliable field mapping, media relationships, and semantic date handling.

The reviewed Events, Marketplace, Saved Items, and Groups JSON importers also enforce per-file record limits (10,000 Events, 10,000 Marketplace listings, 20,000 Saved Items, and 5,000 Groups activity records). They now report a dedicated warning when a source collection exceeds its limit, including the configured maximum, total available entries, and exact number skipped. Events apply the 10,000-entry cap across all RSVP buckets combined, rather than allowing each bucket to consume a separate limit. Saved Items additionally retain at most 100 validated external-context references per saved entry; when more are present, the importer now reports the number of affected entries and the exact total number of omitted references instead of silently truncating nested attachment data. A file at or below its configured record and nested-context limits does not receive a truncation warning. These diagnostics do not imply support for any additional schema variants.


The plain-text fallback separately processes discovered `.txt` files (including section-level `no-data.txt` notices) up to 5 MiB each. It removes a UTF-8 BOM for display, preserves the remaining source text in the local record payload, indexes at most 20,000 characters per record; migration 011 includes populated text fields from sensitive and unknown sections as well as ordinary sections. Empty files are marked empty rather than indexed. This preserves content but does not infer the semantic meaning of a text file.


The plain-text fallback recognizes UTF-8, UTF-8 with BOM, and UTF-16 little-/big-endian files with their respective BOMs. Files without a BOM are treated as UTF-8; ambiguous legacy encodings are not guessed.


## Browsing preserved fallback records

The **Other Data** workspace pages through the stored HTML/JSON/text fallback records by section. Its optional search filters only the selected section's visible title, text, and source path. Section-scoped Other Data filtering remains available for browsing; it does not opt records out of the unified global index. Populated title/body/normalized-text fields are globally searchable under migration 011, while content retained only in `payload_json` is not automatically flattened into FTS5. JSON payload previews and the preserved text/HTML-item payloads are bounded to 20,000 characters in the UI; the stored record payload remains in the local database.


Timezone-qualified ISO timestamps are checked by the shared strict date converter for valid calendar dates, clock fields, and timezone offsets before conversion. Invalid values such as rolled-over month days, impossible clock values, and offsets beyond UTC±14:00 remain in `event_time_raw` and do not populate `event_time_utc`.

For generic JSON records, `event_time_utc` is populated only when the preserved date field is an unambiguous Unix timestamp (seconds or milliseconds within the supported 2000–2100 range) or a strict, calendar-valid ISO timestamp carrying an explicit timezone. The generic fallback uses the same strict ISO validation as the reviewed importers rather than permissive JavaScript date parsing. The fallback recognizes common source keys such as `created_timestamp`, `creation_timestamp`, `updated_timestamp`, `last_modified_timestamp`, and `sent_timestamp` in addition to the basic date/time keys. The original value remains in `event_time_raw`. Locale-formatted dates, invalid ISO values, and ISO date-only strings without a timezone remain raw and are not assigned an invented UTC time.


## Current nested Accounts Center layout

Inventory recognizes the current nested paths before assigning a section: \`connections/friends\`, \`personal_information/profile_information\`, \`logged_information/search\`, \`your_facebook_activity/posts\`, \`comments_and_reactions\`, \`groups\`, \`events\`, and \`messages\`, plus the ads and off-Facebook apps roots. Posts album/media and \`your_videos\` files map to Photos & Videos; comments and reaction JSON files are separated by their filenames. This is path classification only — it does not imply that every one of those JSON schemas has a semantic parser.

The observed \`connections/friends/your_friends.json\` \`friends_v2\` collection is parsed into the existing Friends directory. Only names enter full-text search; raw friend fields are retained locally in the record payload. The five known HTML Friends pages continue to use their existing parser.


The Posts importer also recognizes \`your_facebook_activity/posts/your_posts__check_ins__photos_and_videos*.json\` when it contains the observed timeline array. It imports the Facebook activity heading, post text, raw timestamp, and media URIs only from the selected archive's \`posts/media\` folder. Place addresses/coordinates, EXIF, IP metadata, and external URLs are deliberately not copied into searchable fields. Album JSON and posts-on-other-pages \`label_values\` records remain on the generic fallback until their dedicated views are implemented.


The Groups-specific JSON importer recognizes the TNG \`group_posts_v2\`, \`group_comments_v2\`, and \`groups_joined_v2\` collections in their three reviewed filenames under \`your_facebook_activity/groups/\`. It indexes only the activity title and visible post/comment/group-name text; external links, identifiers, member/contact fields, places, and attachment metadata are excluded from searchable fields. Unsupported structures remain eligible for the generic JSON fallback.


The Messages importer recognizes current Accounts Center \`message_*.json\` chunks beneath \`your_facebook_activity/messages/\` alongside the existing legacy HTML conversation layout. It imports sender, message text, raw millisecond timestamp, reaction labels, call-event markers, photo and sticker references. Only local archive-relative photo/sticker paths are linked. Share URLs and remote media URLs are never copied into message text. Message records remain classified as sensitive, but populated title/body/normalized-text fields are included in global full-text search under migration 011.


The Photos & Videos importer also recognizes self-contained Accounts Center album JSON files at \`your_facebook_activity/posts/album/{id}.json\`. It imports the album title, description, raw last-modified timestamp, photo captions and raw creation timestamps into the existing album/photo workspace. Cover and photo links are created only for image paths that match discovered local image files. Original JSON metadata remains in the local record payload but is not copied into full-text fields; EXIF, upload IPs, locations, and other metadata are therefore not part of global search. Unrecognized album JSON layouts remain eligible for the generic JSON fallback.


## Search indexes and privacy

- Exact Search uses the local SQLite FTS5 index and preserves original source values alongside normalized search text.
- Fuzzy Search uses a local token vocabulary and typo-distance scoring (insertions, deletions, substitutions, and adjacent transpositions). It does not require an LLM or an embedding model.
- Migration 011 applies one unified global FTS5 index to populated title/body/normalized-text fields for all imported records, including sensitive-classified messages. The legacy message-search preference is pinned on for compatibility but does not control indexing or erase indexed content.
- Conversation-scoped search remains a separate on-demand feature: it builds a temporary in-memory FTS5 table for the selected conversation and clears it after retrieval. This scoped index is not the global index and does not serve as an opt-in gate.
- If Semantic Search is enabled, embeddings are generated incrementally during import. Existing imported records must be backfilled when a user enables the feature later. Embedding jobs are bounded, resumable, versioned, and isolated from archive import success.
- The AI Assistant is a separate optional LLM layer that retrieves local records and must provide navigable source references. It must not invent information or transmit archive content to an external provider.


## Anonymized diagnostic structure samples

The Overview workspace can create a small JSON diagnostic sample from an inspected backup. It considers at most 5,000 indexed content files, selects up to three HTML/JSON files per section and 90 files total, and reads no more than 256 KiB per selected file. For HTML files larger than that limit, it reads only the first 256 KiB and marks the entry `sampled_prefix`; this is enough to summarize opening DOM structures without loading the full page. Oversized JSON files remain marked `too_large` because a truncated JSON document cannot safely be treated as a complete parsed structure. The output contains section labels and format/size metadata, JSON key/type structure with string values replaced by synthetic placeholders, and HTML tag/class summaries. It never includes original archive paths, HTML text, JSON string values, messages, href values, or media bytes. It writes only to a user-selected local path and performs no upload. Diagnostic schema version 3 records bounded HTML ancestor/tag/class paths, text-node length buckets (never text values), link-kind counts (never href values), table row/cell shape summaries, and the count of HTML files represented by bounded prefixes. HTML context collection is limited to 5,000 elements, 80 unique paths, and four ancestor levels; at most 20 tables are summarized.

This is a structural aid, not a faithful copy of the original export. It cannot guarantee that all structural labels are non-identifying: review the generated JSON before sharing, especially field names and CSS class tokens. Unsupported file formats and media are not sampled.


## Review of the uploaded anonymized structure sample

The uploaded schema-v2 diagnostic file generated on 2026-12-01 contained 45 structural entries spanning 22 section labels. Under that older sampler, six entries were marked `too_large` and therefore had no HTML tag/class summary: Comments (2,451,262 bytes), Likes & Reactions (1,294,803 bytes), Messages (6,336,693 bytes), Posts (763,537 bytes), Security & Login Information (664,920 bytes), and About You (352,647 bytes). These are not import failures: the sampler's 256 KiB ceiling is independent of the import readers' limits. All six sampled sizes are below the 20 MiB generic HTML fallback limit and the 50 MiB shared text-reader limit, but this does not establish a maximum size for files elsewhere in the backup.

The sampled legacy Messenger HTML includes image, audio, and video elements across the sampled files. This confirms that media-bearing message markup is present in this backup; it does not, by itself, prove that every message card or attachment path matches the reviewed parser. The sampled Posts and Comments layouts likewise remain subject to their parser-specific fixtures and Import Diagnostics results.

The section capability registry and Import All orchestration provide reviewed, section-specific importers for Friends, Messages, Posts, Comments, Likes & Reactions, Photos & Videos, Groups, Events, Marketplace, Saved Items, Search History, Profile Information, and the sampled Security & Login Information table layout. Profile Information is sampled as a 25-row HTML table; its importer stores each non-empty table row as a separate label/value record, retains both fields in local provenance payload, and keeps the section classified as sensitive. Under migration 011, populated record title/body/normalized-text fields remain globally searchable. Security & Login Information is sampled as repeated two-cell rows across multiple HTML tables; its importer stores each non-empty two-cell row separately, retains both cells in local provenance payload, and keeps the section classified as sensitive. Under migration 011, populated record title/body/normalized-text fields remain globally searchable. These are structural parsers for the observed table layouts, not claims that all export variants are covered. Other observed sections are preserved through bounded generic HTML/JSON/text fallbacks where their formats permit; that preservation is not semantic parsing. The earlier sample's Ads, Apps & Websites, Calls & Messages, Following & Followers, Other Activity, and Pages candidates now have importers for the specific reviewed layouts. Search History is now imported as sensitive title/date-only records; the populated title field is included in global search under migration 011. Payment History HTML is now parsed only for the observed generic card layout. The visible title, details, raw date, and source provenance are retained as sensitive records. Populated title/body fields are eligible for global search under migration 011 despite the legacy flag; no transaction types, amounts, payment methods, merchants, or account identifiers are inferred. Other unreviewed layouts remain on fallback. The second Groups layout, where the available structural paths do not establish the title field, remains fallback pending field-level review. The sample's `unknown_section` bucket is diagnostic grouping, not a literal archive section.


The sampled Payment History HTML file contains the standard `div.pam._3-95` card with a visible `div._3-96._2pio` title, optional `div._3-96._2let` details, and raw `div._3-94._2lem` date. The importer preserves only those displayed values and source provenance, marks every record sensitive; populated title/body/normalized-text fields remain globally searchable under migration 011, and the records are eligible for Semantic Search when that model is enabled. Since the diagnostic report omits text values, it does not establish whether a card represents a charge, refund, payment method, merchant, or other transaction type; none of those meanings is inferred.

## Review of the uploaded 2026-12-02 schema-v2 sample

The uploaded report was generated at `2026-12-02T03:17:23.626Z` and contains 45 structural entries across 22 section labels. It remains structural-only: text values and href values are not included, and six files exceeded the 256 KiB sampler ceiling. The sampler limits do not change the import-reader limits.

For Following & Followers, three HTML files were sampled. Two expose repeated `div.pam._3-95` cards with a direct `div._3-96._2pio` name node (4 and 46 occurrences); the third exposes the alternate direct `div._2lek` name node (133 occurrences). Each has corresponding `div._3-94._2lem` raw-date nodes. This confirms the existing HTML parser's two selectors against the new structural sample. No JSON file from this section was sampled, so JSON compatibility remains synthetic-fixture-only.

For Saved Items & Collections, the sampled HTML file has 90 repeated card containers, title nodes, and raw-date nodes, with optional visible detail nodes in 13 cards. That evidence supports the bounded HTML card importer described above. Search History has 741 repeated title/date cards and is now imported as sensitive records whose populated title field is globally searchable under migration 011. The second Other Activity file has three repeated cards using the same title/date fields with nested list content under the details node; the parser keeps that list as visible body text. A different Groups file has nested `_2pin` details but no supported title selector; the importer preserves visible line-separated text as generic `Group export text` records, with no inferred field meanings or link targets.

## Security & Login Information HTML table parser

The schema-v2 anonymized sample includes a Security & Login Information HTML file with 117 tables and 340 rows; the observed rows use two data cells, with no header cells. The sampled parser stores each non-empty row as a separate local label/value record and retains both values in the provenance payload. The section remains classified as sensitive; migration 011 nevertheless includes any populated title/body/normalized-text fields in the unified global index. Files in this section that use a different observed layout (including the sampled div-card variant without tables) continue through the bounded generic HTML fallback. Tests cover multi-table row extraction, parser provenance, and promotion of previously imported generic fallback records. The diagnostic sample contains no original values, so it cannot establish the meaning of individual security fields or cover every export variant.

## Profile Information HTML table parser

The uploaded anonymized sample shows the Profile Information HTML file contains a table with 25 header cells and 25 data cells across 25 rows. The current sampled-layout parser converts each non-empty row into its own local record: the first cell is the label, remaining cells form the value, and the original label/value pair is retained in `payload_json.fields`. This section remains classified as sensitive; migration 011 indexes any populated title/body/normalized-text fields regardless of that classification or the legacy `search_enabled` value. If a file has no usable two-or-more-cell table rows, the bounded generic HTML fallback remains the preservation path. Automated tests cover row separation, source parser marker, payload fields, and all-record indexing behavior. This fixture validates the parser logic for the observed table shape; the anonymized sample contains no real values and cannot validate field meaning or every export variant.


## Diagnostic HTML structure schema version 2

Version 2 extends the earlier tag/class counts with privacy-safe structural evidence for reviewing sections that do not yet have dedicated parsers. For HTML files it reports bounded ancestor paths containing only tag names and already-filtered CSS class tokens, counts of text nodes by length bucket, counts of links grouped by kind (external, relative, other, or missing), and table row/cell-shape summaries. It never exports text-node contents, link labels, href values, element attributes, or original paths. Collection is capped at 5,000 elements, 80 distinct context paths, four ancestor levels, and 20 tables per file. This information can help design synthetic fixtures for Pages, Search History, Following & Followers, and other fallback sections, but it does not replace inspection of representative field semantics.
