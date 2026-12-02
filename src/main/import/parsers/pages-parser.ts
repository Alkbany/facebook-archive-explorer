import * as cheerio from 'cheerio';

export interface PagesHtmlRecord {
  title: string;
  body: string | null;
  dateRaw: string | null;
  sourceCardIndex: number;
  cardClass?: string;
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
  const records: PagesHtmlRecord[] = [];
  let invalidCards = 0;

  // The schema-v2 sample includes a page-level H1 outside the repeated cards.
  // Keep its visible text with a neutral label; do not retain the anchor URL.
  const pageHeading = $('h1._19ea').first();
  const headingText = pageHeading.text().replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 500);
  if (headingText) {
    records.push({
      title: 'Page heading',
      body: headingText,
      dateRaw: null,
      sourceCardIndex: records.length,
      cardClass: 'h1._19ea'
    });
  }

  // A second observed page-detail card is not a pam card and has no reviewed
  // field selectors. Preserve its visible non-link text as a generic record.
  const detailBlocks = $('div._3-8y._3-95').filter((_index, element) =>
    $(element).parents('div._3-8y._3-95').length === 0
  );
  detailBlocks.each((_index, element) => {
    const detail = $(element).clone();
    detail.find('a, img, script, style').remove();
    detail.find('div, span, p').each((_childIndex, child) => {
      $(child).prepend(' ').append(' ');
    });
    const body = detail.text().replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 10_000);
    if (!body) {
      invalidCards += 1;
      return;
    }
    records.push({
      title: 'Page export text',
      body,
      dateRaw: null,
      sourceCardIndex: records.length,
      cardClass: 'div._3-8y._3-95'
    });
  });

  const cards = $('div.pam._3-95').filter((_index, element) =>
    $(element).find('div._3-96._2pio').length > 0
  );
  cards.each((_index, element) => {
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
    records.push({
      title,
      body: body || null,
      dateRaw: dateRaw || null,
      sourceCardIndex: records.length
    });
  });

  return {
    records,
    recognized: records.length > 0,
    cardsFound: (headingText ? 1 : 0) + detailBlocks.length + cards.length,
    invalidCards
  };
}
