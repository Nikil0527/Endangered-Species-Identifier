import SpeciesRangeMap from "./SpeciesRangeMap.jsx";

// shared "rich details" layout used by both the main result card and the gallery
// popup - isolates real data into labeled sections instead of one bio paragraph
export default function SpeciesDetailSections({
  scientificName,
  summary,
  habitat,
  behavior,
  rangeMapUrl,
  size,
  diet,
  populationTrend,
  countries,
}) {
  const genus = scientificName?.split(" ")[0] ?? null;
  const hasAnyDetail =
    summary || habitat || behavior || rangeMapUrl || size || diet || populationTrend || countries?.length;

  if (!hasAnyDetail) {
    return (
      <p className="summary summary-muted">
        No further details are available for this species from our data sources yet.
      </p>
    );
  }

  return (
    <div className="species-details">
      {(genus || size || diet || populationTrend) && (
        <div className="detail-section">
          <h4>Quick Facts</h4>
          <ul className="fact-list">
            {genus && (
              <li>
                <strong>Genus:</strong> {genus}
              </li>
            )}
            {size && (
              <li>
                <strong>Size:</strong> {size}
              </li>
            )}
            {diet && (
              <li>
                <strong>Diet:</strong> {diet}
              </li>
            )}
            {populationTrend && (
              <li>
                <strong>Population trend:</strong> {populationTrend}
              </li>
            )}
          </ul>
        </div>
      )}

      {summary && (
        <div className="detail-section">
          <h4>Description</h4>
          <p>{summary}</p>
        </div>
      )}

      {(habitat || rangeMapUrl || countries?.length) && (
        <div className="detail-section">
          <h4>Habitat &amp; Range</h4>
          {rangeMapUrl && (
            <img className="range-map" src={rangeMapUrl} alt={`${scientificName} native range map`} />
          )}
          {countries?.length > 0 && <SpeciesRangeMap countries={countries} />}
          {habitat && <p>{habitat}</p>}
        </div>
      )}

      {behavior && (
        <div className="detail-section">
          <h4>Behavior</h4>
          <p>{behavior}</p>
        </div>
      )}
    </div>
  );
}
