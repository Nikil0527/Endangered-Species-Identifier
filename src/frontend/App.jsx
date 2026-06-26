import { useState } from "react";
import ImageUpload from "./components/ImageUpload.jsx";
import ResultCarousel from "./components/ResultCarousel.jsx";
import { identifySpecies } from "./api.js";

export default function App() {
  const [results, setResults] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(file) {
    setLoading(true);
    setError(null);
    setResults([]);
    try {
      const data = await identifySpecies(file);
      setResults(data.results);
    } catch (err) {
      setError(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <div className="app-header">
        <h1>Endangered Species Identifier</h1>
        <p className="app-subtitle">
          Upload a photo to identify the species and check its conservation status
        </p>
      </div>
      <ImageUpload onSubmit={handleSubmit} loading={loading} />
      {error && <p className="error-message">{error}</p>}
      {/* keyed by result set so the carousel resets to the first card on a new search */}
      <ResultCarousel key={results.map((r) => r.scientificName).join(",")} results={results} />
    </main>
  );
}
