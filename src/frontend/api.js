import axios from "axios";

// dev uses Vite's relative "/api" proxy; prod sets VITE_API_URL to the real backend host
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "";

export async function identifySpecies(imageFile) {
  const formData = new FormData();
  formData.append("image", imageFile);

  const response = await axios.post(`${API_BASE_URL}/api/identify`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data;
}

export async function getRecentSpecies() {
  const response = await axios.get(`${API_BASE_URL}/api/species`);
  return response.data;
}

export async function clearRecentSpecies() {
  await axios.delete(`${API_BASE_URL}/api/species`);
}

// pass the previous response's nextOffset to load the next batch
export async function getSpeciesWiki({ category, region, sort, offset }) {
  const params = {};
  if (category) params.category = category;
  if (region) params.region = region;
  if (sort) params.sort = sort;
  if (offset) params.offset = offset;

  const response = await axios.get(`${API_BASE_URL}/api/wiki`, { params });
  return response.data;
}

export async function getWikiRegions() {
  const response = await axios.get(`${API_BASE_URL}/api/wiki/regions`);
  return response.data;
}
