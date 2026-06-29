import mongoose from "mongoose";

// persistent, animal-only index per category/region key (e.g. "category:CR" or
// "region:North America"), built incrementally - once an animal is found it's
// saved here forever, so repeat browsing never re-scans past the same plants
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
