// one-off seed: `node scripts/seedFeaturedAnimals.js` from src/backend - populates Recent Discoveries so it isn't empty before first upload
import "dotenv/config";
import dns from "dns";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { resolveExactSpecies } from "../services/speciesResolver.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const FEATURED_ANIMALS = [
  { commonName: "lion", scientificName: "Panthera leo" },
  { commonName: "giraffe", scientificName: "Giraffa camelopardalis" },
  { commonName: "african elephant", scientificName: "Loxodonta africana" },
  { commonName: "tiger", scientificName: "Panthera tigris" },
  { commonName: "giant panda", scientificName: "Ailuropoda melanoleuca" },
  { commonName: "cheetah", scientificName: "Acinonyx jubatus" },
  { commonName: "gorilla", scientificName: "Gorilla beringei" },
  { commonName: "polar bear", scientificName: "Ursus maritimus" },
];

await connectDB();

for (const animal of FEATURED_ANIMALS) {
  const species = await resolveExactSpecies(
    animal.commonName,
    animal.scientificName,
    true,
    null,
    "identify"
  );
  console.log(`${species.commonName} -> ${species.conservationStatus}`);
}

await mongoose.disconnect();
