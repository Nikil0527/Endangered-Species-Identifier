import { useEffect, useState } from "react";
import ImageUpload from "./components/ImageUpload.jsx";
import ResultCarousel from "./components/ResultCarousel.jsx";
import SuggestionPicker from "./components/SuggestionPicker.jsx";
import SpeciesGallery from "./components/SpeciesGallery.jsx";
import EndangeredWiki from "./components/EndangeredWiki.jsx";
import AboutTab from "./components/AboutTab.jsx";
import LeafIcon from "./components/LeafIcon.jsx";
import MonsteraIcon from "./components/MonsteraIcon.jsx";
import JungleScene from "./components/JungleScene.jsx";
import { identifySpecies } from "./api.js";
import SkeletonCard from "./components/SkeletonCard.jsx";

export default function App() {
  const [results, setResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState("identify");

  useEffect(() => {
    const titles = {
      identify: "Identify a Species",
      gallery: "Recent Discoveries",
      wiki: "Endangered Species Wiki",
      about: "About",
    };
    document.title = `${titles[view]} — Endangered Species Identifier`;
  }, [view]);

  async function handleSubmit(file) {
    setLoading(true);
    setError(null);
    setResults([]);
    setSuggestions([]);
    try {
      const data = await identifySpecies(file);
      setResults(data.results);
      setSuggestions(data.suggestions ?? []);
    } catch (err) {
      setError(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function handleSuggestionSelect(suggestion) {
    setResults([suggestion]);
    setSuggestions([]);
  }

  function handleSuggestionDismiss() {
    setSuggestions([]);
  }

  return (
    <>
      <JungleScene side="left" />
      <JungleScene side="right" />
      <main>
        <div className="app-header">
          <div className="header-leaves">
            <LeafIcon className="leaf leaf-left" />
            <h1>Endangered Species Identifier</h1>
            <LeafIcon className="leaf leaf-right" />
          </div>
          <p className="app-subtitle">
            Upload a photo to identify the species and check its conservation status
          </p>
        </div>

        <div className="view-tabs">
          <button
            className={view === "identify" ? "tab-active" : ""}
            onClick={() => setView("identify")}
          >
            Identify
          </button>
          <button
            className={view === "gallery" ? "tab-active" : ""}
            onClick={() => setView("gallery")}
          >
            Recent Discoveries
          </button>
          <button
            className={view === "wiki" ? "tab-active" : ""}
            onClick={() => setView("wiki")}
          >
            Endangered Species Wiki
          </button>
          <button
            className={view === "about" ? "tab-active" : ""}
            onClick={() => setView("about")}
          >
            About
          </button>
        </div>

        {view === "identify" && (
          <>
            <div className="upload-wrapper">
              <MonsteraIcon className="corner-monstera corner-monstera-left" />
              <ImageUpload onSubmit={handleSubmit} loading={loading} />
              <MonsteraIcon className="corner-monstera corner-monstera-right" />
            </div>
            {error && (
              <div className="error-block">
                <p className="error-message">{error}</p>
                <button className="retry-button" onClick={() => setError(null)}>Try Again</button>
              </div>
            )}
            {suggestions.length > 0 && (
              <SuggestionPicker
                suggestions={suggestions}
                onSelect={handleSuggestionSelect}
                onDismiss={handleSuggestionDismiss}
              />
            )}
            {loading && <SkeletonCard variant="result" />}
            {!loading && <ResultCarousel key={results.map((r) => r.scientificName).join(",")} results={results} />}
          </>
        )}
        {view === "gallery" && <SpeciesGallery />}
        {view === "wiki" && <EndangeredWiki />}
        {view === "about" && <AboutTab />}
      </main>
    </>
  );
}
