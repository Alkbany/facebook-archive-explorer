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

  it('preserves the sampled page heading and secondary detail-card layout', () => {
    const html = \`<html><body>
      <div class="_218o">
        <div class="_2t-e"><div class="_4kny">
          <h1 class="_19ea"><a class="_19eb" href="https://example.invalid/page">
            <span class="_2md">Synthetic Page Heading</span>
          </a></h1>
        </div></div>
      </div>
      <div class="_3a_u">
        <div class="_3-8y _3-95">
          <div class="_3b0c">
            <div class="_3b0d">First visible page detail</div>
            <div class="_3b0e">Second visible page detail</div>
            <div class="_72m4 fsm"><a href="https://example.invalid/external">Do not retain this URL</a></div>
          </div>
          <div class="_3z-t"><img src="photos/private.jpg" /></div>
        </div>
        <div class="_4t5n">
          <div class="pam _3-95">
            <div class="_3-94 _2lem">Raw page activity date</div>
            <div class="_3-96 _2pio">Synthetic Page Activity</div>
            <div class="_3-96 _2let">Page activity detail</div>
          </div>
        </div>
      </div>
    </body></html>\`;

    const parsed = parsePagesHtml(html);
    expect(parsed).toMatchObject({ recognized: true, cardsFound: 3, invalidCards: 0 });
    expect(parsed.records).toEqual([
      {
        title: 'Page heading',
        body: 'Synthetic Page Heading',
        dateRaw: null,
        sourceCardIndex: 0,
        cardClass: 'h1._19ea'
      },
      {
        title: 'Page export text',
        body: 'First visible page detail Second visible page detail',
        dateRaw: null,
        sourceCardIndex: 1,
        cardClass: 'div._3-8y._3-95'
      },
      {
        title: 'Synthetic Page Activity',
        body: 'Page activity detail',
        dateRaw: 'Raw page activity date',
        sourceCardIndex: 2
      }
    ]);
    expect(JSON.stringify(parsed.records)).not.toContain('example.invalid');
    expect(JSON.stringify(parsed.records)).not.toContain('private.jpg');
  });

  it('leaves unrecognized HTML to generic fallback', () => {
    const parsed = parsePagesHtml('<html><body><div>Unrelated page content</div></body></html>');
    expect(parsed).toMatchObject({ recognized: false, records: [], cardsFound: 0, invalidCards: 0 });
  });
});
