import { describe, expect, it } from 'vitest';
import { parseEventsHtml } from '../src/main/import/parsers/events-parser';

describe('sampled Events HTML parser', () => {
  it('extracts visible event text and the raw date without retaining decorative or active content', () => {
    const html = `
      <div class="pam _3-95">
        <div class="_2let">
          <div class="_3-95">
            <div class="_3-94 _2lem">  Friday, 4 PM  </div>
            <p>Responded to <strong>Alexandria Community Event</strong></p>
            <img src="https://example.invalid/private.jpg" alt="not archive text">
            <script>window.location = "https://example.invalid";</script>
            <button>Ignore this button</button>
          </div>
        </div>
      </div>
    `;
    expect(parseEventsHtml(html)).toEqual({
      records: [{
        title: 'Responded to Alexandria Community Event',
        dateRaw: 'Friday, 4 PM',
        sourceCardIndex: 0
      }],
      recognized: true,
      cardsFound: 1,
      invalidCards: 0
    });
  });

  it('counts cards with no supported visible content but does not invent records', () => {
    const html = `
      <div class="pam _3-95"><div class="_2let"><div class="_3-95">
        <div class="_3-94 _2lem">Raw date only</div>
        <img src="https://example.invalid/empty.jpg">
      </div></div></div>
      <div class="pam _3-95"><div class="_2let"><div class="_3-95">
        <p>A second real event card</p>
      </div></div></div>
    `;
    expect(parseEventsHtml(html)).toMatchObject({
      records: [{ title: 'A second real event card', dateRaw: null, sourceCardIndex: 1 }],
      recognized: true,
      cardsFound: 2,
      invalidCards: 1
    });
  });

  it('does not claim recognition for unrelated HTML or similarly named non-nested cards', () => {
    expect(parseEventsHtml('<div class="pam _3-95"><p>Unrelated card</p></div>')).toEqual({
      records: [],
      recognized: false,
      cardsFound: 0,
      invalidCards: 0
    });
  });
});
