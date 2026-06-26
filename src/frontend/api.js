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
