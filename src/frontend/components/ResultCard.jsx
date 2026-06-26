export default function ResultCard({ result }) {
  if (!result) return null;

  const status = result.statusInfo;

  return (
    <div className="result-card">
      {result.imageUrl && (
        <img className="species-photo" src={result.imageUrl} alt={result.commonName} />
      )}
      <h2>{result.commonName}</h2>
      <p className="scientific-name">
        <em>{result.scientificName}</em>
      </p>
      {status && (
        <>
          {/* inline background color doubles as the status severity indicator */}
          <span className="status-badge" style={{ backgroundColor: status.color }}>
            {status.label}
          </span>
          <p className="status-description">{status.description}</p>
        </>
      )}
      {result.summary && <p className="summary">{result.summary}</p>}
      {typeof result.confidence === "number" && (
        <p className="confidence">
          Detection confidence: {Math.round(result.confidence * 100)}%
        </p>
      )}
    </div>
  );
}
