import { useRef, useState } from "react";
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
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(cardRef.current, { useCORS: true });
      const link = document.createElement("a");
      link.download = `${result.commonName.replace(/\s+/g, "-")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      // cross-origin map tiles can occasionally block capture; not worth surfacing for a convenience download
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
          <span
            className="status-badge"
            style={{ backgroundColor: status.color }}
            data-tooltip={status.description}
          >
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
        <p
          className="confidence"
          data-tooltip="How confident Google Vision was in detecting this label"
        >
          {result.detectedLabel && `Detected as "${result.detectedLabel}" — `}
          {Math.round(result.confidence * 100)}% confidence
        </p>
      )}
      <button
        className="download-button"
        onClick={handleDownload}
        disabled={downloading}
        data-tooltip="Save this result card as a PNG image"
      >
        {downloading ? "Saving..." : "Download as Image"}
      </button>
    </div>
  );
}
