import { describe, expect, it } from 'vitest';

const MAX_JSON_RECORDS_PER_FILE = 5000;

function countRootItems(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (typeof value !== 'object' || value === null) return 1;
  return Object.values(value as Record<string, unknown>)
    .reduce((count, child) => count + (Array.isArray(child) ? child.length : 1), 0);
}

function boundedRootItems(value: unknown): unknown[] {
  const output: unknown[] = [];
  if (Array.isArray(value)) return value.slice(0, MAX_JSON_RECORDS_PER_FILE);
  if (typeof value !== 'object' || value === null) return [value];
  for (const child of Object.values(value as Record<string, unknown>)) {
    if (Array.isArray(child)) {
      for (const item of child) {
        if (output.length >= MAX_JSON_RECORDS_PER_FILE) return output;
        output.push(item);
      }
    } else {
      if (output.length >= MAX_JSON_RECORDS_PER_FILE) return output;
      output.push(child);
    }
  }
  return output;
}

describe('generic JSON fallback record limits', () => {
  it('does not report truncation when a file contains exactly 5,000 root entries', () => {
    const input = Array.from({ length: MAX_JSON_RECORDS_PER_FILE }, (_, index) => ({ index }));
    expect(countRootItems(input)).toBe(5000);
    expect(boundedRootItems(input)).toHaveLength(5000);
    expect(countRootItems(input) > MAX_JSON_RECORDS_PER_FILE).toBe(false);
  });

  it('reports the exact number omitted when an array exceeds the limit', () => {
    const input = Array.from({ length: 5007 }, (_, index) => ({ index }));
    expect(countRootItems(input) - boundedRootItems(input).length).toBe(7);
  });

  it('counts object properties and nested root arrays consistently', () => {
    const input = { first: [{ id: 1 }, { id: 2 }], second: { id: 3 }, third: [{ id: 4 }] };
    expect(countRootItems(input)).toBe(4);
    expect(boundedRootItems(input)).toHaveLength(4);
  });

  it('counts primitive JSON values as one root entry', () => {
    expect(countRootItems('value')).toBe(1);
    expect(countRootItems(null)).toBe(1);
  });
});
