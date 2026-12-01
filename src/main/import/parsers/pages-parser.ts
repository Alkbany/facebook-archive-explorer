import * as cheerio from 'cheerio';

export interface PagesHtmlRecord {
  title: string;
  body: string | null;
  dateRaw: string | null;
  sourceCardIndex: number;
}

export interface PagesHtmlParseResult {
  records: PagesHtmlRecord[];
  recognized: boolean;
  cardsFound: number;
  invalidCards: number;
}

/**
 * Parses the sampled Pages HTML card variant: div.pam._3-95 with a title in
 * div._3-96._2pio and an optional raw date in div._3-94._2lem.
 */
export function parsePagesHtml(html: string): PagesHtmlParseResult {
  const $ = cheerio.load(html);
  const cards = $('div.pam._3-95').filter((_index, element) => $(element).find('div._3-96._2pio').length > 0);
  const records: PagesHtmlRecord[] = [];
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
    const bodyCard = card.clone();
    bodyCard.find('div._3-96._2pio').remove();
    bodyCard.find('div._3-94._2lem').remove();
    const body = bodyCard.text().replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 10_000);
    records.push({ title, body: body || null, dateRaw: dateRaw || null, sourceCardIndex });
  });

  return {
    records,
    recognized: cards.length > 0 && records.length > 0,
    cardsFound: cards.length,
    invalidCards
  };
}
