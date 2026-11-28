import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppDatabase } from '../src/main/database/connection';
import { getOrCreateAccount } from '../src/main/database/archive-repository';
import { importEventsJsonSection } from '../src/main/import/pipeline/events-json-importer';
import { importGroupsJsonSection } from '../src/main/import/pipeline/groups-json-importer';
import { importMarketplaceJsonSection } from '../src/main/import/pipeline/marketplace-json-importer';
import { importSavedItemsJsonSection } from '../src/main/import/pipeline/saved-items-json-importer';

const migrationFiles = [
  '001_initial_schema.sql',
  '002_account_names.sql',
  '003_backfill_verified_event_times.sql',
  '004_backfill_fallback_parser_keys.sql',
  '005_media_metadata_scan_state.sql',
  '006_search_preferences.sql',
  '007_semantic_search.sql',
  '008_ai_assistant.sql'
];

const migrations = migrationFiles.map((fileName, index) => ({
  version: index + 1,
  name: fileName.slice(4, -4),
  sql: readFileSync(join(process.cwd(), 'src/main/database/migrations', fileName), 'utf8')
}));

describe('specialized JSON importer record-limit diagnostics', () => {
  let database: DatabaseSync;
  let root: string;
  let snapshotId: string;

  beforeEach(async () => {
    database = openAppDatabase(':memory:', migrations);
    root = await mkdtemp(join(tmpdir(), 'import-limit-test-'));
    const accountId = getOrCreateAccount(database, 'Synthetic import-limit account');
    snapshotId = 'import-limit-snapshot';
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO archive_snapshots (
        id, account_id, display_name, source_kind, source_path, status, created_at, updated_at
      ) VALUES (?, ?, 'Synthetic import-limit backup', 'directory', ?, 'discovered', ?, ?)
    `).run(snapshotId, accountId, root, now, now);
  });

  afterEach(async () => {
    database.close();
    await rm(root, { recursive: true, force: true });
  });

  async function addJsonFile(
    section: string,
    relativePath: string,
    fileName: string,
    value: unknown
  ): Promise<void> {
    const absolutePath = join(root, relativePath);
    await mkdir(join(absolutePath, '..'), { recursive: true });
    await writeFile(absolutePath, JSON.stringify(value), 'utf8');
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO source_files (
        snapshot_id, relative_path, file_name, section_key, detected_format, status, discovered_at
      ) VALUES (?, ?, ?, ?, 'json', 'discovered', ?)
    `).run(snapshotId, relativePath, fileName, section, now);
  }

  function expectLimitIssue(code: string, maximum: number, available: number, skipped: number): void {
    const issue = database.prepare(
      'SELECT issue_code, context_json FROM import_issues WHERE issue_code = ?'
    ).get(code) as { issue_code: string; context_json: string } | undefined;
    expect(issue).toBeDefined();
    expect(JSON.parse(issue!.context_json)).toEqual({
      maximumRecords: maximum,
      availableRecords: available,
      skippedRecords: skipped
    });
  }

  it('reports the exact number of Events entries omitted across RSVP buckets', async () => {
    const joined = Array.from({ length: 10_000 }, (_, index) => ({
      name: `Synthetic event ${index}`,
      start_timestamp: 1_800_000_000 + index
    }));
    await addJsonFile('events', 'your_facebook_activity/events/your_event_responses.json',
      'your_event_responses.json', {
        event_responses_v2: {
          events_joined: joined,
          events_interested: [{ name: 'One omitted event', start_timestamp: 1_900_000_000 }]
        }
      });

    await importEventsJsonSection(database, snapshotId, root);
    expectLimitIssue('EVENT_RECORD_LIMIT_REACHED', 10_000, 10_001, 1);
  });

  it('reports Marketplace listing truncation instead of silently dropping entries', async () => {
    const listings = Array.from({ length: 10_002 }, (_, index) => ({
      title: `Synthetic listing ${index}`,
      created_timestamp: 1_800_000_000 + index
    }));
    await addJsonFile('marketplace',
      'your_facebook_activity/facebook_marketplace/items_sold.json',
      'items_sold.json', { items_selling_v2: listings });

    await importMarketplaceJsonSection(database, snapshotId, root);
    expectLimitIssue('MARKETPLACE_RECORD_LIMIT_REACHED', 10_000, 10_002, 2);
  });

  it('reports Saved Items truncation with exact available and skipped counts', async () => {
    const saves = Array.from({ length: 20_001 }, (_, index) => ({
      title: `Synthetic saved item ${index}`
    }));
    await addJsonFile('saved_items_and_collections',
      'your_facebook_activity/saved_items_and_collections/your_saved_items.json',
      'your_saved_items.json', { saves_v2: saves });

    await importSavedItemsJsonSection(database, snapshotId, root);
    expectLimitIssue('SAVED_ITEMS_RECORD_LIMIT_REACHED', 20_000, 20_001, 1);
  });

  it('reports omitted external contexts when one Saved Item exceeds its nested context limit', async () => {
    const contexts = Array.from({ length: 103 }, (_, index) => ({
      external_context: {
        name: `Synthetic external context ${index}`,
        url: `https://example.com/context/${index}`,
        source: 'example.com'
      }
    }));
    await addJsonFile('saved_items_and_collections',
      'your_facebook_activity/saved_items_and_collections/your_saved_items.json',
      'your_saved_items.json', {
        saves_v2: [{
          title: 'Synthetic saved item with many references',
          attachments: [{ data: contexts }]
        }]
      });

    await importSavedItemsJsonSection(database, snapshotId, root);
    const issue = database.prepare(
      "SELECT context_json FROM import_issues WHERE issue_code = 'SAVED_ITEM_CONTEXT_LIMIT_REACHED'"
    ).get() as { context_json: string } | undefined;
    expect(issue).toBeDefined();
    expect(JSON.parse(issue!.context_json)).toEqual({
      maximumContextsPerItem: 100,
      affectedItems: 1,
      skippedContexts: 3
    });
    const stored = database.prepare(
      "SELECT payload_json FROM records WHERE snapshot_id = ? AND section_key = 'saved_items_and_collections'"
    ).get(snapshotId) as { payload_json: string };
    expect((JSON.parse(stored.payload_json) as { contexts: unknown[] }).contexts).toHaveLength(100);
  });

  it('reports Groups activity truncation with exact available and skipped counts', async () => {
    const posts = Array.from({ length: 5_002 }, (_, index) => ({
      title: `Synthetic group post ${index}`,
      data: [{ post: `Synthetic group post body ${index}` }]
    }));
    await addJsonFile('groups',
      'your_facebook_activity/groups/group_posts_and_comments.json',
      'group_posts_and_comments.json', { group_posts_v2: posts });

    await importGroupsJsonSection(database, snapshotId, root);
    expectLimitIssue('GROUP_RECORD_LIMIT_REACHED', 5_000, 5_002, 2);
  });
});
