import { describe, expect, it } from 'vitest';
import { countJsonItems, findRawTimestamp, parseKnownUtcTimestamp, toJsonItems } from '../src/main/import/pipeline/json-importer';

describe('generic JSON fallback record limits', () => {
  it('does not report truncation when a file contains exactly 5,000 root entries', () => {
    const input = Array.from({ length: 5000 }, (_, index) => ({ index }));
    expect(countJsonItems(input)).toBe(5000);
    expect(toJsonItems(input)).toHaveLength(5000);
    expect(countJsonItems(input) > 5000).toBe(false);
  });

  it('reports the exact number omitted when an array exceeds the limit', () => {
    const input = Array.from({ length: 5007 }, (_, index) => ({ index }));
    expect(countJsonItems(input) - toJsonItems(input).length).toBe(7);
  });

  it('counts object properties and nested root arrays consistently', () => {
    const input = { first: [{ id: 1 }, { id: 2 }], second: { id: 3 }, third: [{ id: 4 }] };
    expect(countJsonItems(input)).toBe(4);
    expect(toJsonItems(input)).toHaveLength(4);
  });

  it('counts primitive JSON values as one root entry', () => {
    expect(countJsonItems('value')).toBe(1);
    expect(countJsonItems(null)).toBe(1);
  });
});


describe('generic JSON fallback timestamp normalization', () => {
  it('normalizes only calendar-valid timezone-qualified ISO timestamps', () => {
    expect(parseKnownUtcTimestamp('2020-01-02T03:04:05+02:00'))
      .toBe('2020-01-02T01:04:05.000Z');
    expect(parseKnownUtcTimestamp('2020-02-29T23:59:59Z'))
      .toBe('2020-02-29T23:59:59.000Z');
  });

  it('leaves impossible dates, invalid offsets, and timezone-free strings raw', () => {
    expect(parseKnownUtcTimestamp('2020-02-30T03:04:05Z')).toBeNull();
    expect(parseKnownUtcTimestamp('2020-01-02T03:04:05+15:00')).toBeNull();
    expect(parseKnownUtcTimestamp('2020-01-02T03:04:05')).toBeNull();
    expect(parseKnownUtcTimestamp('15/10/2020 7:36 PM')).toBeNull();
  });

  it('continues to support unambiguous Unix seconds and milliseconds', () => {
    expect(parseKnownUtcTimestamp('1540000000')).toBe('2018-10-20T01:46:40.000Z');
    expect(parseKnownUtcTimestamp('1540000000000')).toBe('2018-10-20T01:46:40.000Z');
  });
});


describe('generic JSON fallback timestamp field aliases', () => {
  it('recognizes common Facebook creation and update timestamp keys recursively', () => {
    expect(findRawTimestamp({
      title: 'Synthetic archive record',
      data: [{ creation_timestamp: 1_700_000_000 }]
    })).toBe('1700000000');
    expect(findRawTimestamp({ metadata: { last_modified_timestamp: '2022-01-02T03:04:05Z' } }))
      .toBe('2022-01-02T03:04:05Z');
  });

  it('recognizes message and event timestamp aliases while leaving date fields raw', () => {
    expect(findRawTimestamp({ sent_timestamp: 1_700_000_000 })).toBe('1700000000');
    expect(findRawTimestamp({ event_time: '2020-02-30T10:00:00Z' })).toBe('2020-02-30T10:00:00Z');
    expect(parseKnownUtcTimestamp(findRawTimestamp({ event_time: '2020-02-30T10:00:00Z' })))
      .toBeNull();
  });
});
