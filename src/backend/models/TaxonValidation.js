import mongoose from "mongoose";

// permanent cache of "is this Wikipedia page title a real, living, single
// species" - used by getGroupSuggestions so the same candidates (e.g. "Mountain
// zebra", "Burchell's zebra") aren't re-validated against Wikidata on every
// lookup, which is what was hitting Wikidata's rate limit (429 after ~8 rapid
// requests) and silently dropping valid candidates
const taxonValidationSchema = new mongoose.Schema({
  title: { type: String, required: true, unique: true },
  valid: { type: Boolean, required: true },
  scientificName: { type: String }, // only set when valid
});

export default mongoose.model("TaxonValidation", taxonValidationSchema);
