import fetch from "node-fetch";
import TaxonValidation from "../models/TaxonValidation.js";
import { getCachedKingdom } from "./iucnService.js";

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

// finds Wikidata entities whose label or alias exactly matches commonName -
// shared by getScientificName (species-level) and getGroupSuggestions (any rank)
async function findExactMatches(commonName) {
  const searchRes = await fetch(
    `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
      commonName
    )}&language=en&format=json&type=item&limit=10`
  );
  if (!searchRes.ok) return [];
  const search = await searchRes.json();

  // species entities are often labeled with their scientific name (e.g. "Ursus arctos"),
  // with the common name stored as an alias - match.text reflects whichever one
  // the search actually matched, label or alias, so check that instead of item.label
  return (
    search.search?.filter(
      (item) => item.match?.text.toLowerCase() === commonName.toLowerCase()
    ) ?? []
  );
}

// resolves a common name (from Vision) to a scientific taxon name via Wikidata,
// replacing a hardcoded species list with a live, comprehensive lookup.
// Verifies the match is actually an animal via IUCN's kingdom data before
// accepting it - Wikidata aliases can be misleading (e.g. "Grass" is registered
// as slang for Cannabis sativa, which is a real, validly-binomial PLANT)
export async function getScientificName(commonName) {
  try {
    const exactMatches = await findExactMatches(commonName);

    for (const match of exactMatches) {
      const taxonName = await getValidTaxonName(match.id);
      if (!taxonName) continue;
      if ((await getCachedKingdom(taxonName)) === "ANIMALIA") return taxonName;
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

// validates one Wikipedia title against Wikidata (real living single species?),
// caching the result permanently - the validation outcome for a given title
// never changes, and re-checking the same candidates on every lookup is what
// was hitting Wikidata's rate limit (429 after ~8 rapid requests in a burst)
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

  // Q7432 = Wikidata's "species" rank - only accept a real, validated single species.
  // Skip extinct/fossil species (e.g. "extinct species of zebra") - a suggestion
  // should be a plausible match for a living animal in a photo, not a fossil relative
  let valid = rank === "Q7432" && !!taxonName && !/\b(extinct|fossil)\b/i.test(description);
  // a Wikipedia category can include non-animal members (e.g. a plant sharing a
  // common-name root with the searched group) - confirm via IUCN before accepting
  if (valid && (await getCachedKingdom(taxonName)) !== "ANIMALIA") valid = false;

  await TaxonValidation.create({ title, valid, scientificName: valid ? taxonName : undefined });
  return { rateLimited: false, taxonName: valid ? taxonName : null };
}

// when a label only matches a group rather than one species (e.g. "Macaw" has no
// single scientific name - Wikidata's own graph often lacks usable taxonomy links
// for these informal/colloquial group items, so this instead uses Wikipedia's
// category listings to find candidate pages, then validates each one against
// Wikidata to confirm it's actually one real species before accepting it -
// real species end up as picks the user can choose from, never a guessed answer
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
      // stop rather than keep hitting a rate-limited API - whatever's already
      // found is still returned, instead of wastefully failing through the rest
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
