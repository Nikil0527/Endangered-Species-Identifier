import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import SpeciesDetailSections from "./SpeciesDetailSections.jsx";
import NoPhotoPlaceholder from "./NoPhotoPlaceholder.jsx";

export default function ResultCard({ result }) {
  const cardRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  if (!result) return null;

  const status = result.statusInfo;

  async function handleDownload() {
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, { useCORS: true });
      const link = document.createElement("a");
      link.download = `${result.commonName.replace(/\s+/g, "-")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      // map tiles loaded from a different origin can occasionally block capture -
      // not worth surfacing an error for what's just a convenience download
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="result-card" ref={cardRef}>
      {result.imageUrl ? (
        <img className="species-photo" src={result.imageUrl} alt={result.commonName} />
      ) : (
        <NoPhotoPlaceholder />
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
      <SpeciesDetailSections
        scientificName={result.scientificName}
        summary={result.summary}
        habitat={result.habitat}
        behavior={result.behavior}
        rangeMapUrl={result.rangeMapUrl}
        size={result.size}
        diet={result.diet}
        populationTrend={result.populationTrend}
        countries={result.countries}
      />
      {typeof result.confidence === "number" && (
        <p className="confidence">
          {result.detectedLabel && `Detected as "${result.detectedLabel}" — `}
          {Math.round(result.confidence * 100)}% confidence
        </p>
      )}
      <button className="download-button" onClick={handleDownload} disabled={downloading}>
        {downloading ? "Saving..." : "Download as Image"}
      </button>
    </div>
  );
}
