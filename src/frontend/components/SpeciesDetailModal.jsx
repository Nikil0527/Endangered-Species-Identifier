import SpeciesDetailSections from "./SpeciesDetailSections.jsx";
import NoPhotoPlaceholder from "./NoPhotoPlaceholder.jsx";

export default function SpeciesDetailModal({ species, onClose }) {
  if (!species) return null;

  const status = species.statusInfo;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>

        {species.imageUrl ? (
          <img className="species-photo" src={species.imageUrl} alt={species.commonName} />
        ) : (
          <NoPhotoPlaceholder />
        )}
        <h2>{species.commonName}</h2>
        <p className="scientific-name">
          <em>{species.scientificName}</em>
        </p>

        {species.sightings > 1 && (
          <p className="sightings-note">Sighted {species.sightings} times</p>
        )}

        {status && (
          <>
            <span className="status-badge" style={{ backgroundColor: status.color }}>
              {status.label}
            </span>
            <p className="status-description">{status.description}</p>
          </>
        )}

        <SpeciesDetailSections
          scientificName={species.scientificName}
          summary={species.summary}
          habitat={species.habitat}
          behavior={species.behavior}
          rangeMapUrl={species.rangeMapUrl}
          size={species.size}
          diet={species.diet}
          populationTrend={species.populationTrend}
          countries={species.countries}
        />
      </div>
    </div>
  );
}
