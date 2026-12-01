import { describe, expect, it } from 'vitest';
import { parseFollowingFollowersHtml } from '../src/main/import/parsers/following-followers-parser';

describe('Following and Followers HTML parser', () => {
  it('parses sampled relationship cards with the observed name and date classes', () => {
    const html = `<!doctype html><html><body>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic Followed Account</div>
        <div class="_3-94 _2lem"><a href="https://example.invalid/profile">Raw exported date</a></div>
      </div>
      <div class="pam _3-95">
        <div class="_2lek">Synthetic Follower Account</div>
        <div class="_3-94 _2lem">Second raw date</div>
      </div>
    </body></html>`;

    const parsed = parseFollowingFollowersHtml(html);
    expect(parsed.recognized).toBe(true);
    expect(parsed.cardsFound).toBe(2);
    expect(parsed.invalidCards).toBe(0);
    expect(parsed.records).toEqual([
      { title: 'Synthetic Followed Account', dateRaw: 'Raw exported date', sourceCardIndex: 0 },
      { title: 'Synthetic Follower Account', dateRaw: 'Second raw date', sourceCardIndex: 1 }
    ]);
  });

  it('does not import external profile URLs as account names', () => {
    const parsed = parseFollowingFollowersHtml(`<div class="pam _3-95">
      <div class="_3-94 _2lem"><a href="https://example.invalid/profile">Raw date</a></div>
    </div>`);

    expect(parsed.recognized).toBe(false);
    expect(parsed.records).toEqual([]);
    expect(parsed.invalidCards).toBe(1);
  });

  it('leaves unrelated HTML to the generic fallback', () => {
    const parsed = parseFollowingFollowersHtml('<html><body><div>Unrelated content</div></body></html>');
    expect(parsed).toEqual({
      records: [],
      recognized: false,
      cardsFound: 0,
      invalidCards: 0
    });
  });
});
