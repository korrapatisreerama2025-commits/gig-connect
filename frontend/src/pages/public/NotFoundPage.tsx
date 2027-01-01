import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import { Button } from '../../components/ui';
import { FallingPetals } from '../../components/FallingPetals';

export const NotFoundPage: React.FC = () => (
  <div className="paper-bg relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-6 text-center">
    <FallingPetals count={14} />

    <div className="animate-fade-in-up relative z-10 max-w-md">
      {/* Animated goggle-eyed mascot searching for the page */}
      <svg
        viewBox="0 0 180 140"
        className="mx-auto mb-4 h-36 w-44 drop-shadow-[0_10px_22px_rgba(28,25,23,0.14)]"
        fill="none"
        role="img"
        aria-label="Helper mascot looking for missing page with magnifying glass"
      >
        <defs>
          <linearGradient id="nfYlw" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#CA8A04" />
          </linearGradient>
          <linearGradient id="nfDenim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <style>{`
            .nf-eye { animation: nfLook 2.8s ease-in-out infinite; }
            .nf-mag { transform-origin: 112px 76px; animation: nfSweep 2.8s ease-in-out infinite; }
            @keyframes nfLook { 0%,100% { transform: translateX(-3px); } 50% { transform: translateX(4px); } }
            @keyframes nfSweep { 0%,100% { transform: rotate(-14deg); } 50% { transform: rotate(16deg); } }
            @media (prefers-reduced-motion: reduce) { .nf-eye, .nf-mag { animation: none !important; } }
          `}</style>
        </defs>

        <ellipse cx="90" cy="126" rx="48" ry="6" fill="#1C1917" opacity="0.1" />
        {/* Boots */}
        <ellipse cx="78" cy="122" rx="9" ry="5" fill="#1C1917" />
        <ellipse cx="102" cy="122" rx="9" ry="5" fill="#1C1917" />
        {/* Body */}
        <rect x="64" y="28" width="52" height="90" rx="26" fill="url(#nfYlw)" stroke="#A16207" strokeWidth="1" />
        {/* Goggle strap */}
        <rect x="64" y="51" width="52" height="7" fill="#1E293B" />
        {/* Overalls */}
        <path d="M64 80 H116 V92 C116 106 104 118 90 118 C76 118 64 106 64 92 Z" fill="url(#nfDenim)" />
        <rect x="75" y="70" width="30" height="18" rx="3" fill="url(#nfDenim)" />
        <rect x="82" y="76" width="16" height="9" rx="2" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="0.7" />
        {/* Goggles & searching eyes */}
        <circle cx="80" cy="54" r="11" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
        <circle cx="80" cy="54" r="8.2" fill="#FFFFFF" />
        <circle cx="80" cy="54" r="3.6" fill="#451A03" className="nf-eye" />
        <circle cx="100" cy="54" r="11" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
        <circle cx="100" cy="54" r="8.2" fill="#FFFFFF" />
        <circle cx="100" cy="54" r="3.6" fill="#451A03" className="nf-eye" />
        {/* Confused "hmm" mouth */}
        <path d="M82 72 Q90 68 98 73" stroke="#451A03" strokeWidth="2" strokeLinecap="round" fill="none" />
        {/* Hair tufts */}
        <path d="M88 28 Q84 18 79 20" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
        <path d="M93 28 Q97 17 103 20" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
        {/* Left hand holding wrench */}
        <path d="M64 82 Q48 86 44 68" stroke="#FACC15" strokeWidth="7.5" strokeLinecap="round" fill="none" />
        <circle cx="44" cy="67" r="5" fill="#1C1917" />
        <path d="M44 63 L34 50" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
        {/* Right hand sweeping magnifying glass */}
        <g className="nf-mag">
          <path d="M116 80 Q130 74 134 58" stroke="#FACC15" strokeWidth="7.5" strokeLinecap="round" fill="none" />
          <circle cx="134" cy="57" r="5" fill="#1C1917" />
          <line x1="136" y1="53" x2="145" y2="44" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="152" cy="36" r="11" fill="#E0F2FE" fillOpacity="0.65" stroke="#475569" strokeWidth="3" />
          <path d="M148 31 Q151 28 155 30" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </svg>

      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B45309]">Error 404</p>
      <h1 className="font-display mt-2 text-3xl font-semibold text-[#1C1917] sm:text-4xl">
        Hmm, we couldn&apos;t find that page.
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
        Our helper checked every street in Hyderabad, but this link doesn&apos;t exist or may have moved.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/">
          <Button size="lg">
            <Home className="h-4 w-4" /> Back to Home
          </Button>
        </Link>
        <Link to="/services">
          <Button size="lg" variant="outline">
            <ArrowLeft className="h-4 w-4" /> Explore Services
          </Button>
        </Link>
      </div>
    </div>
  </div>
);
