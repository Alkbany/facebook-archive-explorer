import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { facebookDateToUtc } from '../../../shared/time/facebook-date';
import { normalizeSearchText } from '../../../shared/text/normalize';
import type { ImportProgressEvent, JsonImportSectionResult } from '../../../shared/archive/inspection';
import { clearSourceFileRecords } from './source-file-records';
import { ArchiveReadError, readArchiveUtf8File } from '../discovery/read-archive-file';
import { waitIfImportPaused } from '../../ipc/import-operation-lock';
import { reportImportProgress, type ImportProgressReporter } from './import-progress';

interface FollowingSourceFile { id: number; relative_path: string; file_name: string; file_size_bytes: number | null; }
export interface FollowingRecord { name: string; timestampRaw: string | null; timestampUtc: string | null; sourceIndex: number; payload: string; }
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_RECORD_BYTES = 1024 * 1024;
const MAX_RECORDS_PER_FILE = 20_000;
const SUPPORTED_FILE_NAMES = [
  /^followers_\d+\.json$/iu, /^following(?:_\d+)?\.json$/iu, /^pending_follow_requests\.json$/iu,
  /^follow_requests_received\.json$/iu, /^follow_requests_sent\.json$/iu,
  /^recently_followed_accounts\.json$/iu, /^recently_unfollowed_accounts\.json$/iu
];

/**
 * Conservative relationship-list parser: accepts a root array or one named
 * root collection containing objects with a display name in name, title, or string_list_data[].value and an optional timestamp.
 * Unknown shapes remain available to the generic JSON fallback.
 */
export function parseFollowingFollowersJson(jsonText: string): {
  records: FollowingRecord[]; recognized: boolean; invalidItems: number; availableItems: number; truncatedItems: number;
} {
  const parsed: unknown = JSON.parse(jsonText);
  let items: unknown[] | null = null;
  if (Array.isArray(parsed)) items = parsed;
  else if (typeof parsed === 'object' && parsed !== null) {
    const collections = Object.entries(parsed as Record<string, unknown>).filter(([, value]) => Array.isArray(value));
    if (collections.length === 1) items = collections[0][1] as unknown[];
  }
  if (!items) return { records: [], recognized: false, invalidItems: 0, availableItems: 0, truncatedItems: 0 };
  const records: FollowingRecord[] = [];
  let invalidItems = 0;
  const boundedItems = items.slice(0, MAX_RECORDS_PER_FILE);
  boundedItems.forEach((item, sourceIndex) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) { invalidItems += 1; return; }
    const row = item as Record<string, unknown>;
    const stringListData = Array.isArray(row.string_list_data) ? row.string_list_data : [];
    const firstStringEntry = stringListData.find((entry) => typeof entry === 'object' && entry !== null && !Array.isArray(entry)) as Record<string, unknown> | undefined;
    const nameCandidate = typeof row.name === 'string' ? row.name : typeof row.title === 'string' ? row.title : firstStringEntry?.value;
    const name = typeof nameCandidate === 'string' ? nameCandidate.trim().slice(0, 500) : '';
    if (!name) { invalidItems += 1; return; }
    const timestampCandidate = row.timestamp ?? firstStringEntry?.timestamp;
    const timestampRaw = typeof timestampCandidate === 'number' && Number.isFinite(timestampCandidate)
      ? String(timestampCandidate)
      : typeof timestampCandidate === 'string' && timestampCandidate.trim() ? timestampCandidate.trim().slice(0, 200) : null;
    records.push({ name, timestampRaw, timestampUtc: facebookDateToUtc(timestampRaw), sourceIndex, payload: JSON.stringify(item) });
  });
  return { records, recognized: records.length > 0 || items.length === 0, invalidItems, availableItems: items.length, truncatedItems: Math.max(0, items.length - boundedItems.length) };
}

function insertIssue(database: DatabaseSync, runId: string, sourceFileId: number, code: string, message: string, context: Record<string, number | string> = {}): void {
  database.prepare(
    'INSERT INTO import_issues (import_run_id, source_file_id, severity, issue_code, safe_message, context_json, created_at) ' +
    "VALUES (?, ?, 'warning', ?, ?, ?, ?)"
  ).run(runId, sourceFileId, code, message, JSON.stringify(context), new Date().toISOString());
}
function safeFailure(error: unknown): { code: string; message: string } {
  if (error instanceof ArchiveReadError) return { code: error.code, message: 'The Following and Followers source file could not be safely read.' };
  return { code: 'FOLLOWING_JSON_IMPORT_FAILED', message: 'The Following and Followers source file could not be imported.' };
}

export async function importFollowingFollowersSection(database: DatabaseSync, snapshotId: string, archiveRoot: string, onProgress?: ImportProgressReporter): Promise<JsonImportSectionResult> {
  const files = database.prepare(
    'SELECT id, relative_path, file_name, file_size_bytes FROM source_files ' +
    "WHERE snapshot_id = ? AND section_key = 'following_and_followers' AND detected_format = 'json' " +
    "AND (status IN ('discovered', 'failed', 'unsupported') OR (status IN ('completed', 'empty') AND parser_key = 'json_fallback')) " +
    'ORDER BY relative_path COLLATE NOCASE'
  ).all(snapshotId) as unknown as FollowingSourceFile[];
  const candidates = files.filter((file) => SUPPORTED_FILE_NAMES.some((pattern) => pattern.test(file.file_name)));
  const summary: JsonImportSectionResult = { filesAttempted: 0, recordsImported: 0, unsupportedFiles: 0, failedFiles: 0 };
  if (candidates.length === 0) return summary;
  const emitProgress = (phase: ImportProgressEvent['phase']) => reportImportProgress(onProgress, {
    sectionKey: 'json', phase, filesCompleted: summary.filesAttempted, filesTotal: candidates.length,
    recordsImported: summary.recordsImported, unsupportedFiles: summary.unsupportedFiles, failedFiles: summary.failedFiles
  });
  emitProgress('started');
  for (const file of candidates) {
    await waitIfImportPaused();
    summary.filesAttempted += 1;
    const runId = randomUUID();
    const startedAt = new Date().toISOString();
    database.prepare("INSERT INTO import_runs (id, snapshot_id, run_type, status, started_at, files_discovered) VALUES (?, ?, 'import', 'running', ?, 1)").run(runId, snapshotId, startedAt);
    database.prepare("UPDATE source_files SET status = 'processing', safe_error_code = NULL WHERE id = ? AND snapshot_id = ?").run(file.id, snapshotId);
    database.exec('SAVEPOINT following_followers_file');
    try {
      if (file.file_size_bytes !== null && file.file_size_bytes > MAX_FILE_BYTES) throw new ArchiveReadError('FILE_TOO_LARGE');
      const jsonText = (await readArchiveUtf8File(archiveRoot, file.relative_path, MAX_FILE_BYTES)).replace(/^\uFEFF/u, '');
      const parsed = parseFollowingFollowersJson(jsonText);
      if (!parsed.recognized) throw new Error('FOLLOWING_JSON_STRUCTURE_UNRECOGNIZED');
      clearSourceFileRecords(database, file.id);
      const timestamp = new Date().toISOString();
      const insert = database.prepare(
        'INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type, title, body_text, normalized_text, event_time_raw, event_time_utc, sensitivity, search_enabled, payload_json, created_at) ' +
        "VALUES (?, ?, ?, 'following_and_followers', 'json_item', ?, NULL, ?, ?, ?, 'personal', 1, ?, ?) " +
        'ON CONFLICT(source_file_id, source_record_index) DO UPDATE SET title = excluded.title, body_text = excluded.body_text, normalized_text = excluded.normalized_text, event_time_raw = excluded.event_time_raw, event_time_utc = excluded.event_time_utc, sensitivity = excluded.sensitivity, search_enabled = excluded.search_enabled, payload_json = excluded.payload_json, created_at = excluded.created_at'
      );
      let imported = 0;
      for (const record of parsed.records) {
        if (Buffer.byteLength(record.payload, 'utf8') > MAX_RECORD_BYTES) {
          insertIssue(database, runId, file.id, 'FOLLOWING_RECORD_TOO_LARGE', 'A relationship entry exceeded the per-record safety limit and was skipped.', { sourceIndex: record.sourceIndex });
          continue;
        }
        insert.run(snapshotId, file.id, record.sourceIndex, record.name, normalizeSearchText(record.name), record.timestampRaw, record.timestampUtc, record.payload, timestamp);
        imported += 1;
      }
      if (parsed.invalidItems > 0) insertIssue(database, runId, file.id, 'FOLLOWING_ITEMS_SKIPPED', 'Some relationship entries did not contain a supported account name.', { skippedItems: parsed.invalidItems });
      if (parsed.truncatedItems > 0) insertIssue(database, runId, file.id, 'FOLLOWING_RECORD_LIMIT_REACHED', 'The relationship file exceeded the per-file import limit.', { maximumRecords: MAX_RECORDS_PER_FILE, availableRecords: parsed.availableItems, skippedRecords: parsed.truncatedItems });
      const status = imported > 0 ? 'completed' : 'empty';
      database.prepare("UPDATE source_files SET status = ?, parser_key = 'following_followers_json', record_count = ?, safe_error_code = NULL, processed_at = ? WHERE id = ? AND snapshot_id = ?").run(status, imported, timestamp, file.id, snapshotId);
      database.prepare("UPDATE import_runs SET status = 'completed', finished_at = ?, files_processed = 1, records_imported = ?, errors_count = 0 WHERE id = ?").run(timestamp, imported, runId);
      database.exec('RELEASE following_followers_file');
      summary.recordsImported += imported;
    } catch (error) {
      database.exec('ROLLBACK TO following_followers_file');
      database.exec('RELEASE following_followers_file');
      const unsupported = error instanceof Error && error.message === 'FOLLOWING_JSON_STRUCTURE_UNRECOGNIZED';
      const failure = safeFailure(error);
      const timestamp = new Date().toISOString();
      database.prepare('UPDATE source_files SET status = ?, safe_error_code = ?, processed_at = ? WHERE id = ? AND snapshot_id = ?')
        .run(unsupported ? 'unsupported' : 'failed', unsupported ? 'FOLLOWING_JSON_STRUCTURE_UNRECOGNIZED' : failure.code, timestamp, file.id, snapshotId);
      database.prepare("INSERT INTO import_issues (import_run_id, source_file_id, severity, issue_code, safe_message, context_json, created_at) VALUES (?, ?, 'warning', ?, ?, '{}', ?)")
        .run(runId, file.id, unsupported ? 'FOLLOWING_JSON_STRUCTURE_UNRECOGNIZED' : failure.code, unsupported ? 'This file did not match the supported Following and Followers JSON structure.' : failure.message, timestamp);
      database.prepare("UPDATE import_runs SET status = ?, finished_at = ?, files_processed = 1, errors_count = 1 WHERE id = ?")
        .run(unsupported ? 'completed' : 'failed', timestamp, runId);
      if (unsupported) summary.unsupportedFiles += 1; else summary.failedFiles += 1;
    }
    emitProgress('progress');
  }
  emitProgress('completed');
  return summary;
}