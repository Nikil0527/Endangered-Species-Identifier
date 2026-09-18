import express from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import Species from "../models/Species.js";
import { identifyAnimals } from "../services/visionService.js";
import { getScientificName, getGroupSuggestions } from "../services/wikidataService.js";
import { getSpeciesSummary, isTaxonomicDescription } from "../services/wikipediaService.js";
import { resolveExactSpecies, toEntry } from "../services/speciesResolver.js";

const router = express.Router();

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) return cb(null, true);
    cb(new Error("ONLY_IMAGES"));
  },
});

function uploadImage(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "Image too large (max 10MB)" });
    }
    if (err.message === "ONLY_IMAGES") {
      return res.status(400).json({ error: "Only image files are allowed" });
    }
    return res.status(400).json({ error: "Image upload failed" });
  });
}

const identifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many identification requests — please try again later" },
});

const CONFIDENCE_THRESHOLD = 0.85;

function rankByCorroboration(candidates, otherLabels) {
  return [...candidates].sort((a, b) => {
    const aMatch = otherLabels.has(a.commonName.toLowerCase()) ? 1 : 0;
    const bMatch = otherLabels.has(b.commonName.toLowerCase()) ? 1 : 0;
    return bMatch - aMatch;
  });
}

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

  // skip non-biological labels before the more expensive group lookup
  const summary = await getSpeciesSummary(detection.commonName);
  if (!summary || !isTaxonomicDescription(summary.description)) return {};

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

router.post("/", identifyLimiter, uploadImage, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    const detections = await identifyAnimals(req.file.buffer);
    if (!detections.length) {
      return res.status(404).json({ error: "No animal detected in image" });
    }

    const HUMAN_LABELS = new Set([
      "person", "human", "man", "woman", "boy", "girl", "child", "baby",
      "face", "people", "crowd", "selfie", "portrait", "human body",
      "human face", "forehead", "skin", "nose", "mouth", "eye",
    ]);
    const topLabels = detections.slice(0, 5).map((d) => d.commonName.toLowerCase());
    if (topLabels.some((l) => HUMAN_LABELS.has(l))) {
      return res.status(400).json({ error: "This tool identifies animal species — no animal detected in this image" });
    }

    const allLabels = new Set(detections.map((d) => d.commonName.toLowerCase()));

    // sequential to avoid rate limiting external APIs
    const seen = new Set();
    const resolvedLabels = [];
    const confidentResults = [];
    const suggestions = [];
    for (const detection of detections) {
      const label = detection.commonName.toLowerCase();

      // skip labels that are substrings of an already-resolved one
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

    if (confidentResults.length) {
      return res.json({ results: confidentResults });
    }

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
