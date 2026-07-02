import { useEffect, useState } from "react";
import { getRecentSpecies, clearRecentSpecies } from "../api.js";
import SpeciesDetailModal from "./SpeciesDetailModal.jsx";
import NoPhotoPlaceholder from "./NoPhotoPlaceholder.jsx";
import SkeletonCard from "./SkeletonCard.jsx";
import EmptyState from "./EmptyState.jsx";

export default function SpeciesGallery() {
  const [species, setSpecies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    getRecentSpecies()
      .then((data) => setSpecies(data.results))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  function handleClear() {
    if (!window.confirm("Clear all recent discoveries? This can't be undone.")) return;
    setSpecies([]);
    clearRecentSpecies().catch(() => {
      setError(true);
      getRecentSpecies().then((data) => setSpecies(data.results));
    });
  }

  if (error) return <EmptyState variant="error" onRetry={load} />;

  if (loading) {
    return (
      <div className="gallery-grid">
        {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  if (!species.length) return <EmptyState variant="gallery" />;

  return (
    <>
      <div className="gallery-toolbar">
        <button className="clear-button" onClick={handleClear}>
          Clear Discoveries
        </button>
      </div>
      <div className="gallery-grid">
        {species.map((s) => (
          <button
            className="gallery-card"
            key={s.scientificName}
            onClick={() => setSelected(s)}
          >
            {s.imageUrl ? <img src={s.imageUrl} alt={s.commonName} /> : <NoPhotoPlaceholder />}
            {s.sightings > 1 && <span className="sightings-badge">x{s.sightings}</span>}
            <h3>{s.commonName}</h3>
            <p className="scientific-name">
              <em>{s.scientificName}</em>
            </p>
            {s.statusInfo && (
              <span
                className="status-badge"
                style={{ backgroundColor: s.statusInfo.color }}
                data-tooltip={s.statusInfo.description}
              >
                {s.statusInfo.label}
              </span>
            )}
          </button>
        ))}
      </div>
      <SpeciesDetailModal species={selected} onClose={() => setSelected(null)} />
    </>
  );
}
