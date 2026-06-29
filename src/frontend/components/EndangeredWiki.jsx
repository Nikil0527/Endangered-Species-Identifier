import { useEffect, useState } from "react";
import { getSpeciesWiki } from "../api.js";
import ResultCard from "./ResultCard.jsx";
import SpeciesDetailModal from "./SpeciesDetailModal.jsx";
import NoPhotoPlaceholder from "./NoPhotoPlaceholder.jsx";

const CATEGORIES = [
  { code: "CR", label: "Critically Endangered" },
  { code: "EN", label: "Endangered" },
  { code: "VU", label: "Vulnerable" },
  { code: "NT", label: "Near Threatened" },
  { code: "LC", label: "Least Concern" },
];

// regions are approximated by one representative country each (IUCN's API has
// no continent-level endpoint) - kept in sync with src/backend/constants/regions.js
const REGIONS = ["North America", "South America", "Europe", "Africa", "Asia", "Oceania"];

export default function EndangeredWiki() {
  const [viewMode, setViewMode] = useState("gallery");
  const [browseBy, setBrowseBy] = useState("category");
  const [category, setCategory] = useState("CR");
  const [region, setRegion] = useState("North America");
  const [sort, setSort] = useState("alpha");
  const [species, setSpecies] = useState([]);
  const [index, setIndex] = useState(0);
  const [nextOffset, setNextOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [scanStatus, setScanStatus] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  // gallery view has no sort control, so it always uses the natural alphabetical order
  const effectiveSort = viewMode === "gallery" ? "alpha" : sort;
  const filterParams =
    browseBy === "category" ? { category, sort: effectiveSort } : { region, sort: effectiveSort };

  // a batch can legitimately come back empty (that stretch of the list is all
  // plants, or all missing photos) while there's still more to scan - auto-continue
  // a few times, surfacing progress so a multi-second wait doesn't look frozen
  async function loadBatch(startOffset) {
    let offset = startOffset;
    let collected = [];
    let lastData = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      if (attempt > 0) setScanStatus(`Scanning for more animals... (pass ${attempt + 1})`);
      const data = await getSpeciesWiki({ ...filterParams, offset });
      lastData = data;
      collected = collected.concat(data.results);
      if (data.results.length || !data.hasMore) break;
      offset = data.nextOffset;
    }
    setScanStatus(null);
    return { results: collected, nextOffset: lastData.nextOffset, hasMore: lastData.hasMore };
  }

  // a fresh filter/sort/view selection starts over from the beginning
  useEffect(() => {
    setLoading(true);
    setError(null);
    setSpecies([]);
    setIndex(0);

    loadBatch(0)
      .then((data) => {
        setSpecies(data.results);
        setNextOffset(data.nextOffset);
        setHasMore(data.hasMore);
      })
      .catch(() => setError("Could not load the species wiki"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, browseBy, category, region, sort]);

  function loadMore(advanceAfter) {
    setLoadingMore(true);
    setError(null);
    loadBatch(nextOffset)
      .then((data) => {
        setSpecies((prev) => [...prev, ...data.results]);
        setNextOffset(data.nextOffset);
        setHasMore(data.hasMore);
        if (advanceAfter && data.results.length) {
          setIndex((i) => i + 1);
        }
      })
      .catch(() => setError("Could not load more species"))
      .finally(() => setLoadingMore(false));
  }

  function goPrev() {
    setIndex((i) => Math.max(0, i - 1));
  }

  function goNext() {
    if (index < species.length - 1) {
      setIndex((i) => i + 1);
    } else if (hasMore) {
      loadMore(true);
    }
  }

  const current = species[index];
  const atEnd = index >= species.length - 1;

  return (
    <div className="wiki">
      <div className="wiki-controls">
        <div className="wiki-control-group">
          <label>View</label>
          <select value={viewMode} onChange={(e) => setViewMode(e.target.value)}>
            <option value="list">List</option>
            <option value="gallery">Gallery</option>
          </select>
        </div>

        <div className="wiki-control-group">
          <label>Browse by</label>
          <select value={browseBy} onChange={(e) => setBrowseBy(e.target.value)}>
            <option value="category">Conservation Status</option>
            <option value="region">Region</option>
          </select>
        </div>

        {browseBy === "category" ? (
          <div className="wiki-control-group">
            <label>Status</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="wiki-control-group">
            <label>Region</label>
            <select value={region} onChange={(e) => setRegion(e.target.value)}>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        )}

        {viewMode === "list" && (
          <div className="wiki-control-group">
            <label>Sort</label>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="alpha">Alphabetical</option>
              <option value="most-threatened">Most Threatened First</option>
              <option value="least-threatened">Least Threatened First</option>
            </select>
          </div>
        )}
      </div>

      {browseBy === "region" && (
        <p className="wiki-note">
          Regions are approximated by one representative country (IUCN's API has no
          continent-level lookup) - not exhaustive coverage of every country in that region.
        </p>
      )}

      {loading && <p className="gallery-empty">{scanStatus ?? "Loading species..."}</p>}
      {error && <p className="error-message">{error}</p>}
      {!loading && !error && !species.length && !hasMore && (
        <p className="gallery-empty">No species found for this selection.</p>
      )}

      {!loading && viewMode === "list" && species.length > 0 && (
        <>
          <div className="gallery-grid">
            {species.map((s) => (
              <button className="gallery-card" key={s.scientificName} onClick={() => setSelected(s)}>
                {s.imageUrl ? <img src={s.imageUrl} alt={s.commonName} /> : <NoPhotoPlaceholder />}
                <h3>{s.commonName}</h3>
                <p className="scientific-name">
                  <em>{s.scientificName}</em>
                </p>
                {s.statusInfo && (
                  <span className="status-badge" style={{ backgroundColor: s.statusInfo.color }}>
                    {s.statusInfo.label}
                  </span>
                )}
              </button>
            ))}
          </div>
          {hasMore && (
            <div className="wiki-load-more">
              <button onClick={() => loadMore(false)} disabled={loadingMore}>
                {loadingMore ? (scanStatus ?? "Loading...") : "Load More"}
              </button>
            </div>
          )}
          <SpeciesDetailModal species={selected} onClose={() => setSelected(null)} />
        </>
      )}

      {!loading && viewMode === "gallery" && current && (
        <>
          <ResultCard key={current.scientificName} result={current} />
          <div className="carousel-nav">
            <button onClick={goPrev} disabled={index === 0}>
              &larr; Prev
            </button>
            <span>
              {index + 1} / {species.length}
              {hasMore && "+"}
            </span>
            <button onClick={goNext} disabled={atEnd && !hasMore && !loadingMore}>
              {loadingMore ? (scanStatus ?? "Loading...") : "Next →"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
