import fetch from "node-fetch";
import { SPECIES_NAME_MAP } from "../constants/speciesNameMap.js";

// IUCN v4 only accepts scientific names, so the common Vision label is
// normalized and mapped to genus/species before querying
export async function getConservationStatus(commonName) {
  const normalized = commonName.toLowerCase().replace(/[^a-z]/g, "");
  const match = SPECIES_NAME_MAP[normalized];
  if (!match) return null;

  const response = await fetch(
    `https://api.iucnredlist.org/api/v4/taxa/scientific_name?genus_name=${match.genus}&species_name=${match.species}`,
    { headers: { Authorization: process.env.IUCN_API_TOKEN } }
  );

  if (!response.ok) return null;

  const data = await response.json();
  const latestAssessment = data.assessments?.find((a) => a.latest);
  if (!latestAssessment) return null;

  return {
    scientificName: data.taxon.scientific_name,
    conservationStatus: latestAssessment.red_list_category_code, // e.g. "EN"
  };
}
