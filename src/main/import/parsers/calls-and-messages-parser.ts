import * as cheerio from 'cheerio';

export interface CallsAndMessagesHtmlRecord {
  title: string;
  body: string | null;
  dateRaw: string | null;
  sourceCardIndex: number;
}

export interface CallsAndMessagesHtmlParseResult {
  records: CallsAndMessagesHtmlRecord[];
  recognized: boolean;
  cardsFound: number;
  invalidCards: number;
}

/**
 * Parses the sampled Calls and Messages HTML cards. The reviewed structure
 * repeats div.pam._3-95 cards with a title node, raw date node, and details
 * under div._2let. The content is classified as sensitive and never indexed.
 */
export function parseCallsAndMessagesHtml(html: string): CallsAndMessagesHtmlParseResult {
  const $ = cheerio.load(html);
  const cards = $('div.pam._3-95').filter((_index, element) => $(element).find('div._2let').length > 0);
  const records: CallsAndMessagesHtmlRecord[] = [];
  let invalidCards = 0;

  cards.each((sourceCardIndex, element) => {
    const card = $(element);
    const title = card.find('div._3-96._2pio').first().text()
      .replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 500);
    if (!title) {
      invalidCards += 1;
      return;
    }

    const dateRaw = card.find('div._3-94._2lem').first().text()
      .replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim();
    const body = card.find('div._2let').first().text()
      .replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 10_000);

    records.push({
      title,
      body: body || null,
      dateRaw: dateRaw || null,
      sourceCardIndex
    });
  });

  return {
    records,
    recognized: cards.length > 0 && records.length > 0,
    cardsFound: cards.length,
    invalidCards
  };
}
