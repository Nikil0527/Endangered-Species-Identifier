import mongoose from "mongoose";

// acts as a cache so repeated lookups of the same species skip the IUCN API call
const speciesSchema = new mongoose.Schema({
  commonName: { type: String, required: true, lowercase: true, unique: true },
  scientificName: { type: String },
  conservationStatus: { type: String }, // IUCN code, "EN"
  statusDescription: { type: String },
  summary: { type: String }, // short Wikipedia description (habitat, appearance, etc.)
  imageUrl: { type: String }, // Wikipedia thumbnail - URL only, no image bytes stored
  lastChecked: { type: Date, default: Date.now },
});

export default mongoose.model("Species", speciesSchema);
