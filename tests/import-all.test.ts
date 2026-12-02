import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppDatabase } from '../src/main/database/connection';
import { getOrCreateAccount } from '../src/main/database/archive-repository';
import { importAllSupportedData, importPhotosAndVideosSection, recoverAllInterruptedImports } from '../src/main/import/pipeline/import-all';
import { searchArchiveRecords } from '../src/main/database/search-repository';
import { listFallbackRecordSections } from '../src/main/database/fallback-records-repository';
import { listSavedItems } from '../src/main/database/saved-items-repository';
import type { ImportProgressEvent } from '../src/shared/archive/inspection';

describe('Import all supported data', () => {
  let database: DatabaseSync;
  let root: string;
  let snapshotId: string;

  beforeEach(async () => {
    const migrations = [
      { version: 1, name: 'initial_schema', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/001_initial_schema.sql'), 'utf8') },
      { version: 2, name: 'unique_account_display_names', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/002_account_names.sql'), 'utf8') },
      { version: 6, name: 'search_preferences', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/006_search_preferences.sql'), 'utf8') },
      { version: 9, name: 'inventory_completeness', sql: await readFile(join(process.cwd(), 'src/main/database/migrations/009_inventory_completeness.sql'), 'utf8') }
    ];
    database = openAppDatabase(':memory:', migrations);
    root = await mkdtemp(join(tmpdir(), 'import-all-test-'));
    const folders = [
      'friends',
      'messages/inbox/thread-1',
      'posts',
      'comments',
      'likes_and_reactions',
      'photos_and_videos'
    ];
    for (const folder of folders) await mkdir(join(root, folder), { recursive: true });
    const accountId = getOrCreateAccount(database, 'Synthetic import-all account');
    snapshotId = 'import-all-snapshot';
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO archive_snapshots (id, account_id, display_name, source_kind, source_path, status, created_at, updated_at)
      VALUES (?, ?, 'Synthetic export', 'directory', ?, 'discovered', ?, ?)
    `).run(snapshotId, accountId, root, now, now);

    const files = [
      ['friends/friends.html', 'friends.html', 'friends'],
      ['messages/inbox/thread-1/thread.html', 'thread.html', 'messages'],
      ['posts/your_posts.html', 'your_posts.html', 'posts'],
      ['comments/comments.html', 'comments.html', 'comments'],
      ['likes_and_reactions/likes.html', 'likes.html', 'likes_and_reactions'],
      ['photos_and_videos/your_photos.html', 'your_photos.html', 'photos_and_videos']
    ] as const;
    for (const [path, name, section] of files) {
      await writeFile(join(root, path), '<html><body><p>Unrecognized synthetic structure</p></body></html>', 'utf8');
      database.prepare(`
        INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at)
        VALUES (?, ?, ?, ?, 'html', 'discovered', ?)
      `).run(snapshotId, path, name, section, now);
    }
  });

  afterEach(async () => {
    database.close();
    await rm(root, { recursive: true, force: true });
  });

  it('imports Following and Followers relationship lists through Import All', async () => {
    const relationshipDirectory = join(root, 'connections', 'followers_and_following');
    await mkdir(relationshipDirectory, { recursive: true });
    const relationshipFiles = [
      {
        name: 'followers_1.json',
        values: [
          { name: 'Synthetic Follower One', timestamp: 1572878551 },
          { name: 'Synthetic Follower Two', timestamp: 1572878561 }
        ]
      },
      {
        name: 'following.json',
        values: [{ name: 'Synthetic Followed Account', timestamp: 1600000000 }]
      }
    ];
    const now = new Date().toISOString();
    for (const file of relationshipFiles) {
      const relativePath = 'connections/followers_and_following/' + file.name;
      await writeFile(join(root, relativePath), JSON.stringify(file.values), 'utf8');
      database.prepare(
        "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
        "VALUES (?, ?, ?, 'following_and_followers', 'json', 'discovered', ?)"
      ).run(snapshotId, relativePath, file.name, now);
    }

    const htmlRelativePath = 'connections/followers_and_following/followers.html';
    const htmlPath = join(root, htmlRelativePath);
    await writeFile(htmlPath, `<div class="pam _3-95">
      <div class="_3-96 _2pio">Synthetic HTML Follower</div>
      <div class="_3-94 _2lem">Raw HTML relationship date</div>
    </div>`, 'utf8');
    database.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
      "VALUES (?, ?, 'followers.html', 'following_and_followers', 'html', 'discovered', ?)"
    ).run(snapshotId, htmlRelativePath, now);

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.sections.followingFollowers).toMatchObject({
      filesAttempted: 3,
      recordsImported: 4,
      unsupportedFiles: 0,
      failedFiles: 0
    });

    const rows = database.prepare(
      "SELECT title, event_time_raw AS dateRaw, event_time_utc AS dateUtc, section_key AS sectionKey " +
      "FROM records WHERE snapshot_id = ? AND section_key = 'following_and_followers' ORDER BY title"
    ).all(snapshotId) as Array<{ title: string; dateRaw: string | null; dateUtc: string | null; sectionKey: string }>;
    expect(rows).toEqual(expect.arrayContaining([
      expect.objectContaining({
        title: 'Synthetic Followed Account',
        dateRaw: '1600000000',
        dateUtc: '2020-09-13T12:26:40.000Z',
        sectionKey: 'following_and_followers'
      }),
      expect.objectContaining({
        title: 'Synthetic Follower One',
        dateRaw: '1572878551',
        dateUtc: '2019-11-04T14:42:31.000Z',
        sectionKey: 'following_and_followers'
      }),
      expect.objectContaining({
        title: 'Synthetic Follower Two',
        dateRaw: '1572878561',
        dateUtc: '2019-11-04T14:42:41.000Z',
        sectionKey: 'following_and_followers'
      })
    ]));

    expect(rows).toEqual(expect.arrayContaining([
      expect.objectContaining({
        title: 'Synthetic HTML Follower',
        dateRaw: 'Raw HTML relationship date',
        sectionKey: 'following_and_followers'
      })
    ]));
    const searchResults = searchArchiveRecords(database, snapshotId, 'Synthetic Follower One', 'following_and_followers', 'exact');
    expect(searchResults).toEqual([expect.objectContaining({ title: 'Synthetic Follower One' })]);
    const sourceStates = database.prepare(
      "SELECT status, parser_key FROM source_files WHERE snapshot_id = ? AND section_key = 'following_and_followers'"
    ).all(snapshotId) as Array<{ status: string; parser_key: string | null }>;
    expect(sourceStates.every((row) => row.status === 'completed' && ['following_followers_json', 'following_followers_html'].includes(row.parser_key ?? ''))).toBe(true);
  });

  it('imports sampled Other Activity HTML cards through Import All', async () => {
    const activityDirectory = join(root, 'other_activity');
    await mkdir(activityDirectory, { recursive: true });
    const relativePath = 'other_activity/your_activity.html';
    await writeFile(join(root, relativePath), `<html><body>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic saved activity entry</div>
        <div class="_3-94 _2lem">Raw activity date</div>
        <div class="_3b0c"><div class="_3b0d">Synthetic activity detail for search</div></div>
      </div>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic liked activity entry</div>
        <div class="_3-94 _2lem">Second raw activity date</div>
      </div>
    </body></html>`, 'utf8');
    const now = new Date().toISOString();
    database.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
      "VALUES (?, ?, 'your_activity.html', 'other_activity', 'html', 'discovered', ?)"
    ).run(snapshotId, relativePath, now);

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.sections.otherActivity).toMatchObject({
      filesAttempted: 1,
      recordsImported: 2,
      unsupportedFiles: 0,
      failedFiles: 0
    });

    const rows = database.prepare(
      "SELECT title, body_text AS body, event_time_raw AS dateRaw, record_type AS recordType " +
      "FROM records WHERE snapshot_id = ? AND section_key = 'other_activity' ORDER BY source_record_index"
    ).all(snapshotId) as Array<{ title: string; body: string | null; dateRaw: string | null; recordType: string }>;
    expect(rows).toEqual([
      expect.objectContaining({
        title: 'Synthetic saved activity entry',
        body: 'Synthetic activity detail for search',
        dateRaw: 'Raw activity date',
        recordType: 'html_item'
      }),
      expect.objectContaining({
        title: 'Synthetic liked activity entry',
        dateRaw: 'Second raw activity date',
        recordType: 'html_item'
      })
    ]);
    const searchResults = searchArchiveRecords(database, snapshotId, 'Synthetic activity detail', 'other_activity', 'exact');
    expect(searchResults).toEqual([expect.objectContaining({ title: 'Synthetic saved activity entry' })]);
    const source = database.prepare(
      "SELECT status, parser_key, record_count FROM source_files WHERE snapshot_id = ? AND section_key = 'other_activity'"
    ).get(snapshotId) as { status: string; parser_key: string | null; record_count: number };
    expect(source).toEqual({ status: 'completed', parser_key: 'other_activity_html', record_count: 2 });
  });

  it('imports Calls and Messages HTML cards without global search indexing', async () => {
    const callDirectory = join(root, 'calls_and_messages');
    await mkdir(callDirectory, { recursive: true });
    const relativePath = 'calls_and_messages/call_history.html';
    await writeFile(join(root, relativePath), `<html><body>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic Caller One</div>
        <div class="_3-94 _2lem">Raw call date one</div>
        <div class="_2let"><div class="_3-8o"><div>Audio call · 12 minutes</div></div></div>
      </div>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic Caller Two</div>
        <div class="_3-94 _2lem">Raw call date two</div>
        <div class="_2let"><div class="_3-8o"><div>Missed video call</div></div></div>
      </div>
    </body></html>`, 'utf8');
    const now = new Date().toISOString();
    database.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
      "VALUES (?, ?, 'call_history.html', 'calls_and_messages', 'html', 'discovered', ?)"
    ).run(snapshotId, relativePath, now);

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.sections.callsAndMessages).toMatchObject({
      filesAttempted: 1,
      recordsImported: 2,
      unsupportedFiles: 0,
      failedFiles: 0
    });

    const rows = database.prepare(
      "SELECT title, body_text AS body, event_time_raw AS dateRaw, sensitivity, search_enabled AS searchEnabled, normalized_text AS normalizedText " +
      "FROM records WHERE snapshot_id = ? AND section_key = 'calls_and_messages' ORDER BY source_record_index"
    ).all(snapshotId) as Array<{ title: string; body: string | null; dateRaw: string | null; sensitivity: string; searchEnabled: number; normalizedText: string | null }>;
    expect(rows).toEqual([
      expect.objectContaining({
        title: 'Synthetic Caller One',
        body: 'Audio call · 12 minutes',
        dateRaw: 'Raw call date one',
        sensitivity: 'sensitive',
        searchEnabled: 0,
        normalizedText: null
      }),
      expect.objectContaining({
        title: 'Synthetic Caller Two',
        body: 'Missed video call',
        dateRaw: 'Raw call date two',
        sensitivity: 'sensitive',
        searchEnabled: 0,
        normalizedText: null
      })
    ]);
    expect(searchArchiveRecords(database, snapshotId, 'Synthetic Caller One', 'calls_and_messages', 'exact')).toEqual([]);
  });

  it('imports sampled Pages HTML cards through Import All', async () => {
    const pagesDirectory = join(root, 'pages');
    await mkdir(pagesDirectory, { recursive: true });
    const relativePath = 'pages/your_pages.html';
    await writeFile(join(root, relativePath), `<html><body>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic Page Name</div>
        <div class="_3-94 _2lem">Raw page activity date</div>
        <div class="_3-96 _2let">Synthetic page activity detail</div>
      </div>
    </body></html>`, 'utf8');
    const now = new Date().toISOString();
    database.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
      "VALUES (?, ?, 'your_pages.html', 'pages', 'html', 'discovered', ?)"
    ).run(snapshotId, relativePath, now);

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.sections.pages).toMatchObject({
      filesAttempted: 1,
      recordsImported: 1,
      unsupportedFiles: 0,
      failedFiles: 0
    });
    const row = database.prepare(
      "SELECT title, body_text AS body, event_time_raw AS dateRaw, sensitivity, search_enabled AS searchEnabled " +
      "FROM records WHERE snapshot_id = ? AND section_key = 'pages'"
    ).get(snapshotId) as { title: string; body: string | null; dateRaw: string | null; sensitivity: string; searchEnabled: number };
    expect(row).toEqual({
      title: 'Synthetic Page Name',
      body: 'Synthetic page activity detail',
      dateRaw: 'Raw page activity date',
      sensitivity: 'personal',
      searchEnabled: 1
    });
    expect(searchArchiveRecords(database, snapshotId, 'Synthetic Page Name', 'pages', 'exact'))
      .toEqual([expect.objectContaining({ title: 'Synthetic Page Name' })]);
  });

  it('imports the three reviewed TNG Groups JSON collections through Import All', async () => {
    const groupDirectory = join(root, 'your_facebook_activity', 'groups');
    await mkdir(groupDirectory, { recursive: true });
    const groupFiles = [
      {
        name: 'group_posts_and_comments.json',
        value: {
          group_posts_v2: [{
            timestamp: 12598200000,
            title: 'Jean-Luc Picard posted in Starfleet Academy Alumni.',
            data: [{ post: 'Class of 2327 reunion.' }],
            attachments: [{ data: [{ external_context: { url: 'https://private.example/menu' } }] }]
          }, {
            timestamp: 1259820000,
            title: 'Jean-Luc Picard posted a dated group entry.',
            data: [{ post: 'This entry has a verified Unix-seconds timestamp.' }]
          }]
        }
      },
      {
        name: 'your_comments_in_groups.json',
        value: {
          group_comments_v2: [{
            timestamp: 12598250000,
            title: "Jean-Luc Picard commented on Wesley Crusher's post in Starfleet Academy Alumni.",
            data: [{ comment: { timestamp: 12598250000, comment: 'Proud of you, Ensign.', author: 'Jean-Luc Picard', group: 'Starfleet Academy Alumni' } }]
          }]
        }
      },
      {
        name: 'your_group_membership_activity.json',
        value: {
          groups_joined_v2: [{
            timestamp: 12590000000,
            title: 'Jean-Luc Picard became a member of Starfleet Academy Alumni.',
            data: [{ name: 'Starfleet Academy Alumni' }]
          }]
        }
      }
    ];
    const now = new Date().toISOString();
    for (const file of groupFiles) {
      const relativePath = 'your_facebook_activity/groups/' + file.name;
      await writeFile(join(groupDirectory, file.name), JSON.stringify(file.value), 'utf8');
      database.prepare(
        "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
        "VALUES (?, ?, ?, 'groups', 'json', 'discovered', ?)"
      ).run(snapshotId, relativePath, file.name, now);
    }

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.sections.groups).toMatchObject({
      filesAttempted: 3,
      recordsImported: 4,
      unsupportedFiles: 0,
      failedFiles: 0
    });
    const rows = database.prepare(
      "SELECT title, body_text AS body, event_time_raw AS dateRaw, event_time_utc AS dateUtc, record_type AS recordType " +
      "FROM records WHERE snapshot_id = ? AND section_key = 'groups' ORDER BY source_file_id"
    ).all(snapshotId) as Array<{ title: string; body: string | null; dateRaw: string; dateUtc: string | null; recordType: string }>;
    expect(rows).toEqual(expect.arrayContaining([
      expect.objectContaining({
        title: 'Jean-Luc Picard posted in Starfleet Academy Alumni.',
        body: 'Class of 2327 reunion.',
        dateRaw: '12598200000',
        dateUtc: null,
        recordType: 'json_item'
      }),
      expect.objectContaining({
        title: 'Jean-Luc Picard posted a dated group entry.',
        body: 'This entry has a verified Unix-seconds timestamp.',
        dateRaw: '1259820000',
        dateUtc: '2009-12-03T06:00:00.000Z',
        recordType: 'json_item'
      }),
      expect.objectContaining({
        title: "Jean-Luc Picard commented on Wesley Crusher's post in Starfleet Academy Alumni.",
        body: 'Proud of you, Ensign.\nStarfleet Academy Alumni',
        recordType: 'json_item'
      }),
      expect.objectContaining({
        title: 'Jean-Luc Picard became a member of Starfleet Academy Alumni.',
        body: 'Starfleet Academy Alumni',
        recordType: 'json_item'
      })
    ]));
    const dateFilteredGroups = searchArchiveRecords(
      database, snapshotId, 'verified Unix-seconds', 'groups', 'exact', 0.8,
      '2009-12-03', '2009-12-03'
    );
    expect(dateFilteredGroups).toEqual([
      expect.objectContaining({
        title: 'Jean-Luc Picard posted a dated group entry.',
        dateRaw: '1259820000'
      })
    ]);
    const indexedUrl = database.prepare(
      "SELECT record_id FROM record_search WHERE record_search MATCH 'privateexample'"
    ).all();
    expect(indexedUrl).toHaveLength(0);
    const sourceStates = database.prepare(
      "SELECT status FROM source_files WHERE snapshot_id = ? AND section_key = 'groups'"
    ).all() as Array<{ status: string }>;
    expect(sourceStates.every((row) => row.status === 'completed')).toBe(true);
  });

  it('sends unfamiliar Groups JSON shapes to the generic JSON fallback', async () => {
    const groupDirectory = join(root, 'your_facebook_activity', 'groups');
    await mkdir(groupDirectory, { recursive: true });
    const relativePath = 'your_facebook_activity/groups/group_posts_and_comments.json';
    await writeFile(join(root, relativePath), JSON.stringify({
      unknown_group_collection: [{ title: 'Preserved unfamiliar group record' }]
    }), 'utf8');
    const now = new Date().toISOString();
    database.prepare(
      "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at) " +
      "VALUES (?, ?, 'group_posts_and_comments.json', 'groups', 'json', 'discovered', ?)"
    ).run(snapshotId, relativePath, now);

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.sections.groups.unsupportedFiles).toBe(1);
    expect(result.sections.json.recordsImported).toBe(1);
    expect(database.prepare(
      "SELECT status, parser_key AS parserKey FROM source_files WHERE snapshot_id = ? AND relative_path = ?"
    ).get(snapshotId, relativePath)).toMatchObject({ status: 'completed', parserKey: 'groups_tng_json_json_fallback' });
    expect(database.prepare(
      "SELECT title FROM records WHERE snapshot_id = ? AND section_key = 'groups'"
    ).get(snapshotId)).toMatchObject({ title: 'Preserved unfamiliar group record' });
  });

  it('runs reviewed Events, Marketplace, and Saved Items JSON importers together in Import All', async () => {
    const fixtures = [
      {
        section: 'events',
        relativePath: 'your_facebook_activity/events/your_event_responses.json',
        fileName: 'your_event_responses.json',
        value: {
          event_responses_v2: {
            events_joined: [{
              name: 'Synthetic Import-All Meetup',
              start_timestamp: 1_800_000_000,
              description: 'Synthetic event imported in the combined pipeline'
            }]
          }
        }
      },
      {
        section: 'marketplace',
        relativePath: 'your_facebook_activity/facebook_marketplace/items_sold.json',
        fileName: 'items_sold.json',
        value: {
          items_selling_v2: [{
            title: 'Synthetic Import-All Listing',
            price: '$12',
            description: 'Synthetic listing imported in the combined pipeline',
            created_timestamp: 1_791_220_991
          }]
        }
      },
      {
        section: 'saved_items_and_collections',
        relativePath: 'your_facebook_activity/saved_items_and_collections/your_saved_items.json',
        fileName: 'your_saved_items.json',
        value: {
          saves_v2: [{
            timestamp: 1_760_227_200,
            title: 'Synthetic Import-All Saved Item',
            attachments: []
          }]
        }
      }
    ] as const;

    const now = new Date().toISOString();
    for (const fixture of fixtures) {
      const absolutePath = join(root, fixture.relativePath);
      await mkdir(join(absolutePath, '..'), { recursive: true });
      await writeFile(absolutePath, JSON.stringify(fixture.value), 'utf8');
      database.prepare(`
        INSERT INTO source_files (
          snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
        ) VALUES (?, ?, ?, ?, 'json', 'discovered', ?)
      `).run(snapshotId, fixture.relativePath, fixture.fileName, fixture.section, now);
    }

    const savedItemsHtmlRelativePath = 'your_facebook_activity/saved_items_and_collections/saved_items.html';
    const savedItemsHtml = `<html><body>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic Import-All HTML Saved Item</div>
        <div class="_3-94 _2lem">Raw HTML saved-item date</div>
        <div class="_3-96 _2let">Visible HTML saved-item details</div>
        <a href="https://example.invalid/saved-item">External source label</a>
      </div>
    </body></html>`;
    await mkdir(join(root, 'your_facebook_activity/saved_items_and_collections'), { recursive: true });
    await writeFile(join(root, savedItemsHtmlRelativePath), savedItemsHtml, 'utf8');
    database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
      ) VALUES (?, ?, 'saved_items.html', 'saved_items_and_collections', 'html', 'discovered', ?)
    `).run(snapshotId, savedItemsHtmlRelativePath, now);

    const result = await importAllSupportedData(database, snapshotId, root);

    expect(result.sections.events).toMatchObject({
      filesAttempted: 1, recordsImported: 1, unsupportedFiles: 0, failedFiles: 0
    });
    expect(result.sections.marketplace).toMatchObject({
      filesAttempted: 1, recordsImported: 1, unsupportedFiles: 0, failedFiles: 0
    });
    expect(result.sections.savedItems).toMatchObject({
      filesAttempted: 2, recordsImported: 2, unsupportedFiles: 0, failedFiles: 0
    });

    const imported = database.prepare(`
      SELECT section_key AS sectionKey, title, record_type AS recordType
      FROM records
      WHERE snapshot_id = ?
        AND section_key IN ('events', 'marketplace', 'saved_items_and_collections')
      ORDER BY section_key
    `).all(snapshotId) as Array<{ sectionKey: string; title: string; recordType: string }>;

    expect(imported).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sectionKey: 'events',
        title: 'Synthetic Import-All Meetup',
        recordType: 'event'
      }),
      expect.objectContaining({
        sectionKey: 'marketplace',
        title: 'Synthetic Import-All Listing',
        recordType: 'listing'
      }),
      expect.objectContaining({
        sectionKey: 'saved_items_and_collections',
        title: 'Synthetic Import-All Saved Item',
        recordType: 'saved_item'
      }),
      expect.objectContaining({
        sectionKey: 'saved_items_and_collections',
        title: 'Synthetic Import-All HTML Saved Item',
        recordType: 'saved_item'
      })
    ]));
    expect(imported).toHaveLength(4);

    expect(listSavedItems(database, snapshotId)).toEqual(expect.arrayContaining([
      expect.objectContaining({
        title: 'Synthetic Import-All HTML Saved Item',
        description: 'Visible HTML saved-item details',
        savedDateRaw: 'Raw HTML saved-item date',
        savedDateUtc: null,
        contexts: [],
        sourcePath: savedItemsHtmlRelativePath,
        sourceCardIndex: 0
      })
    ]));
    expect(searchArchiveRecords(database, snapshotId, 'Visible HTML saved-item details', 'saved_items_and_collections', 'exact'))
      .toEqual([expect.objectContaining({ title: 'Synthetic Import-All HTML Saved Item' })]);
    const htmlSavedItemPayload = database.prepare(
      "SELECT payload_json AS payload FROM records WHERE snapshot_id = ? AND source_file_id = (SELECT id FROM source_files WHERE snapshot_id = ? AND relative_path = ?) AND record_type = 'saved_item'"
    ).get(snapshotId, snapshotId, savedItemsHtmlRelativePath) as { payload: string };
    expect(htmlSavedItemPayload.payload).not.toContain('example.invalid');

    const states = database.prepare(`
      SELECT section_key AS sectionKey, status, parser_key AS parserKey
      FROM source_files
      WHERE snapshot_id = ?
        AND section_key IN ('events', 'marketplace', 'saved_items_and_collections')
      ORDER BY section_key
    `).all(snapshotId) as Array<{ sectionKey: string; status: string; parserKey: string | null }>;
    expect(states.every((row) => row.status === 'completed' && row.parserKey !== null)).toBe(true);
  });

  it('imports sampled About You, Profile Information, Ads, Apps, Marketplace, Groups, and Search History HTML with section-specific privacy rules', async () => {
    const fixtures = [
      {
        section: 'about_you', name: 'about.html',
        html: `<table class="uiGrid _51mz"><tbody>
          <tr><td>Synthetic private label</td><td>Synthetic private value</td></tr>
          <tr><td>Another private label</td><td>Another private value</td></tr>
        </tbody></table>`
      },
      {
        section: 'profile_information', name: 'profile.html',
        html: `<div class="pam uiBoxWhite"><table class="_4nkx"><tbody>
          <tr><th>Synthetic profile label</th><td>Synthetic profile value</td></tr>
          <tr><th>Another profile label</th><td>Another profile value</td></tr>
        </tbody></table></div>`
      },
      {
        section: 'ads', name: 'ads.html',
        html: `<div class="pam _3-95">
          <div class="_2lek">Synthetic ad preference</div>
          <div class="_3-94 _2lem">Raw ad date</div><div>Ad detail</div>
        </div>`
      },
      {
        section: 'apps_and_websites', name: 'apps.html',
        html: `<div class="pam _3-95">
          <div class="_3-96 _2pio">Synthetic connected app</div>
          <div class="_3-94 _2lem">Raw app date</div><div>App detail</div>
        </div>`
      },
      {
        section: 'groups', name: 'groups.html',
        html: `<div class="pam _3-95">
          <div class="_3-96 _2pio">Synthetic joined group</div>
          <div class="_3-94 _2lem">Raw group date</div>
        </div>`
      },
      {
        section: 'marketplace', name: 'marketplace.html',
        html: `<div class="pam _3-95">
          <div class="_3-96 _2pio">Synthetic marketplace listing</div>
          <div class="_3-94 _2lem">Raw listing date</div>
          <div class="_3-96 _2let">Listing detail</div>
        </div>`
      },
      {
        section: 'search_history', name: 'search-history.html',
        html: `<div class="pam _3-95">
          <div class="_3-96 _2pio">Synthetic private search query</div>
          <div class="_3-94 _2lem">Raw search date</div>
          <a href="https://example.invalid/search">External search source</a>
        </div>`
      }
    ];
    for (const fixture of fixtures) {
      await mkdir(join(root, fixture.section), { recursive: true });
      await writeFile(join(root, fixture.section, fixture.name), fixture.html, 'utf8');
      const now = new Date().toISOString();
      database.prepare(
        "INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, file_size_bytes, status, discovered_at) " +
        "VALUES (?, ?, ?, ?, 'html', ?, 'discovered', ?)"
      ).run(snapshotId, fixture.section + '/' + fixture.name, fixture.name, fixture.section, Buffer.byteLength(fixture.html), now);
    }

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.sections.aboutYou).toMatchObject({ filesAttempted: 1, recordsImported: 2, unsupportedFiles: 0, failedFiles: 0 });
    expect(result.sections.profileInformation).toMatchObject({ filesAttempted: 1, recordsImported: 2, unsupportedFiles: 0, failedFiles: 0 });
    expect(result.sections.ads).toMatchObject({ filesAttempted: 1, recordsImported: 1, unsupportedFiles: 0, failedFiles: 0 });
    expect(result.sections.appsAndWebsites).toMatchObject({ filesAttempted: 1, recordsImported: 1, unsupportedFiles: 0, failedFiles: 0 });
    expect(result.sections.marketplace).toMatchObject({ filesAttempted: 1, recordsImported: 1, unsupportedFiles: 0, failedFiles: 0 });
    expect(result.sections.groups).toMatchObject({ filesAttempted: 1, recordsImported: 1, unsupportedFiles: 0, failedFiles: 0 });
    expect(result.sections.searchHistory).toMatchObject({ filesAttempted: 1, recordsImported: 1, unsupportedFiles: 0, failedFiles: 0 });

    const records = database.prepare(
      "SELECT section_key AS sectionKey, title, body_text AS body, sensitivity, search_enabled AS searchEnabled, normalized_text AS normalizedText " +
      "FROM records WHERE snapshot_id = ? AND section_key IN ('about_you', 'profile_information', 'ads', 'apps_and_websites', 'marketplace', 'groups', 'search_history') ORDER BY section_key, source_record_index"
    ).all(snapshotId) as Array<{ sectionKey: string; title: string; body: string | null; sensitivity: string; searchEnabled: number; normalizedText: string | null }>;
    expect(records).toEqual([
      { sectionKey: 'about_you', title: 'Synthetic private label', body: 'Synthetic private value', sensitivity: 'sensitive', searchEnabled: 0, normalizedText: null },
      { sectionKey: 'about_you', title: 'Another private label', body: 'Another private value', sensitivity: 'sensitive', searchEnabled: 0, normalizedText: null },
      { sectionKey: 'ads', title: 'Synthetic ad preference', body: 'Ad detail', sensitivity: 'personal', searchEnabled: 1, normalizedText: expect.any(String) },
      { sectionKey: 'apps_and_websites', title: 'Synthetic connected app', body: 'App detail', sensitivity: 'personal', searchEnabled: 1, normalizedText: expect.any(String) },
      { sectionKey: 'groups', title: 'Synthetic joined group', body: null, sensitivity: 'personal', searchEnabled: 1, normalizedText: expect.any(String) },
      { sectionKey: 'marketplace', title: 'Synthetic marketplace listing', body: 'Listing detail', sensitivity: 'personal', searchEnabled: 1, normalizedText: expect.any(String) },
      { sectionKey: 'profile_information', title: 'Synthetic profile label', body: 'Synthetic profile value', sensitivity: 'sensitive', searchEnabled: 0, normalizedText: null },
      { sectionKey: 'profile_information', title: 'Another profile label', body: 'Another profile value', sensitivity: 'sensitive', searchEnabled: 0, normalizedText: null },
      { sectionKey: 'search_history', title: 'Synthetic private search query', body: null, sensitivity: 'sensitive', searchEnabled: 0, normalizedText: null }
    ]);
    expect(searchArchiveRecords(database, snapshotId, 'Synthetic private label', 'about_you', 'exact')).toEqual([]);
    expect(searchArchiveRecords(database, snapshotId, 'Synthetic profile label', 'profile_information', 'exact')).toEqual([]);
    expect(searchArchiveRecords(database, snapshotId, 'Synthetic ad preference', 'ads', 'exact'))
      .toEqual([expect.objectContaining({ title: 'Synthetic ad preference' })]);
    expect(searchArchiveRecords(database, snapshotId, 'Synthetic connected app', 'apps_and_websites', 'exact'))
      .toEqual([expect.objectContaining({ title: 'Synthetic connected app' })]);
    expect(searchArchiveRecords(database, snapshotId, 'Synthetic marketplace listing', 'marketplace', 'exact'))
      .toEqual([expect.objectContaining({ title: 'Synthetic marketplace listing' })]);
    expect(searchArchiveRecords(database, snapshotId, 'Synthetic joined group', 'groups', 'exact'))
      .toEqual([expect.objectContaining({ title: 'Synthetic joined group' })]);
    expect(searchArchiveRecords(database, snapshotId, 'Synthetic private search query', 'search_history', 'exact')).toEqual([]);
    expect(listFallbackRecordSections(database, snapshotId)).toEqual(expect.arrayContaining([
      expect.objectContaining({ sectionKey: 'search_history', recordCount: 1, sensitivity: 'sensitive' })
    ]));
  });

  it('runs every reviewed importer sequentially and reports unsupported structures', async () => {
    const progress: ImportProgressEvent[] = [];
    const result = await importAllSupportedData(database, snapshotId, root, (event) => progress.push(event));
    expect(progress.filter((event) => event.phase === 'started').map((event) => event.sectionKey)).toEqual([
      'friends', 'messages', 'posts', 'comments', 'likes_and_reactions', 'photos_and_videos', 'html_fallback'
    ]);
    expect(progress.filter((event) => event.phase === 'progress')).toHaveLength(12);
    expect(progress.filter((event) => event.phase === 'completed').map((event) => event.sectionKey)).toEqual([
      'friends', 'messages', 'posts', 'comments', 'likes_and_reactions', 'photos_and_videos', 'html_fallback'
    ]);
    expect(progress.find((event) => event.sectionKey === 'posts' && event.phase === 'progress')).toMatchObject({
      filesCompleted: 1, filesTotal: 1, recordsImported: 0, unsupportedFiles: 1, failedFiles: 0
    });
    expect(result.totals).toEqual({
      filesAttempted: 12,
      recordsImported: 6,
      mediaReferences: 0,
      unsupportedFiles: 6,
      failedFiles: 0
    });
    expect(result.sections.friends.filesAttempted).toBe(1);
    expect(result.sections.messages.filesAttempted).toBe(1);
    expect(result.sections.posts.filesAttempted).toBe(1);
    expect(result.sections.comments.filesAttempted).toBe(1);
    expect(result.sections.reactions.filesAttempted).toBe(1);
    expect(result.sections.photosAndVideos.filesAttempted).toBe(1);
    expect(result.sections.groups.filesAttempted).toBe(0);
    expect(result.sections.htmlFallback.filesAttempted).toBe(6);

    const statuses = database.prepare('SELECT status, parser_key AS parserKey FROM source_files WHERE snapshot_id = ? ORDER BY relative_path')
      .all(snapshotId) as Array<{ status: string; parserKey: string | null }>;
    expect(statuses.every((row) => row.status === 'completed' && row.parserKey?.endsWith('_html_fallback'))).toBe(true);
    const snapshot = database.prepare('SELECT status FROM archive_snapshots WHERE id = ?')
      .get(snapshotId) as { status: string };
    expect(snapshot.status).toBe('partial');
  });

  it('runs the plain-text fallback as part of Import All', async () => {
    await mkdir(join(root, 'events'), { recursive: true });
    const path = 'events/no-data.txt';
    const sourceText = 'No events were included in this export.';
    await writeFile(join(root, path), sourceText, 'utf8');
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format,
        file_size_bytes, status, discovered_at
      ) VALUES (?, ?, 'no-data.txt', 'events', 'text', ?, 'discovered', ?)
    `).run(snapshotId, path, Buffer.byteLength(sourceText), now);

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.sections.textFallback).toMatchObject({
      filesAttempted: 1,
      recordsImported: 1,
      unsupportedFiles: 0,
      failedFiles: 0
    });
    const record = database.prepare(`
      SELECT record_type AS recordType, title, body_text AS body, sensitivity, search_enabled AS searchEnabled
      FROM records WHERE snapshot_id = ? AND section_key = 'events'
    `).get(snapshotId);
    expect(record).toMatchObject({
      recordType: 'text_item',
      title: sourceText,
      body: sourceText,
      sensitivity: 'personal',
      searchEnabled: 1
    });
  });

  it('imports unknown JSON shapes as safe raw records and disables search for sensitive sections', async () => {
    await mkdir(join(root, 'groups'), { recursive: true });
    await mkdir(join(root, 'security_and_login_information'), { recursive: true });
    await mkdir(join(root, 'future_section'), { recursive: true });
    const groupsPath = 'groups/groups.json';
    const securityPath = 'security_and_login_information/sessions.json';
    const unknownPath = 'future_section/future.json';
    const invalidPath = 'groups/malformed.json';
    await writeFile(join(root, groupsPath), '\uFEFF' + JSON.stringify({
      groups: [
        { name: 'Chess Club', description: 'Weekly chess games', created_time: 'Unparsed Facebook date', metadata: { value: 'Open chess community' }, email: 'private@example.test', access_token: 'synthetic-secret' },
        { name: 'Book Club', description: 'Monthly reading meetings', timestamp: 1572878551 }
      ],
      exported_at: '2024-01-01'
    }), 'utf8');
    await writeFile(join(root, securityPath), JSON.stringify([
      { name: 'Recent login', description: 'Synthetic session details', ip_address: '192.0.2.10' }
    ]), 'utf8');
    await writeFile(join(root, unknownPath), JSON.stringify({ message: 'Unreviewed section text' }), 'utf8');
    await writeFile(join(root, invalidPath), '{ invalid json', 'utf8');

    const now = new Date().toISOString();
    for (const [relativePath, fileName, sectionKey] of [
      [groupsPath, 'groups.json', 'groups'],
      [securityPath, 'sessions.json', 'security_and_login_information'],
      [unknownPath, 'future.json', 'future_section'],
      [invalidPath, 'malformed.json', 'groups']
    ]) {
      database.prepare(`
        INSERT INTO source_files (
          snapshot_id, relative_path, file_name, section_key, detected_format, file_size_bytes, status, discovered_at
        ) VALUES (?, ?, ?, ?, 'json', ?, 'discovered', ?)
      `).run(snapshotId, relativePath, fileName, sectionKey,
        (await readFile(join(root, relativePath))).byteLength, now);
    }

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.sections.json).toMatchObject({
      filesAttempted: 4,
      recordsImported: 5,
      unsupportedFiles: 0,
      failedFiles: 1
    });

    const records = database.prepare(`
      SELECT section_key AS sectionKey, title, body_text AS body,
        sensitivity, search_enabled AS searchEnabled, event_time_raw AS timestampRaw,
        event_time_utc AS timestampUtc, payload_json AS payloadJson
      FROM records WHERE record_type = 'json_item'
      ORDER BY section_key, source_record_index
    `).all() as Array<{
      sectionKey: string; title: string | null; body: string | null;
      sensitivity: string; searchEnabled: number; timestampRaw: string | null;
      timestampUtc: string | null; payloadJson: string;
    }>;
    const groupRecords = records.filter((record) => record.sectionKey === 'groups');
    expect(groupRecords).toHaveLength(3);
    expect(groupRecords[0]).toMatchObject({
      title: 'Chess Club',
      body: 'Weekly chess games\nOpen chess community',
      sensitivity: 'personal',
      searchEnabled: 1,
      timestampRaw: 'Unparsed Facebook date'
    });
    expect(groupRecords[1]).toMatchObject({
      title: 'Book Club',
      timestampRaw: '1572878551',
      timestampUtc: '2019-11-04T14:42:31.000Z'
    });
    expect(groupRecords[0].body).not.toContain('private@example.test');
    expect(groupRecords[0].body).not.toContain('synthetic-secret');
    expect(JSON.parse(groupRecords[0].payloadJson)).toMatchObject({
      source_key: 'groups[0]',
      value: { name: 'Chess Club', description: 'Weekly chess games' }
    });
    const securityRecord = records.find((record) => record.sectionKey === 'security_and_login_information');
    expect(securityRecord).toMatchObject({
      title: 'Recent login',
      body: 'Synthetic session details',
      sensitivity: 'sensitive',
      searchEnabled: 0
    });

    const unknownRecord = records.find((record) => record.sectionKey === 'future_section');
    expect(unknownRecord).toMatchObject({
      body: 'Unreviewed section text',
      sensitivity: 'sensitive',
      searchEnabled: 0
    });

    const statuses = database.prepare(`
      SELECT relative_path AS relativePath, status
      FROM source_files WHERE snapshot_id = ? AND detected_format = 'json'
      ORDER BY relative_path
    `).all(snapshotId) as Array<{ relativePath: string; status: string }>;
    expect(statuses).toEqual([
      { relativePath: 'future_section/future.json', status: 'completed' },
      { relativePath: 'groups/groups.json', status: 'completed' },
      { relativePath: 'groups/malformed.json', status: 'failed' },
      { relativePath: 'security_and_login_information/sessions.json', status: 'completed' }
    ]);
  });

  it('imports referenced album detail pages, photo records, and local image links during Import All', async () => {
    const albumPath = 'photos_and_videos/album/0.html';
    const imagePath = 'photos_and_videos/sample_album/photo.jpg';
    await mkdir(join(root, 'photos_and_videos', 'album'), { recursive: true });
    await mkdir(join(root, 'photos_and_videos', 'sample_album'), { recursive: true });
    await writeFile(join(root, 'photos_and_videos', 'your_photos.html'), `
      <div class="pam _3-95 _2pi0 _2lej uiBoxWhite noborder">
        <div class="_3-96 _2pio _2lek _2lel">My album - 1 photo</div>
        <div class="_3-96 _2let"><a href="${albumPath}"><img src="${imagePath}"></a></div>
        <div class="_3-94 _2lem">Raw album date</div>
      </div>`, 'utf8');
    await writeFile(join(root, albumPath), `
      <div class="_3b0d">My album</div>
      <div class="pam _3-95 _2pi0 _2lej uiBoxWhite noborder">
        <div class="_3-96 _2let">
          <a href="${imagePath}"><img src="${imagePath}"></a>
          <div class="_3-95">A photo caption</div>
          <div class="pas _3-94 uiBoxGray noborder"><div><div><span class="_3-8_ _2oao">Photo commenter</span>Photo comment</div><div class="_67gx">Raw comment date</div></div></div>
        </div>
        <div class="_3-94 _2lem">Raw photo date</div>
      </div>`, 'utf8');
    await writeFile(join(root, imagePath), 'synthetic photo bytes', 'utf8');

    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at)
      VALUES (?, ?, '0.html', 'photos_and_videos', 'html', 'discovered', ?)
    `).run(snapshotId, albumPath, now);
    database.prepare(`
      INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at)
      VALUES (?, ?, 'photo.jpg', 'photos_and_videos', 'image', 'discovered', ?)
    `).run(snapshotId, imagePath, now);

    const result = await importAllSupportedData(database, snapshotId, root);

    expect(result.sections.photosAndVideos).toMatchObject({
      filesAttempted: 2,
      recordsImported: 2,
      mediaReferences: 2,
      unsupportedFiles: 0,
      failedFiles: 0
    });
    const album = database.prepare(`
      SELECT id FROM records WHERE snapshot_id = ? AND section_key = 'photos_and_videos'
        AND record_type = 'photo_album'
    `).get(snapshotId) as { id: number };
    const photo = database.prepare(`
      SELECT body_text AS caption FROM records WHERE snapshot_id = ? AND section_key = 'photos_and_videos'
        AND record_type = 'photo'
    `).get(snapshotId) as { caption: string };
    expect(photo.caption).toBe('A photo caption');
    const linkedAssets = database.prepare('SELECT COUNT(*) AS count FROM record_media').get() as { count: number };
    expect(linkedAssets.count).toBe(2);
    expect(Number.isSafeInteger(album.id)).toBe(true);
    expect(database.prepare('SELECT status FROM source_files WHERE snapshot_id = ? AND relative_path = ?')
      .get(snapshotId, albumPath)).toMatchObject({ status: 'completed' });
  });

  it('imports Photos & Videos independently without running other sections', async () => {
    const albumPath = 'photos_and_videos/album/1.html';
    const imagePath = 'photos_and_videos/standalone/photo.jpg';
    await mkdir(join(root, 'photos_and_videos', 'album'), { recursive: true });
    await mkdir(join(root, 'photos_and_videos', 'standalone'), { recursive: true });
    await writeFile(join(root, 'photos_and_videos', 'your_photos.html'), `
      <div class="pam _3-95 _2pi0 _2lej uiBoxWhite noborder">
        <div class="_3-96 _2pio _2lek _2lel">Standalone album - 1 photo</div>
        <div class="_3-96 _2let"><a href="${albumPath}"><img src="${imagePath}"></a></div>
        <div class="_3-94 _2lem">Raw album date</div>
      </div>`, 'utf8');
    await writeFile(join(root, albumPath), `
      <div class="_3b0d">Standalone album</div>
      <div class="pam _3-95 _2pi0 _2lej uiBoxWhite noborder">
        <div class="_3-96 _2let">
          <a href="${imagePath}"><img src="${imagePath}"></a>
          <div class="_3-95">Independent photo caption</div>
        </div>
        <div class="_3-94 _2lem">Raw photo date</div>
      </div>`, 'utf8');
    await writeFile(join(root, imagePath), 'synthetic photo bytes', 'utf8');

    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at)
      VALUES (?, ?, '1.html', 'photos_and_videos', 'html', 'discovered', ?)
    `).run(snapshotId, albumPath, now);
    database.prepare(`
      INSERT INTO source_files (snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at)
      VALUES (?, ?, 'photo.jpg', 'photos_and_videos', 'image', 'discovered', ?)
    `).run(snapshotId, imagePath, now);

    const result = await importPhotosAndVideosSection(database, snapshotId, root);

    expect(result).toEqual({
      filesAttempted: 2,
      recordsImported: 2,
      mediaReferences: 2,
      unsupportedFiles: 0,
      failedFiles: 0
    });
    const otherSections = database.prepare(
      "SELECT COUNT(*) AS count FROM records WHERE snapshot_id = ? AND section_key != 'photos_and_videos'"
    ).get(snapshotId) as { count: number };
    expect(otherSections.count).toBe(0);
    const photo = database.prepare(
      "SELECT body_text AS caption FROM records WHERE snapshot_id = ? AND record_type = 'photo'"
    ).get(snapshotId) as { caption: string };
    expect(photo.caption).toBe('Independent photo caption');
  });

  it('continues importing if a progress listener throws', async () => {
    await expect(importAllSupportedData(database, snapshotId, root, () => {
      throw new Error('Renderer progress listener is unavailable');
    })).resolves.toMatchObject({
      totals: { filesAttempted: 12, unsupportedFiles: 6, failedFiles: 0 }
    });
  });

  it('recovers interrupted individual imports across all saved backups at startup', () => {
    const accountId = getOrCreateAccount(database, 'Synthetic import-all account');
    const now = new Date().toISOString();
    const interruptedIds = ['interrupted-one', 'interrupted-two', 'interrupted-three'];
    const startingStatuses = ['importing', 'discovered', 'completed'] as const;

    for (const [index, id] of interruptedIds.entries()) {
      database.prepare(`
        INSERT INTO archive_snapshots (
          id, account_id, display_name, source_kind, source_path, status, created_at, updated_at
        ) VALUES (?, ?, ?, 'directory', ?, ?, ?, ?)
      `).run(id, accountId, 'Interrupted backup ' + index, root, startingStatuses[index], now, now);
      const fileId = database.prepare(`
        INSERT INTO source_files (
          snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
        ) VALUES (?, 'posts/your_posts.html', 'your_posts.html', 'posts', 'html', 'processing', ?)
      `).run(id, now).lastInsertRowid;
      database.prepare(`
        INSERT INTO import_runs (id, snapshot_id, run_type, status, started_at, files_discovered)
        VALUES (?, ?, 'import', 'running', ?, 1)
      `).run('run-' + id, id, now);
      expect(fileId).toBeGreaterThan(0);
    }

    expect(recoverAllInterruptedImports(database)).toBe(3);
    for (const id of interruptedIds) {
      const file = database.prepare('SELECT status, safe_error_code FROM source_files WHERE snapshot_id = ?')
        .get(id) as { status: string; safe_error_code: string | null };
      expect(file).toEqual({ status: 'failed', safe_error_code: 'IMPORT_INTERRUPTED' });
      const run = database.prepare('SELECT status FROM import_runs WHERE id = ?').get('run-' + id) as { status: string };
      expect(run.status).toBe('failed');
      const issue = database.prepare(`
        SELECT severity, issue_code, safe_message
        FROM import_issues WHERE import_run_id = ?
      `).get('run-' + id) as { severity: string; issue_code: string; safe_message: string };
      expect(issue).toMatchObject({
        severity: 'error',
        issue_code: 'IMPORT_INTERRUPTED'
      });
      expect(issue.safe_message).toContain('Retry the section');
      expect(issue.safe_message).not.toContain('your_posts.html');
      const snapshot = database.prepare('SELECT status FROM archive_snapshots WHERE id = ?').get(id) as { status: string };
      expect(snapshot.status).toBe('partial');
    }
  });

  it('creates a safe diagnostics record for an orphaned processing file without an import run', () => {
    const accountId = getOrCreateAccount(database, 'Synthetic import-all account');
    const now = new Date().toISOString();
    const orphanSnapshotId = 'orphaned-processing-snapshot';
    database.prepare(`
      INSERT INTO archive_snapshots (
        id, account_id, display_name, source_kind, source_path, status, created_at, updated_at
      ) VALUES (?, ?, 'Orphaned import backup', 'directory', ?, 'completed', ?, ?)
    `).run(orphanSnapshotId, accountId, root, now, now);
    database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
      ) VALUES (?, 'posts/your_posts.html', 'your_posts.html', 'posts', 'html', 'processing', ?)
    `).run(orphanSnapshotId, now);

    expect(recoverAllInterruptedImports(database)).toBe(1);
    const run = database.prepare(`
      SELECT id, status, files_processed AS filesProcessed, errors_count AS errorsCount
      FROM import_runs WHERE snapshot_id = ?
    `).get(orphanSnapshotId) as { id: string; status: string; filesProcessed: number; errorsCount: number };
    expect(run).toMatchObject({ status: 'failed', filesProcessed: 1, errorsCount: 1 });
    const issue = database.prepare(`
      SELECT severity, issue_code AS issueCode, source_file_id AS sourceFileId
      FROM import_issues WHERE import_run_id = ?
    `).get(run.id) as { severity: string; issueCode: string; sourceFileId: number };
    expect(issue).toMatchObject({ severity: 'error', issueCode: 'IMPORT_INTERRUPTED' });
    expect(issue.sourceFileId).toBeGreaterThan(0);
  });

  it('rolls back startup recovery changes if a diagnostic cannot be recorded', () => {
    const now = new Date().toISOString();
    database.prepare("UPDATE source_files SET status = 'processing' WHERE snapshot_id = ?").run(snapshotId);
    database.prepare(`
      INSERT INTO import_runs (id, snapshot_id, run_type, status, started_at, files_discovered)
      VALUES ('atomic-recovery-run', ?, 'import', 'running', ?, 5)
    `).run(snapshotId, now);
    database.exec(`
      CREATE TRIGGER reject_recovery_diagnostics
      BEFORE INSERT ON import_issues
      BEGIN
        SELECT RAISE(ABORT, 'synthetic diagnostics write failure');
      END;
    `);

    expect(() => recoverAllInterruptedImports(database)).toThrow('synthetic diagnostics write failure');
    const unchangedFiles = database.prepare('SELECT status FROM source_files WHERE snapshot_id = ?')
      .all(snapshotId) as Array<{ status: string }>;
    expect(unchangedFiles.every((file) => file.status === 'processing')).toBe(true);
    const unchangedRun = database.prepare("SELECT status FROM import_runs WHERE id = 'atomic-recovery-run'")
      .get() as { status: string };
    expect(unchangedRun.status).toBe('running');
    const unchangedSnapshot = database.prepare('SELECT status FROM archive_snapshots WHERE id = ?')
      .get(snapshotId) as { status: string };
    expect(unchangedSnapshot.status).toBe('discovered');

    database.exec('DROP TRIGGER reject_recovery_diagnostics');
    expect(recoverAllInterruptedImports(database)).toBe(1);
    const recoveredFiles = database.prepare('SELECT status FROM source_files WHERE snapshot_id = ?')
      .all(snapshotId) as Array<{ status: string }>;
    expect(recoveredFiles.every((file) => file.status === 'failed')).toBe(true);
  });

  it('skips completed files on a second import pass', async () => {
    await importAllSupportedData(database, snapshotId, root);
    database.prepare("UPDATE source_files SET status = 'completed' WHERE snapshot_id = ?").run(snapshotId);
    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.totals.filesAttempted).toBe(0);
    expect(result.totals.failedFiles).toBe(0);
    const snapshot = database.prepare('SELECT status FROM archive_snapshots WHERE id = ?')
      .get(snapshotId) as { status: string };
    expect(snapshot.status).toBe('completed');
  });
  it('keeps a snapshot partial after Import All when discovery hit the inventory safety limit', async () => {
    const accountId = getOrCreateAccount(database, 'Truncated inventory account');
    const id = 'truncated-inventory-snapshot';
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO archive_snapshots (
        id, account_id, display_name, source_kind, source_path,
        status, inventory_truncated, created_at, updated_at
      ) VALUES (?, ?, 'Truncated synthetic export', 'directory', ?, 'partial', 1, ?, ?)
    `).run(id, accountId, root, now, now);

    const result = await importAllSupportedData(database, id, root);
    expect(result.totals).toEqual({
      filesAttempted: 0,
      recordsImported: 0,
      mediaReferences: 0,
      unsupportedFiles: 0,
      failedFiles: 0
    });
    const snapshot = database.prepare(
      'SELECT status, inventory_truncated AS inventoryTruncated FROM archive_snapshots WHERE id = ?'
    ).get(id) as { status: string; inventoryTruncated: number };
    expect(snapshot).toEqual({ status: 'partial', inventoryTruncated: 1 });
  });

  it('recovers files and runs left in processing state after an interrupted session', async () => {
    const now = new Date().toISOString();
    database.prepare("UPDATE source_files SET status = 'processing' WHERE snapshot_id = ?").run(snapshotId);
    database.prepare(`
      INSERT INTO import_runs (id, snapshot_id, run_type, status, started_at, files_discovered)
      VALUES ('interrupted-run', ?, 'import', 'running', ?, 1)
    `).run(snapshotId, now);

    const result = await importAllSupportedData(database, snapshotId, root);
    expect(result.totals.filesAttempted).toBe(12);
    const recoveredFiles = database.prepare("SELECT status, safe_error_code, parser_key AS parserKey FROM source_files WHERE snapshot_id = ? ORDER BY relative_path")
      .all(snapshotId) as Array<{ status: string; safe_error_code: string | null; parserKey: string | null }>;
    expect(recoveredFiles.every((file) => file.status === 'completed' && file.safe_error_code === null && file.parserKey?.endsWith('_html_fallback'))).toBe(true);
    expect(recoveredFiles.map((file) => file.safe_error_code)).toEqual([
      null, null, null, null, null, null
    ]);
    const interruptedRun = database.prepare("SELECT status, errors_count FROM import_runs WHERE id = 'interrupted-run'")
      .get() as { status: string; errors_count: number };
    expect(interruptedRun).toEqual({ status: 'failed', errors_count: 6 });
    const interruptionIssues = database.prepare("SELECT COUNT(*) AS count FROM import_issues WHERE import_run_id = 'interrupted-run'")
      .get() as { count: number };
    expect(interruptionIssues.count).toBe(6);
    const snapshot = database.prepare('SELECT status FROM archive_snapshots WHERE id = ?')
      .get(snapshotId) as { status: string };
    expect(snapshot.status).toBe('partial');
  });

});
