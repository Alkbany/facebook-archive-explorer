import type { DatabaseSync } from 'node:sqlite';
import { ARCHIVE_SEARCH_PAGE_SIZE, MAX_ARCHIVE_SEARCH_OFFSET, type ArchiveSearchMatchType, type ArchiveSearchMode, type ArchiveSearchResult } from '../../shared/archive/search';
import { getArchiveSection } from '../../shared/archive/section-registry';
import { normalizeSearchText } from '../../shared/text/normalize';
import { getUtcDateRangeBounds, type UtcDateRangeBounds } from '../../shared/text/utc-date-range';

const MAX_QUERY_LENGTH = 180;
const MAX_FUZZY_CANDIDATES = 3_000;
const MAX_EXPANDED_TERMS = 12;
const MESSAGE_SEARCH_SETTING = 'include_messages_in_global_search';
const SENSITIVE_SECTION_SEARCH_SETTING = 'included_sensitive_sections_in_global_search';

interface FuzzyTermCandidate {
  term: string;
  similarity: number;
}

interface SearchHit extends ArchiveSearchResult {
  matchType: ArchiveSearchMatchType;
}

function editDistance(left: string, right: string): number {
  // Damerau–Levenshtein (optimal string alignment): adjacent transpositions
  // count as one typo, alongside insertions, deletions, and substitutions.
  const rows = left.length + 1;
  const columns = right.length + 1;
  const matrix = Array.from({ length: rows }, () => new Array<number>(columns).fill(0));
  for (let row = 0; row < rows; row += 1) matrix[row][0] = row;
  for (let column = 0; column < columns; column += 1) matrix[0][column] = column;

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      matrix[row][column] = Math.min(
        matrix[row - 1][column] + 1,
        matrix[row][column - 1] + 1,
        matrix[row - 1][column - 1] + substitutionCost
      );
      if (
        row > 1 && column > 1 &&
        left[row - 1] === right[column - 2] &&
        left[row - 2] === right[column - 1]
      ) {
        matrix[row][column] = Math.min(matrix[row][column], matrix[row - 2][column - 2] + 1);
      }
    }
  }
  return matrix[left.length][right.length];
}

function tokenSimilarity(left: string, right: string): number {
  const denominator = Math.max(left.length, right.length);
  if (denominator === 0) return 1;
  return Math.max(0, 1 - editDistance(left, right) / denominator);
}

function fuzzyCandidatePatterns(term: string): string[] {
  const patterns = new Set<string>([term]);

  // One substitution at every character position.
  for (let index = 0; index < term.length; index += 1) {
    patterns.add(term.slice(0, index) + '?' + term.slice(index + 1));

    // One missing character in the user's query (the stored token is shorter).
    const shortened = term.slice(0, index) + term.slice(index + 1);
    if (shortened.length >= 2) patterns.add(shortened);

    // Adjacent transposition.
    if (index < term.length - 1) {
      patterns.add(
        term.slice(0, index) + term[index + 1] + term[index] + term.slice(index + 2)
      );
    }
  }

  // One extra character in the stored token, including at the first or last position.
  for (let index = 0; index <= term.length; index += 1) {
    patterns.add(term.slice(0, index) + '?' + term.slice(index));
  }

  return [...patterns];
}

function findFuzzyTermCandidates(
  database: DatabaseSync,
  vocabularyTable: 'record_search_vocab' | 'message_search_vocab',
  term: string,
  threshold: number
): FuzzyTermCandidate[] {
  if (term.length < 3) return [{ term, similarity: 1 }];

  const minimumLength = Math.max(1, Math.floor(term.length * threshold));
  const maximumLength = Math.ceil(term.length / threshold);
  const patterns = fuzzyCandidatePatterns(term);
  const wherePatterns = patterns.map(() => 'term GLOB ?').join(' OR ');
  const rows = database.prepare(`
    SELECT term FROM ${vocabularyTable}
    WHERE length(term) BETWEEN ? AND ?
      AND (${wherePatterns})
    LIMIT ?
  `).all(minimumLength, maximumLength, ...patterns, MAX_FUZZY_CANDIDATES) as Array<{ term: string }>;

  const candidates = new Map<string, number>();
  candidates.set(term, 1);
  for (const row of rows) {
    const similarity = tokenSimilarity(term, row.term);
    if (similarity >= threshold) candidates.set(row.term, similarity);
  }

  return [...candidates.entries()]
    .map(([candidate, similarity]) => ({ term: candidate, similarity }))
    .sort((left, right) => right.similarity - left.similarity || left.term.localeCompare(right.term))
    .slice(0, MAX_EXPANDED_TERMS);
}

function quoteFtsTerm(term: string): string {
  return '"' + term.replace(/"/gu, '""') + '"';
}

function makeExactMatchExpression(query: string): string | null {
  const trimmed = query.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length > 2) {
    const phrase = normalizeSearchText(trimmed.slice(1, -1));
    return phrase ? quoteFtsTerm(phrase) : null;
  }
  const terms = normalizeSearchText(trimmed).match(/[\p{L}\p{N}_]+/gu)?.slice(0, 12) ?? [];
  return terms.length ? terms.map(quoteFtsTerm).join(' AND ') : null;
}

function searchFtsTable(
  database: DatabaseSync,
  snapshotId: string,
  query: string,
  sectionKey: string | null,
  mode: ArchiveSearchMode,
  threshold: number,
  table: 'record_search' | 'message_search',
  vocabulary: 'record_search_vocab' | 'message_search_vocab',
  dateRange: UtcDateRangeBounds,
  resultLimit = ARCHIVE_SEARCH_PAGE_SIZE
): SearchHit[] {
  let matchExpression: string | null;
  let fuzzyQueryTerms: string[] = [];
  if (mode === 'fuzzy') {
    fuzzyQueryTerms = normalizeSearchText(query).match(/[\p{L}\p{N}_]+/gu)?.slice(0, 12) ?? [];
    if (fuzzyQueryTerms.length === 0) return [];
    const candidateGroups = fuzzyQueryTerms.map((term) =>
      findFuzzyTermCandidates(database, vocabulary, term, threshold)
    );
    if (candidateGroups.some((group) => group.length === 0)) return [];
    matchExpression = candidateGroups.map((group) =>
      '(' + group.map((candidate) => quoteFtsTerm(candidate.term)).join(' OR ') + ')'
    ).join(' AND ');
  } else {
    matchExpression = makeExactMatchExpression(query);
  }

  if (!matchExpression) return [];
  const rows = database.prepare(`
    SELECT records.id AS id, records.section_key AS sectionKey,
      records.record_type AS recordType, source.relative_path AS sourcePath,
      records.source_record_index AS sourceCardIndex, records.title AS title,
      records.body_text AS body, records.normalized_text AS normalizedText,
      records.event_time_raw AS dateRaw, bm25(${table}) AS relevance
    FROM ${table}
    INNER JOIN records ON records.id = CAST(${table}.record_id AS INTEGER)
    INNER JOIN source_files AS source ON source.id = records.source_file_id
      AND source.snapshot_id = records.snapshot_id
    WHERE ${table} MATCH ? AND records.snapshot_id = ?
      AND ${table === 'message_search' ? '1 = 1' : 'records.search_enabled = 1'}
      AND (? IS NULL OR records.section_key = ?)
      AND (? IS NULL OR records.event_time_utc >= ?)
      AND (? IS NULL OR records.event_time_utc < ?)
    ORDER BY relevance ASC, source.relative_path COLLATE NOCASE,
      records.source_record_index ASC
    LIMIT ?
  `).all(
    matchExpression, snapshotId, sectionKey, sectionKey,
    dateRange.fromInclusive, dateRange.fromInclusive,
    dateRange.toExclusive, dateRange.toExclusive, resultLimit
  ) as Array<Omit<SearchHit, 'matchType' | 'similarity'> & { normalizedText: string | null }>; 

  const hits: SearchHit[] = [];
  for (const row of rows) {
    let similarity = 1;
    if (mode === 'fuzzy') {
      const searchableTokens = normalizeSearchText([
        row.title ?? '',
        row.body ?? '',
        row.normalizedText ?? ''
      ].join(' ')).match(/[\p{L}\p{N}_]+/gu) ?? [];
      const tokenScores = fuzzyQueryTerms.map((queryTerm) =>
        searchableTokens.length === 0
          ? 0
          : Math.max(...searchableTokens.map((token) => tokenSimilarity(queryTerm, token)))
      );
      if (tokenScores.some((score) => score < threshold)) continue;
      similarity = tokenScores.reduce((sum, score) => sum + score, 0) / tokenScores.length;
    }
    const { normalizedText: _normalizedText, ...result } = row;
    hits.push({
      ...result,
      matchType: mode === 'fuzzy' && similarity < 1 ? 'fuzzy' : 'exact',
      similarity
    });
  }
  return hits;
}

function searchMessagesWithoutGlobalIndex(
  database: DatabaseSync,
  snapshotId: string,
  query: string,
  dateRange: UtcDateRangeBounds,
  resultLimit = ARCHIVE_SEARCH_PAGE_SIZE
): SearchHit[] {
  const trimmed = query.trim();
  const normalized = trimmed.startsWith('"') && trimmed.endsWith('"')
    ? normalizeSearchText(trimmed.slice(1, -1))
    : normalizeSearchText(trimmed);
  const terms = trimmed.startsWith('"') && trimmed.endsWith('"')
    ? [normalized]
    : normalized.match(/[\p{L}\p{N}_]+/gu)?.slice(0, 12) ?? [];
  if (terms.length === 0) return [];

  const clauses = terms.map(() => 'instr(COALESCE(records.normalized_text, \'\'), ?) > 0').join(' AND ');
  const rows = database.prepare(`
    SELECT records.id AS id, records.section_key AS sectionKey,
      records.record_type AS recordType, source.relative_path AS sourcePath,
      records.source_record_index AS sourceCardIndex, records.title AS title,
      records.body_text AS body, records.event_time_raw AS dateRaw,
      0.0 AS relevance
    FROM records
    INNER JOIN source_files AS source ON source.id = records.source_file_id
      AND source.snapshot_id = records.snapshot_id
    WHERE records.snapshot_id = ? AND records.section_key = 'messages'
      AND records.sensitivity = 'sensitive' AND ${clauses}
      AND (? IS NULL OR records.event_time_utc >= ?)
      AND (? IS NULL OR records.event_time_utc < ?)
    ORDER BY source.relative_path COLLATE NOCASE, records.source_record_index ASC
    LIMIT ?
  `).all(
    snapshotId, ...terms,
    dateRange.fromInclusive, dateRange.fromInclusive,
    dateRange.toExclusive, dateRange.toExclusive, resultLimit
  ) as Array<Omit<SearchHit, 'matchType' | 'similarity'>>;

  return rows.map((row) => ({ ...row, matchType: 'exact', similarity: 1 }));
}


function searchSensitiveSectionsOnDemand(database: DatabaseSync, snapshotId: string, query: string, keys: string[], mode: Exclude<ArchiveSearchMode, 'semantic' | 'visual'>, threshold: number, dateRange: UtcDateRangeBounds, resultLimit: number): SearchHit[] {
  const allowed = [...new Set(keys.filter((key) => key !== 'messages'))];
  if (!allowed.length) return [];
  const trimmedQuery = query.trim();
  const quotedPhrase = mode === 'exact' &&
    trimmedQuery.startsWith('"') && trimmedQuery.endsWith('"') && trimmedQuery.length > 2;
  const q = normalizeSearchText(
    quotedPhrase ? trimmedQuery.slice(1, -1) : trimmedQuery.replace(/^"|"$/gu, '')
  );
  const terms = q.match(/[\p{L}\p{N}_]+/gu)?.slice(0, 12) ?? [];
  if (!terms.length) return [];
  const normalizedRecordText = "archive_normalize_search_text(COALESCE(r.title, '') || ' ' || COALESCE(r.body_text, '') || ' ' || COALESCE(r.normalized_text, ''))";
  const exactNeedles = mode === 'exact' ? (quotedPhrase ? [q] : terms) : [];
  const exactSqlFilter = exactNeedles.map(() => `AND instr(${normalizedRecordText}, ?) > 0`).join('\n      ');
  const candidateLimit = mode === 'exact' ? resultLimit : 50_000;
  const rows = database.prepare(`
    SELECT r.id AS id, r.section_key AS sectionKey, r.record_type AS recordType,
      s.relative_path AS sourcePath, r.source_record_index AS sourceCardIndex,
      r.title AS title, r.body_text AS body, r.normalized_text AS normalizedText,
      r.event_time_raw AS dateRaw, 10.0 AS relevance
    FROM records r JOIN source_files s ON s.id = r.source_file_id AND s.snapshot_id = r.snapshot_id
    WHERE r.snapshot_id = ? AND r.sensitivity = 'sensitive' AND r.search_enabled = 0
      AND r.section_key IN (${allowed.map(() => '?').join(',')})
      ${exactSqlFilter}
      AND (? IS NULL OR r.event_time_utc >= ?) AND (? IS NULL OR r.event_time_utc < ?)
    ORDER BY s.relative_path COLLATE NOCASE, r.source_record_index LIMIT ?
  `).all(
    snapshotId, ...allowed, ...exactNeedles,
    dateRange.fromInclusive, dateRange.fromInclusive,
    dateRange.toExclusive, dateRange.toExclusive, candidateLimit
  ) as Array<Omit<SearchHit, 'matchType' | 'similarity'> & { normalizedText: string | null }>
  const hits: SearchHit[] = [];
  for (const row of rows) {
    const text = normalizeSearchText([row.title ?? '', row.body ?? '', row.normalizedText ?? ''].join(' '));
    let similarity = 1;
    if (mode === 'exact') {
      if (quotedPhrase ? !text.includes(q) : terms.some((term) => !text.includes(term))) continue;
    } else {
      const tokens = text.match(/[\p{L}\p{N}_]+/gu) ?? [];
      const scores = terms.map((term) => tokens.length ? Math.max(...tokens.map((token) => tokenSimilarity(term, token))) : 0);
      if (scores.some((score) => score < threshold)) continue;
      similarity = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    }
    const { normalizedText: _normalizedText, ...hit } = row;
    hits.push({ ...hit, matchType: mode === 'fuzzy' && similarity < 1 ? 'fuzzy' : 'exact', similarity });
  }
  return hits.slice(0, resultLimit);
}

function searchArchiveMetadata(
  database: DatabaseSync,
  snapshotId: string,
  query: string,
  sectionKey: string | null,
  includeMessages: boolean,
  dateRange: UtcDateRangeBounds,
  resultLimit = ARCHIVE_SEARCH_PAGE_SIZE
): SearchHit[] {
  const rawNeedle = query.trim().replace(/^"|"$/gu, '');
  if (!rawNeedle) return [];
  const rows = database.prepare(`
    SELECT records.id AS id, records.section_key AS sectionKey,
      records.record_type AS recordType, source.relative_path AS sourcePath,
      records.source_record_index AS sourceCardIndex, records.title AS title,
      records.body_text AS body, records.event_time_raw AS dateRaw,
      20.0 AS relevance
    FROM records
    INNER JOIN source_files AS source ON source.id = records.source_file_id
      AND source.snapshot_id = records.snapshot_id
    WHERE records.snapshot_id = ?
      AND (records.search_enabled = 1
        OR (? = 1 AND records.section_key = 'messages' AND records.sensitivity = 'sensitive')
        OR (? = 'messages' AND records.section_key = 'messages' AND records.sensitivity = 'sensitive'))
      AND (? IS NULL OR records.section_key = ?)
      AND (? IS NULL OR records.event_time_utc >= ?)
      AND (? IS NULL OR records.event_time_utc < ?)
      AND (
        instr(lower(COALESCE(source.relative_path, '')), lower(?)) > 0
        OR instr(lower(COALESCE(source.file_name, '')), lower(?)) > 0
        OR instr(lower(COALESCE(records.event_time_raw, '')), lower(?)) > 0
        OR instr(lower(COALESCE(records.event_time_utc, '')), lower(?)) > 0
      )
    ORDER BY source.relative_path COLLATE NOCASE, records.source_record_index ASC
    LIMIT ?
  `).all(
    snapshotId, includeMessages ? 1 : 0, sectionKey, sectionKey, sectionKey,
    dateRange.fromInclusive, dateRange.fromInclusive,
    dateRange.toExclusive, dateRange.toExclusive,
    rawNeedle, rawNeedle, rawNeedle, rawNeedle, resultLimit
  ) as Array<Omit<SearchHit, 'matchType' | 'similarity'>>;

  return rows.map((row) => ({ ...row, matchType: 'exact', similarity: 1 }));
}

/** Local Exact/Fuzzy search. Sensitive messages use a separate, explicit opt-in FTS index. */
export function searchArchiveRecords(
  database: DatabaseSync,
  snapshotId: string,
  query: string,
  sectionKey: string | null = null,
  mode: Exclude<ArchiveSearchMode, 'semantic' | 'visual'> = 'exact',
  similarityThreshold = 0.8,
  dateFrom: string | null = null,
  dateTo: string | null = null,
  offset = 0
): ArchiveSearchResult[] {
  if (typeof query !== 'string' || query.length < 1 || query.length > MAX_QUERY_LENGTH) {
    throw new Error('Search text must be 1 to 180 characters.');
  }
  if (sectionKey !== null && sectionKey !== 'messages' && !getArchiveSection(sectionKey)) {
    throw new Error('The requested archive section is not recognized.');
  }
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > MAX_ARCHIVE_SEARCH_OFFSET) {
    throw new Error(`Search offset must be between 0 and ${MAX_ARCHIVE_SEARCH_OFFSET}.`);
  }
  const resultLimit = offset + ARCHIVE_SEARCH_PAGE_SIZE;

  if (mode !== 'exact' && mode !== 'fuzzy') {
    throw new Error('The requested search mode is not supported.');
  }
  if (!Number.isFinite(similarityThreshold) || similarityThreshold < 0.65 || similarityThreshold > 0.98) {
    throw new Error('Fuzzy similarity must be between 0.65 and 0.98.');
  }

  const dateRange = getUtcDateRangeBounds(dateFrom, dateTo);
  const sensitiveSetting = database.prepare('SELECT setting_value AS value FROM app_settings WHERE setting_key = ?').get(SENSITIVE_SECTION_SEARCH_SETTING) as { value: string } | undefined;
  let optedInSensitive: string[] = [];
  try { const parsed: unknown = JSON.parse(sensitiveSetting?.value ?? '[]'); if (Array.isArray(parsed)) optedInSensitive = parsed.filter((key): key is string => typeof key === 'string' && getArchiveSection(key)?.sensitivity === 'sensitive' && !['messages', 'friends', 'photos_and_videos'].includes(key)); } catch { optedInSensitive = []; }
  const messageSearchEnabled = (database.prepare(
    'SELECT setting_value AS value FROM app_settings WHERE setting_key = ?'
  ).get(MESSAGE_SEARCH_SETTING) as { value: string } | undefined)?.value === 'true';

  if (sectionKey === 'messages' && !messageSearchEnabled) {
    if (mode !== 'exact') {
      throw new Error('Fuzzy Search in Messages requires explicit global message-search indexing.');
    }
    // Section-scoped inspection remains available without placing message
    // text in a persistent global-search index. In this privacy mode, it is
    // an exact, on-demand scan rather than Fuzzy Search over a stored vocab.
    const messages = searchMessagesWithoutGlobalIndex(database, snapshotId, query, dateRange, resultLimit);
    if (mode === 'exact') {
      messages.push(...searchArchiveMetadata(database, snapshotId, query, 'messages', true, dateRange, resultLimit));
    }
    const scoped = new Map<number, SearchHit>();
    for (const result of messages) scoped.set(result.id, result);
    return [...scoped.values()]
      .sort((left, right) => right.similarity - left.similarity || left.relevance - right.relevance || left.sourcePath.localeCompare(right.sourcePath))
      .slice(offset, resultLimit);
  }

  const results = searchFtsTable(
    database, snapshotId, query, sectionKey, mode, similarityThreshold,
    'record_search', 'record_search_vocab', dateRange, resultLimit
  );

  if ((sectionKey === null || sectionKey === 'messages') && messageSearchEnabled) {
    const messages = searchFtsTable(
      database, snapshotId, query, 'messages', mode, similarityThreshold,
      'message_search', 'message_search_vocab', dateRange, resultLimit
    );
    results.push(...messages);
  }

  if (sectionKey === null && optedInSensitive.length) results.push(...searchSensitiveSectionsOnDemand(database, snapshotId, query, optedInSensitive, mode, similarityThreshold, dateRange, resultLimit));
  if (mode === 'exact') results.push(...searchArchiveMetadata(database, snapshotId, query, sectionKey, messageSearchEnabled, dateRange, resultLimit));

  const unique = new Map<number, SearchHit>();
  for (const result of results) {
    const previous = unique.get(result.id);
    if (!previous || result.similarity > previous.similarity) unique.set(result.id, result);
  }
  return [...unique.values()]
    .sort((left, right) =>
      right.similarity - left.similarity ||
      left.relevance - right.relevance ||
      left.sourcePath.localeCompare(right.sourcePath)
    )
    .slice(offset, resultLimit);
}
