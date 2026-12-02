import { describe, expect, it } from 'vitest';
import { parseAboutYouHtml, parseAdsOrAppsHtml, parseProfileInformationHtml } from '../src/main/import/parsers/personal-sections-parser';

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

  it('parses the alternate Ads card layout using its sampled title selector', () => {
    const parsed = parseAdsOrAppsHtml(`<div class="pam _3-95">
      <div class="_3-96 _2pio">Synthetic alternate ad title</div>
      <div class="_3-94 _2lem">Raw alternate ad date</div>
      <div class="_3-96 _2let">Alternate ad details</div>
    </div>`, 'ads');
    expect(parsed.records).toEqual([{
      title: 'Synthetic alternate ad title', body: 'Alternate ad details',
      dateRaw: 'Raw alternate ad date', sourceCardIndex: 0
    }]);
  });

  it('parses Marketplace cards using the sampled title and details selectors', () => {
    const parsed = parseAdsOrAppsHtml(`<div class="pam _3-95">
      <div class="_3-96 _2pio">Synthetic marketplace listing</div>
      <div class="_3-94 _2lem">Raw listing date</div>
      <div class="_3-96 _2let">Listing details</div>
    </div>`, 'marketplace');
    expect(parsed.records).toEqual([{
      title: 'Synthetic marketplace listing', body: 'Listing details',
      dateRaw: 'Raw listing date', sourceCardIndex: 0
    }]);
  });

  it('parses the sampled Groups HTML membership cards', () => {
    const parsed = parseAdsOrAppsHtml(`<div class="pam _3-95">
      <div class="_3-96 _2pio">Synthetic joined group</div>
      <div class="_3-94 _2lem">Raw group date</div>
    </div>`, 'groups');
    expect(parsed).toMatchObject({ recognized: true, cardsFound: 1, invalidCards: 0 });
    expect(parsed.records).toEqual([{
      title: 'Synthetic joined group', body: null,
      dateRaw: 'Raw group date', sourceCardIndex: 0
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

  it('parses the sampled Saved Items HTML cards and drops anchor content', () => {
    const parsed = parseAdsOrAppsHtml(`<div class="pam _3-95">
      <div class="_3-96 _2pio">Synthetic saved item title</div>
      <div class="_3-94 _2lem">Raw saved item date</div>
      <div class="_3-96 _2let">Visible saved item details</div>
      <a href="https://example.invalid/saved-item">External link label</a>
    </div>`, 'saved_items_and_collections');

    expect(parsed).toMatchObject({ recognized: true, cardsFound: 1, invalidCards: 0 });
    expect(parsed.records).toEqual([{
      title: 'Synthetic saved item title',
      body: 'Visible saved item details',
      dateRaw: 'Raw saved item date',
      sourceCardIndex: 0
    }]);
  });

  it('parses sampled Search History cards as title/date only', () => {
    const parsed = parseAdsOrAppsHtml(`<div class="pam _3-95">
      <div class="_3-96 _2pio">Synthetic search query</div>
      <div class="_3-94 _2lem">Raw search date</div>
      <a href="https://example.invalid/search">External context label</a>
    </div>`, 'search_history');

    expect(parsed).toMatchObject({ recognized: true, cardsFound: 1, invalidCards: 0 });
    expect(parsed.records).toEqual([{
      title: 'Synthetic search query',
      body: null,
      dateRaw: 'Raw search date',
      sourceCardIndex: 0
    }]);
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

  it('parses only the sampled Profile Information TH/TD table rows', () => {
    const parsed = parseProfileInformationHtml(`<div class="pam uiBoxWhite">
      <table class="_4nkx"><tbody>
        <tr><th>Profile label</th><td>Profile value</td></tr>
        <tr><th>Another label</th><td>Another value</td></tr>
      </tbody></table>
    </div>`);
    expect(parsed).toMatchObject({ recognized: true, cardsFound: 2, invalidCards: 0 });
    expect(parsed.records).toEqual([
      { label: 'Profile label', value: 'Profile value', sourceRecordIndex: 0, tableIndex: 0, rowIndex: 0 },
      { label: 'Another label', value: 'Another value', sourceRecordIndex: 1, tableIndex: 0, rowIndex: 1 }
    ]);
    expect(parseProfileInformationHtml('<table class="uiGrid _51mz"><tr><td>one</td></tr></table>').recognized).toBe(false);
  });

  it('does not recognize unrelated pages or malformed rows', () => {
    expect(parseAdsOrAppsHtml('<div>unrelated</div>', 'ads').recognized).toBe(false);
    expect(parseAboutYouHtml('<table><tr><td>one cell</td></tr></table>').recognized).toBe(false);
  });
});
