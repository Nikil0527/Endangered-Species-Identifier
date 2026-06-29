// inline vector leaf used as a decorative accent - no external image files
export default function LeafIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M8 56C8 32 24 8 56 8C56 32 40 56 8 56Z"
        fill="currentColor"
      />
      <path
        d="M10 54C20 40 34 26 54 10"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
