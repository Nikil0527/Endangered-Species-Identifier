import axios from "axios";

// sends the uploaded image to the backend and returns the identified species info
export async function identifySpecies(imageFile) {
  const formData = new FormData();
  formData.append("image", imageFile);

  const response = await axios.post("/api/identify", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data;
}

// fetches species already resolved into the backend's cache, most recent first
export async function getRecentSpecies() {
  const response = await axios.get("/api/species");
  return response.data;
}

export async function clearRecentSpecies() {
  await axios.delete("/api/species");
}

// browses real IUCN species lists by conservation category or region, a small
// batch at a time - pass the previous response's nextOffset to load more
export async function getSpeciesWiki({ category, region, sort, offset }) {
  const params = {};
  if (category) params.category = category;
  if (region) params.region = region;
  if (sort) params.sort = sort;
  if (offset) params.offset = offset;

  const response = await axios.get("/api/wiki", { params });
  return response.data;
}

export async function getWikiRegions() {
  const response = await axios.get("/api/wiki/regions");
  return response.data;
}
