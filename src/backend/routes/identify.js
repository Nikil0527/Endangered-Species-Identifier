import express from "express";
import multer from "multer";
import Species from "../models/Species.js";
import { identifyAnimals } from "../services/visionService.js";
import { getScientificName } from "../services/wikidataService.js";
import { getConservationStatus } from "../services/iucnService.js";
import { getSpeciesSummary } from "../services/wikipediaService.js";
import { CONSERVATION_STATUS } from "../constants/conservationStatus.js";

const router = express.Router();
// memory storage only — uploaded photos are never written to disk
const upload = multer({ storage: multer.memoryStorage() });

// resolves a single Vision label to a cached/fresh species record, or null if
// the label is too generic to map to one species (e.g. "Animal", "Wildlife")
async function resolveSpecies(detection) {
  const commonName = detection.commonName.toLowerCase();

  const cached = await Species.findOne({ commonName });
  if (cached) return cached;

  const scientificName = await getScientificName(detection.commonName);
  const conservation = scientificName
    ? await getConservationStatus(scientificName)
    : null;
  if (!conservation) return null;

  const summary = await getSpeciesSummary(conservation.scientificName);

  return Species.create({
    commonName,
    scientificName: conservation.scientificName,
    conservationStatus: conservation.conservationStatus,
    summary: summary?.extract ?? null,
    imageUrl: summary?.imageUrl ?? null,
  });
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

    // resolved sequentially (not Promise.all) to avoid bursting Wikidata's rate limit
    // when a single image yields many candidate labels
    const seen = new Set();
    const resolvedLabels = []; // labels that already produced a result, for the substring check below
    const results = [];
    for (const detection of detections) {
      const label = detection.commonName.toLowerCase();

      // skip labels that are a more/less specific variant of an already-resolved
      // label (e.g. "tree frog" vs "red-eyed tree frog") - these are almost always
      // the same physical animal described at different specificity, not two animals
      const isNestedVariant = resolvedLabels.some(
        (kept) => kept.includes(label) || label.includes(kept)
      );
      if (isNestedVariant) continue;

      const species = await resolveSpecies(detection);
      if (!species || seen.has(species.scientificName)) continue;
      seen.add(species.scientificName);
      resolvedLabels.push(label);
      results.push({
        commonName: species.commonName,
        scientificName: species.scientificName,
        conservationStatus: species.conservationStatus,
        statusInfo: CONSERVATION_STATUS[species.conservationStatus] ?? null,
        confidence: detection.confidence,
        summary: species.summary,
        imageUrl: species.imageUrl,
      });
    }

    if (!results.length) {
      return res.status(404).json({ error: "Species not found in IUCN Red List" });
    }

    res.json({ results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to identify species" });
  }
});

export default router;
