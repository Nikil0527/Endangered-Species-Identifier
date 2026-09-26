import express from "express";
import Species from "../models/Species.js";
import { CONSERVATION_STATUS } from "../constants/conservationStatus.js";

const router = express.Router();

function requireAdmin(req, res, next) {
  const key = process.env.ADMIN_KEY;
  if (!key || req.get("x-admin-key") !== key) {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

// different Vision labels can cache to the same scientificName, so group by it to avoid duplicate cards
router.get("/", async (req, res) => {
  try {
    const grouped = await Species.aggregate([
      { $match: { source: "identify" } },
      { $sort: { lastChecked: -1 } },
      {
        $group: {
          _id: "$scientificName",
          sightings: { $sum: 1 },
          commonName: { $first: "$commonName" },
          conservationStatus: { $first: "$conservationStatus" },
          summary: { $first: "$summary" },
          imageUrl: { $first: "$imageUrl" },
          habitat: { $first: "$habitat" },
          behavior: { $first: "$behavior" },
          rangeMapUrl: { $first: "$rangeMapUrl" },
          size: { $first: "$size" },
          diet: { $first: "$diet" },
          populationTrend: { $first: "$populationTrend" },
          countries: { $first: "$countries" },
          lastChecked: { $first: "$lastChecked" },
        },
      },
      { $sort: { lastChecked: -1 } },
      { $limit: 24 },
    ]);

    const results = grouped.map((s) => ({
      commonName: s.commonName,
      scientificName: s._id,
      genus: s._id?.split(" ")[0] ?? null,
      conservationStatus: s.conservationStatus,
      statusInfo: CONSERVATION_STATUS[s.conservationStatus] ?? null,
      summary: s.summary,
      imageUrl: s.imageUrl,
      habitat: s.habitat,
      behavior: s.behavior,
      rangeMapUrl: s.rangeMapUrl,
      size: s.size,
      diet: s.diet,
      populationTrend: s.populationTrend,
      countries: s.countries,
      sightings: s.sightings,
    }));

    // shuffled so the tab looks different each visit
    for (let i = results.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [results[i], results[j]] = [results[j], results[i]];
    }

    res.json({ results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load recent species" });
  }
});

router.delete("/", requireAdmin, async (req, res) => {
  try {
    await Species.deleteMany({});
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to clear species history" });
  }
});

export default router;
