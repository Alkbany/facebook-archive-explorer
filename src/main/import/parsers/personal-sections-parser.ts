import * as cheerio from 'cheerio';

export interface PersonalHtmlCardRecord {
  title: string;
  body: string | null;
  dateRaw: string | null;
  sourceCardIndex: number;
  /** Observed source layout for generic raw-text records; does not imply field semantics. */
  cardClass?: string;
}
export interface PersonalHtmlTableRecord {
  label: string; value: string; sourceRecordIndex: number; tableIndex: number; rowIndex: number;
}
export interface PersonalHtmlParseResult<T> {
  records: T[]; recognized: boolean; cardsFound: number; invalidCards: number;
}
function cleanText(value: string, limit: number): string {
  return value.replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, limit);
}

/** Parses reviewed HTML card layouts while excluding anchor URLs from preserved text. Payment History keeps only visible card values and does not infer transaction semantics. */
export function parseAdsOrAppsHtml(html: string, section: 'ads' | 'apps_and_websites' | 'marketplace' | 'groups' | 'saved_items_and_collections' | 'search_history' | 'payment_history'): PersonalHtmlParseResult<PersonalHtmlCardRecord> {
  const $ = cheerio.load(html);
  const cards = $('div.pam._3-95');
  const records: PersonalHtmlCardRecord[] = [];
  let invalidCards = 0;
  cards.each((sourceCardIndex, element) => {
    const card = $(element);
    const hasAdsActionLabel = section === 'ads' && card.find('div._2lek').length > 0;
    const titleSelector = hasAdsActionLabel ? 'div._2lek' : 'div._3-96._2pio';
    const title = cleanText(card.find(titleSelector).first().text(), 500);
    if (!title) { invalidCards += 1; return; }
    const dateRaw = cleanText(card.find('div._3-94._2lem').first().text(), 500);
    const bodyCard = card.clone();
    bodyCard.find(titleSelector).remove();
    bodyCard.find('div._3-94._2lem').remove();
    bodyCard.find('a').remove();
    const body = section === 'search_history' ? '' : cleanText(bodyCard.text(), 10_000);
    records.push({ title, body: body || null, dateRaw: dateRaw || null, sourceCardIndex });
  });
  if (section === 'groups' && records.length === 0) {
    // The schema-v2 Groups sample also contains a compact div._2pin list.
    // It exposes line-separated text but no reviewed field labels, so each
    // visible line is retained as a generic searchable value.
    const detailBlocks = $('div._2pin').filter((_index, element) =>
      $(element).parents('div._2pin').length === 0
    );
    let sourceRecordIndex = 0;
    invalidCards = 0;

    detailBlocks.each((_blockIndex, element) => {
      if (sourceRecordIndex >= 500) return;
      const block = $(element).clone();
      block.find('script, style').remove();
      block.find('br').each((_index, breakElement) => {
        $(breakElement).replaceWith('\n');
      });
      const lines = block.text()
        .split(/\r?\n/u)
        .map((line) => cleanText(line, 10_000))
        .filter(Boolean);

      if (lines.length === 0) {
        invalidCards += 1;
        return;
      }

      for (const line of lines) {
        records.push({
          title: 'Group export text',
          body: line,
          dateRaw: null,
          sourceCardIndex: sourceRecordIndex,
          cardClass: 'div._2pin'
        });
        sourceRecordIndex += 1;
        if (sourceRecordIndex >= 500) break;
      }
    });

    return {
      records,
      recognized: records.length > 0,
      cardsFound: detailBlocks.length,
      invalidCards
    };
  }

  return { records, recognized: cards.length > 0 && records.length > 0, cardsFound: cards.length, invalidCards };
}

/** Profile Information has one sampled key/value table using one TH and one TD per row. */
export function parseProfileInformationHtml(html: string): PersonalHtmlParseResult<PersonalHtmlTableRecord> {
  const $ = cheerio.load(html);
  const tables = $('table._4nkx');
  const records: PersonalHtmlTableRecord[] = [];
  let invalidCards = 0;
  let sourceRecordIndex = 0;
  tables.each((tableIndex, tableElement) => {
    $(tableElement).find('tr').each((rowIndex, rowElement) => {
      const row = $(rowElement);
      const headers = row.children('th');
      const cells = row.children('td');
      if (headers.length !== 1 || cells.length !== 1) return;
      const label = cleanText(headers.first().text(), 500);
      const value = cleanText(cells.first().text(), 10_000);
      if (!label || !value) { invalidCards += 1; return; }
      records.push({ label, value, sourceRecordIndex, tableIndex, rowIndex });
      sourceRecordIndex += 1;
    });
  });
  return { records, recognized: records.length > 0, cardsFound: records.length + invalidCards, invalidCards };
}

/** About You is sampled as a sensitive two-cell-per-row HTML table. */
export function parseAboutYouHtml(html: string): PersonalHtmlParseResult<PersonalHtmlTableRecord> {
  const $ = cheerio.load(html);
  const tables = $('table.uiGrid._51mz');
  const records: PersonalHtmlTableRecord[] = [];
  let invalidCards = 0;
  let sourceRecordIndex = 0;
  tables.each((tableIndex, tableElement) => {
    $(tableElement).find('tr').each((rowIndex, rowElement) => {
      const cells = $(rowElement).children('td');
      if (cells.length !== 2) return;
      const label = cleanText($(cells[0]).text(), 500);
      const value = cleanText($(cells[1]).text(), 10_000);
      if (!label || !value) { invalidCards += 1; return; }
      records.push({ label, value, sourceRecordIndex, tableIndex, rowIndex });
      sourceRecordIndex += 1;
    });
  });
  return { records, recognized: records.length > 0, cardsFound: records.length + invalidCards, invalidCards };
}
