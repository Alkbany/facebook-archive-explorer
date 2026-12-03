import type { DatabaseSync } from 'node:sqlite';
import type { ArchiveSearchSettings } from '../../shared/archive/search';
import { ARCHIVE_SECTIONS } from '../../shared/archive/section-registry';

const MESSAGE_SEARCH_SETTING = 'include_messages_in_global_search';
const SENSITIVE_GLOBAL_SEARCH_SECTIONS = new Set(
  ARCHIVE_SECTIONS.filter((section) =>
    section.sensitivity === 'sensitive' && section.evidence === 'sampled' &&
    !['messages', 'friends', 'photos_and_videos'].includes(section.key)
  ).map((section) => section.key)
);
function parseSensitiveSectionSetting(value: string | undefined): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? [...new Set(parsed.filter((key): key is string => typeof key === 'string' && SENSITIVE_GLOBAL_SEARCH_SECTIONS.has(key)))].sort()
      : [];
  } catch { return []; }
}
export function setSensitiveSectionInGlobalSearch(database: DatabaseSync, sectionKey: string, enabled: boolean): ArchiveSearchSettings {
  if (typeof sectionKey !== 'string' || !SENSITIVE_GLOBAL_SEARCH_SECTIONS.has(sectionKey)) {
    throw new Error('The requested sensitive section cannot be enabled for global search.');
  }
  if (typeof enabled !== 'boolean') throw new TypeError('The sensitive-section search setting must be a boolean.');
  const current = new Set(getArchiveSearchSettings(database).includedSensitiveSectionsInGlobalSearch);
  if (enabled) current.add(sectionKey); else current.delete(sectionKey);
  database.prepare(`
    INSERT INTO app_settings (setting_key, setting_value, updated_at)
    VALUES ('included_sensitive_sections_in_global_search', ?, ?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = excluded.updated_at
  `).run(JSON.stringify([...current].sort()), new Date().toISOString());
  return getArchiveSearchSettings(database);
}

export function getArchiveSearchSettings(database: DatabaseSync): ArchiveSearchSettings {
  const row = database.prepare(
    'SELECT setting_value AS value FROM app_settings WHERE setting_key = ?'
  ).get(MESSAGE_SEARCH_SETTING) as { value: string } | undefined;

  const semantic = database.prepare(
    'SELECT setting_value AS value FROM app_settings WHERE setting_key = ?'
  ).get('semantic_search_enabled') as { value: string } | undefined;
  const sensitive = database.prepare('SELECT setting_value AS value FROM app_settings WHERE setting_key = ?').get('included_sensitive_sections_in_global_search') as { value: string } | undefined;
  const assistant = database.prepare(
    'SELECT setting_value AS value FROM app_settings WHERE setting_key = ?'
  ).get('ai_assistant_enabled') as { value: string } | undefined;
  const visual = database.prepare(
    'SELECT setting_value AS value FROM app_settings WHERE setting_key = ?'
  ).get('visual_search_enabled') as { value: string } | undefined;
  return {
    includeMessagesInGlobalSearch: true,
    includedSensitiveSectionsInGlobalSearch: parseSensitiveSectionSetting(sensitive?.value),
    semanticSearchEnabled: semantic?.value === 'true',
    visualSearchEnabled: visual?.value === 'true',
    aiAssistantEnabled: assistant?.value === 'true'
  };
}

/**
 * Legacy compatibility only. All imported records are now included in local global search.
 * The preference is pinned to true so older renderer builds cannot disable indexing.
 */
export function setIncludeMessagesInGlobalSearch(
  database: DatabaseSync,
  enabled: boolean
): ArchiveSearchSettings {
  if (typeof enabled !== 'boolean') throw new TypeError('The message-search setting must be a boolean.');
  database.prepare(`
    INSERT INTO app_settings (setting_key, setting_value, updated_at)
    VALUES (?, 'true', ?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value = 'true', updated_at = excluded.updated_at
  `).run(MESSAGE_SEARCH_SETTING, new Date().toISOString());
  return getArchiveSearchSettings(database);
}

const SEMANTIC_MODEL_ID = 'Xenova/multilingual-e5-small';
const SEMANTIC_MODEL_VERSION = 'multilingual-e5-small-v1';

export function setSemanticSearchEnabled(
  database: DatabaseSync,
  enabled: boolean
): ArchiveSearchSettings {
  if (typeof enabled !== 'boolean') {
    throw new TypeError('The Semantic Search setting must be a boolean.');
  }

  database.exec('BEGIN IMMEDIATE');
  try {
    database.prepare(`
      INSERT INTO app_settings (setting_key, setting_value, updated_at)
      VALUES ('semantic_search_enabled', ?, ?)
      ON CONFLICT(setting_key) DO UPDATE SET
        setting_value = excluded.setting_value,
        updated_at = excluded.updated_at
    `).run(enabled ? 'true' : 'false', new Date().toISOString());

    if (enabled) {
      database.prepare(`
        INSERT INTO semantic_index_jobs (
          record_id, snapshot_id, model_id, model_version, status, attempts, updated_at
        )
        SELECT id, snapshot_id, ?, ?, 'pending', 0, CURRENT_TIMESTAMP
        FROM records
        WHERE NOT EXISTS (SELECT 1 FROM semantic_embeddings
            WHERE semantic_embeddings.record_id = records.id
              AND semantic_embeddings.model_id = ? AND semantic_embeddings.model_version = ?)
        ON CONFLICT(record_id, model_id, model_version) DO UPDATE SET
          snapshot_id = excluded.snapshot_id,
          status = 'pending',
          attempts = 0,
          safe_error_code = NULL,
          updated_at = excluded.updated_at
      `).run(SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION, SEMANTIC_MODEL_ID, SEMANTIC_MODEL_VERSION);


    }

    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }

  return getArchiveSearchSettings(database);
}

const VISUAL_CAPTION_MODEL_ID = 'Xenova/vit-gpt2-image-captioning';
const VISUAL_CAPTION_MODEL_VERSION = 'vit-gpt2-caption-e5-small-v1';

/** Enables the independent local visual index and queues image assets from existing snapshots. */
export function setVisualSearchEnabled(database: DatabaseSync, enabled: boolean): ArchiveSearchSettings {
  if (typeof enabled !== 'boolean') throw new TypeError('The Visual Search setting must be a boolean.');

  database.exec('BEGIN IMMEDIATE');
  try {
    database.prepare(`
      INSERT INTO app_settings (setting_key, setting_value, updated_at)
      VALUES ('visual_search_enabled', ?, ?)
      ON CONFLICT(setting_key) DO UPDATE SET
        setting_value = excluded.setting_value,
        updated_at = excluded.updated_at
    `).run(enabled ? 'true' : 'false', new Date().toISOString());

    if (enabled) {
      database.exec(`
        INSERT INTO media_visual_index_jobs (
          media_asset_id, snapshot_id, model_id, model_version, status, attempts, updated_at
        )
        SELECT assets.id, assets.snapshot_id, '${VISUAL_CAPTION_MODEL_ID}',
          '${VISUAL_CAPTION_MODEL_VERSION}', 'pending', 0, CURRENT_TIMESTAMP
        FROM media_assets AS assets
        LEFT JOIN source_files AS media_source ON media_source.id = assets.source_file_id
          AND media_source.snapshot_id = assets.snapshot_id
        WHERE assets.media_kind = 'image'

          AND NOT EXISTS (
            SELECT 1 FROM media_visual_embeddings AS indexed
            WHERE indexed.media_asset_id = assets.id
              AND indexed.model_id = '${VISUAL_CAPTION_MODEL_ID}'
              AND indexed.model_version = '${VISUAL_CAPTION_MODEL_VERSION}'
          )
        ON CONFLICT(media_asset_id, model_id, model_version) DO UPDATE SET
          snapshot_id = excluded.snapshot_id,
          status = 'pending',
          attempts = 0,
          safe_error_code = NULL,
          updated_at = excluded.updated_at
      `);
    }

    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }

  return getArchiveSearchSettings(database);
}


export function setAiAssistantEnabled(
  database: DatabaseSync,
  enabled: boolean
): ArchiveSearchSettings {
  if (typeof enabled !== 'boolean') {
    throw new TypeError('The AI Assistant setting must be a boolean.');
  }

  database.prepare(`
    INSERT INTO app_settings (setting_key, setting_value, updated_at)
    VALUES ('ai_assistant_enabled', ?, ?)
    ON CONFLICT(setting_key) DO UPDATE SET
      setting_value = excluded.setting_value,
      updated_at = excluded.updated_at
  `).run(enabled ? 'true' : 'false', new Date().toISOString());

  return getArchiveSearchSettings(database);
}
