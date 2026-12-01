import { describe, expect, it } from 'vitest';
import { parseEventsHtml } from '../src/main/import/parsers/events-parser';

describe('Events HTML parser', () => {
  it('extracts visible event text and raw date from sampled nested cards', () => {
    const html = `<div class="pam _3-95">
      <div class="_2let"><div class="_3-95">
        <div class="_3-94 _2lem">Raw event date one</div>
        <a href="https://example.invalid/event">Synthetic event activity one</a>
      </div></div>
    </div>
    <div class="pam _3-95">
      <div class="_2let"><div class="_3-95">
        <div class="_3-94 _2lem">Raw event date two</div>
        Synthetic event activity two
      </div></div>
    </div>`;
    const parsed = parseEventsHtml(html);
    expect(parsed).toMatchObject({ recognized: true, cardsFound: 2, invalidCards: 0 });
    expect(parsed.records).toEqual([
      { title: 'Synthetic event activity one', dateRaw: 'Raw event date one', sourceCardIndex: 0 },
      { title: 'Synthetic event activity two', dateRaw: 'Raw event date two', sourceCardIndex: 1 }
    ]);
  });

  it('leaves unrelated Events HTML to generic fallback', () => {
    expect(parseEventsHtml('<div>unrelated event content</div>')).toMatchObject({
      recognized: false, records: [], cardsFound: 0, invalidCards: 0
    });
  });
});
