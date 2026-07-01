import mongoose from "mongoose";

// permanent cache of Wikipedia title validation results
const taxonValidationSchema = new mongoose.Schema({
  title: { type: String, required: true, unique: true },
  valid: { type: Boolean, required: true },
  scientificName: { type: String },
});

export default mongoose.model("TaxonValidation", taxonValidationSchema);
