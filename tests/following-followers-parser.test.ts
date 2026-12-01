import { describe, expect, it } from 'vitest';
import { parseFollowingFollowersJson } from '../src/main/import/pipeline/following-followers-json-importer';

describe('Following and Followers JSON parser', () => {
  it('parses the reviewed root-array relationship shape', () => {
    const parsed = parseFollowingFollowersJson(JSON.stringify([
      { name: 'Synthetic Follower', timestamp: 1572878551 },
      { name: 'Synthetic Account Without Date' }
    ]));

    expect(parsed.recognized).toBe(true);
    expect(parsed.records).toHaveLength(2);
    expect(parsed.records[0]).toMatchObject({
      name: 'Synthetic Follower',
      timestampRaw: '1572878551',
      timestampUtc: '2019-11-04T14:42:31.000Z',
      sourceIndex: 0
    });
    expect(parsed.records[1]).toMatchObject({
      name: 'Synthetic Account Without Date',
      timestampRaw: null,
      timestampUtc: null,
      sourceIndex: 1
    });
  });

  it('parses a single named collection and retains source order', () => {
    const parsed = parseFollowingFollowersJson(JSON.stringify({
      followers: [
        { name: 'First Synthetic Account', timestamp: 1600000000 },
        { name: 'Second Synthetic Account', timestamp: 1600000001 }
      ]
    }));

    expect(parsed.recognized).toBe(true);
    expect(parsed.records.map((record) => record.name)).toEqual([
      'First Synthetic Account',
      'Second Synthetic Account'
    ]);
  });

  it('parses the title and string_list_data value variant without indexing hrefs', () => {
    const parsed = parseFollowingFollowersJson(JSON.stringify([
      {
        title: 'Synthetic Followed Page',
        string_list_data: [{
          value: 'Synthetic Followed Page',
          timestamp: 1600000000,
          href: 'https://example.invalid/private-profile'
        }]
      }
    ]));

    expect(parsed.recognized).toBe(true);
    expect(parsed.records).toHaveLength(1);
    expect(parsed.records[0]).toMatchObject({
      name: 'Synthetic Followed Page',
      timestampRaw: '1600000000',
      timestampUtc: '2020-09-13T12:26:40.000Z'
    });
    expect(parsed.records[0].payload).toContain('private-profile');
  });

  it('rejects ambiguous root objects with multiple arrays', () => {
    const parsed = parseFollowingFollowersJson(JSON.stringify({
      followers: [{ name: 'Synthetic Follower' }],
      metadata: [{ name: 'Not a relationship collection' }]
    }));

    expect(parsed.recognized).toBe(false);
    expect(parsed.records).toEqual([]);
  });

  it('does not treat rows without recognized display-name fields as relationships', () => {
    const parsed = parseFollowingFollowersJson(JSON.stringify([
      { description: 'Not an account name' },
      null,
      'plain string'
    ]));

    expect(parsed.recognized).toBe(false);
    expect(parsed.invalidItems).toBe(3);
  });

  it('keeps empty relationship collections as recognized empty files', () => {
    const parsed = parseFollowingFollowersJson('[]');
    expect(parsed).toMatchObject({
      records: [],
      recognized: true,
      invalidItems: 0,
      availableItems: 0,
      truncatedItems: 0
    });
  });

  it('rejects malformed JSON rather than inventing records', () => {
    expect(() => parseFollowingFollowersJson('{broken')).toThrow();
  });
});
