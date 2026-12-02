import { describe, expect, it } from 'vitest';
import { getArchiveMediaUrl } from '../src/shared/archive/media-url';

describe('local archive media URL', () => {
  it('builds an application-owned stream URL for a valid media ID', () => {
    expect(getArchiveMediaUrl(1)).toBe('archive-media://media/1');
    expect(getArchiveMediaUrl(42)).toBe('archive-media://media/42');
  });

  it('rejects invalid IDs rather than constructing an unsafe path', () => {
    for (const value of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => getArchiveMediaUrl(value)).toThrow(RangeError);
    }
  });
});
