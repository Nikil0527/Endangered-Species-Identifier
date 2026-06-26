import vision from "@google-cloud/vision";

// authenticates using the service account JSON pointed to by GOOGLE_APPLICATION_CREDENTIALS
const client = new vision.ImageAnnotatorClient();

// sends raw image bytes to Google Cloud Vision and returns the most likely animal label
export async function identifyAnimal(imageBuffer) {
  const [result] = await client.labelDetection(imageBuffer);
  const labels = result.labelAnnotations ?? [];

  // Vision returns broad labels (e.g. "Mammal", "Tiger") sorted by confidence already
  const bestLabel = labels[0];
  if (!bestLabel) return null;

  return { commonName: bestLabel.description, confidence: bestLabel.score };
}
