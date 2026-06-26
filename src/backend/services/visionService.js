import vision from "@google-cloud/vision";

// authenticates using the service account JSON pointed to by GOOGLE_APPLICATION_CREDENTIALS
const client = new vision.ImageAnnotatorClient();

// returns every detected label so the caller can try resolving each one to a
// species - a single image with multiple animals tags each with its own label
export async function identifyAnimals(imageBuffer) {
  const [result] = await client.labelDetection(imageBuffer);
  const labels = result.labelAnnotations ?? [];

  return labels.map((label) => ({
    commonName: label.description,
    confidence: label.score,
  }));
}
