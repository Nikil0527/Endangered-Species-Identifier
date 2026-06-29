import fetch from "node-fetch";

// last-resort photo source when neither Wikipedia's lead image nor Wikidata's P18 has one
export async function getGoogleImageUrl(query) {
  const apiKey = process.env.GOOGLE_CUSTOM_SEARCH_API_KEY;
  const cx = process.env.GOOGLE_CUSTOM_SEARCH_CX;
  if (!apiKey || !cx) return null; // not configured - skip silently, not fatal

  try {
    const res = await fetch(
      `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${cx}&q=${encodeURIComponent(
        query
      )}&searchType=image&num=1&safe=active`
    );
    if (!res.ok) return null;

    const data = await res.json();
    return data.items?.[0]?.link ?? null;
  } catch {
    return null;
  }
}
