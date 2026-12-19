import { useEffect, useId, useState } from 'react';

const CX = 112;
const CY = 140;
const ROMANS = [
  { label: 'XII', angle: 0 }, { label: 'I', angle: 30 }, { label: 'II', angle: 60 },
  { label: 'III', angle: 90 }, { label: 'IV', angle: 120 }, { label: 'V', angle: 150 },
  { label: 'VI', angle: 180 }, { label: 'VII', angle: 210 }, { label: 'VIII', angle: 240 },
  { label: 'IX', angle: 270 }, { label: 'X', angle: 300 }, { label: 'XI', angle: 330 },
];

function point(angle: number, radiusX: number, radiusY: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: CX + radiusX * Math.cos(rad), y: CY + radiusY * Math.sin(rad) };
}

export function LiveWatch({ size = 72, className = '', showCaption = false }: { size?: number; className?: string; showCaption?: boolean }) {
  const [now, setNow] = useState(() => new Date());
  const uid = useId().replace(/:/g, '');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  const secondDeg = seconds * 6;
  const minuteDeg = minutes * 6;
  const hourDeg = hours * 30;
  const ticks = Array.from({ length: 60 }, (_, i) => i);

  return (
    <div className={`live-watch ${className}`.trim()} style={{ width: size, height: Math.round(size * 1.17) }}>
      <svg className="live-watch-svg" viewBox="0 0 240 280" role="img" aria-label="Current time">
        <defs>
          <linearGradient id={`lw-strap-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4A1F26" />
            <stop offset="100%" stopColor="#2C2420" />
          </linearGradient>
          <linearGradient id={`lw-case-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E8D29B" />
            <stop offset="38%" stopColor="#9B7B3D" />
            <stop offset="65%" stopColor="#D8BC7E" />
            <stop offset="100%" stopColor="#7D6132" />
          </linearGradient>
          <linearGradient id={`lw-face-${uid}`} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#FFFDF7" />
            <stop offset="67%" stopColor="#F7F0E1" />
            <stop offset="100%" stopColor="#EAE0CA" />
          </linearGradient>
          <filter id={`lw-shadow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#2A1A12" floodOpacity="0.2" />
          </filter>
        </defs>

        <g filter={`url(#lw-shadow-${uid})`}>
          <rect x="72" y="0" width="80" height="38" rx="7" fill={`url(#lw-strap-${uid})`} />
          <rect x="72" y="242" width="80" height="38" rx="7" fill={`url(#lw-strap-${uid})`} />
          <rect x="27" y="8" width="170" height="264" rx="40" fill={`url(#lw-case-${uid})`} />
          <rect x="34" y="15" width="156" height="250" rx="34" fill="none" stroke="#6E2F37" strokeWidth="1.2" opacity="0.55" />
          <rect x="42" y="25" width="140" height="230" rx="26" fill={`url(#lw-face-${uid})`} stroke="#B99A5A" strokeWidth="1.1" />
        </g>

        <rect x="197" y="132" width="15" height="16" rx="4" fill="#9B7B3D" />
        <circle cx="216" cy="140" r="8.5" fill="#6E2F37" stroke="#D5BB7C" strokeWidth="1.2" />

        <rect x="49" y="32" width="126" height="216" rx="21" fill="none" stroke="#D8C59A" strokeWidth="0.7" opacity="0.85" />

        {ticks.map((i) => {
          const major = i % 5 === 0;
          const from = point(i * 6, major ? 55 : 59, major ? 94 : 101);
          const to = point(i * 6, 62, 105);
          return (
            <line
              key={i}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={major ? '#5C534B' : '#B7A57F'}
              strokeWidth={major ? 1.3 : 0.45}
              strokeLinecap="round"
            />
          );
        })}

        {ROMANS.map((r) => {
          const p = point(r.angle, 47, 82);
          return (
            <text
              key={r.label}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={r.label.length > 2 ? 12 : 14}
              fill="#3B2B21"
              fontFamily="'Cormorant Garamond', Georgia, serif"
            >
              {r.label}
            </text>
          );
        })}

        <text x="112" y="190" textAnchor="middle" fontSize="6.5" letterSpacing="2.4" fill="#8A7451" fontFamily="Montserrat, Arial, sans-serif">PRIVATE</text>

        <g style={{ transformOrigin: `${CX}px ${CY}px`, transform: `rotate(${hourDeg}deg)` }}>
          <path d="M112 147 L106 139 L109 84 L112 73 L115 84 L118 139 Z" fill="#33261D" />
          <path d="M112 138 L110.5 92 L112 82 L113.5 92 Z" fill="#A98545" opacity="0.9" />
        </g>
        <g style={{ transformOrigin: `${CX}px ${CY}px`, transform: `rotate(${minuteDeg}deg)` }}>
          <path d="M112 149 L108 139 L110 70 L112 57 L114 70 L116 139 Z" fill="#2C211A" />
          <path d="M112 133 L111 78 L112 65 L113 78 Z" fill="#C3A663" opacity="0.9" />
        </g>
        <g style={{ transformOrigin: `${CX}px ${CY}px`, transform: `rotate(${secondDeg}deg)`, transition: 'transform 240ms cubic-bezier(0.4, 2.08, 0.55, 0.44)' }}>
          <line x1="112" y1="151" x2="112" y2="53" stroke="#6E2F37" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M112 166 L108 151 L112 145 L116 151 Z" fill="#6E2F37" />
        </g>
        <circle cx="112" cy="140" r="5.6" fill="#33261D" />
        <circle cx="112" cy="140" r="2.2" fill="#C3A663" />
      </svg>
      {showCaption && <p className="live-watch-caption">Live now</p>}
    </div>
  );
}
