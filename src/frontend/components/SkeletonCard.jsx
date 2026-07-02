export default function SkeletonCard({ variant = "gallery" }) {
  if (variant === "result") {
    return (
      <div className="result-card skeleton-card">
        <div className="skeleton skeleton-photo" />
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-subtitle" />
        <div className="skeleton skeleton-badge" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line skeleton-line-short" />
      </div>
    );
  }

  return (
    <div className="gallery-card skeleton-card">
      <div className="skeleton skeleton-img" />
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-subtitle" />
      <div className="skeleton skeleton-badge" />
    </div>
  );
}
