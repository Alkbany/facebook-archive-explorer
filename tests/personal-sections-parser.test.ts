import { describe, expect, it } from 'vitest';
import { parseAboutYouHtml, parseAdsOrAppsHtml } from '../src/main/import/parsers/personal-sections-parser';

describe('sampled personal section HTML parsers', () => {
  it('parses Ads cards using the sampled action label and raw date selectors', () => {
    const parsed = parseAdsOrAppsHtml(`<div class="pam _3-95">
      <div class="_2lek">Synthetic ad preference</div>
      <div class="_3-94 _2lem">Raw ad date</div>
      <div>Visible ad detail</div><a href="https://example.invalid/private">External link label</a>
    </div>`, 'ads');
    expect(parsed).toMatchObject({ recognized: true, cardsFound: 1, invalidCards: 0 });
    expect(parsed.records).toEqual([{
      title: 'Synthetic ad preference', body: 'Visible ad detail',
      dateRaw: 'Raw ad date', sourceCardIndex: 0
    }]);
  });

  it('parses Apps and Websites cards using the sampled title selector', () => {
    const parsed = parseAdsOrAppsHtml(`<div class="pam _3-95">
      <div class="_3-96 _2pio">Synthetic connected app</div>
      <div class="_3-94 _2lem">Raw app activity date</div>
      <div>Visible app activity</div>
    </div>`, 'apps_and_websites');
    expect(parsed.records).toEqual([{
      title: 'Synthetic connected app', body: 'Visible app activity',
      dateRaw: 'Raw app activity date', sourceCardIndex: 0
    }]);
    expect(parsed.recognized).toBe(true);
  });

  it('parses About You as sensitive two-cell table rows', () => {
    const parsed = parseAboutYouHtml(`<table class="uiGrid _51mz"><tbody>
      <tr><td>Contact label</td><td>Private value</td></tr>
      <tr><td>Profile label</td><td>Profile value</td></tr>
    </tbody></table>`);
    expect(parsed).toMatchObject({ recognized: true, cardsFound: 2, invalidCards: 0 });
    expect(parsed.records).toEqual([
      { label: 'Contact label', value: 'Private value', sourceRecordIndex: 0, tableIndex: 0, rowIndex: 0 },
      { label: 'Profile label', value: 'Profile value', sourceRecordIndex: 1, tableIndex: 0, rowIndex: 1 }
    ]);
  });

  it('does not recognize unrelated pages or malformed rows', () => {
    expect(parseAdsOrAppsHtml('<div>unrelated</div>', 'ads').recognized).toBe(false);
    expect(parseAboutYouHtml('<table><tr><td>one cell</td></tr></table>').recognized).toBe(false);
  });
});
