export default function ResultCard({ result }) {
  if (!result) return null;

  const status = result.statusInfo;

  return (
    <div>
      <h2>{result.commonName}</h2>
      <p>
        <em>{result.scientificName}</em>
      </p>
      {status && (
        // inline background color doubles as the status severity indicator
        <span style={{ backgroundColor: status.color, color: "#fff", padding: "4px 8px" }}>
          {status.label}
        </span>
      )}
    </div>
  );
}
