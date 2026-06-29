import mongoose from "mongoose";

// permanent cache: species kingdom never changes, avoids re-hitting rate-limited IUCN API
const taxonKingdomSchema = new mongoose.Schema({
  scientificName: { type: String, required: true, unique: true },
  kingdom: { type: String },
});

export default mongoose.model("TaxonKingdom", taxonKingdomSchema);
