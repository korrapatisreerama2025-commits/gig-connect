import React from 'react';

export const WorkersAtWorkStrip: React.FC = () => (
  <div className="pointer-events-none relative z-20 mx-auto -mt-8 w-full max-w-2xl select-none px-1">
    <svg
      viewBox="0 0 560 124"
      className="h-40 w-full drop-shadow-[0_6px_14px_rgba(28,25,23,0.16)]"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Animated yellow helper mascots realistically working as electrician, plumber, carpenter, painter, and gardener"
    >
      <defs>
        <linearGradient id="ylwBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <linearGradient id="denim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id="goggleMetal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <radialGradient id="bulbGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF9C3" stopOpacity="1" />
          <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <style>{`
          /* 1. Electrician: twist bulb + reach + flash rays */
          .el-arm { transform-origin: 72px 68px; animation: elTwist 1.4s ease-in-out infinite; }
          .el-bulb { transform-box: fill-box; transform-origin: center; animation: elLight 1.4s ease-in-out infinite; }
          .el-rays { transform-origin: 56px 23px; animation: elRays 1.4s ease-in-out infinite; }
          @keyframes elTwist { 0%,100% { transform: rotate(-6deg); } 50% { transform: rotate(8deg); } }
          @keyframes elLight { 0%,35% { opacity: 0.25; transform: scale(0.8); } 55%,85% { opacity: 1; transform: scale(1.18); } 100% { opacity: 0.35; } }
          @keyframes elRays { 0%,35% { opacity: 0; transform: scale(0.6); } 55%,82% { opacity: 1; transform: scale(1.1); } 100% { opacity: 0; } }

          /* 2. Plumber: ratchet pull + lean + dual water drips */
          .pl-body { transform-origin: 144px 102px; animation: plLean 1.5s ease-in-out infinite; }
          .pl-wrench { transform-origin: 158px 72px; animation: plPull 1.5s ease-in-out infinite; }
          .pl-drop-1 { animation: plDrop 1.2s ease-in infinite; }
          .pl-drop-2 { animation: plDrop 1.2s ease-in 0.55s infinite; }
          @keyframes plLean { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3.5deg); } }
          @keyframes plPull { 0%,100% { transform: rotate(-22deg); } 45% { transform: rotate(22deg); } 75% { transform: rotate(18deg); } }
          @keyframes plDrop { 0% { transform: translateY(0) scale(1); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(28px) scale(0.7); opacity: 0; } }

          /* 3. Carpenter: real hammer strike + nail drops + sawdust burst */
          .cp-arm { transform-origin: 258px 66px; animation: cpStrike 1.1s cubic-bezier(0.55, 0.05, 0.68, 0.19) infinite; }
          .cp-nail { animation: cpNail 3.3s steps(3, end) infinite; }
          .cp-dust { transform-origin: 288px 81px; animation: cpDust 1.1s ease-out infinite; }
          @keyframes cpStrike {
            0%, 100% { transform: rotate(-42deg); }
            55% { transform: rotate(-38deg); }
            72% { transform: rotate(18deg); }
            82% { transform: rotate(12deg); }
          }
          @keyframes cpNail { 0% { transform: translateY(0); } 100% { transform: translateY(5px); } }
          @keyframes cpDust {
            0%, 68% { opacity: 0; transform: scale(0.3); }
            78% { opacity: 0.95; transform: scale(1.1); }
            100% { opacity: 0; transform: scale(1.7) translateY(-6px); }
          }

          /* 4. Painter: synced roller arm + growing painted wall stripe */
          .pt-arm { transform-origin: 374px 68px; animation: ptSwing 2.2s ease-in-out infinite; }
          .pt-roller { animation: ptRoll 2.2s ease-in-out infinite; }
          .pt-stripe { transform-box: fill-box; transform-origin: bottom; animation: ptGrow 2.2s ease-in-out infinite; }
          @keyframes ptSwing { 0%,100% { transform: rotate(12deg); } 50% { transform: rotate(-16deg); } }
          @keyframes ptRoll { 0%,100% { transform: translateY(10px); } 50% { transform: translateY(-20px); } }
          @keyframes ptGrow { 0% { transform: scaleY(0.28); } 50% { transform: scaleY(1); } 100% { transform: scaleY(0.28); } }

          /* 5. Gardener: tilted watering can + water arc + swaying growing sapling */
          .gd-arm { transform-origin: 480px 70px; animation: gdTilt 2.4s ease-in-out infinite; }
          .gd-stream-1 { animation: gdWater 0.9s linear infinite; }
          .gd-stream-2 { animation: gdWater 0.9s linear 0.3s infinite; }
          .gd-stream-3 { animation: gdWater 0.9s linear 0.6s infinite; }
          .gd-plant { transform-origin: 506px 104px; animation: gdGrow 2.4s ease-in-out infinite; }
          @keyframes gdTilt { 0%,100% { transform: rotate(-8deg); } 45%,75% { transform: rotate(14deg); } }
          @keyframes gdWater { 0% { transform: translate(0, 0); opacity: 0; } 20% { opacity: 0.95; } 100% { transform: translate(9px, 32px); opacity: 0; } }
          @keyframes gdGrow { 0%,100% { transform: rotate(-4deg) scaleY(0.95); } 55% { transform: rotate(5deg) scaleY(1.06); } }

          /* Shared blinking */
          .m-blink { transform-box: fill-box; transform-origin: center; animation: mBlink 4.2s ease-in-out infinite; }
          @keyframes mBlink { 0%,92%,100% { transform: scaleY(1); } 96% { transform: scaleY(0.12); } }

          @media (prefers-reduced-motion: reduce) {
            svg * { animation: none !important; }
          }
        `}</style>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="280" cy="109" rx="262" ry="4.5" fill="#1C1917" opacity="0.1" />

      {/* 1. ELECTRICIAN — twisting bulb with bursting light rays */}
      <g>
        <line x1="56" y1="0" x2="56" y2="17" stroke="#57534E" strokeWidth="1.5" />
        <g className="el-rays" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round">
          <line x1="56" y1="5" x2="56" y2="9" />
          <line x1="40" y1="23" x2="36" y2="23" />
          <line x1="72" y1="23" x2="76" y2="23" />
          <line x1="44" y1="12" x2="41" y2="9" />
          <line x1="68" y1="12" x2="71" y2="9" />
          <line x1="44" y1="34" x2="41" y2="37" />
          <line x1="68" y1="34" x2="71" y2="37" />
        </g>
        <circle cx="56" cy="23" r="15" fill="url(#bulbGlow)" className="el-bulb" />
        <circle cx="56" cy="23" r="5.5" fill="#FEF08A" stroke="#D97706" strokeWidth="1" />
        <rect x="53.5" y="16" width="5" height="3.5" rx="1" fill="#64748B" />
        <ellipse cx="47" cy="105" rx="6" ry="3.5" fill="#1C1917" />
        <ellipse cx="63" cy="105" rx="6" ry="3.5" fill="#1C1917" />
        <rect x="36" y="41" width="38" height="61" rx="19" fill="url(#ylwBody)" stroke="#A16207" strokeWidth="0.8" />
        <rect x="36" y="56" width="38" height="5" fill="#1E293B" />
        <path d="M36 76 H74 V84 C74 95 66 102 55 102 C44 102 36 95 36 84 Z" fill="url(#denim)" />
        <rect x="44" y="69" width="22" height="14" rx="2" fill="url(#denim)" />
        <rect x="49" y="74" width="12" height="7" rx="2" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="0.6" />
        <g className="m-blink">
          <circle cx="48" cy="58" r="8" fill="url(#goggleMetal)" />
          <circle cx="48" cy="58" r="6" fill="#FFFFFF" />
          <circle cx="49" cy="56" r="2.8" fill="#451A03" />
          <circle cx="49.5" cy="55.3" r="1.4" fill="#0F172A" />
          <circle cx="50.5" cy="54.2" r="0.9" fill="#FFFFFF" />
          <circle cx="62" cy="58" r="8" fill="url(#goggleMetal)" />
          <circle cx="62" cy="58" r="6" fill="#FFFFFF" />
          <circle cx="63" cy="56" r="2.8" fill="#451A03" />
          <circle cx="63.5" cy="55.3" r="1.4" fill="#0F172A" />
          <circle cx="64.5" cy="54.2" r="0.9" fill="#FFFFFF" />
        </g>
        <path d="M49 71 Q55 76 61 70" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M36 46 C36 33 74 33 74 46 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="0.9" />
        <rect x="33" y="44" width="44" height="4" rx="2" fill="#D97706" />
        {/* Left arm on hip */}
        <path d="M36 70 Q26 76 34 86" stroke="#FACC15" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <circle cx="34" cy="86" r="4" fill="#1C1917" />
        <g className="el-arm">
          <path d="M72 68 Q80 50 64 31" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="64" cy="30" r="4.2" fill="#1C1917" />
        </g>
        <text x="55" y="120" textAnchor="middle" fill="#57534E" fontSize="8" fontWeight="700">Electrician</text>
      </g>

      {/* 2. PLUMBER — leaning & ratcheting pipe wrench with animated drips */}
      <g>
        <path d="M174 65 H188 V106" stroke="#475569" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="170" y="61" width="8" height="8" rx="1.5" fill="#64748B" />
        <circle cx="179" cy="73" r="2.5" fill="#0EA5E9" className="pl-drop-1" />
        <circle cx="183" cy="73" r="2" fill="#38BDF8" className="pl-drop-2" />
        <g className="pl-body">
          <ellipse cx="136" cy="105" rx="6" ry="3.5" fill="#1C1917" />
          <ellipse cx="152" cy="105" rx="6" ry="3.5" fill="#1C1917" />
          <rect x="125" y="48" width="38" height="54" rx="19" fill="url(#ylwBody)" stroke="#A16207" strokeWidth="0.8" />
          <rect x="125" y="61" width="38" height="5" fill="#1E293B" />
          <path d="M125 79 H163 V85 C163 95 155 102 144 102 C133 102 125 95 125 85 Z" fill="url(#denim)" />
          <rect x="134" y="72" width="20" height="12" rx="2" fill="url(#denim)" />
          <g className="m-blink">
            <circle cx="144" cy="63" r="10.5" fill="url(#goggleMetal)" />
            <circle cx="144" cy="63" r="8" fill="#FFFFFF" />
            <circle cx="147" cy="63" r="3.8" fill="#451A03" />
            <circle cx="147.6" cy="63" r="2" fill="#0F172A" />
            <circle cx="149" cy="61.3" r="1.2" fill="#FFFFFF" />
          </g>
          <path d="M138 76 Q145 80 151 75" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <path d="M127 51 C128 40 160 40 161 51 Z" fill="#14532D" />
          <path d="M148 50 H168 C168 53 154 53 148 51 Z" fill="#166534" />
          {/* Left arm bracing on hip */}
          <path d="M125 72 Q115 78 123 88" stroke="#FACC15" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <circle cx="123" cy="88" r="4" fill="#1C1917" />
          <g className="pl-wrench">
            <line x1="158" y1="72" x2="171" y2="65" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
            <circle cx="171" cy="65" r="4" fill="#1C1917" />
            <path d="M168 64 L181 59" stroke="#94A3B8" strokeWidth="4.2" strokeLinecap="round" />
          </g>
        </g>
        <text x="150" y="120" textAnchor="middle" fill="#57534E" fontSize="8" fontWeight="700">Plumber</text>
      </g>

      {/* 3. CARPENTER — real hammer strikes, nail sinking & sawdust burst */}
      <g>
        <rect x="274" y="84" width="42" height="5.5" rx="1.5" fill="#92400E" />
        <line x1="278" y1="89" x2="278" y2="107" stroke="#78350F" strokeWidth="3.5" />
        <line x1="312" y1="89" x2="312" y2="107" stroke="#78350F" strokeWidth="3.5" />
        {/* Nail being hammered */}
        <g className="cp-nail">
          <line x1="288" y1="76" x2="288" y2="85" stroke="#475569" strokeWidth="1.8" />
          <line x1="285" y1="76" x2="291" y2="76" stroke="#334155" strokeWidth="2" />
        </g>
        {/* Sawdust impact burst */}
        <g className="cp-dust" fill="#D97706">
          <circle cx="282" cy="79" r="1.8" />
          <circle cx="294" cy="78" r="1.8" />
          <circle cx="288" cy="73" r="1.5" />
        </g>
        <ellipse cx="238" cy="105" rx="6" ry="3.5" fill="#1C1917" />
        <ellipse cx="254" cy="105" rx="6" ry="3.5" fill="#1C1917" />
        <rect x="227" y="44" width="38" height="58" rx="19" fill="url(#ylwBody)" stroke="#A16207" strokeWidth="0.8" />
        <rect x="227" y="58" width="38" height="5" fill="#1E293B" />
        <path d="M227 77 H265 V84 C265 94 257 102 246 102 C235 102 227 94 227 84 Z" fill="url(#denim)" />
        <rect x="236" y="70" width="20" height="14" rx="2" fill="#B45309" />
        <g className="m-blink">
          <circle cx="239" cy="60" r="7.8" fill="url(#goggleMetal)" />
          <circle cx="239" cy="60" r="5.8" fill="#FFFFFF" />
          <circle cx="241" cy="60.5" r="2.7" fill="#451A03" />
          <circle cx="241.5" cy="60.5" r="1.4" fill="#0F172A" />
          <circle cx="242.5" cy="59.3" r="0.9" fill="#FFFFFF" />
          <circle cx="253" cy="60" r="7.8" fill="url(#goggleMetal)" />
          <circle cx="253" cy="60" r="5.8" fill="#FFFFFF" />
          <circle cx="255" cy="60.5" r="2.7" fill="#451A03" />
          <circle cx="255.5" cy="60.5" r="1.4" fill="#0F172A" />
          <circle cx="256.5" cy="59.3" r="0.9" fill="#FFFFFF" />
        </g>
        <path d="M240 73 Q246 77 253 72" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M244 44 Q242 37 239 38" stroke="#1C1917" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M248 44 Q250 36 254 38" stroke="#1C1917" strokeWidth="1.6" strokeLinecap="round" />
        {/* Left arm holding wood steady */}
        <path d="M227 71 Q217 77 225 87" stroke="#FACC15" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <circle cx="225" cy="87" r="4" fill="#1C1917" />
        <g className="cp-arm">
          <line x1="258" y1="66" x2="278" y2="62" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
          <circle cx="278" cy="62" r="4" fill="#1C1917" />
          <line x1="278" y1="62" x2="286" y2="75" stroke="#78350F" strokeWidth="2.5" />
          <rect x="281" y="72" width="12" height="5" rx="1" fill="#334155" />
        </g>
        <text x="260" y="120" textAnchor="middle" fill="#57534E" fontSize="8" fontWeight="700">Carpenter</text>
      </g>

      {/* 4. PAINTER — synced roller & growing painted wall stripe */}
      <g>
        <rect x="389" y="28" width="28" height="79" rx="3" fill="#FAF8F4" stroke="#D6D3D1" strokeWidth="1.2" />
        <rect x="392" y="36" width="12" height="62" rx="2" fill="#FDE68A" opacity="0.92" className="pt-stripe" />
        <g className="pt-roller">
          <line x1="376" y1="70" x2="397" y2="54" stroke="#64748B" strokeWidth="2.2" />
          <rect x="392" y="50" width="14" height="6" rx="2.5" fill="#EA580C" />
        </g>
        <ellipse cx="354" cy="105" rx="6" ry="3.5" fill="#1C1917" />
        <ellipse cx="370" cy="105" rx="6" ry="3.5" fill="#1C1917" />
        <rect x="343" y="46" width="38" height="56" rx="19" fill="url(#ylwBody)" stroke="#A16207" strokeWidth="0.8" />
        <rect x="343" y="59" width="38" height="5" fill="#1E293B" />
        <path d="M343 78 H381 V84 C381 94 373 102 362 102 C351 102 343 94 343 84 Z" fill="url(#denim)" />
        <rect x="352" y="71" width="20" height="13" rx="2" fill="url(#denim)" />
        <g className="m-blink">
          <circle cx="362" cy="61" r="10" fill="url(#goggleMetal)" />
          <circle cx="362" cy="61" r="7.5" fill="#FFFFFF" />
          <circle cx="365" cy="60.5" r="3.5" fill="#451A03" />
          <circle cx="365.5" cy="60.5" r="1.9" fill="#0F172A" />
          <circle cx="367" cy="58.9" r="1.1" fill="#FFFFFF" />
        </g>
        <path d="M356 74 Q363 79 370 73" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <circle cx="351" cy="72" r="2.1" fill="#EA580C" opacity="0.7" />
        <path d="M345 50 L362 36 L379 50 Z" fill="#FFFFFF" stroke="#D6D3D1" strokeWidth="1" />
        {/* Left arm carrying paint bucket */}
        <path d="M343 72 Q333 78 338 89" stroke="#FACC15" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <circle cx="338" cy="89" r="3.8" fill="#1C1917" />
        <path d="M332 92 H344 L342 103 H334 Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.9" />
        <path d="M332.5 94 H343.5" stroke="#EA580C" strokeWidth="2.2" />
        <g className="pt-arm">
          <line x1="374" y1="68" x2="385" y2="62" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
          <circle cx="385" cy="62" r="4" fill="#1C1917" />
        </g>
        <text x="372" y="120" textAnchor="middle" fill="#57534E" fontSize="8" fontWeight="700">Painter</text>
      </g>

      {/* 5. GARDENER — tilting watering can, water stream & swaying plant */}
      <g>
        <g className="gd-plant">
          <line x1="506" y1="106" x2="506" y2="70" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
          <path d="M506 81 Q489 69 494 58 Q508 64 506 81Z" fill="#16A34A" />
          <path d="M506 74 Q523 62 518 51 Q504 57 506 74Z" fill="#22C55E" />
        </g>
        {/* Falling water stream */}
        <circle cx="497" cy="67" r="1.9" fill="#0EA5E9" className="gd-stream-1" />
        <circle cx="499" cy="67" r="1.6" fill="#38BDF8" className="gd-stream-2" />
        <circle cx="495" cy="67" r="1.5" fill="#0EA5E9" className="gd-stream-3" />
        <ellipse cx="458" cy="105" rx="6" ry="3.5" fill="#1C1917" />
        <ellipse cx="474" cy="105" rx="6" ry="3.5" fill="#1C1917" />
        <rect x="447" y="47" width="38" height="55" rx="19" fill="url(#ylwBody)" stroke="#A16207" strokeWidth="0.8" />
        <rect x="447" y="60" width="38" height="5" fill="#1E293B" />
        <path d="M447 78 H485 V84 C485 94 477 102 466 102 C455 102 447 94 447 84 Z" fill="url(#denim)" />
        <rect x="456" y="71" width="20" height="13" rx="2" fill="url(#denim)" />
        <g className="m-blink">
          <circle cx="459" cy="62" r="7.5" fill="url(#goggleMetal)" />
          <circle cx="459" cy="62" r="5.5" fill="#FFFFFF" />
          <circle cx="461.5" cy="62.5" r="2.5" fill="#451A03" />
          <circle cx="462" cy="62.5" r="1.3" fill="#0F172A" />
          <circle cx="463" cy="61.3" r="0.8" fill="#FFFFFF" />
          <circle cx="473" cy="62" r="7.5" fill="url(#goggleMetal)" />
          <circle cx="473" cy="62" r="5.5" fill="#FFFFFF" />
          <circle cx="475.5" cy="62.5" r="2.5" fill="#451A03" />
          <circle cx="476" cy="62.5" r="1.3" fill="#0F172A" />
          <circle cx="477" cy="61.3" r="0.8" fill="#FFFFFF" />
        </g>
        <path d="M460 74 Q466 78 472 74" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <ellipse cx="466" cy="48" rx="24" ry="4.5" fill="#D97706" />
        <path d="M452 48 C453 36 479 36 480 48 Z" fill="#F59E0B" />
        {/* Left arm gently resting at side */}
        <path d="M447 73 Q437 79 445 89" stroke="#FACC15" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <circle cx="445" cy="89" r="4" fill="#1C1917" />
        <g className="gd-arm">
          <line x1="480" y1="70" x2="492" y2="63" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
          <circle cx="491" cy="63" r="3.8" fill="#1C1917" />
          <rect x="488" y="59" width="9" height="6" rx="1.5" fill="#16A34A" />
          <line x1="497" y1="62" x2="500" y2="66" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
        </g>
        <text x="478" y="120" textAnchor="middle" fill="#57534E" fontSize="8" fontWeight="700">Gardener</text>
      </g>
    </svg>
  </div>
);
