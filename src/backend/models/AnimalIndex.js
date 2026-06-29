import mongoose from "mongoose";

// per category/region key cache of found animals, so repeat browsing never re-scans past plants
const animalIndexSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  animals: [
    {
      scientificName: String,
      conservationStatus: String,
    },
  ],
  scanPosition: { type: Number, default: 0 }, // how many raw IUCN entries scanned so far
  exhausted: { type: Boolean, default: false }, // true once the whole raw list has been scanned
});

export default mongoose.model("AnimalIndex", animalIndexSchema);
