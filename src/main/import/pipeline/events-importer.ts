import type { DatabaseSync } from 'node:sqlite';
import type { JsonImportSectionResult } from '../../../shared/archive/inspection';
import type { ImportProgressReporter } from './import-progress';
import { importEventsHtmlSection } from './events-html-importer';
import { importEventsJsonSection } from './events-json-importer';

/** Combines the reviewed Events JSON and HTML formats for every user-facing import action. */
export async function importEventsSection(
  database: DatabaseSync,
  snapshotId: string,
  archiveRoot: string,
  onProgress?: ImportProgressReporter,
  afterFormatImport?: () => Promise<void>
): Promise<JsonImportSectionResult> {
  const json = await importEventsJsonSection(database, snapshotId, archiveRoot, onProgress);
  await afterFormatImport?.();
  const html = await importEventsHtmlSection(database, snapshotId, archiveRoot, onProgress);
  await afterFormatImport?.();
  return {
    filesAttempted: json.filesAttempted + html.filesAttempted,
    recordsImported: json.recordsImported + html.recordsImported,
    unsupportedFiles: json.unsupportedFiles + html.unsupportedFiles,
    failedFiles: json.failedFiles + html.failedFiles
  };
}
