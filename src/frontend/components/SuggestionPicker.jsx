export default function SuggestionPicker({ suggestions, onSelect, onDismiss }) {
  return (
    <div className="suggestion-picker">
      <p className="suggestion-prompt">
        We couldn't confidently identify a specific species. Did you mean one of these?
      </p>
      <div className="suggestion-chips">
        {suggestions.map((s) => (
          <button
            key={s.scientificName}
            className="suggestion-chip"
            onClick={() => onSelect(s)}
          >
            {s.commonName}
          </button>
        ))}
        <button className="suggestion-chip suggestion-chip-dismiss" onClick={onDismiss}>
          Not sure / none of these
        </button>
      </div>
    </div>
  );
}
