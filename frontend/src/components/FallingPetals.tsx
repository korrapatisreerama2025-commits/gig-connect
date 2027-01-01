import React from 'react';

interface PetalSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  palette: 'marigold' | 'saffron' | 'jasmine' | 'leaf';
  kind: 'petal' | 'bloom' | 'leaf';
  depth: 'near' | 'mid' | 'far';
  variant: 'a' | 'b' | 'c';
}

const PETALS: PetalSpec[] = [
  { left: '2%', size: 22, duration: '11.5s', delay: '0s', palette: 'marigold', kind: 'petal', depth: 'near', variant: 'a' },
  { left: '6%', size: 16, duration: '15.2s', delay: '2.1s', palette: 'leaf', kind: 'leaf', depth: 'mid', variant: 'b' },
  { left: '10%', size: 26, duration: '13.8s', delay: '0.8s', palette: 'saffron', kind: 'bloom', depth: 'near', variant: 'c' },
  { left: '14%', size: 13, duration: '18.5s', delay: '3.9s', palette: 'jasmine', kind: 'petal', depth: 'far', variant: 'a' },
  { left: '18%', size: 19, duration: '12.4s', delay: '1.3s', palette: 'marigold', kind: 'petal', depth: 'mid', variant: 'b' },
  { left: '22%', size: 24, duration: '16.0s', delay: '5.2s', palette: 'leaf', kind: 'leaf', depth: 'near', variant: 'c' },
  { left: '26%', size: 14, duration: '17.4s', delay: '0.4s', palette: 'saffron', kind: 'petal', depth: 'far', variant: 'a' },
  { left: '30%', size: 28, duration: '14.2s', delay: '2.9s', palette: 'marigold', kind: 'bloom', depth: 'near', variant: 'b' },
  { left: '34%', size: 18, duration: '12.9s', delay: '4.6s', palette: 'jasmine', kind: 'bloom', depth: 'mid', variant: 'c' },
  { left: '38%', size: 16, duration: '15.8s', delay: '1.1s', palette: 'leaf', kind: 'leaf', depth: 'mid', variant: 'a' },
  { left: '42%', size: 21, duration: '11.9s', delay: '3.2s', palette: 'saffron', kind: 'petal', depth: 'near', variant: 'b' },
  { left: '46%', size: 12, duration: '19.2s', delay: '6.1s', palette: 'marigold', kind: 'petal', depth: 'far', variant: 'c' },
  { left: '50%', size: 25, duration: '13.5s', delay: '0.6s', palette: 'marigold', kind: 'bloom', depth: 'near', variant: 'a' },
  { left: '54%', size: 17, duration: '14.8s', delay: '2.4s', palette: 'leaf', kind: 'leaf', depth: 'mid', variant: 'b' },
  { left: '58%', size: 15, duration: '16.6s', delay: '4.8s', palette: 'jasmine', kind: 'petal', depth: 'far', variant: 'c' },
  { left: '62%', size: 22, duration: '12.1s', delay: '1.7s', palette: 'saffron', kind: 'petal', depth: 'near', variant: 'a' },
  { left: '66%', size: 27, duration: '15.1s', delay: '3.6s', palette: 'saffron', kind: 'bloom', depth: 'near', variant: 'b' },
  { left: '70%', size: 14, duration: '18.1s', delay: '0.2s', palette: 'leaf', kind: 'leaf', depth: 'far', variant: 'c' },
  { left: '74%', size: 20, duration: '13.2s', delay: '5.5s', palette: 'marigold', kind: 'petal', depth: 'mid', variant: 'a' },
  { left: '78%', size: 24, duration: '14.5s', delay: '2.0s', palette: 'jasmine', kind: 'bloom', depth: 'near', variant: 'b' },
  { left: '82%', size: 18, duration: '16.2s', delay: '4.1s', palette: 'leaf', kind: 'leaf', depth: 'mid', variant: 'c' },
  { left: '86%', size: 23, duration: '11.8s', delay: '0.9s', palette: 'marigold', kind: 'petal', depth: 'near', variant: 'a' },
  { left: '90%', size: 14, duration: '17.9s', delay: '3.1s', palette: 'saffron', kind: 'petal', depth: 'far', variant: 'b' },
  { left: '94%', size: 26, duration: '14.0s', delay: '1.5s', palette: 'marigold', kind: 'bloom', depth: 'near', variant: 'c' },
  { left: '8%', size: 15, duration: '16.8s', delay: '7.4s', palette: 'saffron', kind: 'petal', depth: 'mid', variant: 'a' },
  { left: '24%', size: 17, duration: '15.4s', delay: '6.8s', palette: 'jasmine', kind: 'petal', depth: 'mid', variant: 'b' },
  { left: '40%', size: 20, duration: '13.9s', delay: '8.1s', palette: 'leaf', kind: 'leaf', depth: 'near', variant: 'c' },
  { left: '56%', size: 16, duration: '14.9s', delay: '7.0s', palette: 'marigold', kind: 'petal', depth: 'mid', variant: 'a' },
  { left: '72%', size: 19, duration: '16.4s', delay: '8.5s', palette: 'saffron', kind: 'petal', depth: 'mid', variant: 'b' },
  { left: '88%', size: 15, duration: '17.1s', delay: '6.3s', palette: 'leaf', kind: 'leaf', depth: 'far', variant: 'c' },
  { left: '32%', size: 14, duration: '18.8s', delay: '9.2s', palette: 'jasmine', kind: 'bloom', depth: 'far', variant: 'a' },
  { left: '64%', size: 18, duration: '12.7s', delay: '7.9s', palette: 'marigold', kind: 'petal', depth: 'near', variant: 'b' },
];

const PALETTE_COLORS = {
  marigold: { main: '#F59E0B', light: '#FDE68A', deep: '#B45309' },
  saffron: { main: '#EA580C', light: '#FDBA74', deep: '#9A3412' },
  jasmine: { main: '#FAF5E8', light: '#FFFFFF', deep: '#D6CEBA' },
  leaf: { main: '#22C55E', light: '#86EFAC', deep: '#14532D' },
};

const BotanicalGlyph: React.FC<{ spec: PetalSpec; uid: number }> = ({ spec, uid }) => {
  const c = PALETTE_COLORS[spec.palette];
  const gradId = `petal-grad-${uid}`;

  if (spec.kind === 'bloom') {
    const outerAngles = [0, 45, 90, 135, 180, 225, 270, 315];
    const innerAngles = [22, 67, 112, 157, 202, 247, 292, 337];
    return (
      <svg width={spec.size} height={spec.size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={gradId} cx="45%" cy="40%" r="65%">
            <stop offset="0%" stopColor={c.light} />
            <stop offset="65%" stopColor={c.main} />
            <stop offset="100%" stopColor={c.deep} />
          </radialGradient>
        </defs>
        {outerAngles.map((deg) => (
          <ellipse
            key={`o-${deg}`}
            cx="18"
            cy="8"
            rx="4.2"
            ry="7.5"
            fill={`url(#${gradId})`}
            transform={`rotate(${deg} 18 18)`}
            opacity="0.92"
          />
        ))}
        {innerAngles.map((deg) => (
          <ellipse
            key={`i-${deg}`}
            cx="18"
            cy="11"
            rx="3.1"
            ry="5.2"
            fill={c.light}
            transform={`rotate(${deg} 18 18)`}
            opacity="0.88"
          />
        ))}
        <circle cx="18" cy="18" r="3.6" fill={c.deep} opacity="0.92" />
        <circle cx="17" cy="17" r="1.2" fill="#FEF3C7" opacity="0.8" />
      </svg>
    );
  }

  if (spec.kind === 'leaf') {
    return (
      <svg width={spec.size} height={spec.size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={c.deep} />
            <stop offset="55%" stopColor={c.main} />
            <stop offset="100%" stopColor={c.light} />
          </linearGradient>
        </defs>
        <path
          d="M5 27C4 14 12 4 27 5C28 20 18 28 5 27Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M6 26C11 20 17 14 25 7"
          stroke="#14532D"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.45"
        />
        <path d="M12 20L11 14" stroke="#14532D" strokeWidth="0.7" opacity="0.3" strokeLinecap="round" />
        <path d="M17 15L22 16" stroke="#14532D" strokeWidth="0.7" opacity="0.3" strokeLinecap="round" />
      </svg>
    );
  }

  // Realistic curved marigold / jasmine petal with central sheen
  return (
    <svg width={spec.size} height={spec.size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="6" y1="2" x2="22" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.light} />
          <stop offset="55%" stopColor={c.main} />
          <stop offset="100%" stopColor={c.deep} />
        </linearGradient>
      </defs>
      <path
        d="M14 2C20.5 7 23.5 14 18.5 22C16.2 25.5 12.2 26 10 22.8C5.2 16 7.5 7.2 14 2Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M14 5C15.5 10.5 15 16 13.5 22"
        stroke="#FFFFFF"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.4"
      />
    </svg>
  );
};

export const FallingPetals: React.FC<{ count?: number; className?: string }> = ({
  count = 30,
  className = '',
}) => {
  const petals = PETALS.slice(0, count);
  const variantClass = {
    a: 'animate-petal-fall',
    b: 'animate-petal-fall-b',
    c: 'animate-petal-fall-c',
  };
  const depthStyle = {
    near: { opacity: 0.92, filter: 'drop-shadow(0 6px 8px rgba(28, 25, 23, 0.16))' },
    mid: { opacity: 0.72, filter: 'drop-shadow(0 3px 5px rgba(28, 25, 23, 0.1))' },
    far: { opacity: 0.45, filter: 'blur(0.9px)' },
  };

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      {petals.map((p, idx) => (
        <span
          key={idx}
          className={`${variantClass[p.variant]} absolute -top-10 ${idx >= 14 ? 'hidden sm:block' : ''}`}
          style={
            {
              left: p.left,
              animationDuration: p.duration,
              animationDelay: p.delay,
              '--petal-opacity': depthStyle[p.depth].opacity,
              filter: depthStyle[p.depth].filter,
            } as React.CSSProperties
          }
        >
          <BotanicalGlyph spec={p} uid={idx} />
        </span>
      ))}
    </div>
  );
};
