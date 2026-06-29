import express from "express";
import multer from "multer";
import Species from "../models/Species.js";
import { identifyAnimals } from "../services/visionService.js";
import { getScientificName, getGroupSuggestions } from "../services/wikidataService.js";
import { getSpeciesSummary, isTaxonomicDescription } from "../services/wikipediaService.js";
import { resolveExactSpecies, toEntry } from "../services/speciesResolver.js";

const router = express.Router();
// memory storage only — uploaded photos are never written to disk
const upload = multer({ storage: multer.memoryStorage() });

// below this, Vision's own confidence in a label is too low to treat an exact
// species match as a confirmed identification, even though Wikidata resolved it
const CONFIDENCE_THRESHOLD = 0.85;

// Vision usually returns several labels per image (color, texture, pose, etc.
// alongside the animal itself) - if any OTHER label it independently detected
// matches a candidate suggestion's own name, that's real corroborating evidence
// from the same image, not just a guess from one ambiguous label alone
function rankByCorroboration(candidates, otherLabels) {
  return [...candidates].sort((a, b) => {
    const aMatch = otherLabels.has(a.commonName.toLowerCase()) ? 1 : 0;
    const bMatch = otherLabels.has(b.commonName.toLowerCase()) ? 1 : 0;
    return bMatch - aMatch;
  });
}

// resolves one Vision label to either a confident species match, or a list of
// real-species suggestions to offer the user a choice from - never a guess.
// `otherLabels` is every other label Vision detected in the same image, used
// to cross-reference and prioritize suggestions that Vision itself corroborated
async function resolveDetection(detection, otherLabels) {
  const commonName = detection.commonName.toLowerCase();

  const cached = await Species.findOne({ commonName });
  if (cached) {
    return cached.confident ? { species: cached } : { suggestions: [cached] };
  }

  const scientificName = await getScientificName(detection.commonName);
  const meetsConfidenceBar = detection.confidence >= CONFIDENCE_THRESHOLD;

  if (scientificName && meetsConfidenceBar) {
    const species = await resolveExactSpecies(commonName, scientificName, true);
    return { species };
  }

  if (scientificName && !meetsConfidenceBar) {
    // a real species match exists, but Vision wasn't confident enough to commit to
    // it - offer it alongside sibling species from the same genus as alternatives
    const genus = scientificName.split(" ")[0];
    const primary = await resolveExactSpecies(commonName, scientificName, false);
    const siblings = rankByCorroboration(
      await getGroupSuggestions(genus, { limit: 2, exclude: [scientificName] }),
      otherLabels
    );

    const resolved = [primary];
    for (const sibling of siblings) {
      resolved.push(
        await resolveExactSpecies(sibling.commonName.toLowerCase(), sibling.scientificName, false)
      );
    }
    return { suggestions: resolved };
  }

  // cheap gate before the expensive group-suggestion lookup: only bother for
  // labels that actually read as biological (skips colors, body parts, etc. -
  // e.g. "Blue", "Wing", "Wildlife" - which would otherwise each burn ~15
  // wasted requests and risk rate-limiting genuinely useful labels in the batch)
  const summary = await getSpeciesSummary(detection.commonName);
  if (!summary || !isTaxonomicDescription(summary.description)) return {};

  // no exact species match at all - see if real species exist within whatever
  // group this label refers to (e.g. "Macaw" -> specific macaw species)
  const groupCandidates = rankByCorroboration(
    await getGroupSuggestions(detection.commonName, { limit: 3 }),
    otherLabels
  );
  if (!groupCandidates.length) return {};

  const resolved = [];
  for (const candidate of groupCandidates) {
    resolved.push(
      await resolveExactSpecies(candidate.commonName.toLowerCase(), candidate.scientificName, false)
    );
  }
  return { suggestions: resolved };
}

router.post("/", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    const detections = await identifyAnimals(req.file.buffer);
    if (!detections.length) {
      return res.status(404).json({ error: "No animal detected in image" });
    }

    const allLabels = new Set(detections.map((d) => d.commonName.toLowerCase()));

    // resolved sequentially (not Promise.all) to avoid bursting external APIs'
    // rate limits when a single image yields many candidate labels
    const seen = new Set();
    const resolvedLabels = []; // labels already covered, for the substring check below
    const confidentResults = [];
    const suggestions = [];
    for (const detection of detections) {
      const label = detection.commonName.toLowerCase();

      // skip labels that are a more/less specific variant of an already-resolved
      // label (e.g. "tree frog" vs "red-eyed tree frog") - these are almost always
      // the same physical animal described at different specificity, not two animals
      const isNestedVariant = resolvedLabels.some(
        (kept) => kept.includes(label) || label.includes(kept)
      );
      if (isNestedVariant) continue;

      const otherLabels = new Set([...allLabels].filter((l) => l !== label));
      const { species, suggestions: candidates } = await resolveDetection(detection, otherLabels);

      if (species && !seen.has(species.scientificName)) {
        seen.add(species.scientificName);
        resolvedLabels.push(label);
        confidentResults.push(toEntry(species, detection.confidence, detection.commonName));
      } else if (candidates?.length) {
        resolvedLabels.push(label);
        for (const candidate of candidates) {
          if (seen.has(candidate.scientificName)) continue;
          seen.add(candidate.scientificName);
          suggestions.push(toEntry(candidate, detection.confidence, detection.commonName));
        }
      }
    }

    // a confident species-level match exists - show only that, not the broader
    // group-level guesses (e.g. don't show "Frog"/"Amphibian" alongside the
    // already-identified "Red-eyed tree frog" for the same animal)
    if (confidentResults.length) {
      return res.json({ results: confidentResults });
    }

    // no confident match, but real species candidates exist for the user to pick
    // from (or confirm none apply) rather than the app guessing on its own
    if (suggestions.length) {
      return res.json({ results: [], suggestions: suggestions.slice(0, 4) });
    }

    return res.status(404).json({ error: "Could not identify a specific species in this image" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to identify species" });
  }
});

export default router;
