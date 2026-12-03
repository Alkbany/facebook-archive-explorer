-- Global search inclusion policy: every imported record is searchable regardless of sensitivity.
-- Sensitivity remains classification metadata; it no longer controls local search eligibility.
DROP TRIGGER IF EXISTS records_search_insert;
DROP TRIGGER IF EXISTS records_search_update;

CREATE TRIGGER records_search_insert
AFTER INSERT ON records
BEGIN
  INSERT INTO record_search (record_id, title, body_text, normalized_text)
  VALUES (NEW.id, COALESCE(NEW.title, ''), COALESCE(NEW.body_text, ''), COALESCE(NEW.normalized_text, ''));
END;

CREATE TRIGGER records_search_update
AFTER UPDATE OF title, body_text, normalized_text, search_enabled, sensitivity, section_key ON records
BEGIN
  DELETE FROM record_search WHERE record_id = OLD.id;
  INSERT INTO record_search (record_id, title, body_text, normalized_text)
  VALUES (NEW.id, COALESCE(NEW.title, ''), COALESCE(NEW.body_text, ''), COALESCE(NEW.normalized_text, ''));
END;

-- Backfill existing archives, including messages and records previously classified sensitive.
DELETE FROM record_search;
INSERT INTO record_search (record_id, title, body_text, normalized_text)
SELECT id, COALESCE(title, ''), COALESCE(body_text, ''), COALESCE(normalized_text, '')
FROM records;

-- Keep the legacy message index synchronized for older clients/migrations, but global
-- search no longer depends on a separate message-search preference.
DROP TRIGGER IF EXISTS records_message_search_insert;
DROP TRIGGER IF EXISTS records_message_search_update;

CREATE TRIGGER records_message_search_insert
AFTER INSERT ON records
WHEN NEW.section_key = 'messages'
BEGIN
  INSERT INTO message_search (record_id, title, body_text, normalized_text)
  VALUES (NEW.id, COALESCE(NEW.title, ''), COALESCE(NEW.body_text, ''), COALESCE(NEW.normalized_text, ''));
END;

CREATE TRIGGER records_message_search_update
AFTER UPDATE OF title, body_text, normalized_text, sensitivity, section_key ON records
WHEN OLD.section_key = 'messages' OR NEW.section_key = 'messages'
BEGIN
  DELETE FROM message_search WHERE record_id = OLD.id;
  INSERT INTO message_search (record_id, title, body_text, normalized_text)
  SELECT NEW.id, COALESCE(NEW.title, ''), COALESCE(NEW.body_text, ''), COALESCE(NEW.normalized_text, '')
  WHERE NEW.section_key = 'messages';
END;

DELETE FROM message_search;
INSERT INTO message_search (record_id, title, body_text, normalized_text)
SELECT CAST(id AS TEXT), COALESCE(title, ''), COALESCE(body_text, ''), COALESCE(normalized_text, '')
FROM records WHERE section_key = 'messages';

-- Semantic indexing follows the same all-record inclusion rule.
DROP TRIGGER IF EXISTS records_semantic_insert;
DROP TRIGGER IF EXISTS records_semantic_update;

CREATE TRIGGER records_semantic_insert
AFTER INSERT ON records
WHEN (SELECT setting_value FROM app_settings WHERE setting_key = 'semantic_search_enabled') = 'true'
BEGIN
  INSERT INTO semantic_index_jobs (
    record_id, snapshot_id, model_id, model_version, status, attempts, updated_at
  ) VALUES (
    NEW.id, NEW.snapshot_id, 'Xenova/multilingual-e5-small', 'multilingual-e5-small-v1',
    'pending', 0, CURRENT_TIMESTAMP
  )
  ON CONFLICT(record_id, model_id, model_version) DO UPDATE SET
    snapshot_id = excluded.snapshot_id, status = 'pending', attempts = 0,
    safe_error_code = NULL, updated_at = excluded.updated_at;
END;

CREATE TRIGGER records_semantic_update
AFTER UPDATE OF title, body_text, normalized_text, search_enabled, sensitivity, section_key ON records
BEGIN
  DELETE FROM semantic_embeddings WHERE record_id = OLD.id
    AND model_id = 'Xenova/multilingual-e5-small' AND model_version = 'multilingual-e5-small-v1';
  DELETE FROM semantic_index_jobs WHERE record_id = OLD.id
    AND model_id = 'Xenova/multilingual-e5-small' AND model_version = 'multilingual-e5-small-v1';
  INSERT INTO semantic_index_jobs (
    record_id, snapshot_id, model_id, model_version, status, attempts, updated_at
  )
  SELECT NEW.id, NEW.snapshot_id, 'Xenova/multilingual-e5-small', 'multilingual-e5-small-v1',
    'pending', 0, CURRENT_TIMESTAMP
  WHERE (SELECT setting_value FROM app_settings WHERE setting_key = 'semantic_search_enabled') = 'true'
  ON CONFLICT(record_id, model_id, model_version) DO UPDATE SET
    snapshot_id = excluded.snapshot_id, status = 'pending', attempts = 0,
    safe_error_code = NULL, updated_at = excluded.updated_at;
END;

INSERT INTO semantic_index_jobs (
  record_id, snapshot_id, model_id, model_version, status, attempts, updated_at
)
SELECT id, snapshot_id, 'Xenova/multilingual-e5-small', 'multilingual-e5-small-v1',
  'pending', 0, CURRENT_TIMESTAMP
FROM records
WHERE (SELECT setting_value FROM app_settings WHERE setting_key = 'semantic_search_enabled') = 'true'
ON CONFLICT(record_id, model_id, model_version) DO UPDATE SET
  status = 'pending', attempts = 0, safe_error_code = NULL, updated_at = excluded.updated_at;

-- Visual AI indexes every still image, including media linked from conversations.
DROP TRIGGER IF EXISTS media_visual_asset_insert;
DROP TRIGGER IF EXISTS media_visual_asset_update;
DROP TRIGGER IF EXISTS media_visual_sensitive_message_link_insert;
DROP TRIGGER IF EXISTS media_visual_sensitive_message_link_update;

CREATE TRIGGER media_visual_asset_insert
AFTER INSERT ON media_assets
WHEN (SELECT setting_value FROM app_settings WHERE setting_key = 'visual_search_enabled') = 'true'
  AND NEW.media_kind = 'image'
BEGIN
  INSERT INTO media_visual_index_jobs (
    media_asset_id, snapshot_id, model_id, model_version, status, attempts, updated_at
  ) VALUES (
    NEW.id, NEW.snapshot_id, 'Xenova/vit-gpt2-image-captioning',
    'vit-gpt2-caption-e5-small-v1', 'pending', 0, CURRENT_TIMESTAMP
  )
  ON CONFLICT(media_asset_id, model_id, model_version) DO UPDATE SET
    snapshot_id = excluded.snapshot_id, status = 'pending', attempts = 0,
    safe_error_code = NULL, updated_at = excluded.updated_at;
END;

CREATE TRIGGER media_visual_asset_update
AFTER UPDATE OF source_file_id, relative_path, media_kind ON media_assets
BEGIN
  DELETE FROM media_visual_embeddings WHERE media_asset_id = OLD.id
    AND model_id = 'Xenova/vit-gpt2-image-captioning' AND model_version = 'vit-gpt2-caption-e5-small-v1';
  DELETE FROM media_visual_index_jobs WHERE media_asset_id = OLD.id
    AND model_id = 'Xenova/vit-gpt2-image-captioning' AND model_version = 'vit-gpt2-caption-e5-small-v1';
  INSERT INTO media_visual_index_jobs (
    media_asset_id, snapshot_id, model_id, model_version, status, attempts, updated_at
  )
  SELECT NEW.id, NEW.snapshot_id, 'Xenova/vit-gpt2-image-captioning',
    'vit-gpt2-caption-e5-small-v1', 'pending', 0, CURRENT_TIMESTAMP
  WHERE (SELECT setting_value FROM app_settings WHERE setting_key = 'visual_search_enabled') = 'true'
    AND NEW.media_kind = 'image';
END;

INSERT INTO media_visual_index_jobs (
  media_asset_id, snapshot_id, model_id, model_version, status, attempts, updated_at
)
SELECT id, snapshot_id, 'Xenova/vit-gpt2-image-captioning', 'vit-gpt2-caption-e5-small-v1',
  'pending', 0, CURRENT_TIMESTAMP
FROM media_assets
WHERE media_kind = 'image'
  AND (SELECT setting_value FROM app_settings WHERE setting_key = 'visual_search_enabled') = 'true'
ON CONFLICT(media_asset_id, model_id, model_version) DO UPDATE SET
  status = 'pending', attempts = 0, safe_error_code = NULL, updated_at = excluded.updated_at;
