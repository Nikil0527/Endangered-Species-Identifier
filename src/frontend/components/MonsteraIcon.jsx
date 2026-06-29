// inline vector monstera leaf, in the spirit of the tropical illustration style requested
export default function MonsteraIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M50 95C20 85 10 55 18 30C24 12 40 4 50 4C60 4 76 12 82 30C90 55 80 85 50 95Z"
        fill="currentColor"
      />
      <ellipse cx="32" cy="35" rx="6" ry="10" fill="rgba(255,255,255,0.25)" transform="rotate(-20 32 35)" />
      <ellipse cx="50" cy="28" rx="6" ry="11" fill="rgba(255,255,255,0.25)" />
      <ellipse cx="68" cy="35" rx="6" ry="10" fill="rgba(255,255,255,0.25)" transform="rotate(20 68 35)" />
      <ellipse cx="38" cy="60" rx="5" ry="9" fill="rgba(255,255,255,0.18)" transform="rotate(-15 38 60)" />
      <ellipse cx="62" cy="60" rx="5" ry="9" fill="rgba(255,255,255,0.18)" transform="rotate(15 62 60)" />
      <path d="M50 95V10" stroke="rgba(0,0,0,0.15)" strokeWidth="2" />
    </svg>
  );
}
