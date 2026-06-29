// purely decorative background scene (trees, a small lake, a couple of animal
// silhouettes) - simple flat shapes, not meant to be detailed or interactive
function PalmTree({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-4" y="0" width="8" height="60" fill="#6d4c2c" rx="3" />
      <path
        d="M0 0 C-30 -10 -45 -30 -50 -45 C-30 -35 -10 -20 0 0 Z"
        fill="#2e7d32"
      />
      <path
        d="M0 0 C30 -10 45 -30 50 -45 C30 -35 10 -20 0 0 Z"
        fill="#388e3c"
      />
      <path
        d="M0 0 C-20 -20 -25 -45 -15 -60 C-5 -45 -5 -20 0 0 Z"
        fill="#7cb342"
      />
      <path
        d="M0 0 C20 -20 25 -45 15 -60 C5 -45 5 -20 0 0 Z"
        fill="#558b2f"
      />
    </g>
  );
}

function Frog({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="0" rx="10" ry="7" fill="#558b2f" />
      <circle cx="-6" cy="-6" r="3" fill="#558b2f" />
      <circle cx="6" cy="-6" r="3" fill="#558b2f" />
      <circle cx="-6" cy="-6" r="1.3" fill="#1f2a1f" />
      <circle cx="6" cy="-6" r="1.3" fill="#1f2a1f" />
    </g>
  );
}

function Bird({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0 C-8 -4 -8 4 0 6 C8 4 8 -4 0 0 Z" fill="#d97706" />
      <path d="M-2 0 L-14 -6 L-6 2 Z" fill="#b45309" />
      <circle cx="3" cy="-2" r="1.2" fill="#1f2a1f" />
    </g>
  );
}

function Lion({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx="0" cy="0" r="13" fill="#b8860b" />
      <circle cx="0" cy="0" r="8" fill="#d2a23a" />
      <circle cx="-3" cy="-2" r="1.3" fill="#1f2a1f" />
      <circle cx="3" cy="-2" r="1.3" fill="#1f2a1f" />
      <path d="M0 2 L-2 5 L2 5 Z" fill="#1f2a1f" />
      <rect x="-3" y="11" width="6" height="14" fill="#b8860b" rx="2" />
    </g>
  );
}

function Giraffe({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-3" y="-30" width="6" height="40" fill="#e0b04f" rx="2" />
      <ellipse cx="0" cy="-34" rx="7" ry="6" fill="#e0b04f" />
      <circle cx="-3" cy="-36" r="1" fill="#1f2a1f" />
      <circle cx="3" cy="-36" r="1" fill="#1f2a1f" />
      <rect x="-2" y="-42" width="2" height="6" fill="#b8860b" />
      <rect x="2" y="-42" width="2" height="6" fill="#b8860b" />
      <circle cx="-2" cy="2" r="2" fill="#b8860b" opacity="0.7" />
      <circle cx="2" cy="-6" r="2" fill="#b8860b" opacity="0.7" />
      <rect x="-6" y="10" width="4" height="16" fill="#e0b04f" />
      <rect x="2" y="10" width="4" height="16" fill="#e0b04f" />
    </g>
  );
}

export default function JungleScene({ side }) {
  const isLeft = side === "left";

  return (
    <svg
      className={`jungle-scene jungle-scene-${side}`}
      viewBox="0 0 220 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {/* ground strip */}
      <rect x="0" y="850" width="220" height="50" fill="#173d1a" />

      {isLeft ? (
        <>
          <PalmTree x={40} y={250} scale={1.1} />
          <PalmTree x={150} y={400} scale={0.85} />
          <Lion x={100} y={500} scale={1.3} />
          <Giraffe x={170} y={780} scale={1.1} />
          <PalmTree x={60} y={620} scale={1} />
        </>
      ) : (
        <>
          <PalmTree x={170} y={220} scale={1} />
          <PalmTree x={60} y={380} scale={0.9} />
          {/* small lake */}
          <ellipse cx="110" cy="600" rx="95" ry="55" fill="#4a90b8" opacity="0.55" />
          <ellipse cx="110" cy="600" rx="70" ry="38" fill="#5ea8cf" opacity="0.5" />
          <Frog x={70} y={580} />
          <Frog x={150} y={615} />
          <Bird x={140} y={560} />
          <PalmTree x={170} y={700} scale={0.95} />
        </>
      )}
    </svg>
  );
}
