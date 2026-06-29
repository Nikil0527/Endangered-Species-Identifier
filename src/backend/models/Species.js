import mongoose from "mongoose";

// acts as a cache so repeated lookups of the same species skip the IUCN API call
const speciesSchema = new mongoose.Schema({
  commonName: { type: String, required: true, lowercase: true, unique: true },
  scientificName: { type: String },
  conservationStatus: { type: String }, // IUCN code, "EN"
  statusDescription: { type: String },
  summary: { type: String }, // short Wikipedia description (habitat, appearance, etc.)
  imageUrl: { type: String }, // Wikipedia thumbnail - URL only, no image bytes stored
  habitat: { type: String }, // real "Habitat/Distribution" article section, not fabricated
  behavior: { type: String }, // real "Behaviour/Ecology" article section, not fabricated
  rangeMapUrl: { type: String }, // Wikidata-provided native range map, URL only
  size: { type: String }, // 1-2 sentences with real measurements, not fabricated
  diet: { type: String }, // 1-2 sentences from the article's diet/hunting section
  populationTrend: { type: String }, // IUCN's own trend label, e.g. "Decreasing"
  countries: [
    {
      code: String,
      name: String,
      presence: String, // e.g. "Extant", "Extinct Post-1500"
      latlng: [Number],
    },
  ],
  // true = exact species-level match via Wikidata; false = generic group-level
  // guess (e.g. "Frog") only resolved via the Wikipedia fallback, not a confirmed ID
  confident: { type: Boolean, default: true },
  source: { type: String, enum: ["identify", "wiki"], default: "identify" },
  lastChecked: { type: Date, default: Date.now },
});

export default mongoose.model("Species", speciesSchema);
