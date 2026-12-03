import type { DatabaseSync } from 'node:sqlite';
import { normalizeSearchText } from '../../shared/text/normalize';
import type { ArchiveMediaGalleryFilter, ArchiveMediaGalleryPage } from '../../shared/archive/media';
import { MESSAGE_CONVERSATION_LIST_PAGE_SIZE, MESSAGE_CONVERSATION_PAGE_SIZE, MESSAGE_MEDIA_GALLERY_PAGE_SIZE, type MessageConversationListPage, type MessageConversationPage } from '../../shared/archive/messages';

export interface MessageConversationSummary {
  sourceFileId: number;
  relativePath: string;
  conversationType: string;
  messageCount: number;
  participants: string[];
}

export interface MessageMediaSummary {
  id: number;
  relativePath: string;
  mediaKind: string;
  role: string | null;
}

export interface MessageRecordSummary {
  id: number;
  sourceCardIndex: number;
  sender: string | null;
  body: string | null;
  timestampRaw: string | null;
  reactions: string[];
  recordType: string;
  media: MessageMediaSummary[];
}

interface ConversationRow {
  sourceFileId: number;
  relativePath: string;
  messageCount: number;
  participantsJson: string | null;
}

interface MessageRow {
  id: number;
  sourceCardIndex: number;
  sender: string | null;
  body: string | null;
  timestampRaw: string | null;
  payloadJson: string;
  recordType: string;
}

function parseReactions(payloadJson: string): string[] {
  try {
    const payload = JSON.parse(payloadJson) as { reactions_raw?: unknown };
    return Array.isArray(payload.reactions_raw)
      ? payload.reactions_raw.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function listMessageConversations(
  database: DatabaseSync,
  snapshotId: string,
  requestedPage = 1,
  searchQuery = ''
): MessageConversationListPage {
  if (!Number.isSafeInteger(requestedPage) || requestedPage < 1 || requestedPage > 1_000_000) {
    throw new Error('The requested conversation-list page is invalid.');
  }
  if (typeof searchQuery !== 'string' || searchQuery.length > 100) {
    throw new Error('The conversation-list search query is invalid.');
  }

  const query = searchQuery.trim();
  const searchClause = query
    ? `AND (
        instr(lower(source.relative_path), lower(?)) > 0
        OR EXISTS (
          SELECT 1 FROM records AS matching
          WHERE matching.source_file_id = source.id
            AND matching.snapshot_id = source.snapshot_id
            AND matching.section_key = 'messages'
            AND instr(lower(COALESCE(matching.title, '')), lower(?)) > 0
        )
      )`
    : '';
  const searchParameters = query ? [query, query] : [];

  const totalRow = database.prepare(`
    SELECT COUNT(*) AS total
    FROM source_files AS source
    WHERE source.snapshot_id = ? AND source.section_key = 'messages'
      AND EXISTS (
        SELECT 1 FROM records
        WHERE records.source_file_id = source.id
          AND records.snapshot_id = source.snapshot_id
          AND records.section_key = 'messages'
      )
      ${searchClause}
  `).get(snapshotId, ...searchParameters) as { total: number };
  const total = Number(totalRow.total);
  const maxPage = Math.max(1, Math.ceil(total / MESSAGE_CONVERSATION_LIST_PAGE_SIZE));
  const page = Math.min(requestedPage, maxPage);

  const rows = database.prepare(`
    SELECT
      source.id AS sourceFileId,
      source.relative_path AS relativePath,
      COUNT(records.id) AS messageCount,
      (
        SELECT json_group_array(name) FROM (
          SELECT DISTINCT participant.title AS name
          FROM records AS participant
          WHERE participant.source_file_id = source.id
            AND participant.snapshot_id = source.snapshot_id
            AND participant.section_key = 'messages'
            AND participant.title IS NOT NULL
          ORDER BY name COLLATE NOCASE
        )
      ) AS participantsJson
    FROM source_files AS source
    INNER JOIN records ON records.source_file_id = source.id
      AND records.snapshot_id = source.snapshot_id
      AND records.section_key = 'messages'
    WHERE source.snapshot_id = ? AND source.section_key = 'messages'
      ${searchClause}
    GROUP BY source.id, source.relative_path
    ORDER BY source.relative_path COLLATE NOCASE, source.id ASC
    LIMIT ? OFFSET ?
  `).all(
    snapshotId, ...searchParameters,
    MESSAGE_CONVERSATION_LIST_PAGE_SIZE,
    (page - 1) * MESSAGE_CONVERSATION_LIST_PAGE_SIZE
  ) as unknown as ConversationRow[];

  const items = rows.map((row) => {
    let participants: string[] = [];
    try {
      const parsed: unknown = JSON.parse(row.participantsJson ?? '[]');
      if (Array.isArray(parsed)) participants = parsed.filter((value): value is string => typeof value === 'string');
    } catch {
      participants = [];
    }
    const parts = row.relativePath.split('/');
    const conversationType = parts[0]?.toLocaleLowerCase() === 'your_facebook_activity'
      ? parts[2]
      : parts[1];
    return {
      sourceFileId: row.sourceFileId,
      relativePath: row.relativePath,
      conversationType: conversationType ?? 'unknown',
      messageCount: row.messageCount,
      participants
    };
  });

  return { items, page, pageSize: MESSAGE_CONVERSATION_LIST_PAGE_SIZE, total };
}

export function getMessageConversationSummary(
  database: DatabaseSync,
  snapshotId: string,
  sourceFileId: number
): MessageConversationSummary | null {
  const row = database.prepare(`
    SELECT source.id AS sourceFileId, source.relative_path AS relativePath,
      COUNT(records.id) AS messageCount,
      (
        SELECT json_group_array(name) FROM (
          SELECT DISTINCT participant.title AS name
          FROM records AS participant
          WHERE participant.source_file_id = source.id
            AND participant.snapshot_id = source.snapshot_id
            AND participant.section_key = 'messages'
            AND participant.title IS NOT NULL
          ORDER BY name COLLATE NOCASE
        )
      ) AS participantsJson
    FROM source_files AS source
    INNER JOIN records ON records.source_file_id = source.id
      AND records.snapshot_id = source.snapshot_id
      AND records.section_key = 'messages'
    WHERE source.id = ? AND source.snapshot_id = ? AND source.section_key = 'messages'
    GROUP BY source.id, source.relative_path
  `).get(sourceFileId, snapshotId) as ConversationRow | undefined;
  if (!row) return null;
  let participants: string[] = [];
  try {
    const parsed: unknown = JSON.parse(row.participantsJson ?? '[]');
    if (Array.isArray(parsed)) participants = parsed.filter((value): value is string => typeof value === 'string');
  } catch {
    participants = [];
  }
  const parts = row.relativePath.split('/');
  const conversationType = parts[0]?.toLocaleLowerCase() === 'your_facebook_activity'
    ? parts[2]
    : parts[1];
  return {
    sourceFileId: row.sourceFileId,
    relativePath: row.relativePath,
    conversationType: conversationType ?? 'unknown',
    messageCount: row.messageCount,
    participants
  };
}

export function getMessageConversation(
  database: DatabaseSync,
  snapshotId: string,
  sourceFileId: number,
  requestedPage = 1,
  searchQuery = '',
  anchorRecordId?: number
): MessageConversationPage {
  const source = database.prepare(`
    SELECT id FROM source_files
    WHERE id = ? AND snapshot_id = ? AND section_key = 'messages'
  `).get(sourceFileId, snapshotId) as { id: number } | undefined;
  if (!source) throw new Error('The selected conversation does not belong to this backup.');
  if (!Number.isSafeInteger(requestedPage) || requestedPage < 1) {
    throw new Error('The requested conversation page is invalid.');
  }
  if (typeof searchQuery !== 'string' || searchQuery.length > 120) {
    throw new Error('The conversation search query is invalid.');
  }
  if (anchorRecordId !== undefined && (!Number.isSafeInteger(anchorRecordId) || anchorRecordId < 1 || searchQuery.trim() !== '')) {
    throw new Error('The conversation anchor is invalid.');
  }

  const normalizedQuery = normalizeSearchText(searchQuery);
  const terms = [...new Set(normalizedQuery.match(/[\p{L}\p{N}_]+/gu) ?? [])];
  const parameters: Array<string | number> = [sourceFileId, snapshotId];
  let searchClause = '';
  let transientIndexReady = false;

  if (searchQuery.trim().length > 0) {
    if (terms.length === 0) {
      searchClause = 'AND 0 = 1';
    } else {
      // Message text stays private: this FTS5 table exists only in SQLite's
      // in-memory temp database and is emptied immediately after this query.
      database.exec('PRAGMA temp_store = MEMORY');
      database.exec(`
        CREATE VIRTUAL TABLE IF NOT EXISTS temp.conversation_message_search
        USING fts5(record_id UNINDEXED, sender, normalized_text,
          tokenize = 'unicode61 remove_diacritics 2')
      `);
      database.prepare('DELETE FROM temp.conversation_message_search').run();
      database.prepare(`
        INSERT INTO temp.conversation_message_search (record_id, sender, normalized_text)
        SELECT CAST(id AS TEXT), COALESCE(title, ''), COALESCE(normalized_text, '')
        FROM records
        WHERE source_file_id = ? AND snapshot_id = ? AND section_key = 'messages'
      `).run(sourceFileId, snapshotId);

      searchClause = `
        AND records.id IN (
          SELECT CAST(record_id AS INTEGER)
          FROM temp.conversation_message_search
          WHERE conversation_message_search MATCH ?
        )
      `;
      parameters.push(terms.map((term) => '"' + term.replace(/"/gu, '""') + '"').join(' AND '));
      transientIndexReady = true;
    }
  }

  const baseWhere = `
    records.source_file_id = ? AND records.snapshot_id = ? AND records.section_key = 'messages'
    ${searchClause}
  `;
  let total = 0;
  let page = requestedPage;
  let rows: MessageRow[] = [];

  try {
    const totalRow = database.prepare(`
      SELECT COUNT(*) AS total FROM records WHERE ${baseWhere}
    `).get(...parameters) as { total: number };
    total = Number(totalRow.total);
    const maxPage = Math.max(1, Math.ceil(total / MESSAGE_CONVERSATION_PAGE_SIZE));
    page = Math.min(requestedPage, maxPage);
    if (anchorRecordId !== undefined) {
      const anchor = database.prepare(`
        SELECT source_record_index AS sourceRecordIndex
        FROM records
        WHERE id = ? AND source_file_id = ? AND snapshot_id = ? AND section_key = 'messages'
      `).get(anchorRecordId, sourceFileId, snapshotId) as { sourceRecordIndex: number } | undefined;
      if (!anchor) throw new Error('The requested message does not belong to this conversation.');
      const preceding = database.prepare(`
        SELECT COUNT(*) AS total FROM records
        WHERE source_file_id = ? AND snapshot_id = ? AND section_key = 'messages'
          AND (source_record_index < ? OR (source_record_index = ? AND id < ?))
      `).get(sourceFileId, snapshotId, anchor.sourceRecordIndex, anchor.sourceRecordIndex, anchorRecordId) as { total: number };
      page = Math.floor(Number(preceding.total) / MESSAGE_CONVERSATION_PAGE_SIZE) + 1;
    }
    rows = database.prepare(`
      SELECT records.id AS id,
        records.source_record_index AS sourceCardIndex,
        records.title AS sender, records.body_text AS body,
        records.event_time_raw AS timestampRaw, records.payload_json AS payloadJson,
        records.record_type AS recordType
      FROM records
      WHERE ${baseWhere}
      ORDER BY records.source_record_index ASC, records.id ASC
      LIMIT ? OFFSET ?
    `).all(
      ...parameters, MESSAGE_CONVERSATION_PAGE_SIZE,
      (page - 1) * MESSAGE_CONVERSATION_PAGE_SIZE
    ) as unknown as MessageRow[];
  } finally {
    if (transientIndexReady) {
      database.prepare('DELETE FROM temp.conversation_message_search').run();
    }
  }

  const mediaByRecord = new Map<number, MessageMediaSummary[]>();
  if (rows.length > 0) {
    const placeholders = rows.map(() => '?').join(', ');
    const mediaRows = database.prepare(`
      SELECT links.record_id AS recordId, assets.id AS id,
        assets.relative_path AS relativePath, assets.media_kind AS mediaKind,
        links.role AS role
      FROM record_media AS links
      INNER JOIN media_assets AS assets ON assets.id = links.media_asset_id
      WHERE links.record_id IN (${placeholders})
      ORDER BY links.record_id ASC, links.display_order ASC
    `).all(...rows.map((row) => row.id)) as unknown as Array<
      MessageMediaSummary & { recordId: number }
    >;
    for (const media of mediaRows) {
      const current = mediaByRecord.get(media.recordId) ?? [];
      current.push({ id: media.id, relativePath: media.relativePath, mediaKind: media.mediaKind, role: media.role });
      mediaByRecord.set(media.recordId, current);
    }
  }

  return {
    records: rows.map((row) => ({
      id: row.id,
      sourceCardIndex: row.sourceCardIndex,
      sender: row.sender,
      body: row.body,
      timestampRaw: row.timestampRaw,
      reactions: parseReactions(row.payloadJson),
      recordType: row.recordType,
      media: mediaByRecord.get(row.id) ?? []
    })),
    page,
    pageSize: MESSAGE_CONVERSATION_PAGE_SIZE,
    total
  };
}

export function listMessageMediaGallery(
  database: DatabaseSync,
  snapshotId: string,
  filter: import('../../shared/archive/messages').MessageMediaGalleryFilter = 'all',
  requestedPage = 1,
  searchQuery = ''
): import('../../shared/archive/messages').MessageMediaGalleryPage {
  const allowedFilters = ['all', 'image', 'sticker', 'video', 'audio'];
  if (!allowedFilters.includes(filter)) throw new Error('Invalid message attachment media filter.');
  if (!Number.isSafeInteger(requestedPage) || requestedPage < 1 || requestedPage > 50_000) {
    throw new Error('Message attachment page must be between 1 and 50,000.');
  }
  if (typeof searchQuery !== 'string' || searchQuery.length > 180) {
    throw new Error('Message attachment search must be 180 characters or fewer.');
  }
  const query = normalizeSearchText(searchQuery.trim());
  const pageSize = MESSAGE_MEDIA_GALLERY_PAGE_SIZE;
  const filterSql = `
    AND (? = 'all' OR assets.media_kind = ?)
    AND (? = '' OR
      instr(lower(assets.relative_path), lower(?)) > 0 OR
      instr(COALESCE(records.normalized_text, ''), ?) > 0 OR
      instr(lower(COALESCE(records.title, '')), lower(?)) > 0 OR
      instr(lower(COALESCE(records.body_text, '')), lower(?)) > 0)
  `;
  const values = [filter, filter, query, query, query, query, query];
  const totalRow = database.prepare(`
    SELECT COUNT(*) AS total
    FROM media_assets AS assets
    INNER JOIN record_media AS links ON links.media_asset_id = assets.id
    INNER JOIN records ON records.id = links.record_id
      AND records.snapshot_id = assets.snapshot_id
    INNER JOIN source_files AS source ON source.id = records.source_file_id
      AND source.snapshot_id = records.snapshot_id
    WHERE assets.snapshot_id = ? AND records.section_key = 'messages'
    ${filterSql}
  `).get(snapshotId, ...values) as { total: number };
  const total = Number(totalRow.total);
  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, maxPage);
  const items = database.prepare(`
    SELECT assets.id AS id, assets.relative_path AS relativePath,
      assets.media_kind AS mediaKind, links.role AS role,
      source.id AS sourceFileId, source.relative_path AS conversationPath,
      records.title AS sender, records.event_time_raw AS timestampRaw,
      records.body_text AS body
    FROM media_assets AS assets
    INNER JOIN record_media AS links ON links.media_asset_id = assets.id
    INNER JOIN records ON records.id = links.record_id
      AND records.snapshot_id = assets.snapshot_id
    INNER JOIN source_files AS source ON source.id = records.source_file_id
      AND source.snapshot_id = records.snapshot_id
    WHERE assets.snapshot_id = ? AND records.section_key = 'messages'
    ${filterSql}
    ORDER BY source.relative_path COLLATE NOCASE,
      records.source_record_index ASC, links.display_order ASC, records.id ASC
    LIMIT ? OFFSET ?
  `).all(snapshotId, ...values, pageSize, (page - 1) * pageSize) as unknown as
    import('../../shared/archive/messages').MessageMediaGalleryPage['items'];
  return { items, page, pageSize, total };
}
 
/**
 * Lists one page of distinct discovered media files. Multiple records may
 * reference the same asset; the gallery shows that file once and selects its
 * first stable association for context. Filtering and pagination run in SQLite
 * so large backups do not require loading the entire media inventory in React.
 */
export function listArchiveMediaGallery(
  database: DatabaseSync,
  snapshotId: string,
  filter: ArchiveMediaGalleryFilter = 'all',
  requestedPage = 1,
  searchQuery = '',
  requestedPageSize = 100
): ArchiveMediaGalleryPage {
  const pageSize = [50, 100, 250].includes(requestedPageSize) ? requestedPageSize : 100;
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(1_000_000, requestedPage)) : 1;
  const query = searchQuery.trim().slice(0, 180);
  const totalRow = database.prepare(`
    SELECT COUNT(*) AS total
    FROM media_assets
    WHERE snapshot_id = ? AND (? = 'all' OR media_kind = ?)
      AND (? = '' OR instr(lower(relative_path), lower(?)) > 0)
  `).get(snapshotId, filter, filter, query, query) as { total: number };
  const total = Number(totalRow.total);
  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, maxPage);

  const items = database.prepare(`
    WITH primary_links AS (
      SELECT media_asset_id, record_id, role,
        ROW_NUMBER() OVER (
          PARTITION BY media_asset_id
          ORDER BY display_order ASC, record_id ASC
        ) AS link_rank
      FROM record_media
    )
    SELECT assets.id AS id, records.id AS recordId,
      assets.relative_path AS relativePath, assets.media_kind AS mediaKind,
      links.role AS role, media_source.id AS sourceFileId,
      COALESCE(media_source.relative_path, assets.relative_path) AS sourcePath,
      COALESCE(records.section_key, media_source.section_key, 'other') AS sectionKey,
      records.record_type AS recordType, records.source_record_index AS sourceCardIndex,
      records.title AS title, records.body_text AS body,
      records.event_time_raw AS timestampRaw,
      assets.width AS width, assets.height AS height, assets.duration_ms AS durationMs
    FROM media_assets AS assets
    LEFT JOIN source_files AS media_source ON media_source.id = assets.source_file_id
      AND media_source.snapshot_id = assets.snapshot_id
    LEFT JOIN primary_links AS links ON links.media_asset_id = assets.id AND links.link_rank = 1
    LEFT JOIN records ON records.id = links.record_id AND records.snapshot_id = assets.snapshot_id
    WHERE assets.snapshot_id = ? AND (? = 'all' OR assets.media_kind = ?)
      AND (? = '' OR instr(lower(assets.relative_path), lower(?)) > 0)
    ORDER BY sourcePath COLLATE NOCASE, assets.relative_path COLLATE NOCASE, assets.id ASC
    LIMIT ? OFFSET ?
  `).all(snapshotId, filter, filter, query, query, pageSize, (safePage - 1) * pageSize);

  return {
    items: items as unknown as ArchiveMediaGalleryPage['items'],
    page: safePage,
    pageSize,
    total
  };
}
