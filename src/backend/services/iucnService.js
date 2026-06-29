import fetch from "node-fetch";
import countries from "world-countries";
import TaxonKingdom from "../models/TaxonKingdom.js";

const CENTROID_BY_CODE = new Map(countries.map((c) => [c.cca2, c.latlng]));

// shared by getConservationStatus and getTaxonInfo - one taxon lookup gives both
// the latest assessment and the real taxonomic kingdom (ANIMALIA, PLANTAE, etc.)
async function fetchTaxon(scientificName) {
  const [genus, species] = scientificName.split(" ");
  if (!genus || !species) return null;

  const response = await fetch(
    `https://api.iucnredlist.org/api/v4/taxa/scientific_name?genus_name=${genus}&species_name=${species}`,
    { headers: { Authorization: process.env.IUCN_API_TOKEN } }
  );
  if (!response.ok) return null;

  const data = await response.json();
  const latestAssessment = data.assessments?.find((a) => a.latest);
  if (!latestAssessment || !data.taxon) return null;

  return { taxon: data.taxon, latestAssessment };
}

// queries IUCN v4 by genus/species, which requires a scientific name -
// scientificName must already be resolved (e.g. via wikidataService)
export async function getConservationStatus(scientificName) {
  const result = await fetchTaxon(scientificName);
  if (!result) return null;

  return {
    scientificName: result.taxon.scientific_name,
    conservationStatus: result.latestAssessment.red_list_category_code, // e.g. "EN"
  };
}

// population trend + real country-level presence data from IUCN's fuller
// per-assessment endpoint (the basic taxon lookup doesn't include these) -
// countries are matched to real centroid coordinates (world-countries package),
// not invented ones, so the map this powers only plots places IUCN actually lists
export async function getAssessmentDetails(scientificName) {
  const result = await fetchTaxon(scientificName);
  if (!result) return null;

  const response = await fetch(
    `https://api.iucnredlist.org/api/v4/assessment/${result.latestAssessment.assessment_id}`,
    { headers: { Authorization: process.env.IUCN_API_TOKEN } }
  );
  if (!response.ok) return null;
  const data = await response.json();

  const matchedCountries = (data.locations ?? [])
    .map((loc) => ({
      code: loc.code,
      name: loc.description?.en ?? loc.code,
      presence: loc.presence,
      latlng: CENTROID_BY_CODE.get(loc.code) ?? null,
    }))
    .filter((c) => c.latlng); // drop subnational codes (e.g. "CHN-SX") with no country-level centroid

  return {
    scientificName: result.taxon.scientific_name,
    conservationStatus: result.latestAssessment.red_list_category_code,
    populationTrend: data.population_trend?.description?.en ?? null,
    countries: matchedCountries,
  };
}

// real taxonomic kingdom (e.g. "ANIMALIA", "PLANTAE", "FUNGI") straight from
// IUCN's own data - used to filter the Wiki browse tab to animals only,
// since IUCN's category/country lists otherwise mix in plants and fungi
export async function getTaxonInfo(scientificName) {
  const result = await fetchTaxon(scientificName);
  if (!result) return null;

  return {
    scientificName: result.taxon.scientific_name,
    conservationStatus: result.latestAssessment.red_list_category_code,
    kingdom: result.taxon.kingdom_name,
  };
}

// kingdom never changes for a species, so this is cached permanently - avoids
// re-spending IUCN's strictly rate-limited API re-classifying the same species
// every time it's encountered again. Shared by routes/wiki.js (category/region
// browsing) and wikidataService.js (verifying a confident match is actually an
// animal, not a plant that happens to share a slang/common name - e.g. "Grass")
export async function getCachedKingdom(scientificName) {
  const cached = await TaxonKingdom.findOne({ scientificName });
  if (cached) return cached.kingdom;

  const taxonInfo = await getTaxonInfo(scientificName);
  if (!taxonInfo) return null;

  await TaxonKingdom.create({ scientificName, kingdom: taxonInfo.kingdom });
  return taxonInfo.kingdom;
}

// lists real species assessments in one IUCN Red List category (e.g. all
// Critically Endangered species), 100 per page - powers the Wiki browse tab
export async function getSpeciesByCategory(categoryCode, page = 1) {
  const response = await fetch(
    `https://api.iucnredlist.org/api/v4/red_list_categories/${categoryCode}?page=${page}`,
    { headers: { Authorization: process.env.IUCN_API_TOKEN } }
  );
  if (!response.ok) return [];

  const data = await response.json();
  return (data.assessments ?? [])
    .filter((a) => a.latest)
    .map((a) => ({
      scientificName: a.taxon_scientific_name,
      conservationStatus: a.red_list_category_code,
    }));
}

// lists real species assessments found in one country - IUCN's API has no
// continent-level endpoint, so "regions" are approximated by one representative
// country each (see constants/regions.js)
export async function getSpeciesByCountry(countryCode, page = 1) {
  const response = await fetch(
    `https://api.iucnredlist.org/api/v4/countries/${countryCode}?page=${page}`,
    { headers: { Authorization: process.env.IUCN_API_TOKEN } }
  );
  if (!response.ok) return [];

  const data = await response.json();
  return (data.assessments ?? [])
    .filter((a) => a.latest)
    .map((a) => ({
      scientificName: a.taxon_scientific_name,
      conservationStatus: a.red_list_category_code,
    }));
}
