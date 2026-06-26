import fetch from "node-fetch";

// fetches a short descriptive summary + photo for a species, since Vision/IUCN
// only provide identification and status, not habitat/diet/appearance detail
export async function getSpeciesSummary(scientificName) {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        scientificName
      )}`,
      { headers: { "User-Agent": "EndangeredSpeciesIdentifier/1.0" } }
    );
    if (!res.ok) return null;

    const data = await res.json();
    return {
      extract: data.extract ?? null,
      imageUrl: data.thumbnail?.source ?? null,
    };
  } catch {
    return null;
  }
}
