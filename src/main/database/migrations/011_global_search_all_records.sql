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
