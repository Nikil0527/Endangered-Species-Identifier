import Species from "../models/Species.js";
import { getAssessmentDetails } from "./iucnService.js";
import { getSpeciesSummary, getEnrichedDetails } from "./wikipediaService.js";
import { getGoogleImageUrl } from "./googleImageService.js";
import { CONSERVATION_STATUS } from "../constants/conservationStatus.js";

// fetches/creates the cached, fully-enriched record for one real, already-identified
// species - shared by routes/identify.js (resolving a Vision label) and
// routes/wiki.js (resolving a species already known by name from the IUCN browse list)
export async function resolveExactSpecies(commonName, scientificName, confident, knownStatus, source = "identify") {
  const cached = await Species.findOne({ commonName });
  if (cached) return cached;

  // these hit separate APIs (Wikipedia, IUCN, Wikipedia again) and don't depend
  // on each other - running them in parallel instead of sequentially is the
  // difference between ~3 round trips and ~1
  const [summary, assessment, enriched] = await Promise.all([
    getSpeciesSummary(scientificName),
    getAssessmentDetails(scientificName),
    getEnrichedDetails(scientificName),
  ]);

  // Wikipedia's lead photo, then Wikidata's recorded image, then Google Images
  // as a last resort - only reached when neither real-data source has a photo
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
