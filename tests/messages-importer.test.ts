import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppDatabase } from '../src/main/database/connection';
import { getOrCreateAccount } from '../src/main/database/archive-repository';
import { importMessagesSection } from '../src/main/import/pipeline/messages-importer';
import { normalizeSearchText } from '../src/shared/text/normalize';
import { getMessageConversation, listMessageConversations, listMessageMediaGallery } from '../src/main/database/messages-repository';

describe('Messages conversation import', () => {
  let database: DatabaseSync;
  let root: string;
  let snapshotId: string;

  beforeEach(async () => {
    const migrations = [
      {
        version: 1,
        name: 'initial_schema',
        sql: await readFile(join(process.cwd(), 'src/main/database/migrations/001_initial_schema.sql'), 'utf8')
      },
      {
        version: 2,
        name: 'unique_account_display_names',
        sql: await readFile(join(process.cwd(), 'src/main/database/migrations/002_account_names.sql'), 'utf8')
      }
    ];
    database = openAppDatabase(':memory:', migrations);
    root = await mkdtemp(join(tmpdir(), 'messages-import-test-'));
    await mkdir(join(root, 'messages/inbox/thread-1/photos'), { recursive: true });
    await mkdir(join(root, 'messages/inbox/thread-1/audio'), { recursive: true });

    const accountId = getOrCreateAccount(database, 'Synthetic messages account');
    snapshotId = 'messages-snapshot-test';
    const timestamp = new Date().toISOString();
    database.prepare(`
      INSERT INTO archive_snapshots (
        id, account_id, display_name, source_kind, source_path, status, created_at, updated_at
      ) VALUES (?, ?, ?, 'directory', ?, 'discovered', ?, ?)
    `).run(snapshotId, accountId, 'Synthetic messages export', root, timestamp, timestamp);

    const addSource = database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
      ) VALUES (?, ?, ?, 'messages', ?, 'discovered', ?)
    `);
    addSource.run(snapshotId, 'messages/inbox/thread-1/thread.html', 'thread.html', 'html', timestamp);
    addSource.run(snapshotId, 'messages/inbox/thread-1/photos/photo.jpg', 'photo.jpg', 'image', timestamp);
    addSource.run(snapshotId, 'messages/inbox/thread-1/audio/clip.mp4', 'clip.mp4', 'video', timestamp);
  });

  afterEach(async () => {
    database.close();
    await rm(root, { recursive: true, force: true });
  });

  it('imports message content and local media references without indexing sensitive text', async () => {
    const html = `<!doctype html><html><head><base href="../../../"></head><body>
      <div class="pam _3-95 _2pi0 _2lej uiBoxWhite noborder">
        <div class="_3-96 _2pio _2lek _2lel">Synthetic Sender</div>
        <div class="_3-96 _2let">
          Message Search Exclusion Needle
          <ul class="_tqp"><li>Like</li></ul>
          <img src="messages/inbox/thread-1/photos/photo.jpg">
          <audio src="messages/inbox/thread-1/audio/clip.mp4"></audio>
          <img src="https://example.invalid/external.jpg">
        </div>
        <div class="_3-94 _2lem">Raw message date</div>
      </div>
    </body></html>`;
    const htmlPath = join(root, 'messages/inbox/thread-1/thread.html');
    await writeFile(htmlPath, html, 'utf8');

    const result = await importMessagesSection(database, snapshotId, root);
    expect(result).toEqual({
      filesAttempted: 1,
      recordsImported: 1,
      unsupportedFiles: 0,
      failedFiles: 0,
      mediaReferences: 2
    });

    const record = database.prepare(`
      SELECT title, body_text, event_time_raw, event_time_utc, sensitivity, search_enabled, payload_json
      FROM records WHERE snapshot_id = ?
    `).get(snapshotId) as {
      title: string; body_text: string; event_time_raw: string; event_time_utc: string | null;
      sensitivity: string; search_enabled: number; payload_json: string;
    };
    expect(record).toMatchObject({
      title: 'Synthetic Sender',
      event_time_raw: 'Raw message date',
      event_time_utc: null,
      sensitivity: 'sensitive',
      search_enabled: 0
    });
    expect(record.body_text).toContain('Message Search Exclusion Needle');
    expect(record.body_text).not.toContain('Like');
    expect(record.payload_json).toContain('"reactions_raw":["Like"]');
    expect(record.payload_json).toContain('"conversation_type":"inbox"');

    const media = database.prepare(`
      SELECT media_kind, relative_path FROM media_assets ORDER BY relative_path
    `).all() as Array<{ media_kind: string; relative_path: string }>;
    expect(media).toEqual([
      { media_kind: 'audio', relative_path: 'messages/inbox/thread-1/audio/clip.mp4' },
      { media_kind: 'image', relative_path: 'messages/inbox/thread-1/photos/photo.jpg' }
    ]);
    const links = database.prepare('SELECT COUNT(*) AS count FROM record_media').get() as { count: number };
    expect(links.count).toBe(2);

    const conversations = listMessageConversations(database, snapshotId);
    expect(conversations).toMatchObject({ page: 1, pageSize: 50, total: 1 });
    expect(conversations.items).toHaveLength(1);
    expect(conversations.items[0]).toMatchObject({
      relativePath: 'messages/inbox/thread-1/thread.html',
      conversationType: 'inbox',
      messageCount: 1,
      participants: ['Synthetic Sender']
    });
    const gallery = listMessageMediaGallery(database, snapshotId);
    expect(gallery).toMatchObject({ page: 1, pageSize: 100, total: 2 });
    expect(gallery.items).toHaveLength(2);
    expect(gallery.items).toEqual(expect.arrayContaining([
      expect.objectContaining({ mediaKind: 'image', sender: 'Synthetic Sender', sourceFileId: conversations.items[0].sourceFileId }),
      expect.objectContaining({ mediaKind: 'audio', sender: 'Synthetic Sender', sourceFileId: conversations.items[0].sourceFileId })
    ]));

    const displayedMessages = getMessageConversation(database, snapshotId, conversations.items[0].sourceFileId);
    expect(displayedMessages.records[0]).toMatchObject({
      sender: 'Synthetic Sender',
      body: expect.stringContaining('Message Search Exclusion Needle'),
      timestampRaw: 'Raw message date',
      reactions: ['Like'],
      media: expect.arrayContaining([
        expect.objectContaining({ mediaKind: 'audio' }),
        expect.objectContaining({ mediaKind: 'image' })
      ])
    });

    const indexed = database.prepare(
      "SELECT record_id FROM record_search WHERE record_search MATCH 'exclusion'"
    ).all();
    expect(indexed).toHaveLength(0);
    await expect(readFile(htmlPath, 'utf8')).resolves.toBe(html);
  });

  it('paginates and filters the complete message attachment library beyond 300 references', () => {
    const timestamp = new Date().toISOString();
    const source = database.prepare(
      "SELECT id FROM source_files WHERE snapshot_id = ? AND relative_path = 'messages/inbox/thread-1/thread.html'"
    ).get(snapshotId) as { id: number };
    const insertRecord = database.prepare(`
      INSERT INTO records (
        snapshot_id, source_file_id, source_record_index, section_key, record_type,
        title, body_text, normalized_text, sensitivity, search_enabled, payload_json, created_at
      ) VALUES (?, ?, ?, 'messages', 'message', ?, ?, ?, 'sensitive', 0, '{}', ?)
    `);
    const insertAsset = database.prepare(`
      INSERT INTO media_assets (
        snapshot_id, source_file_id, relative_path, media_kind, created_at
      ) VALUES (?, ?, ?, ?, ?)
    `);
    const insertLink = database.prepare(
      "INSERT INTO record_media (record_id, media_asset_id, display_order, role) VALUES (?, ?, 0, 'attachment')"
    );

    database.exec('BEGIN IMMEDIATE');
    try {
      for (let index = 0; index < 305; index += 1) {
        const recordId = Number(insertRecord.run(
          snapshotId, source.id, 100 + index, 'Sender ' + index,
          'Attachment body ' + index,
          'sender ' + index + ' attachment body ' + index,
          timestamp
        ).lastInsertRowid);
        const mediaId = Number(insertAsset.run(
          snapshotId, null,
          'messages/inbox/thread-1/photos/attachment-' + String(index).padStart(3, '0') + '.jpg',
          index % 2 === 0 ? 'image' : 'video',
          timestamp
        ).lastInsertRowid);
        insertLink.run(recordId, mediaId);
      }
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }

    const first = listMessageMediaGallery(database, snapshotId, 'all', 1, '');
    const second = listMessageMediaGallery(database, snapshotId, 'all', 2, '');
    const last = listMessageMediaGallery(database, snapshotId, 'all', 4, '');
    expect(first).toMatchObject({ page: 1, pageSize: 100, total: 305 });
    expect(first.items).toHaveLength(100);
    expect(second.items).toHaveLength(100);
    expect(last).toMatchObject({ page: 4, total: 305 });
    expect(last.items).toHaveLength(5);
    expect(last.items[0].relativePath).toContain('attachment-300.jpg');
    expect(new Set([...first.items, ...second.items, ...last.items].map((item) => item.id)).size).toBe(205);

    const images = listMessageMediaGallery(database, snapshotId, 'image', 1, '');
    expect(images.total).toBe(153);
    expect(images.items.every((item) => item.mediaKind === 'image')).toBe(true);

    const matching = listMessageMediaGallery(database, snapshotId, 'all', 1, 'attachment body 304');
    expect(matching.total).toBe(1);
    expect(matching.items[0]).toMatchObject({
      sender: 'Sender 304',
      body: 'Attachment body 304',
      relativePath: expect.stringContaining('attachment-304.jpg')
    });
    expect(listMessageMediaGallery(database, snapshotId, 'all', 999, '').page).toBe(4);
    expect(() => listMessageMediaGallery(database, snapshotId, 'document' as never, 1, '')).toThrow(/filter/i);
    expect(() => listMessageMediaGallery(database, snapshotId, 'all', 0, '')).toThrow(/page/i);
  });

  it('paginates and searches the conversation directory in SQLite', () => {
    const timestamp = new Date().toISOString();
    const insertSource = database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
      ) VALUES (?, ?, 'thread.html', 'messages', 'html', 'completed', ?)
    `);
    const insertRecord = database.prepare(`
      INSERT INTO records (
        snapshot_id, source_file_id, source_record_index, section_key, record_type,
        title, body_text, sensitivity, search_enabled, payload_json, created_at
      ) VALUES (?, ?, 0, 'messages', 'message', ?, 'Synthetic body', 'sensitive', 0, '{}', ?)
    `);
    for (let index = 0; index < 55; index += 1) {
      const label = String(index).padStart(3, '0');
      const sourceId = Number(insertSource.run(
        snapshotId, `messages/inbox/conversation-${label}/thread.html`, timestamp
      ).lastInsertRowid);
      insertRecord.run(snapshotId, sourceId, `Participant ${label}`, timestamp);
    }

    const first = listMessageConversations(database, snapshotId, 1, '');
    const second = listMessageConversations(database, snapshotId, 2, '');
    expect(first).toMatchObject({ page: 1, pageSize: 50, total: 55 });
    expect(first.items).toHaveLength(50);
    expect(second).toMatchObject({ page: 2, pageSize: 50, total: 55 });
    expect(second.items).toHaveLength(5);
    expect(new Set([...first.items, ...second.items].map((item) => item.sourceFileId)).size).toBe(55);

    const byParticipant = listMessageConversations(database, snapshotId, 1, 'PARTICIPANT 017');
    expect(byParticipant).toMatchObject({ page: 1, total: 1 });
    expect(byParticipant.items[0].participants).toEqual(['Participant 017']);

    const byPath = listMessageConversations(database, snapshotId, 1, 'conversation-004');
    expect(byPath).toMatchObject({ total: 1 });
    expect(byPath.items[0].relativePath).toContain('conversation-004');

    expect(() => listMessageConversations(database, snapshotId, 0, '')).toThrow('conversation-list page');
    expect(() => listMessageConversations(database, snapshotId, 1, 'x'.repeat(101))).toThrow('conversation-list search');
  });

  it('normalizes an Arabic message date only when the same export footer gives UTC offset', async () => {
    const html = `<!doctype html><html><body>
      <div class="pam _3-95 _2pi0 _2lej uiBoxWhite noborder">
        <div class="_3-96 _2pio _2lek _2lel">Synthetic Sender</div>
        <div class="_3-96 _2let">A synthetic message.</div>
        <div class="_3-94 _2lem">١٥/٠٧/٢٠١٧ ٢:٢٥ ص</div>
      </div>
      <div class="_4t5o">Export created at 10:00 PM UTC+02</div>
    </body></html>`;
    await writeFile(join(root, 'messages/inbox/thread-1/thread.html'), html, 'utf8');

    const result = await importMessagesSection(database, snapshotId, root);
    expect(result).toMatchObject({ filesAttempted: 1, recordsImported: 1, failedFiles: 0 });

    const record = database.prepare(
      'SELECT event_time_raw, event_time_utc FROM records WHERE snapshot_id = ?'
    ).get(snapshotId) as { event_time_raw: string; event_time_utc: string | null };

    expect(record).toEqual({
      event_time_raw: '١٥/٠٧/٢٠١٧ ٢:٢٥ ص',
      event_time_utc: '2017-07-15T00:25:00.000Z'
    });
  });

  it('searches all words only inside the selected conversation and paginates without indexing messages globally', () => {
    const source = database.prepare(
      "SELECT id FROM source_files WHERE relative_path = 'messages/inbox/thread-1/thread.html'"
    ).get() as { id: number } | undefined;
    expect(source).toBeDefined();
    const sourceFileId = source!.id;
    const timestamp = new Date().toISOString();
    const insertRecord = database.prepare(`
      INSERT INTO records (
        snapshot_id, source_file_id, source_record_index, section_key, record_type,
        title, body_text, normalized_text, sensitivity, search_enabled, payload_json, created_at
      ) VALUES (?, ?, ?, 'messages', 'message', ?, ?, ?, 'sensitive', 0, '{}', ?)
    `);
    for (let index = 0; index < 55; index += 1) {
      const body = `Meeting in Alexandria archive item ${index}`;
      insertRecord.run(snapshotId, sourceFileId, index, 'Synthetic Sender', body, normalizeSearchText(body), timestamp);
    }
    const otherSource = Number(database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
      ) VALUES (?, 'messages/inbox/thread-2/thread.html', 'thread.html', 'messages', 'html', 'completed', ?)
    `).run(snapshotId, timestamp).lastInsertRowid);
    const otherBody = 'Meeting in Alexandria in a different conversation';
    insertRecord.run(snapshotId, otherSource, 0, 'Other Sender', otherBody, normalizeSearchText(otherBody), timestamp);
    const nonMatch = 'Meeting in Cairo instead';
    insertRecord.run(snapshotId, sourceFileId, 55, 'Synthetic Sender', nonMatch, normalizeSearchText(nonMatch), timestamp);
    const partialToken = 'Meetings in Alexandria instead';
    insertRecord.run(snapshotId, sourceFileId, 56, 'Synthetic Sender', partialToken, normalizeSearchText(partialToken), timestamp);

    const firstPage = getMessageConversation(database, snapshotId, sourceFileId, 1, 'MEETING Alexandria');
    const secondPage = getMessageConversation(database, snapshotId, sourceFileId, 2, 'meeting Alexandria');
    expect(firstPage.total).toBe(55);
    expect(firstPage.page).toBe(1);
    expect(firstPage.records).toHaveLength(50);
    expect(secondPage.total).toBe(55);
    expect(secondPage.page).toBe(2);
    expect(secondPage.records).toHaveLength(5);
    expect(firstPage.records.every((record) => record.body?.includes('Alexandria'))).toBe(true);
    expect(firstPage.records.every((record) => !record.body?.includes('Cairo'))).toBe(true);
    expect(database.prepare('SELECT COUNT(*) AS count FROM record_search').get()).toMatchObject({ count: 0 });
    expect(database.prepare('SELECT COUNT(*) AS count FROM temp.conversation_message_search').get()).toMatchObject({ count: 0 });
    expect(database.prepare('PRAGMA temp_store').get()).toMatchObject({ temp_store: 2 });
    expect(database.prepare(
      "SELECT COUNT(*) AS count FROM records WHERE source_file_id = ? AND sensitivity = 'sensitive' AND search_enabled = 0"
    ).get(sourceFileId)).toMatchObject({ count: 57 });
  });

  it('does not import arbitrary HTML outside conversation folders', async () => {
    database.prepare("UPDATE source_files SET status = 'completed' WHERE relative_path = 'messages/inbox/thread-1/thread.html'").run();
    const timestamp = new Date().toISOString();
    database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
      ) VALUES (?, 'messages/your_messages.html', 'your_messages.html', 'messages', 'html', 'discovered', ?)
    `).run(snapshotId, timestamp);
    const result = await importMessagesSection(database, snapshotId, root);
    expect(result.filesAttempted).toBe(0);
  });

  it('marks an unrecognized conversation layout as unsupported', async () => {
    await writeFile(
      join(root, 'messages/inbox/thread-1/thread.html'),
      '<html><body><p>Unexpected structure</p></body></html>',
      'utf8'
    );
    const result = await importMessagesSection(database, snapshotId, root);
    expect(result).toMatchObject({ filesAttempted: 1, recordsImported: 0, unsupportedFiles: 1, failedFiles: 0 });
  });
});
