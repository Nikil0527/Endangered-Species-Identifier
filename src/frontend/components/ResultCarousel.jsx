import { useState } from "react";
import ResultCard from "./ResultCard.jsx";

export default function ResultCarousel({ results }) {
  const [index, setIndex] = useState(0);

  if (!results.length) return null;

  function goPrev() {
    setIndex((i) => (i === 0 ? results.length - 1 : i - 1));
  }

  function goNext() {
    setIndex((i) => (i === results.length - 1 ? 0 : i + 1));
  }

  return (
    <div>
      <ResultCard key={results[index].scientificName} result={results[index]} />
      {results.length > 1 && (
        <div className="carousel-nav">
          <button onClick={goPrev}>&larr; Prev</button>
          <span>
            {index + 1} / {results.length}
          </span>
          <button onClick={goNext}>Next &rarr;</button>
        </div>
      )}
    </div>
  );
}
