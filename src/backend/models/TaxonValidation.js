import mongoose from "mongoose";

// permanent cache: avoids re-validating the same candidates against Wikidata's rate-limited API
const taxonValidationSchema = new mongoose.Schema({
  title: { type: String, required: true, unique: true },
  valid: { type: Boolean, required: true },
  scientificName: { type: String }, // only set when valid
});

export default mongoose.model("TaxonValidation", taxonValidationSchema);
