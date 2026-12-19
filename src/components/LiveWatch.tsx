import { useEffect, useId, useState } from 'react';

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
  const romans = [
    { label: 'XII', angle: 0 }, { label: 'I', angle: 30 }, { label: 'II', angle: 60 },
    { label: 'III', angle: 90 }, { label: 'IV', angle: 120 }, { label: 'V', angle: 150 },
    { label: 'VI', angle: 180 }, { label: 'VII', angle: 210 }, { label: 'VIII', angle: 240 },
    { label: 'IX', angle: 270 }, { label: 'X', angle: 300 }, { label: 'XI', angle: 330 },
  ];

  function point(angle: number, radius: number) {
    const rad = (angle * Math.PI) / 180;
    return { x: 160 + radius * Math.sin(rad), y: 160 - radius * Math.cos(rad) };
  }

  return (
    <div className={`live-watch ${className}`.trim()} style={{ width: size, height: size }}>
      <svg className="live-watch-svg" viewBox="0 0 320 320" role="img" aria-label="Current time">
        <defs>
          <radialGradient id={`lw-face-${uid}`} cx="34%" cy="28%" r="78%">
            <stop offset="0%" stopColor="#FFFDF7" />
            <stop offset="66%" stopColor="#F1E5CB" />
            <stop offset="100%" stopColor="#DBC79E" />
          </radialGradient>
          <linearGradient id={`lw-case-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E5CE96" />
            <stop offset="45%" stopColor="#9B7B3D" />
            <stop offset="100%" stopColor="#D7BC7A" />
          </linearGradient>
          <filter id={`lw-shadow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#2A1A12" floodOpacity="0.22" />
          </filter>
        </defs>

        <g filter={`url(#lw-shadow-${uid})`}>
          <circle cx="160" cy="160" r="153" fill="#FBF6EA" stroke="#B99A5A" strokeWidth="1.2" />
          <circle cx="160" cy="160" r="148" fill={`url(#lw-case-${uid})`} />
          <circle cx="160" cy="160" r="141" fill={`url(#lw-face-${uid})`} stroke="#6E2F37" strokeWidth="1.4" />
        </g>

        <circle cx="160" cy="160" r="134" fill="none" stroke="#C8AB6B" strokeWidth="0.7" opacity="0.8" />
        <circle cx="160" cy="160" r="118" fill="none" stroke="#D8C59A" strokeWidth="0.6" opacity="0.75" />

        {ticks.map((i) => {
          const major = i % 5 === 0;
          const from = point(i * 6, major ? 123 : 130);
          const to = point(i * 6, major ? 134 : 134);
          return (
            <line
              key={i}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={major ? '#4A3427' : '#B9A678'}
              strokeWidth={major ? 2.1 : 0.6}
              strokeLinecap="round"
            />
          );
        })}

        {romans.map((r) => {
          const p = point(r.angle, 100);
          return (
            <text
              key={r.label}
              x={p.x}
              y={p.y + 6}
              textAnchor="middle"
              fontSize="17"
              fill="#3B2B21"
              fontFamily="'Cormorant Garamond', Georgia, serif"
            >
              {r.label}
            </text>
          );
        })}

        <text x="160" y="216" textAnchor="middle" fontSize="8" letterSpacing="3.2" fill="#8A7451" fontFamily="Montserrat, Arial, sans-serif">PRIVATE</text>

        <g style={{ transformOrigin: '160px 160px', transform: `rotate(${hourDeg}deg)` }}>
          <line x1="160" y1="170" x2="160" y2="93" stroke="#2C211A" strokeWidth="5.4" strokeLinecap="round" />
          <line x1="160" y1="170" x2="160" y2="105" stroke="#A98545" strokeWidth="1.2" strokeLinecap="round" />
        </g>
        <g style={{ transformOrigin: '160px 160px', transform: `rotate(${minuteDeg}deg)` }}>
          <line x1="160" y1="174" x2="160" y2="68" stroke="#33261D" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="160" y1="174" x2="160" y2="82" stroke="#C3A663" strokeWidth="0.9" strokeLinecap="round" />
        </g>
        <g style={{ transformOrigin: '160px 160px', transform: `rotate(${secondDeg}deg)`, transition: 'transform 240ms cubic-bezier(0.4, 2.08, 0.55, 0.44)' }}>
          <line x1="160" y1="184" x2="160" y2="55" stroke="#6E2F37" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="160" y1="167" x2="160" y2="191" stroke="#6E2F37" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        <circle cx="160" cy="160" r="7.5" fill="#33261D" />
        <circle cx="160" cy="160" r="3" fill="#C3A663" />
      </svg>
      {showCaption && <p className="live-watch-caption">Live now</p>}
    </div>
  );
}
