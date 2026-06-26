import fetch from "node-fetch";

// queries IUCN v4 by genus/species, which requires a scientific name -
// scientificName must already be resolved (e.g. via wikidataService)
export async function getConservationStatus(scientificName) {
  const [genus, species] = scientificName.split(" ");
  if (!genus || !species) return null;

  const response = await fetch(
    `https://api.iucnredlist.org/api/v4/taxa/scientific_name?genus_name=${genus}&species_name=${species}`,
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
