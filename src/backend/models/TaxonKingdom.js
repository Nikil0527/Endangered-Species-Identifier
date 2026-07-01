import mongoose from "mongoose";

// permanent cache: kingdom never changes so this never needs to expire
const taxonKingdomSchema = new mongoose.Schema({
  scientificName: { type: String, required: true, unique: true },
  kingdom: { type: String },
});

export default mongoose.model("TaxonKingdom", taxonKingdomSchema);
