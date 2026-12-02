import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { ImportProgressEvent, JsonImportSectionResult } from '../../../shared/archive/inspection';
import { getArchiveSection } from '../../../shared/archive/section-registry';
import { normalizeSearchText } from '../../../shared/text/normalize';
import { clearSourceFileRecords } from './source-file-records';
import { ArchiveReadError, readArchiveUtf8File } from '../discovery/read-archive-file';
import { waitIfImportPaused } from '../../ipc/import-operation-lock';
import { reportImportProgress, type ImportProgressReporter } from './import-progress';
import { parseAboutYouHtml, parseAdsOrAppsHtml, parseProfileInformationHtml, type PersonalHtmlCardRecord } from '../parsers/personal-sections-parser';

interface SourceFile { id: number; relative_path: string; file_size_bytes: number | null; }
const MAX_HTML_FILE_BYTES = 20 * 1024 * 1024;
type PersonalSectionKey = 'about_you' | 'profile_information' | 'ads' | 'apps_and_websites' | 'marketplace' | 'groups' | 'saved_items_and_collections' | 'search_history' | 'payment_history';
const emptyResult = (): JsonImportSectionResult => ({ filesAttempted: 0, recordsImported: 0, unsupportedFiles: 0, failedFiles: 0 });

async function importSection(
  database: DatabaseSync, snapshotId: string, archiveRoot: string,
  sectionKey: PersonalSectionKey, onProgress?: ImportProgressReporter
): Promise<JsonImportSectionResult> {
  const files = database.prepare(
    'SELECT id, relative_path, file_size_bytes FROM source_files ' +
    'WHERE snapshot_id = ? AND section_key = ? AND detected_format = \'html\' ' +
    'AND (status IN (\'discovered\', \'failed\', \'unsupported\') OR ' +
    '(status IN (\'completed\', \'empty\') AND parser_key LIKE \'%html_fallback\')) ' +
    'ORDER BY relative_path COLLATE NOCASE'
  ).all(snapshotId, sectionKey) as unknown as SourceFile[];
  const summary = emptyResult();
  if (!files.length) return summary;
  const emit = (phase: ImportProgressEvent['phase']) => reportImportProgress(onProgress, {
    sectionKey, phase, filesCompleted: summary.filesAttempted, filesTotal: files.length,
    recordsImported: summary.recordsImported, unsupportedFiles: summary.unsupportedFiles, failedFiles: summary.failedFiles
  });
  emit('started');

  for (const file of files) {
    await waitIfImportPaused();
    summary.filesAttempted += 1;
    const runId = randomUUID();
    const startedAt = new Date().toISOString();
    database.prepare("INSERT INTO import_runs (id, snapshot_id, run_type, status, started_at, files_discovered) VALUES (?, ?, 'import', 'running', ?, 1)")
      .run(runId, snapshotId, startedAt);
    database.prepare("UPDATE source_files SET status = 'processing', safe_error_code = NULL WHERE id = ? AND snapshot_id = ?")
      .run(file.id, snapshotId);
    database.exec('SAVEPOINT personal_section_file');
    try {
      if (file.file_size_bytes !== null && file.file_size_bytes > MAX_HTML_FILE_BYTES) throw new ArchiveReadError('FILE_TOO_LARGE');
      const html = await readArchiveUtf8File(archiveRoot, file.relative_path, MAX_HTML_FILE_BYTES);
      const parsed = sectionKey === 'about_you' ? parseAboutYouHtml(html)
        : sectionKey === 'profile_information' ? parseProfileInformationHtml(html)
          : parseAdsOrAppsHtml(html, sectionKey);
      if (!parsed.recognized) throw new Error('PERSONAL_HTML_STRUCTURE_UNRECOGNIZED');
      clearSourceFileRecords(database, file.id);
      const timestamp = new Date().toISOString();
      const sensitive = getArchiveSection(sectionKey)?.sensitivity === 'sensitive';
      const insert = database.prepare(
        'INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type, title, body_text, normalized_text, event_time_raw, event_time_utc, sensitivity, search_enabled, payload_json, created_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?) ' +
        'ON CONFLICT(source_file_id, source_record_index) DO UPDATE SET title = excluded.title, body_text = excluded.body_text, normalized_text = excluded.normalized_text, event_time_raw = excluded.event_time_raw, event_time_utc = excluded.event_time_utc, sensitivity = excluded.sensitivity, search_enabled = excluded.search_enabled, payload_json = excluded.payload_json, created_at = excluded.created_at'
      );
      if (sectionKey === 'about_you' || sectionKey === 'profile_information') {
        for (const record of parsed.records as ReturnType<typeof parseAboutYouHtml>['records']) {
          insert.run(snapshotId, file.id, record.sourceRecordIndex, sectionKey, 'html_item', record.label, record.value, null, null,
            'sensitive', 0, JSON.stringify({ tableIndex: record.tableIndex, rowIndex: record.rowIndex, label: record.label, value: record.value }), timestamp);
        }
      } else {
        for (const record of parsed.records as PersonalHtmlCardRecord[]) {
          const searchableText = [record.title, record.body].filter(Boolean).join(' ');
          const recordType = sectionKey === 'saved_items_and_collections' ? 'saved_item' : 'html_item';
          insert.run(snapshotId, file.id, record.sourceCardIndex, sectionKey, recordType, record.title, record.body,
            sensitive ? null : normalizeSearchText(searchableText), record.dateRaw,
            sensitive ? 'sensitive' : 'personal', sensitive ? 0 : 1,
            JSON.stringify({ cardClass: record.cardClass ?? 'pam _3-95' }), timestamp);
        }
      }
      if (parsed.invalidCards > 0) {
        database.prepare("INSERT INTO import_issues (import_run_id, source_file_id, severity, issue_code, safe_message, context_json, created_at) VALUES (?, ?, 'warning', ?, ?, ?, ?)")
          .run(runId, file.id, sectionKey.toUpperCase() + '_CARDS_SKIPPED',
            'Some records did not match the supported structure and were skipped.',
            JSON.stringify({ skippedRecords: parsed.invalidCards }), timestamp);
      }
      database.prepare("UPDATE source_files SET status = 'completed', parser_key = ?, record_count = ?, safe_error_code = NULL, processed_at = ? WHERE id = ? AND snapshot_id = ?")
        .run(sectionKey + '_html', parsed.records.length, timestamp, file.id, snapshotId);
      database.prepare("UPDATE import_runs SET status = 'completed', finished_at = ?, files_processed = 1, records_imported = ?, errors_count = 0 WHERE id = ?")
        .run(timestamp, parsed.records.length, runId);
      database.exec('RELEASE personal_section_file');
      summary.recordsImported += parsed.records.length;
    } catch (error) {
      database.exec('ROLLBACK TO personal_section_file');
      database.exec('RELEASE personal_section_file');
      const unsupported = error instanceof Error && error.message === 'PERSONAL_HTML_STRUCTURE_UNRECOGNIZED';
      const failureCode = error instanceof ArchiveReadError ? error.code : 'PERSONAL_HTML_IMPORT_FAILED';
      const timestamp = new Date().toISOString();
      database.prepare('UPDATE source_files SET status = ?, safe_error_code = ?, processed_at = ? WHERE id = ? AND snapshot_id = ?')
        .run(unsupported ? 'unsupported' : 'failed', unsupported ? 'PERSONAL_HTML_STRUCTURE_UNRECOGNIZED' : failureCode, timestamp, file.id, snapshotId);
      database.prepare("INSERT INTO import_issues (import_run_id, source_file_id, severity, issue_code, safe_message, context_json, created_at) VALUES (?, ?, 'warning', ?, ?, '{}', ?)")
        .run(runId, file.id, unsupported ? 'PERSONAL_HTML_STRUCTURE_UNRECOGNIZED' : failureCode,
          unsupported ? 'This file did not match the sampled section HTML structure.' : 'The HTML source file could not be safely read.', timestamp);
      database.prepare("UPDATE import_runs SET status = ?, finished_at = ?, files_processed = 1, errors_count = 1 WHERE id = ?")
        .run(unsupported ? 'completed' : 'failed', timestamp, runId);
      if (unsupported) summary.unsupportedFiles += 1; else summary.failedFiles += 1;
    }
    emit('progress');
  }
  emit('completed');
  return summary;
}

export async function importMarketplaceHtmlSection(
  database: DatabaseSync, snapshotId: string, archiveRoot: string, onProgress?: ImportProgressReporter
): Promise<JsonImportSectionResult> {
  return importSection(database, snapshotId, archiveRoot, 'marketplace', onProgress);
}

export async function importSavedItemsHtmlSection(
  database: DatabaseSync, snapshotId: string, archiveRoot: string, onProgress?: ImportProgressReporter
): Promise<JsonImportSectionResult> {
  return importSection(database, snapshotId, archiveRoot, 'saved_items_and_collections', onProgress);
}

export async function importPersonalHtmlSections(
  database: DatabaseSync, snapshotId: string, archiveRoot: string, onProgress?: ImportProgressReporter,
  afterSectionImport?: () => Promise<void>
): Promise<{ aboutYou: JsonImportSectionResult; profileInformation: JsonImportSectionResult; ads: JsonImportSectionResult; appsAndWebsites: JsonImportSectionResult; marketplace: JsonImportSectionResult; groups: JsonImportSectionResult; savedItems: JsonImportSectionResult; searchHistory: JsonImportSectionResult; paymentHistory: JsonImportSectionResult }> {
  const aboutYou = await importSection(database, snapshotId, archiveRoot, 'about_you', onProgress);
  await afterSectionImport?.();
  const profileInformation = await importSection(database, snapshotId, archiveRoot, 'profile_information', onProgress);
  await afterSectionImport?.();
  const ads = await importSection(database, snapshotId, archiveRoot, 'ads', onProgress);
  await afterSectionImport?.();
  const appsAndWebsites = await importSection(database, snapshotId, archiveRoot, 'apps_and_websites', onProgress);
  await afterSectionImport?.();
  const marketplace = await importSection(database, snapshotId, archiveRoot, 'marketplace', onProgress);
  await afterSectionImport?.();
  const groups = await importSection(database, snapshotId, archiveRoot, 'groups', onProgress);
  await afterSectionImport?.();
  const savedItems = await importSection(database, snapshotId, archiveRoot, 'saved_items_and_collections', onProgress);
  await afterSectionImport?.();
  const searchHistory = await importSection(database, snapshotId, archiveRoot, 'search_history', onProgress);
  await afterSectionImport?.();
  const paymentHistory = await importSection(database, snapshotId, archiveRoot, 'payment_history', onProgress);
  await afterSectionImport?.();
  return { aboutYou, profileInformation, ads, appsAndWebsites, marketplace, groups, savedItems, searchHistory, paymentHistory };
}
