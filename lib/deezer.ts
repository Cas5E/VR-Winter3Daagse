export type DeezerAlbumArt = {
  coverUrl: string;
  coverUrlBig: string;
  album: string;
};

const cache = new Map<string, DeezerAlbumArt | null>();

function norm(value: string) {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cacheKey(artist: string, title: string) {
  return `${norm(artist)}|${norm(title)}`;
}

function readCover(track: Record<string, unknown>): DeezerAlbumArt | null {
  const album = track.album as Record<string, unknown> | undefined;
  const cover =
    (typeof album?.cover_medium === "string" && album.cover_medium) ||
    (typeof album?.cover === "string" && album.cover) ||
    "";
  if (!cover) return null;
  const coverUrlBig =
    (typeof album?.cover_big === "string" && album.cover_big) ||
    (typeof album?.cover_xl === "string" && album.cover_xl) ||
    cover;
  return {
    coverUrl: cover,
    coverUrlBig,
    album: typeof album?.title === "string" ? album.title : "",
  };
}

function scoreTrack(
  track: Record<string, unknown>,
  artist: string,
  title: string,
) {
  const trackTitle = typeof track.title === "string" ? track.title : "";
  const trackArtist =
    typeof (track.artist as { name?: string } | undefined)?.name === "string"
      ? (track.artist as { name: string }).name
      : "";
  const wantTitle = norm(title);
  const wantArtist = norm(artist);
  const gotTitle = norm(trackTitle);
  const gotArtist = norm(trackArtist);
  let score = 0;
  if (gotTitle === wantTitle) score += 4;
  else if (gotTitle.includes(wantTitle) || wantTitle.includes(gotTitle)) score += 2;
  if (gotArtist === wantArtist) score += 4;
  else if (gotArtist.includes(wantArtist) || wantArtist.includes(gotArtist))
    score += 2;
  return score;
}

async function searchDeezer(query: string): Promise<Record<string, unknown>[]> {
  const url = new URL("https://api.deezer.com/search");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "8");

  const response = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(800),
  });
  if (!response.ok) return [];
  const json = (await response.json()) as { data?: unknown };
  return Array.isArray(json.data)
    ? json.data.filter((item): item is Record<string, unknown> =>
        Boolean(item && typeof item === "object"),
      )
    : [];
}

/**
 * Albumhoes via de publieke Deezer-zoek-API, medium (250×250).
 * Geen API-key nodig. Resultaten worden in-process gecached.
 */
export async function lookupDeezerCover(
  artist: string,
  title: string,
): Promise<DeezerAlbumArt | null> {
  const a = artist.trim();
  const t = title.trim();
  if (!a || !t) return null;

  const key = cacheKey(a, t);
  if (cache.has(key)) return cache.get(key) ?? null;

  try {
    const quoted = await searchDeezer(`artist:"${a}" track:"${t}"`);
    const loose = quoted.length ? quoted : await searchDeezer(`${a} ${t}`);
    if (!loose.length) {
      cache.set(key, null);
      return null;
    }

    const ranked = [...loose].sort(
      (left, right) => scoreTrack(right, a, t) - scoreTrack(left, a, t),
    );
    const best = ranked[0];
    if (!best || scoreTrack(best, a, t) < 2) {
      cache.set(key, null);
      return null;
    }

    const cover = readCover(best);
    cache.set(key, cover);
    return cover;
  } catch {
    return null;
  }
}
