function CameraIllustration() {
  return (
    <svg viewBox="0 0 80 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="empty-state-svg">
      <rect x="8" y="20" width="64" height="40" rx="8" fill="#c8dfc4" />
      <rect x="8" y="20" width="64" height="40" rx="8" stroke="#7cb342" strokeWidth="2" />
      <circle cx="40" cy="40" r="12" fill="#fff" stroke="#7cb342" strokeWidth="2" />
      <circle cx="40" cy="40" r="7" fill="#a5c97e" />
      <rect x="28" y="14" width="14" height="8" rx="4" fill="#7cb342" />
      <circle cx="62" cy="26" r="3" fill="#7cb342" />
    </svg>
  );
}

function BinocularsIllustration() {
  return (
    <svg viewBox="0 0 80 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="empty-state-svg">
      <rect x="4" y="22" width="28" height="30" rx="10" fill="#c8dfc4" stroke="#7cb342" strokeWidth="2" />
      <rect x="48" y="22" width="28" height="30" rx="10" fill="#c8dfc4" stroke="#7cb342" strokeWidth="2" />
      <rect x="30" y="28" width="20" height="8" rx="4" fill="#7cb342" />
      <circle cx="18" cy="37" r="8" fill="#fff" stroke="#7cb342" strokeWidth="2" />
      <circle cx="62" cy="37" r="8" fill="#fff" stroke="#7cb342" strokeWidth="2" />
      <circle cx="18" cy="37" r="4" fill="#a5c97e" />
      <circle cx="62" cy="37" r="4" fill="#a5c97e" />
    </svg>
  );
}

function ErrorIllustration() {
  return (
    <svg viewBox="0 0 80 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="empty-state-svg">
      <circle cx="40" cy="34" r="24" fill="#f8d7d5" stroke="#d32f2f" strokeWidth="2" />
      <path d="M40 22v14" stroke="#d32f2f" strokeWidth="3" strokeLinecap="round" />
      <circle cx="40" cy="42" r="2.5" fill="#d32f2f" />
      <path d="M28 10 Q40 4 52 10" stroke="#7cb342" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M24 14 Q40 6 56 14" stroke="#7cb342" strokeWidth="1.5" strokeLinecap="round" fill="none" strokeOpacity="0.5" />
    </svg>
  );
}

export default function EmptyState({ variant = "gallery", onRetry }) {
  if (variant === "error") {
    return (
      <div className="empty-state">
        <ErrorIllustration />
        <p className="empty-state-text">Something went wrong loading this</p>
        {onRetry && (
          <button className="retry-button" onClick={onRetry}>Try Again</button>
        )}
      </div>
    );
  }

  if (variant === "wiki") {
    return (
      <div className="empty-state">
        <BinocularsIllustration />
        <p className="empty-state-text">No species found for this selection</p>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <CameraIllustration />
      <p className="empty-state-text">No species identified yet — try uploading a photo</p>
    </div>
  );
}
