-- Separate local image-caption index. It never copies or changes original media.
INSERT OR IGNORE INTO app_settings (setting_key, setting_value, updated_at)
VALUES ('visual_search_enabled', 'false', CURRENT_TIMESTAMP);

CREATE TABLE IF NOT EXISTS media_visual_index_jobs (
  media_asset_id INTEGER NOT NULL,
  snapshot_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  model_version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  safe_error_code TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (media_asset_id, model_id, model_version),
  FOREIGN KEY (media_asset_id) REFERENCES media_assets(id) ON DELETE CASCADE,
  FOREIGN KEY (snapshot_id) REFERENCES archive_snapshots(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_media_visual_jobs_snapshot_status
  ON media_visual_index_jobs(snapshot_id, status, updated_at);

CREATE TABLE IF NOT EXISTS media_visual_embeddings (
  media_asset_id INTEGER NOT NULL,
  snapshot_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  model_version TEXT NOT NULL,
  caption TEXT NOT NULL,
  dimensions INTEGER NOT NULL CHECK (dimensions > 0),
  embedding BLOB NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (media_asset_id, model_id, model_version),
  FOREIGN KEY (media_asset_id) REFERENCES media_assets(id) ON DELETE CASCADE,
  FOREIGN KEY (snapshot_id) REFERENCES archive_snapshots(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_media_visual_embeddings_snapshot_model
  ON media_visual_embeddings(snapshot_id, model_id, model_version, media_asset_id);

CREATE TRIGGER IF NOT EXISTS media_visual_asset_insert
AFTER INSERT ON media_assets
WHEN (SELECT setting_value FROM app_settings WHERE setting_key = 'visual_search_enabled') = 'true'
  AND NEW.media_kind = 'image'
  AND (
    COALESCE((SELECT section_key FROM source_files
      WHERE id = NEW.source_file_id AND snapshot_id = NEW.snapshot_id), '') <> 'messages'
    OR (SELECT setting_value FROM app_settings
      WHERE setting_key = 'include_messages_in_global_search') = 'true'
  )
BEGIN
  INSERT INTO media_visual_index_jobs (
    media_asset_id, snapshot_id, model_id, model_version, status, attempts, updated_at
  ) VALUES (
    NEW.id, NEW.snapshot_id, 'Xenova/vit-gpt2-image-captioning',
    'vit-gpt2-caption-e5-small-v1', 'pending', 0, CURRENT_TIMESTAMP
  )
  ON CONFLICT(media_asset_id, model_id, model_version) DO UPDATE SET
    snapshot_id = excluded.snapshot_id,
    status = 'pending',
    attempts = 0,
    safe_error_code = NULL,
    updated_at = excluded.updated_at;
END;

CREATE TRIGGER IF NOT EXISTS media_visual_asset_update
AFTER UPDATE OF source_file_id, relative_path, media_kind ON media_assets
BEGIN
  DELETE FROM media_visual_embeddings
  WHERE media_asset_id = OLD.id
    AND model_id = 'Xenova/vit-gpt2-image-captioning'
    AND model_version = 'vit-gpt2-caption-e5-small-v1';

  DELETE FROM media_visual_index_jobs
  WHERE media_asset_id = OLD.id
    AND model_id = 'Xenova/vit-gpt2-image-captioning'
    AND model_version = 'vit-gpt2-caption-e5-small-v1';

  INSERT INTO media_visual_index_jobs (
    media_asset_id, snapshot_id, model_id, model_version, status, attempts, updated_at
  )
  SELECT NEW.id, NEW.snapshot_id, 'Xenova/vit-gpt2-image-captioning',
    'vit-gpt2-caption-e5-small-v1', 'pending', 0, CURRENT_TIMESTAMP
  WHERE (SELECT setting_value FROM app_settings WHERE setting_key = 'visual_search_enabled') = 'true'
    AND NEW.media_kind = 'image'
    AND (
      COALESCE((SELECT section_key FROM source_files
        WHERE id = NEW.source_file_id AND snapshot_id = NEW.snapshot_id), '') <> 'messages'
      OR (SELECT setting_value FROM app_settings
        WHERE setting_key = 'include_messages_in_global_search') = 'true'
    )
    AND (
      NOT EXISTS (
        SELECT 1 FROM record_media AS links
        INNER JOIN records AS linked_records ON linked_records.id = links.record_id
        WHERE links.media_asset_id = NEW.id
          AND linked_records.section_key = 'messages'
          AND linked_records.sensitivity = 'sensitive'
      )
      OR (SELECT setting_value FROM app_settings
        WHERE setting_key = 'include_messages_in_global_search') = 'true'
    );
END;

-- A media asset may first be indexed as a photo and later linked to a sensitive message.
-- Purge that asset from the visual index as soon as the private relationship is persisted.
CREATE TRIGGER IF NOT EXISTS media_visual_sensitive_message_link_insert
AFTER INSERT ON record_media
WHEN (SELECT setting_value FROM app_settings WHERE setting_key = 'include_messages_in_global_search') <> 'true'
  AND EXISTS (
    SELECT 1 FROM records
    WHERE id = NEW.record_id AND section_key = 'messages' AND sensitivity = 'sensitive'
  )
BEGIN
  DELETE FROM media_visual_embeddings WHERE media_asset_id = NEW.media_asset_id;
  DELETE FROM media_visual_index_jobs WHERE media_asset_id = NEW.media_asset_id;
END;

CREATE TRIGGER IF NOT EXISTS media_visual_sensitive_message_link_update
AFTER UPDATE OF record_id, media_asset_id ON record_media
WHEN (SELECT setting_value FROM app_settings WHERE setting_key = 'include_messages_in_global_search') <> 'true'
  AND EXISTS (
    SELECT 1 FROM records
    WHERE id = NEW.record_id AND section_key = 'messages' AND sensitivity = 'sensitive'
  )
BEGIN
  DELETE FROM media_visual_embeddings WHERE media_asset_id = NEW.media_asset_id;
  DELETE FROM media_visual_index_jobs WHERE media_asset_id = NEW.media_asset_id;
END;
