import mongoose from "mongoose";

// permanent cache of scientificName -> kingdom (ANIMALIA, PLANTAE, etc.) - a
// species' kingdom never changes, so this never expires. Exists to avoid
// re-spending IUCN's strictly rate-limited API re-classifying the same plants
// every time the same category/region gets browsed again
const taxonKingdomSchema = new mongoose.Schema({
  scientificName: { type: String, required: true, unique: true },
  kingdom: { type: String },
});

export default mongoose.model("TaxonKingdom", taxonKingdomSchema);
