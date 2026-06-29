import Species from "../models/Species.js";
import { getAssessmentDetails } from "./iucnService.js";
import { getSpeciesSummary, getEnrichedDetails } from "./wikipediaService.js";
import { getGoogleImageUrl } from "./googleImageService.js";
import { CONSERVATION_STATUS } from "../constants/conservationStatus.js";

// shared by routes/identify.js (Vision label) and routes/wiki.js (IUCN browse list) to resolve/cache one species
export async function resolveExactSpecies(commonName, scientificName, confident, knownStatus, source = "identify") {
  const cached = await Species.findOne({ commonName });
  if (cached) return cached;

  // independent APIs - run in parallel instead of ~3 sequential round trips
  const [summary, assessment, enriched] = await Promise.all([
    getSpeciesSummary(scientificName),
    getAssessmentDetails(scientificName),
    getEnrichedDetails(scientificName),
  ]);

  // fallback order: Wikipedia lead photo -> Wikidata image -> Google Images
  const imageUrl =
    summary?.imageUrl ?? enriched.fallbackImageUrl ?? (await getGoogleImageUrl(scientificName));

  return Species.create({
    commonName,
    scientificName: assessment?.scientificName ?? scientificName,
    conservationStatus: knownStatus ?? assessment?.conservationStatus ?? "NE",
    summary: summary?.extract ?? null,
    imageUrl,
    habitat: enriched.habitat,
    behavior: enriched.behavior,
    rangeMapUrl: enriched.rangeMapUrl,
    size: enriched.size,
    diet: enriched.diet,
    populationTrend: assessment?.populationTrend ?? null,
    countries: assessment?.countries ?? [],
    confident,
    source,
  });
}

export function toEntry(species, confidence, detectedLabel = null) {
  return {
    commonName: species.commonName,
    scientificName: species.scientificName,
    conservationStatus: species.conservationStatus,
    statusInfo: CONSERVATION_STATUS[species.conservationStatus] ?? null,
    confidence,
    detectedLabel,
    summary: species.summary,
    imageUrl: species.imageUrl,
    habitat: species.habitat,
    behavior: species.behavior,
    rangeMapUrl: species.rangeMapUrl,
    size: species.size,
    diet: species.diet,
    populationTrend: species.populationTrend,
    countries: species.countries,
  };
}
