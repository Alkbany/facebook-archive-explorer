import type { DatabaseSync } from 'node:sqlite';
import { normalizeSearchText } from '../../shared/text/normalize';
import type {
  FallbackArchiveRecord,
  FallbackArchiveRecordsPage,
  FallbackArchiveSectionSummary
} from '../../shared/archive/inspection';

const PAGE_SIZE = 40;
const FALLBACK_RECORD_TYPES = ['html_item', 'json_item', 'text_item'] as const;

function assertSectionKey(sectionKey: string): void {
  if (typeof sectionKey !== 'string' || !/^[a-z0-9_]{1,80}$/u.test(sectionKey)) {
    throw new Error('Choose a valid archive section.');
  }
}

/** Lists sections that contain records preserved by the generic HTML, JSON, and plain-text fallbacks. */
export function listFallbackRecordSections(
  database: DatabaseSync,
  snapshotId: string
): FallbackArchiveSectionSummary[] {
  if (typeof snapshotId !== 'string' || !snapshotId.trim()) {
    throw new Error('A selected backup is required to list imported fallback records.');
  }

  return database.prepare(
    'SELECT section_key AS sectionKey, COUNT(*) AS recordCount, ' +
    "CASE MAX(CASE WHEN sensitivity = 'sensitive' THEN 3 WHEN sensitivity = 'personal' THEN 2 ELSE 1 END) " +
    "WHEN 3 THEN 'sensitive' WHEN 2 THEN 'personal' ELSE 'standard' END AS sensitivity " +
    'FROM records WHERE snapshot_id = ? AND record_type IN (?, ?, ?) ' +
    'GROUP BY section_key ORDER BY section_key COLLATE NOCASE'
  ).all(snapshotId, ...FALLBACK_RECORD_TYPES) as unknown as FallbackArchiveSectionSummary[];
}

/**
 * Returns one bounded page from a selected section. The optional query is
 * deliberately scoped to this section and searches visible title/body/source
 * path fields only; sensitive records remain outside global FTS5.
 */
export function listFallbackArchiveRecords(
  database: DatabaseSync,
  snapshotId: string,
  sectionKey: string,
  requestedPage = 1,
  requestedQuery = ''
): FallbackArchiveRecordsPage {
  if (typeof snapshotId !== 'string' || !snapshotId.trim()) {
    throw new Error('A selected backup is required to browse imported fallback records.');
  }
  assertSectionKey(sectionKey);
  if (!Number.isSafeInteger(requestedPage) || requestedPage < 1) {
    throw new Error('The fallback record page number is invalid.');
  }
  if (typeof requestedQuery !== 'string' || requestedQuery.length > 120) {
    throw new Error('The fallback archive search is invalid.');
  }

  const originalQuery = requestedQuery.trim();
  const query = normalizeSearchText(originalQuery);
  // A query made only of Arabic diacritics/bidi controls must not turn into
  // an empty filter that accidentally returns every record.
  if (originalQuery && !query) return { records: [], total: 0, page: 1, pageSize: PAGE_SIZE };
  const escapedQuery = query.replace(/[!%_]/gu, (character) => '!' + character);
  const pattern = '%' + escapedQuery + '%';
  const searchCondition = [
    'AND (',
    "  ? = '' OR archive_normalize_search_text(COALESCE(records.title, '') || ' ' || COALESCE(records.body_text, '') || ' ' || source.relative_path) LIKE ? ESCAPE '!'",
    ')'
  ].join('\n');

  const countSql = [
    'SELECT COUNT(*) AS total',
    'FROM records',
    'INNER JOIN source_files AS source',
    '  ON source.id = records.source_file_id',
    '  AND source.snapshot_id = records.snapshot_id',
    'WHERE records.snapshot_id = ?',
    '  AND records.section_key = ?',
    '  AND records.record_type IN (?, ?, ?)',
    searchCondition
  ].join('\n');

  const count = database.prepare(countSql).get(
    snapshotId, sectionKey, ...FALLBACK_RECORD_TYPES,
    query, pattern
  ) as { total: number };

  const total = count.total;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);

  const rowsSql = [
    'SELECT',
    '  records.id AS id,',
    '  records.section_key AS sectionKey,',
    '  records.record_type AS recordType,',
    '  records.title AS title,',
    '  records.body_text AS body,',
    '  records.event_time_raw AS dateRaw,',
    '  source.relative_path AS sourcePath,',
    '  records.source_record_index AS sourceRecordIndex,',
    '  records.sensitivity AS sensitivity,',
    '  substr(records.payload_json, 1, 20000) AS payloadPreview,',
    '  length(records.payload_json) > 20000 AS payloadTruncated',
    'FROM records',
    'INNER JOIN source_files AS source',
    '  ON source.id = records.source_file_id',
    '  AND source.snapshot_id = records.snapshot_id',
    'WHERE records.snapshot_id = ?',
    '  AND records.section_key = ?',
    '  AND records.record_type IN (?, ?, ?)',
    searchCondition,
    'ORDER BY source.relative_path COLLATE NOCASE, records.source_record_index ASC',
    'LIMIT ? OFFSET ?'
  ].join('\n');

  const rows = database.prepare(rowsSql).all(
    snapshotId, sectionKey, ...FALLBACK_RECORD_TYPES,
    query, pattern, pattern, pattern,
    PAGE_SIZE, (page - 1) * PAGE_SIZE
  ) as unknown as Array<Omit<FallbackArchiveRecord, 'payloadTruncated'> & { payloadTruncated: number }>;

  const records: FallbackArchiveRecord[] = rows.map((record) => ({
    ...record,
    payloadTruncated: record.payloadTruncated !== 0
  }));

  return { records, total, page, pageSize: PAGE_SIZE };
}
