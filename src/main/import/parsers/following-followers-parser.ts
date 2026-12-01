import * as cheerio from 'cheerio';

export interface FollowingFollowersHtmlRecord {
  title: string;
  dateRaw: string | null;
  sourceCardIndex: number;
}

export interface FollowingFollowersHtmlParseResult {
  records: FollowingFollowersHtmlRecord[];
  recognized: boolean;
  cardsFound: number;
  invalidCards: number;
}

/**
 * Parses the two sampled Facebook relationship-card variants. The anonymized
 * structure sample shows repeated div.pam._3-95 cards, a name in either
 * div._3-96._2pio or a direct div._2lek child, and an optional date in
 * div._3-94._2lem. No href or external profile URL is imported.
 */
export function parseFollowingFollowersHtml(html: string): FollowingFollowersHtmlParseResult {
  const $ = cheerio.load(html);
  const cards = $('div.pam._3-95');
  const records: FollowingFollowersHtmlRecord[] = [];
  let invalidCards = 0;

  cards.each((sourceCardIndex, element) => {
    const card = $(element);
    const nameElement = card.find('div._3-96._2pio').first();
    const alternateNameElement = card.children('div._2lek').first();
    const rawName = nameElement.text().trim() || alternateNameElement.text().trim();
    const title = rawName.replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 500);
    if (!title) {
      invalidCards += 1;
      return;
    }

    const rawDate = card.find('div._3-94._2lem').first().text()
      .replace(/\u00a0/gu, ' ').replace(/\s+/gu, ' ').trim();
    records.push({
      title,
      dateRaw: rawDate || null,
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
