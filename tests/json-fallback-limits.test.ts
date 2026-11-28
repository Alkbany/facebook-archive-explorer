import { describe, expect, it } from 'vitest';
import { countJsonItems, toJsonItems } from '../src/main/import/pipeline/json-importer';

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
