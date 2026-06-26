import { useState } from "react";
import ImageUpload from "./components/ImageUpload.jsx";
import ResultCard from "./components/ResultCard.jsx";
import { identifySpecies } from "./api.js";

export default function App() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(file) {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await identifySpecies(file);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Endangered Species Identifier</h1>
      <ImageUpload onSubmit={handleSubmit} loading={loading} />
      {error && <p>{error}</p>}
      <ResultCard result={result} />
    </main>
  );
}
