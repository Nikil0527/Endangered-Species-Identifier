import express from "express";
import multer from "multer";
import Species from "../models/Species.js";
import { identifyAnimal } from "../services/visionService.js";
import { getConservationStatus } from "../services/iucnService.js";
import { CONSERVATION_STATUS } from "../constants/conservationStatus.js";

const router = express.Router();
// memory storage only — uploaded photos are never written to disk
const upload = multer({ storage: multer.memoryStorage() });

router.post("/", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    const detection = await identifyAnimal(req.file.buffer);
    if (!detection) {
      return res.status(404).json({ error: "No animal detected in image" });
    }

    const commonName = detection.commonName.toLowerCase();

    // check cache before hitting the IUCN API
    let species = await Species.findOne({ commonName });

    if (!species) {
      const conservation = await getConservationStatus(commonName);
      if (!conservation) {
        return res.status(404).json({
          error: "Species not found in IUCN Red List",
          detectedLabel: detection.commonName,
        });
      }

      species = await Species.create({
        commonName,
        scientificName: conservation.scientificName,
        conservationStatus: conservation.conservationStatus,
      });
    }

    res.json({
      commonName: species.commonName,
      scientificName: species.scientificName,
      conservationStatus: species.conservationStatus,
      statusInfo: CONSERVATION_STATUS[species.conservationStatus] ?? null,
      confidence: detection.confidence,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to identify species" });
  }
});

export default router;
