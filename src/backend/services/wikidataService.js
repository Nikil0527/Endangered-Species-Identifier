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

  // match.text reflects the actual matched label or alias, not always item.label
  return (
    search.search?.filter(
      (item) => item.match?.text.toLowerCase() === commonName.toLowerCase()
    ) ?? []
  );
}

// verifies match is an animal via IUCN kingdom check since Wikidata aliases can be misleading
export async function getScientificName(commonName) {
  try {
    const exactMatches = await findExactMatches(commonName);

    for (const match of exactMatches) {
      const taxonName = await getValidTaxonName(match.id);
      if (!taxonName) continue;
      if ((await getCachedKingdom(taxonName)) === "ANIMALIA") return taxonName;
    }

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

  // Q7432 is Wikidata's species rank; also exclude extinct/fossil entries
  let valid = rank === "Q7432" && !!taxonName && !/\b(extinct|fossil)\b/i.test(description);
  if (valid && (await getCachedKingdom(taxonName)) !== "ANIMALIA") valid = false;

  await TaxonValidation.create({ title, valid, scientificName: valid ? taxonName : undefined });
  return { rateLimited: false, taxonName: valid ? taxonName : null };
}

// finds species candidates for a group label via Wikipedia categories, validated against Wikidata
export async function getGroupSuggestions(commonName, { limit = 3, exclude = [] } = {}) {
  try {
    const candidates = [
      ...(await getCategoryMembers(commonName)),
      ...(await getCategoryMembers(commonName + "s")),
    ].filter((title) => title.toLowerCase() !== commonName.toLowerCase());

    const seen = new Set();
    const results = [];
    const MAX_CHECKS = 15;

    for (const title of candidates.slice(0, MAX_CHECKS)) {
      if (results.length >= limit) break;
      await new Promise((r) => setTimeout(r, 150));

      const { rateLimited, taxonName } = await validateCandidate(title);
      if (rateLimited) break;
      if (!taxonName || exclude.includes(taxonName) || seen.has(taxonName)) continue;

      seen.add(taxonName);
      results.push({ commonName: title, scientificName: taxonName });
    }

    return results;
  } catch {
    return [];
  }
}
