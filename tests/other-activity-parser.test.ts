import { describe, expect, it } from 'vitest';
import { parseOtherActivityHtml } from '../src/main/import/parsers/other-activity-parser';

describe('Other Activity HTML parser', () => {
  it('extracts one searchable record per sampled activity card', () => {
    const html = `<html><body>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic activity title one</div>
        <div class="_3-94 _2lem">Raw activity date one</div>
        <div class="_3b0c"><div class="_3b0d">Synthetic activity detail one</div></div>
      </div>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic activity title two</div>
        <div class="_3-94 _2lem">Raw activity date two</div>
        <div class="_3b0c"><div class="_3b0e">Synthetic activity detail two</div></div>
      </div>
    </body></html>`;

    const parsed = parseOtherActivityHtml(html);
    expect(parsed).toMatchObject({
      recognized: true,
      cardsFound: 2,
      invalidCards: 0
    });
    expect(parsed.records).toEqual([
      expect.objectContaining({
        title: 'Synthetic activity title one',
        body: 'Synthetic activity detail one',
        dateRaw: 'Raw activity date one',
        sourceCardIndex: 0
      }),
      expect.objectContaining({
        title: 'Synthetic activity title two',
        body: 'Synthetic activity detail two',
        dateRaw: 'Raw activity date two',
        sourceCardIndex: 1
      })
    ]);
  });

  it('rejects unrelated or ambiguous cards so generic fallback can preserve them', () => {
    const parsed = parseOtherActivityHtml(`<div class="pam _3-95">
      <div class="_3-94 _2lem">Date without a title</div>
    </div>`);
    expect(parsed.recognized).toBe(false);
    expect(parsed.cardsFound).toBe(1);
    expect(parsed.invalidCards).toBe(1);
  });
});
