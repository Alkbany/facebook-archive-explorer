import { describe, expect, it } from 'vitest';
import { parsePagesHtml } from '../src/main/import/parsers/pages-parser';

describe('Pages HTML parser', () => {
  it('extracts one record per sampled page card with raw date and source order', () => {
    const html = `<html><body>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic Page Name</div>
        <div class="_3-94 _2lem">Raw page activity date</div>
        <div class="_3-96 _2let">Page activity detail</div>
      </div>
    </body></html>`;
    const parsed = parsePagesHtml(html);
    expect(parsed).toMatchObject({ recognized: true, cardsFound: 1, invalidCards: 0 });
    expect(parsed.records).toEqual([{
      title: 'Synthetic Page Name',
      body: 'Page activity detail',
      dateRaw: 'Raw page activity date',
      sourceCardIndex: 0
    }]);
  });

  it('leaves unrecognized HTML to generic fallback', () => {
    const parsed = parsePagesHtml('<html><body><div>Unrelated page content</div></body></html>');
    expect(parsed).toMatchObject({ recognized: false, records: [], cardsFound: 0, invalidCards: 0 });
  });
});
