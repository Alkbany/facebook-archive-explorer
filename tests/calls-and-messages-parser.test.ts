import { describe, expect, it } from 'vitest';
import { parseCallsAndMessagesHtml } from '../src/main/import/parsers/calls-and-messages-parser';

describe('Calls and Messages HTML parser', () => {
  it('extracts sampled call cards and preserves raw details without interpreting dates', () => {
    const html = `<html><body>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic Caller One</div>
        <div class="_3-94 _2lem">Raw call date one</div>
        <div class="_2let"><div class="_3-8o"><div>Audio call · 12 minutes</div></div></div>
      </div>
      <div class="pam _3-95">
        <div class="_3-96 _2pio">Synthetic Caller Two</div>
        <div class="_3-94 _2lem">Raw call date two</div>
        <div class="_2let"><div class="_3-8o"><div>Missed video call</div></div></div>
      </div>
    </body></html>`;

    const parsed = parseCallsAndMessagesHtml(html);
    expect(parsed).toMatchObject({ recognized: true, cardsFound: 2, invalidCards: 0 });
    expect(parsed.records).toEqual([
      {
        title: 'Synthetic Caller One',
        body: 'Audio call · 12 minutes',
        dateRaw: 'Raw call date one',
        sourceCardIndex: 0
      },
      {
        title: 'Synthetic Caller Two',
        body: 'Missed video call',
        dateRaw: 'Raw call date two',
        sourceCardIndex: 1
      }
    ]);
  });

  it('rejects cards that do not match the sampled call-details structure', () => {
    const parsed = parseCallsAndMessagesHtml(`<div class="pam _3-95">
      <div class="_3-96 _2pio">Synthetic name only</div>
    </div>`);
    expect(parsed).toMatchObject({
      records: [],
      recognized: false,
      cardsFound: 0,
      invalidCards: 0
    });
  });
});
