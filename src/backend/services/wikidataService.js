import fetch from "node-fetch";

// fetches one entity's P225 claim and validates it's a real two-word binomial
// (genus + species) - some Wikidata items have malformed/single-word values
async function getValidTaxonName(entityId) {
  const entityRes = await fetch(
    `https://www.wikidata.org/wiki/Special:EntityData/${entityId}.json`
  );
  if (!entityRes.ok) return null;
  const entityData = await entityRes.json();
  const taxonName =
    entityData.entities[entityId].claims.P225?.[0]?.mainsnak?.datavalue?.value;
  return taxonName?.trim().split(" ").length === 2 ? taxonName : null;
}

// resolves a common name (from Vision) to a scientific taxon name via Wikidata,
// replacing a hardcoded species list with a live, comprehensive lookup
export async function getScientificName(commonName) {
  try {
    const searchRes = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
        commonName
      )}&language=en&format=json&type=item&limit=10`
    );
    if (!searchRes.ok) return null; // e.g. rate-limited - treat as unresolved, not fatal
    const search = await searchRes.json();

    // species entities are often labeled with their scientific name (e.g. "Ursus arctos"),
    // with the common name stored as an alias - match.text reflects whichever one
    // the search actually matched, label or alias, so check that instead of item.label
    const exactMatches =
      search.search?.filter(
        (item) => item.match?.text.toLowerCase() === commonName.toLowerCase()
      ) ?? [];

    for (const match of exactMatches) {
      const taxonName = await getValidTaxonName(match.id);
      if (taxonName) return taxonName;
    }

    // tried a "genus shares word root" fallback for cases like "Okapi" -> "Okapia
    // johnstoni", but it can't reliably tell a real Latin binomial apart from an
    // English phrase of the same shape (e.g. "Snouted cobra" also fits) - removed
    // rather than risk a confidently wrong species; some valid names stay unresolved
    return null;
  } catch {
    return null;
  }
}
