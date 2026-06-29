import fetch from "node-fetch";
import TaxonValidation from "../models/TaxonValidation.js";
import { getCachedKingdom } from "./iucnService.js";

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

async function findExactMatches(commonName) {
  const searchRes = await fetch(
    `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
      commonName
    )}&language=en&format=json&type=item&limit=10`
  );
  if (!searchRes.ok) return [];
  const search = await searchRes.json();

  // check match.text (label or alias), not item.label, since species are often labeled by scientific name
  return (
    search.search?.filter(
      (item) => item.match?.text.toLowerCase() === commonName.toLowerCase()
    ) ?? []
  );
}

// resolves a Vision common name to a scientific name via Wikidata, verified against IUCN's
// kingdom data since aliases can mislead (e.g. "Grass" = slang for Cannabis sativa, a real plant)
export async function getScientificName(commonName) {
  try {
    const exactMatches = await findExactMatches(commonName);

    for (const match of exactMatches) {
      const taxonName = await getValidTaxonName(match.id);
      if (!taxonName) continue;
      if ((await getCachedKingdom(taxonName)) === "ANIMALIA") return taxonName;
    }

    // no reliable "genus shares word root" fallback exists (can't tell Latin binomials from phrases like "Snouted cobra")
    return null;
  } catch {
    return null;
  }
}

async function getCategoryMembers(categoryTitle) {
  const res = await fetch(
    `https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent(
      "Category:" + categoryTitle
    )}&cmlimit=20&format=json`,
    { headers: { "User-Agent": "EndangeredSpeciesIdentifier/1.0" } }
  );
  if (!res.ok) return [];
  const data = await res.json();
  return (data.query?.categorymembers ?? [])
    .map((m) => m.title)
    .filter((title) => !title.startsWith("Category:"));
}

// permanent cache: validation outcome never changes, avoids re-hitting Wikidata's rate limit
async function validateCandidate(title) {
  const cached = await TaxonValidation.findOne({ title });
  if (cached) return cached.valid ? { rateLimited: false, taxonName: cached.scientificName } : { rateLimited: false, taxonName: null };

  const entityRes = await fetch(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&sites=enwiki&titles=${encodeURIComponent(
      title
    )}&props=claims|descriptions&format=json`
  );
  if (entityRes.status === 429) return { rateLimited: true, taxonName: null };
  if (!entityRes.ok) return { rateLimited: false, taxonName: null };

  const entityData = await entityRes.json();
  const entity = Object.values(entityData.entities ?? {})[0];
  const rank = entity?.claims?.P105?.[0]?.mainsnak?.datavalue?.value?.id;
  const taxonName = entity?.claims?.P225?.[0]?.mainsnak?.datavalue?.value;
  const description = entity?.descriptions?.en?.value ?? "";

  // Q7432 = Wikidata's "species" rank; exclude extinct/fossil since suggestions are for living animals
  let valid = rank === "Q7432" && !!taxonName && !/\b(extinct|fossil)\b/i.test(description);
  // confirm via IUCN, since a Wikipedia category can include non-animal members
  if (valid && (await getCachedKingdom(taxonName)) !== "ANIMALIA") valid = false;

  await TaxonValidation.create({ title, valid, scientificName: valid ? taxonName : undefined });
  return { rateLimited: false, taxonName: valid ? taxonName : null };
}

// for group labels with no single scientific name (e.g. "Macaw"): finds candidates via Wikipedia category, validates each against Wikidata
export async function getGroupSuggestions(commonName, { limit = 3, exclude = [] } = {}) {
  try {
    const candidates = [
      ...(await getCategoryMembers(commonName)),
      ...(await getCategoryMembers(commonName + "s")),
    ].filter((title) => title.toLowerCase() !== commonName.toLowerCase());

    const seen = new Set();
    const results = [];
    const MAX_CHECKS = 15; // bounds worst-case request volume for one ambiguous label

    for (const title of candidates.slice(0, MAX_CHECKS)) {
      if (results.length >= limit) break;
      await new Promise((r) => setTimeout(r, 150)); // avoid bursting Wikidata's rate limit

      const { rateLimited, taxonName } = await validateCandidate(title);
      if (rateLimited) break; // stop rather than keep hitting a rate-limited API; return what's found so far
      if (!taxonName || exclude.includes(taxonName) || seen.has(taxonName)) continue;

      seen.add(taxonName);
      results.push({ commonName: title, scientificName: taxonName });
    }

    return results;
  } catch {
    return [];
  }
}
