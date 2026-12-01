import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppDatabase } from '../src/main/database/connection';
import { getOrCreateAccount } from '../src/main/database/archive-repository';
import { importHtmlFallbackFilesSection } from '../src/main/import/pipeline/html-fallback-importer';

describe('generic HTML fallback importer', () => {
  let database: DatabaseSync;
  let root: string;
  let snapshotId: string;

  beforeEach(async () => {
    const migrations = [
      { version: 1, name: 'initial_schema', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/001_initial_schema.sql'), 'utf8') },
      { version: 2, name: 'unique_account_display_names', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/002_account_names.sql'), 'utf8') }
    ];
    database = openAppDatabase(':memory:', migrations);
    root = await mkdtemp(join(tmpdir(), 'html-fallback-test-'));
    for (const folder of ['groups', 'security_and_login_information', 'future_section', 'posts', 'profile_information']) {
      await mkdir(join(root, folder), { recursive: true });
    }
    const accountId = getOrCreateAccount(database, 'Synthetic HTML account');
    snapshotId = 'html-fallback-snapshot';
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO archive_snapshots (id, account_id, display_name, source_kind, source_path, status, created_at, updated_at)
      VALUES (?, ?, 'Synthetic export', 'directory', ?, 'discovered', ?, ?)
    `).run(snapshotId, accountId, root, now, now);
  });

  afterEach(async () => {
    database.close();
    await rm(root, { recursive: true, force: true });
  });

  it('imports visible text from unreviewed HTML sections without indexing sensitive content', async () => {
    const samples = [
      {
        path: 'groups/groups.html',
        section: 'groups',
        html: '<html><head><title>Groups</title><script>secret script text</script></head><body><article><h2>Chess Club</h2><p>Weekly chess games</p><span hidden>Hidden overlay text</span><div style="display:none">Hidden style text</div><time datetime="Raw Facebook date"></time></article><article><h2>Book Club</h2><p>Monthly reading meetings</p></article></body></html>'
      },
      {
        path: 'security_and_login_information/login.html',
        section: 'security_and_login_information',
        html: '<html><body><article><h2>Login history</h2><p>Private session entry</p></article></body></html>'
      },
      {
        path: 'future_section/export.html',
        section: 'future_section',
        html: '<html><body><article><h1>Unknown export</h1><p>Future section text</p></article></body></html>'
      }
    ];
    const now = new Date().toISOString();
    for (const sample of samples) {
      await writeFile(join(root, sample.path), sample.html, 'utf8');
      database.prepare(`
        INSERT INTO source_files (
          snapshot_id, relative_path, file_name, section_key, detected_format,
          file_size_bytes, status, discovered_at
        ) VALUES (?, ?, ?, ?, 'html', ?, 'discovered', ?)
      `).run(snapshotId, sample.path, sample.path.split('/').pop() ?? sample.path, sample.section,
        Buffer.byteLength(sample.html), now);
    }

    const result = await importHtmlFallbackFilesSection(database, snapshotId, root);
    expect(result).toEqual({
      filesAttempted: 3,
      recordsImported: 4,
      unsupportedFiles: 0,
      failedFiles: 0
    });

    const records = database.prepare(`
      SELECT section_key AS sectionKey, record_type AS recordType, title, body_text AS body,
        event_time_raw AS dateRaw, sensitivity, search_enabled AS searchEnabled
      FROM records WHERE snapshot_id = ? ORDER BY section_key, source_record_index
    `).all(snapshotId) as Array<{
      sectionKey: string; recordType: string; title: string; body: string;
      dateRaw: string | null; sensitivity: string; searchEnabled: number;
    }>;

    const groups = records.filter((record) => record.sectionKey === 'groups');
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({
      recordType: 'html_item',
      title: 'Chess Club',
      body: 'Chess Club\nWeekly chess games',
      dateRaw: 'Raw Facebook date',
      sensitivity: 'personal',
      searchEnabled: 1
    });
    expect(groups[0].body).not.toContain('secret script text');

    const sensitive = records.find((record) => record.sectionKey === 'security_and_login_information');
    expect(sensitive).toMatchObject({ sensitivity: 'sensitive', searchEnabled: 0 });
    const unknown = records.find((record) => record.sectionKey === 'future_section');
    expect(unknown).toMatchObject({ sensitivity: 'sensitive', searchEnabled: 0 });

    const statuses = database.prepare(`
      SELECT relative_path AS path, status, parser_key AS parserKey
      FROM source_files WHERE snapshot_id = ? ORDER BY relative_path
    `).all(snapshotId) as Array<{ path: string; status: string; parserKey: string }>;
    expect(statuses.every((row) => row.status === 'completed' && row.parserKey === 'html_fallback')).toBe(true);
  });

  it('imports Profile Information table rows as separate sensitive label/value records', async () => {
    const path = 'profile_information/profile.html';
    const html = '<html><body><h1>Profile information</h1><table><tbody>' +
      '<tr><th>Full name</th><td>Synthetic Person</td></tr>' +
      '<tr><th>Contact details</th><td>private@example.invalid</td></tr>' +
      '<tr><th>Education</th><td>Example University</td></tr>' +
      '</tbody></table></body></html>';
    await writeFile(join(root, path), html, 'utf8');
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format,
        file_size_bytes, status, discovered_at
      ) VALUES (?, ?, 'profile.html', 'profile_information', 'html', ?, 'discovered', ?)
    `).run(snapshotId, path, Buffer.byteLength(html), now);

    const result = await importHtmlFallbackFilesSection(database, snapshotId, root);
    expect(result).toMatchObject({ filesAttempted: 1, recordsImported: 3, failedFiles: 0 });

    const records = database.prepare(`
      SELECT title, body_text AS body, sensitivity, search_enabled AS searchEnabled, payload_json AS payload
      FROM records WHERE snapshot_id = ? AND section_key = 'profile_information'
      ORDER BY source_record_index
    `).all(snapshotId) as Array<{ title: string; body: string; sensitivity: string; searchEnabled: number; payload: string }>;

    expect(records.map((record) => ({ title: record.title, body: record.body }))).toEqual([
      { title: 'Full name', body: 'Full name\nSynthetic Person' },
      { title: 'Contact details', body: 'Contact details\nprivate@example.invalid' },
      { title: 'Education', body: 'Education\nExample University' }
    ]);
    expect(records.every((record) => record.sensitivity === 'sensitive' && record.searchEnabled === 0)).toBe(true);
    expect(JSON.parse(records[0].payload)).toMatchObject({
      element: 'tr',
      fields: { label: 'Full name', value: 'Synthetic Person' }
    });

    const source = database.prepare('SELECT parser_key AS parserKey FROM source_files WHERE snapshot_id = ? AND relative_path = ?')
      .get(snapshotId, path) as { parserKey: string };
    expect(source.parserKey).toBe('profile_information_html');
  });

  it('imports Security & Login table rows separately and keeps them out of global search', async () => {
    const path = 'security_and_login_information/security.html';
    const html = '<html><body><table><tbody>' +
      '<tr><td>Login activity</td><td>Example session</td></tr>' +
      '<tr><td>Recognized devices</td><td>Example device</td></tr>' +
      '</tbody></table><table><tbody>' +
      '<tr><td>Security setting</td><td>Enabled</td></tr>' +
      '</tbody></table></body></html>';
    await writeFile(join(root, path), html, 'utf8');
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format,
        file_size_bytes, status, discovered_at
      ) VALUES (?, ?, 'security.html', 'security_and_login_information', 'html', ?, 'discovered', ?)
    `).run(snapshotId, path, Buffer.byteLength(html), now);

    const result = await importHtmlFallbackFilesSection(database, snapshotId, root);
    expect(result).toMatchObject({ filesAttempted: 1, recordsImported: 3, failedFiles: 0 });
    const records = database.prepare(`
      SELECT title, body_text AS body, sensitivity, search_enabled AS searchEnabled, payload_json AS payload
      FROM records WHERE snapshot_id = ? AND section_key = 'security_and_login_information'
      ORDER BY source_record_index
    `).all(snapshotId) as Array<{ title: string; body: string; sensitivity: string; searchEnabled: number; payload: string }>;

    expect(records.map(({ title, body }) => ({ title, body }))).toEqual([
      { title: 'Login activity', body: 'Login activity\\nExample session' },
      { title: 'Recognized devices', body: 'Recognized devices\\nExample device' },
      { title: 'Security setting', body: 'Security setting\\nEnabled' }
    ]);
    expect(records.every((record) => record.sensitivity === 'sensitive' && record.searchEnabled === 0)).toBe(true);
    expect(JSON.parse(records[0].payload)).toMatchObject({
      element: 'tr',
      fields: { label: 'Login activity', value: 'Example session' }
    });
    const source = database.prepare('SELECT parser_key AS parserKey FROM source_files WHERE snapshot_id = ? AND relative_path = ?')
      .get(snapshotId, path) as { parserKey: string };
    expect(source.parserKey).toBe('security_login_information_html');
  });

  it('promotes previously imported generic Security & Login table records', async () => {
    const path = 'security_and_login_information/previously_imported.html';
    const html = '<html><body><table><tr><td>Session</td><td>Example session</td></tr></table></body></html>';
    await writeFile(join(root, path), html, 'utf8');
    const now = new Date().toISOString();
    const sourceId = Number(database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format,
        file_size_bytes, status, parser_key, record_count, discovered_at, processed_at
      ) VALUES (?, ?, 'previously_imported.html', 'security_and_login_information', 'html', ?, 'completed', 'html_fallback', 1, ?, ?)
    `).run(snapshotId, path, Buffer.byteLength(html), now, now).lastInsertRowid);
    database.prepare(`
      INSERT INTO records (
        snapshot_id, source_file_id, source_record_index, section_key, record_type,
        title, body_text, sensitivity, search_enabled, payload_json, created_at
      ) VALUES (?, ?, 0, 'security_and_login_information', 'html_item', 'Old fallback', 'Flattened record', 'sensitive', 0, '{}', ?)
    `).run(snapshotId, sourceId, now);

    const result = await importHtmlFallbackFilesSection(database, snapshotId, root);
    expect(result).toMatchObject({ filesAttempted: 1, recordsImported: 1, failedFiles: 0 });
    const records = database.prepare(`
      SELECT title, body_text AS body FROM records
      WHERE snapshot_id = ? AND source_file_id = ?
    `).all(snapshotId, sourceId) as Array<{ title: string; body: string }>;
    expect(records).toEqual([{ title: 'Session', body: 'Session\\nExample session' }]);
    const source = database.prepare('SELECT parser_key AS parserKey FROM source_files WHERE id = ?')
      .get(sourceId) as { parserKey: string };
    expect(source.parserKey).toBe('html_fallback_security_login_information_html');
  });

  it('promotes previously imported generic Profile Information records to the reviewed table parser', async () => {
    const path = 'profile_information/previously_imported.html';
    const html = '<html><body><table><tr><th>City</th><td>Alexandria</td></tr></table></body></html>';
    await writeFile(join(root, path), html, 'utf8');
    const now = new Date().toISOString();
    const sourceId = Number(database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format,
        file_size_bytes, status, parser_key, record_count, discovered_at, processed_at
      ) VALUES (?, ?, 'previously_imported.html', 'profile_information', 'html', ?, 'completed', 'html_fallback', 1, ?, ?)
    `).run(snapshotId, path, Buffer.byteLength(html), now, now).lastInsertRowid);
    database.prepare(`
      INSERT INTO records (
        snapshot_id, source_file_id, source_record_index, section_key, record_type,
        title, body_text, sensitivity, search_enabled, payload_json, created_at
      ) VALUES (?, ?, 0, 'profile_information', 'html_item', 'Old fallback', 'Flattened old record', 'sensitive', 0, '{}', ?)
    `).run(snapshotId, sourceId, now);

    const result = await importHtmlFallbackFilesSection(database, snapshotId, root);
    expect(result).toMatchObject({ filesAttempted: 1, recordsImported: 1, failedFiles: 0 });
    const records = database.prepare(`
      SELECT title, body_text AS body FROM records
      WHERE snapshot_id = ? AND source_file_id = ?
    `).all(snapshotId, sourceId) as Array<{ title: string; body: string }>;
    expect(records).toEqual([{ title: 'City', body: 'City\nAlexandria' }]);
    const source = database.prepare('SELECT parser_key AS parserKey FROM source_files WHERE id = ?').get(sourceId) as { parserKey: string };
    expect(source.parserKey).toBe('html_fallback_profile_information_html');
  });

  it('does not take over HTML sections before their reviewed importer runs', async () => {
    const path = 'posts/your_posts.html';
    await writeFile(join(root, path), '<html><body><p>Reviewed section</p></body></html>', 'utf8');
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
      ) VALUES (?, ?, 'your_posts.html', 'posts', 'html', 'discovered', ?)
    `).run(snapshotId, path, now);

    const result = await importHtmlFallbackFilesSection(database, snapshotId, root);
    expect(result.filesAttempted).toBe(0);
    expect(database.prepare('SELECT COUNT(*) AS count FROM records WHERE snapshot_id = ?').get(snapshotId))
      .toMatchObject({ count: 0 });
  });

  it('preserves text when a reviewed section parser rejects the HTML layout', async () => {
    const path = 'posts/unrecognized_layout.html';
    const html = '<html><body><article><h2>Older post layout</h2><p>Text from an unsupported card</p></article></body></html>';
    await writeFile(join(root, path), html, 'utf8');
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format,
        file_size_bytes, status, discovered_at
      ) VALUES (?, ?, 'unrecognized_layout.html', 'posts', 'html', ?, 'unsupported', ?)
    `).run(snapshotId, path, Buffer.byteLength(html), now);

    const result = await importHtmlFallbackFilesSection(database, snapshotId, root);
    expect(result.filesAttempted).toBe(1);
    expect(result.recordsImported).toBe(1);
    expect(database.prepare('SELECT body_text AS body, search_enabled AS searchEnabled FROM records WHERE snapshot_id = ? AND section_key = \'posts\'')
      .get(snapshotId)).toMatchObject({
        body: 'Older post layout\nText from an unsupported card',
        searchEnabled: 1
      });
  });
});
