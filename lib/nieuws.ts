const NIEUWS_FEED_URL = "https://www.winter3daagse.nl/feed/";

const MAX_HEADLINES = 12;

export type NieuwsFetchResult =
  | { ok: true; items: string[]; source: string }
  | { ok: false; message: string };

function decodeXmlEntities(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#38;/g, "&")
    .replace(/&#(\d+);/g, (_, code) =>
      String.fromCharCode(Number.parseInt(code, 10)),
    )
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) =>
      String.fromCharCode(Number.parseInt(code, 16)),
    )
    .trim();
}

function extractTitles(xml: string): string[] {
  const titles: string[] = [];
  const itemBlocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];

  for (const block of itemBlocks) {
    const match = block.match(/<title>([\s\S]*?)<\/title>/i);
    if (!match) continue;
    const title = decodeXmlEntities(match[1]).replace(/\s+/g, " ").trim();
    if (!title) continue;
    if (titles.includes(title)) continue;
    titles.push(title);
    if (titles.length >= MAX_HEADLINES) break;
  }

  return titles;
}

/** Haalt recente koppen op van winter3daagse.nl (RSS). */
export async function fetchNieuwsHeadlines(): Promise<NieuwsFetchResult> {
  try {
    const response = await fetch(NIEUWS_FEED_URL, {
      cache: "no-store",
      headers: {
        Accept: "application/rss+xml, application/xml, text/xml, */*",
        "User-Agent": "Winter3Daagse-Visual-Radio/0.1",
      },
    });

    if (!response.ok) {
      return {
        ok: false,
        message: `Nieuwsfeed niet bereikbaar (HTTP ${response.status}).`,
      };
    }

    const xml = await response.text();
    const items = extractTitles(xml);

    if (items.length === 0) {
      return {
        ok: false,
        message: "Geen nieuwskoppen gevonden in de feed.",
      };
    }

    return {
      ok: true,
      items,
      source: "winter3daagse.nl",
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Nieuws ophalen mislukt: ${err.message}`
          : "Nieuws ophalen mislukt.",
    };
  }
}
