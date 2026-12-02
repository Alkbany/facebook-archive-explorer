import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { openAppDatabase } from '../src/main/database/connection';
import { getOrCreateAccount } from '../src/main/database/archive-repository';
import { searchArchiveRecords } from '../src/main/database/search-repository';
import { listFallbackArchiveRecords } from '../src/main/database/fallback-records-repository';
import { getArchiveSearchSettings, setSensitiveSectionInGlobalSearch } from '../src/main/database/search-settings-repository';

const migrations = [
  { version: 1, name: 'initial_schema', file: '001_initial_schema.sql' },
  { version: 2, name: 'account_names', file: '002_account_names.sql' },
  { version: 6, name: 'search_preferences', file: '006_search_preferences.sql' },
  { version: 7, name: 'semantic_search', file: '007_semantic_search.sql' }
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

  it('keeps sensitive records searchable inside Other Data without adding them to unified search or FTS', () => {
    const { snapshotId, recordId } = setup();
    expect(searchArchiveRecords(database!, snapshotId, 'contact', 'profile_information', 'exact')).toEqual([]);
    expect(listFallbackArchiveRecords(database!, snapshotId, 'profile_information', 1, 'contact')).toMatchObject({
      total: 1,
      records: [expect.objectContaining({ id: recordId, sectionKey: 'profile_information', title: 'Contact email' })]
    });
    expect(database!.prepare('SELECT COUNT(*) AS count FROM record_search WHERE CAST(record_id AS INTEGER) = ?').get(recordId)).toMatchObject({ count: 0 });
  });

  it('includes opted-in sensitive sections in global exact/fuzzy search on demand', () => {
    const { snapshotId, recordId } = setup();
    expect(searchArchiveRecords(database!, snapshotId, 'contact', null, 'exact')).toEqual([]);
    setSensitiveSectionInGlobalSearch(database!, 'profile_information', true);
    expect(searchArchiveRecords(database!, snapshotId, 'contact', null, 'exact')).toEqual([
      expect.objectContaining({ id: recordId, sectionKey: 'profile_information' })
    ]);
    expect(getArchiveSearchSettings(database!).includedSensitiveSectionsInGlobalSearch).toEqual(['profile_information']);
    setSensitiveSectionInGlobalSearch(database!, 'profile_information', false);
    expect(searchArchiveRecords(database!, snapshotId, 'contact', null, 'exact')).toEqual([]);
  });

  it('preserves quoted-phrase semantics for opted-in sensitive records', () => {
    const { snapshotId, recordId } = setup();
    const now = new Date().toISOString();
    const sourceId = Number(database!.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) VALUES (?, 'profile_information/extra.html', 'extra.html', 'profile_information', 'html', 'completed', ?)"
    ).run(snapshotId, now).lastInsertRowid);
    database!.prepare(
      "INSERT INTO records (snapshot_id, source_file_id, source_record_index, section_key, record_type, title, body_text, normalized_text, sensitivity, search_enabled, payload_json, created_at) VALUES (?, ?, 0, 'profile_information', 'html_item', 'Contact details', 'Contact was requested; email was sent later', NULL, 'sensitive', 0, '{}', ?)"
    ).run(snapshotId, sourceId, now);
    setSensitiveSectionInGlobalSearch(database!, 'profile_information', true);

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
    setSensitiveSectionInGlobalSearch(database!, 'profile_information', true);
    expect(searchArchiveRecords(database!, snapshotId, 'needle', null, 'exact'))
      .toEqual([expect.objectContaining({ title: 'Tail marker', body: 'needle' })]);

    // Sensitive Fuzzy Search intentionally scans only the first 50,000 rows
    // in stable source order; it must not imply a complete scan of this section.
    expect(searchArchiveRecords(database!, snapshotId, 'needle', null, 'fuzzy', 0.8))
      .toEqual([]);
  }, 15_000);
});
