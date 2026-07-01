import mongoose from "mongoose";

const speciesSchema = new mongoose.Schema({
  commonName: { type: String, required: true, lowercase: true, unique: true },
  scientificName: { type: String },
  conservationStatus: { type: String },
  statusDescription: { type: String },
  summary: { type: String },
  imageUrl: { type: String },
  habitat: { type: String },
  behavior: { type: String },
  rangeMapUrl: { type: String },
  size: { type: String },
  diet: { type: String },
  populationTrend: { type: String },
  countries: [
    {
      code: String,
      name: String,
      presence: String,
      latlng: [Number],
    },
  ],
  // false means the match is a group-level suggestion, not a confirmed species
  confident: { type: Boolean, default: true },
  source: { type: String, enum: ["identify", "wiki"], default: "identify" },
  lastChecked: { type: Date, default: Date.now },
});

export default mongoose.model("Species", speciesSchema);
