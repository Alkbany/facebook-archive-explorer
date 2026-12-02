import * as cheerio from 'cheerio';

export interface EventsHtmlRecord {
  title: string;
  dateRaw: string | null;
  sourceCardIndex: number;
}

export interface EventsHtmlParseResult {
  records: EventsHtmlRecord[];
  recognized: boolean;
  cardsFound: number;
  invalidCards: number;
}

function cleanText(value: string, limit: number): string {
  return value.replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, limit);
}

/** Parses the sampled nested Events card without inferring unexported fields. */
export function parseEventsHtml(html: string): EventsHtmlParseResult {
  const $ = cheerio.load(html);
  const cards = $('div.pam._3-95').filter((_index, element) =>
    $(element).find('div._2let > div._3-95').length > 0
  );
  const records: EventsHtmlRecord[] = [];
  let invalidCards = 0;

  cards.each((sourceCardIndex, element) => {
    const content = $(element).find('div._2let > div._3-95').first().clone();
    const dateRaw = cleanText(content.find('div._3-94._2lem').first().text(), 500);
    content.find(
      'div._3-94._2lem, hr, img, script, style, noscript, svg, button, input, select, textarea, template, [hidden], [aria-hidden="true"]'
    ).remove();
    const title = cleanText(content.text(), 10_000);
    if (!title) {
      invalidCards += 1;
      return;
    }
    records.push({ title, dateRaw: dateRaw || null, sourceCardIndex });
  });

  return {
    records,
    recognized: cards.length > 0 && records.length > 0,
    cardsFound: cards.length,
    invalidCards
  };
}
