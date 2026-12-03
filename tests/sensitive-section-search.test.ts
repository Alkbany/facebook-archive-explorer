import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { openAppDatabase } from '../src/main/database/connection';
import { getOrCreateAccount } from '../src/main/database/archive-repository';
import { searchArchiveRecords } from '../src/main/database/search-repository';
import { listFallbackArchiveRecords } from '../src/main/database/fallback-records-repository';
import { getArchiveSearchSettings, setIncludeMessagesInGlobalSearch, setSensitiveSectionInGlobalSearch } from '../src/main/database/search-settings-repository';

const migrations = [
  { version: 1, name: 'initial_schema', file: '001_initial_schema.sql' },
  { version: 2, name: 'account_names', file: '002_account_names.sql' },
  { version: 3, name: 'backfill_verified_event_times', file: '003_backfill_verified_event_times.sql' },
  { version: 4, name: 'backfill_fallback_parser_keys', file: '004_backfill_fallback_parser_keys.sql' },
  { version: 5, name: 'media_metadata_scan_state', file: '005_media_metadata_scan_state.sql' },
  { version: 6, name: 'search_preferences', file: '006_search_preferences.sql' },
  { version: 7, name: 'semantic_search', file: '007_semantic_search.sql' },
  { version: 8, name: 'ai_assistant', file: '008_ai_assistant.sql' },
  { version: 9, name: 'inventory_completeness', file: '009_inventory_completeness.sql' },
  { version: 10, name: 'visual_search', file: '010_visual_search.sql' },
  { version: 11, name: 'global_search_all_records', file: '011_global_search_all_records.sql' }
].map(({ version, name, file }) => ({
  version, name, sql: readFileSync(join(process.cwd(), 'src/main/database/migrations', file), 'utf8')
}));

describe('sensitive section search privacy', () => {
  let database: DatabaseSync | null = null;
  afterEach(() => { database?.close(); database = null; });

  function setup() {
    database = openAppDatabase(':memory:', migrations);
    const accountId = getOrCreateAccount(database, 'Sensitive search fixture');
    const now = new Date().toISOString();
    const snapshotId = 'sensitive-search-snapshot';
    database.prepare(`
      INSERT INTO archive_snapshots (id, account_id, display_name, source_kind, source_path, status, created_at, updated_at)
      VALUES (?, ?, 'Synthetic', 'directory', '/synthetic', 'completed', ?, ?)
    `).run(snapshotId, accountId, now, now);
    const sourceId = Number(database.prepare(`
      INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at)
      VALUES (?, 'profile_information/index.html', 'index.html', 'profile_information', 'html', 'completed', ?)
    `).run(snapshotId, now).lastInsertRowid);
    const recordId = Number(database.prepare(`
      INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type,
        title, body_text, normalized_text, sensitivity, search_enabled, payload_json, created_at)
      VALUES (?, ?, 0, 'profile_information', 'html_item', 'Contact email', 'private@example.test',
        NULL, 'sensitive', 0, '{}', ?)
    `).run(snapshotId, sourceId, now).lastInsertRowid);
    return { snapshotId, recordId };
  }

  it('keeps sensitive section switches off by default and validates section keys', () => {
    setup();
    expect(getArchiveSearchSettings(database!).includedSensitiveSectionsInGlobalSearch).toEqual([]);
    expect(() => setSensitiveSectionInGlobalSearch(database!, 'posts', true)).toThrow(/sensitive section/i);
    expect(() => setSensitiveSectionInGlobalSearch(database!, 'profile_information', 'true' as unknown as boolean)).toThrow(/boolean/i);
  });

  it('pins the legacy message-search preference on without removing all-record indexing', () => {
    const { snapshotId, recordId } = setup();
    const settings = setIncludeMessagesInGlobalSearch(database!, false);
    expect(settings.includeMessagesInGlobalSearch).toBe(true);
    expect(database!.prepare(
      "SELECT setting_value AS value FROM app_settings WHERE setting_key = 'include_messages_in_global_search'"
    ).get()).toMatchObject({ value: 'true' });
    expect(searchArchiveRecords(database!, snapshotId, 'contact', null, 'exact'))
      .toEqual([expect.objectContaining({ id: recordId })]);
    expect(database!.prepare(
      'SELECT COUNT(*) AS count FROM record_search WHERE CAST(record_id AS INTEGER) = ?'
    ).get(recordId)).toMatchObject({ count: 1 });
  });

  it('includes sensitive records in unified search and FTS by default', () => {
    const { snapshotId, recordId } = setup();
    expect(searchArchiveRecords(database!, snapshotId, 'contact', 'profile_information', 'exact')).toEqual([expect.objectContaining({ id: recordId })]);
    expect(listFallbackArchiveRecords(database!, snapshotId, 'profile_information', 1, 'contact')).toMatchObject({
      total: 1,
      records: [expect.objectContaining({ id: recordId, sectionKey: 'profile_information', title: 'Contact email' })]
    });
    expect(database!.prepare('SELECT COUNT(*) AS count FROM record_search WHERE CAST(record_id AS INTEGER) = ?').get(recordId)).toMatchObject({ count: 1 });
  });

  it('keeps sensitive sections searchable regardless of legacy section preferences', () => {
    const { snapshotId, recordId } = setup();
    expect(searchArchiveRecords(database!, snapshotId, 'contact', null, 'exact')).toEqual([expect.objectContaining({ id: recordId })]);
    setSensitiveSectionInGlobalSearch(database!, 'profile_information', true);
    expect(searchArchiveRecords(database!, snapshotId, 'contact', null, 'exact')).toEqual([
      expect.objectContaining({ id: recordId, sectionKey: 'profile_information' })
    ]);
    expect(getArchiveSearchSettings(database!).includedSensitiveSectionsInGlobalSearch).toEqual(['profile_information']);
    setSensitiveSectionInGlobalSearch(database!, 'profile_information', false);
    expect(searchArchiveRecords(database!, snapshotId, 'contact', null, 'exact')).toEqual([expect.objectContaining({ id: recordId })]);
  });

  it('preserves quoted-phrase semantics for sensitive records without opt-in', () => {
    const { snapshotId, recordId } = setup();
    const now = new Date().toISOString();
    const sourceId = Number(database!.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) VALUES (?, 'profile_information/extra.html', 'extra.html', 'profile_information', 'html', 'completed', ?)"
    ).run(snapshotId, now).lastInsertRowid);
    database!.prepare(
      "INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type, title, body_text, normalized_text, sensitivity, search_enabled, payload_json, created_at) VALUES (?, ?, 0, 'profile_information', 'html_item', 'Contact details', 'Contact was requested; email was sent later', NULL, 'sensitive', 0, '{}', ?)"
    ).run(snapshotId, sourceId, now);
    expect(searchArchiveRecords(database!, snapshotId, '"contact email"', null, 'exact'))
      .toEqual([expect.objectContaining({ id: recordId })]);
    expect(searchArchiveRecords(database!, snapshotId, 'contact email', null, 'exact'))
      .toHaveLength(2);
  });

  it('finds exact sensitive matches beyond the former 50,000-row candidate window', () => {
    const { snapshotId } = setup();
    const source = database!.prepare(
      "SELECT id FROM source_files WHERE snapshot_id = ? AND section_key = 'profile_information' LIMIT 1"
    ).get(snapshotId) as { id: number };
    const now = new Date().toISOString();
    const insert = database!.prepare(
      "INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type, title, body_text, normalized_text, sensitivity, search_enabled, payload_json, created_at) VALUES (?, ?, ?, 'profile_information', 'html_item', ?, 'ordinary private data', NULL, 'sensitive', 0, '{}', ?)"
    );
    database!.exec('BEGIN IMMEDIATE');
    try {
      for (let index = 1; index <= 50_000; index += 1) {
        insert.run(snapshotId, source.id, index, `Private record ${index}`, now);
      }
      database!.prepare(
        "INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type, title, body_text, normalized_text, sensitivity, search_enabled, payload_json, created_at) VALUES (?, ?, 50001, 'profile_information', 'html_item', 'Tail marker', 'needle', NULL, 'sensitive', 0, '{}', ?)"
      ).run(snapshotId, source.id, now);
      database!.exec('COMMIT');
    } catch (error) {
      database!.exec('ROLLBACK');
      throw error;
    }
    expect(searchArchiveRecords(database!, snapshotId, 'needle', null, 'exact'))
      .toEqual([expect.objectContaining({ title: 'Tail marker', body: 'needle' })]);

    expect(searchArchiveRecords(database!, snapshotId, 'needle', null, 'fuzzy', 0.8))
      .toEqual([expect.objectContaining({ title: 'Tail marker', body: 'needle' })]);
  }, 15_000);
});
