import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { ImportProgressEvent, JsonImportSectionResult } from '../../../shared/archive/inspection';
import { normalizeSearchText } from '../../../shared/text/normalize';
import { clearSourceFileRecords } from './source-file-records';
import { ArchiveReadError, readArchiveUtf8File } from '../discovery/read-archive-file';
import { waitIfImportPaused } from '../../ipc/import-operation-lock';
import { reportImportProgress, type ImportProgressReporter } from './import-progress';
import { parseEventsHtml } from '../parsers/events-parser';

interface EventsSourceFile {
  id: number;
  relative_path: string;
  file_size_bytes: number | null;
}

const MAX_HTML_FILE_BYTES = 20 * 1024 * 1024;

export async function importEventsHtmlSection(
  database: DatabaseSync,
  snapshotId: string,
  archiveRoot: string,
  onProgress?: ImportProgressReporter
): Promise<JsonImportSectionResult> {
  const files = database.prepare(
    'SELECT id, relative_path, file_size_bytes FROM source_files ' +
    "WHERE snapshot_id = ? AND section_key = 'events' AND detected_format = 'html' " +
    "AND (status IN ('discovered', 'failed', 'unsupported') OR " +
    "(status IN ('completed', 'empty') AND parser_key LIKE '%html_fallback')) " +
    'ORDER BY relative_path COLLATE NOCASE'
  ).all(snapshotId) as unknown as EventsSourceFile[];

  const summary: JsonImportSectionResult = {
    filesAttempted: 0, recordsImported: 0, unsupportedFiles: 0, failedFiles: 0
  };
  if (files.length === 0) return summary;

  const emitProgress = (phase: ImportProgressEvent['phase']) => reportImportProgress(onProgress, {
    sectionKey: 'events', phase, filesCompleted: summary.filesAttempted, filesTotal: files.length,
    recordsImported: summary.recordsImported, unsupportedFiles: summary.unsupportedFiles, failedFiles: summary.failedFiles
  });
  emitProgress('started');

  for (const file of files) {
    await waitIfImportPaused();
    summary.filesAttempted += 1;
    const runId = randomUUID();
    const startedAt = new Date().toISOString();
    database.prepare(
      "INSERT INTO import_runs (id, snapshot_id, run_type, status, started_at, files_discovered) VALUES (?, ?, 'import', 'running', ?, 1)"
    ).run(runId, snapshotId, startedAt);
    database.prepare(
      "UPDATE source_files SET status = 'processing', safe_error_code = NULL WHERE id = ? AND snapshot_id = ?"
    ).run(file.id, snapshotId);
    database.exec('SAVEPOINT events_html_file');

    try {
      if (file.file_size_bytes !== null && file.file_size_bytes > MAX_HTML_FILE_BYTES) {
        throw new ArchiveReadError('FILE_TOO_LARGE');
      }
      const html = await readArchiveUtf8File(archiveRoot, file.relative_path, MAX_HTML_FILE_BYTES);
      const parsed = parseEventsHtml(html);
      if (!parsed.recognized) throw new Error('EVENTS_HTML_STRUCTURE_UNRECOGNIZED');

      clearSourceFileRecords(database, file.id);
      const timestamp = new Date().toISOString();
      const insert = database.prepare(
        'INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type, ' +
        'title, body_text, normalized_text, event_time_raw, event_time_utc, sensitivity, search_enabled, payload_json, created_at) ' +
        "VALUES (?, ?, ?, 'events', 'event', ?, NULL, ?, ?, NULL, 'personal', 1, ?, ?) " +
        'ON CONFLICT(source_file_id, source_record_index) DO UPDATE SET ' +
        'section_key = excluded.section_key, record_type = excluded.record_type, title = excluded.title, ' +
        'body_text = excluded.body_text, normalized_text = excluded.normalized_text, ' +
        'event_time_raw = excluded.event_time_raw, event_time_utc = excluded.event_time_utc, ' +
        'sensitivity = excluded.sensitivity, search_enabled = excluded.search_enabled, ' +
        'payload_json = excluded.payload_json, created_at = excluded.created_at'
      );

      let imported = 0;
      for (const record of parsed.records) {
        insert.run(
          snapshotId, file.id, record.sourceCardIndex, record.title,
          normalizeSearchText(record.title), record.dateRaw,
          JSON.stringify({ sourceKind: 'html', sampledShape: 'nested-events-card' }), timestamp
        );
        imported += 1;
      }

      if (parsed.invalidCards > 0) {
        database.prepare(
          "INSERT INTO import_issues (import_run_id, source_file_id, severity, issue_code, safe_message, context_json, created_at) " +
          "VALUES (?, ?, 'warning', 'EVENTS_CARDS_SKIPPED', ?, ?, ?)"
        ).run(
          runId, file.id, 'Some Events cards did not contain supported visible text.',
          JSON.stringify({ skippedCards: parsed.invalidCards }), timestamp
        );
      }
      database.prepare(
        "UPDATE source_files SET status = 'completed', parser_key = 'events_html', record_count = ?, safe_error_code = NULL, processed_at = ? " +
        'WHERE id = ? AND snapshot_id = ?'
      ).run(imported, timestamp, file.id, snapshotId);
      database.prepare(
        "UPDATE import_runs SET status = 'completed', finished_at = ?, files_processed = 1, records_imported = ?, errors_count = 0 WHERE id = ?"
      ).run(timestamp, imported, runId);
      database.exec('RELEASE events_html_file');
      summary.recordsImported += imported;
    } catch (error) {
      database.exec('ROLLBACK TO events_html_file');
      database.exec('RELEASE events_html_file');
      const unsupported = error instanceof Error && error.message === 'EVENTS_HTML_STRUCTURE_UNRECOGNIZED';
      const failureCode = error instanceof ArchiveReadError ? error.code : 'EVENTS_HTML_IMPORT_FAILED';
      const timestamp = new Date().toISOString();
      database.prepare(
        "UPDATE source_files SET status = ?, parser_key = ?, safe_error_code = ?, processed_at = ? WHERE id = ? AND snapshot_id = ?"
      ).run(
        unsupported ? 'unsupported' : 'failed',
        unsupported ? 'events_html' : null,
        unsupported ? 'EVENTS_HTML_STRUCTURE_UNRECOGNIZED' : failureCode,
        timestamp, file.id, snapshotId
      );
      database.prepare(
        "INSERT INTO import_issues (import_run_id, source_file_id, severity, issue_code, safe_message, context_json, created_at) " +
        "VALUES (?, ?, ?, ?, ?, '{}', ?)"
      ).run(
        runId, file.id, unsupported ? 'warning' : 'error',
        unsupported ? 'EVENTS_HTML_STRUCTURE_UNRECOGNIZED' : failureCode,
        unsupported
          ? 'This file did not match the sampled Events HTML card structure.'
          : 'The Events HTML source file could not be safely read.',
        timestamp
      );
      database.prepare(
        "UPDATE import_runs SET status = ?, finished_at = ?, files_processed = 1, errors_count = 1 WHERE id = ?"
      ).run(unsupported ? 'completed' : 'failed', timestamp, runId);
      if (unsupported) summary.unsupportedFiles += 1;
      else summary.failedFiles += 1;
    }
    emitProgress('progress');
  }

  emitProgress('completed');
  return summary;
}
