// shown when neither Wikipedia nor Wikidata has a real photo for a species -
// an honest "no photo" placeholder rather than a fabricated/stock image
export default function NoPhotoPlaceholder() {
  return (
    <div className="no-photo-placeholder">
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="4" y="10" width="56" height="44" rx="6" stroke="currentColor" strokeWidth="3" />
        <circle cx="20" cy="24" r="5" stroke="currentColor" strokeWidth="3" />
        <path
          d="M8 46L22 32C24 30 27 30 29 32L40 43"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M34 46L46 34C48 32 51 32 53 34L60 41"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span>No photo available</span>
    </div>
  );
}
