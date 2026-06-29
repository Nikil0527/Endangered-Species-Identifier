import fetch from "node-fetch";
import countries from "world-countries";
import TaxonKingdom from "../models/TaxonKingdom.js";

const CENTROID_BY_CODE = new Map(countries.map((c) => [c.cca2, c.latlng]));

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

export async function getConservationStatus(scientificName) {
  const result = await fetchTaxon(scientificName);
  if (!result) return null;

  return {
    scientificName: result.taxon.scientific_name,
    conservationStatus: result.latestAssessment.red_list_category_code, // e.g. "EN"
  };
}

// fuller per-assessment endpoint for trend + country presence; centroids from world-countries, not invented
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

export async function getTaxonInfo(scientificName) {
  const result = await fetchTaxon(scientificName);
  if (!result) return null;

  return {
    scientificName: result.taxon.scientific_name,
    conservationStatus: result.latestAssessment.red_list_category_code,
    kingdom: result.taxon.kingdom_name,
  };
}

// permanent cache: kingdom never changes, avoids re-hitting rate-limited IUCN API
export async function getCachedKingdom(scientificName) {
  const cached = await TaxonKingdom.findOne({ scientificName });
  if (cached) return cached.kingdom;

  const taxonInfo = await getTaxonInfo(scientificName);
  if (!taxonInfo) return null;

  await TaxonKingdom.create({ scientificName, kingdom: taxonInfo.kingdom });
  return taxonInfo.kingdom;
}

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

// IUCN has no continent-level endpoint, so "regions" are one representative country each (constants/regions.js)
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
