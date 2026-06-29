import express from "express";
import { getSpeciesByCategory, getSpeciesByCountry, getCachedKingdom } from "../services/iucnService.js";
import { resolveExactSpecies, toEntry } from "../services/speciesResolver.js";
import AnimalIndex from "../models/AnimalIndex.js";
import { REGIONS } from "../constants/regions.js";
import { SEVERITY_RANK } from "../constants/conservationStatus.js";

const router = express.Router();

const BATCH_SIZE = 6; // small batch per request, loaded via "Load More" rather than all at once
const MAX_PAGES_TO_SCAN = 3; // IUCN strictly rate-limits (429 after a burst) - kept conservative
const SCAN_STEP = 50; // how many raw candidates one index-extension pass may scan past
const MAX_EXTENSIONS_PER_REQUEST = 3; // bounds worst-case response time on a never-browsed list
const KINGDOM_CHECK_BATCH_SIZE = 6; // small parallel batches for the cheap kingdom check only
const ENRICHMENT_CONCURRENCY = 8; // most walks are cache hits (no external calls), so this can be generous

// raw category/region lists rarely change - caching them in memory avoids
// re-fetching the same IUCN pages on every repeat request
const assessmentsCache = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000;

async function fetchAssessments(category, region) {
  const key = category ?? region;
  const cached = assessmentsCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) return cached.data;

  const all = [];
  for (let page = 1; page <= MAX_PAGES_TO_SCAN; page++) {
    const batch = category
      ? await getSpeciesByCategory(category, page)
      : await getSpeciesByCountry(REGIONS[region], page);
    if (!batch.length) break;
    all.push(...batch);
  }
  assessmentsCache.set(key, { data: all, timestamp: Date.now() });
  return all;
}

// scans forward through the raw (sorted) list from where this index left off,
// appending any confirmed animals to its permanent, plant-free animals list -
// once an entry has been classified, it's never scanned again on future visits
async function extendIndex(index, sortedList) {
  const start = index.scanPosition;
  const end = Math.min(start + SCAN_STEP, sortedList.length);
  const pool = sortedList.slice(start, end);

  for (let i = 0; i < pool.length; i += KINGDOM_CHECK_BATCH_SIZE) {
    const batch = pool.slice(i, i + KINGDOM_CHECK_BATCH_SIZE);
    const kingdoms = await Promise.all(batch.map((item) => getCachedKingdom(item.scientificName)));
    batch.forEach((item, idx) => {
      if (kingdoms[idx] === "ANIMALIA") {
        index.animals.push({
          scientificName: item.scientificName,
          conservationStatus: item.conservationStatus,
        });
      }
    });
  }

  index.scanPosition = end;
  if (end >= sortedList.length) index.exhausted = true;
  await index.save();
}

// browse real IUCN species lists by conservation category or by region (one
// representative country per region - see constants/regions.js). A persistent,
// animal-only index (AnimalIndex) is built incrementally per category/region/sort
// combination - plants are classified once and permanently skipped on every
// future visit, instead of being re-scanned past on every single request.
router.get("/", async (req, res) => {
  try {
    const { category, region, sort = "alpha" } = req.query;
    const offset = parseInt(req.query.offset, 10) || 0;

    if (!category && (!region || !REGIONS[region])) {
      return res.status(400).json({ error: "Provide a valid category or region to browse" });
    }

    const assessments = await fetchAssessments(category, region);

    const seen = new Set();
    const unique = assessments.filter((a) => {
      if (!a.scientificName || seen.has(a.scientificName)) return false;
      seen.add(a.scientificName);
      return true;
    });

    unique.sort((a, b) => {
      if (sort === "most-threatened") {
        return (SEVERITY_RANK[a.conservationStatus] ?? 9) - (SEVERITY_RANK[b.conservationStatus] ?? 9);
      }
      if (sort === "least-threatened") {
        return (SEVERITY_RANK[b.conservationStatus] ?? 9) - (SEVERITY_RANK[a.conservationStatus] ?? 9);
      }
      return a.scientificName.localeCompare(b.scientificName); // alphabetical
    });

    const indexKey = `${category ?? region}:${sort}`;
    let index = await AnimalIndex.findOne({ key: indexKey });
    if (!index) index = await AnimalIndex.create({ key: indexKey, animals: [], scanPosition: 0 });

    const results = [];
    let cursor = offset;
    let extensions = 0;

    // walk the animal-only index from `offset`, resolving each one and keeping
    // only those with a real photo - extend the index (scan more raw candidates)
    // whenever the walk catches up to what's been discovered so far
    while (results.length < BATCH_SIZE) {
      if (cursor >= index.animals.length) {
        if (index.exhausted || extensions >= MAX_EXTENSIONS_PER_REQUEST) break;
        await extendIndex(index, unique);
        extensions++;
        continue;
      }

      const group = index.animals.slice(cursor, cursor + ENRICHMENT_CONCURRENCY);
      cursor += group.length;
      const resolved = await Promise.all(
        group.map((item) =>
          resolveExactSpecies(
            item.scientificName.toLowerCase(),
            item.scientificName,
            true,
            item.conservationStatus,
            "wiki"
          )
        )
      );
      for (const species of resolved) {
        if (results.length >= BATCH_SIZE) break;
        if (!species.imageUrl) continue; // every species shown must have a real photo
        results.push(toEntry(species, null));
      }
    }

    res.json({
      results,
      nextOffset: cursor,
      hasMore: cursor < index.animals.length || !index.exhausted,
      totalAvailable: index.animals.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load species wiki" });
  }
});

router.get("/regions", (req, res) => {
  res.json({ regions: Object.keys(REGIONS) });
});

export default router;
